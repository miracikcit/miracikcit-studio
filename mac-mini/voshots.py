#!/usr/bin/env python3
"""Shot list B-roll ikut ayat VO (29 Nov 2026, Fasa 3 workflow baru, Mira: "VO dulu, video ikut VO").

Bila VO siap (vo.py vo_final atau vo_split._cut_run), setiap ayat VO dapat satu shot B-roll. Klip yang dah ada dalam
~/Movies/B-ROLL LIBRARY/index.json (tag + tempat) dipadankan dulu; shot yang tiada = perlu shoot (Kalendar / tab VO).
Claude Sonnet, tanpa gambar (~5k-12k token, tier Rendah / Sederhana kecil). Jalan dalam thread supaya job VO tak tunggu.
Tulis ke doc vo/<id>: shots [{n, ayat, shot, how, have[kunci]}], shotsAt, shotsN, shotsHave, shotsSt (proses|siap|error), shotsMsg."""
import json, logging, os, re, subprocess, threading, time

log = logging.getLogger("worker")
INDEX = os.path.expanduser("~/Movies/B-ROLL LIBRARY/index.json")
MAX_LIB = 320

PROMPT = """Kau sediakan SHOT LIST B-ROLL untuk video voiceover content creator Malaysia @miracikcit.
Video ikut VO: setiap ayat VO dapat SATU shot B-roll yang tunjuk apa yang disebut (tiada bercakap depan kamera). Balas SATU objek JSON sahaja.

PROJEK: {sub} (folder {folder})

AYAT VO (ikut susunan):
{ayat}

KLIP YANG DAH ADA DALAM B-ROLL LIBRARY (kunci | tempat | tag | saat):
{lib}

PERATURAN:
- Satu entri setiap ayat (nombor sama dengan ayat). Shot mesti betul-betul tunjuk isi ayat.
- "have": kunci klip library yang SESUAI untuk ayat tu (tempat / benda sama), paling banyak 3. Kalau tiada yang sesuai, [] (jangan paksa).
- "how": cara rakam kalau perlu shoot baru: sudut, jarak, gerakan, prop, 2-4 saat, boleh dirakam di rumah dalam satu sesi.
- Jangan ulang shot yang sama untuk ayat bersebelahan. Bahasa Melayu santai, tanpa emoji.

BENTUK JSON:
{{"shots": [{{"n": 1, "shot": "nama shot pendek", "how": "cara rakam", "have": ["kunci"]}}]}}"""


def sentences(text, cap=24):
    t = re.sub(r"\s+", " ", str(text or "")).strip()
    if not t:
        return []
    out = [s.strip() for s in re.split(r"(?<=[.?!])\s+", t) if s.strip()]
    res = []
    for s in out:   # ayat sangat panjang dipecah pada koma supaya setiap shot 2-4 saat
        if len(s) > 140 and "," in s:
            res += [x.strip() for x in s.split(",") if x.strip()]
        else:
            res.append(s)
    return res[:cap]


def _lib():
    try:
        clips = (json.load(open(INDEX, encoding="utf-8")) or {}).get("clips") or []
    except Exception:
        return [], set()
    rows, keys = [], set()
    for c in clips[:MAX_LIB]:
        k = str(c.get("kunci") or "")
        if not k:
            continue
        keys.add(k)
        tags = ", ".join(str(x) for x in (c.get("tag") or [])[:8])
        rows.append("%s | %s | %s | %s" % (k, c.get("tempat") or "", tags, c.get("len") or ""))
    return rows, keys


def make(sheet, W, vid, text, cfg):
    """Bina shot list untuk vo/<vid> dari teks VO. Pulang bilangan shot."""
    doc = sheet.call("dget", path="vo/" + vid).get("doc") or {}
    ayat = sentences(text)
    if not ayat:
        raise RuntimeError("Tiada teks VO")
    rows, keys = _lib()
    cli = W.find_tool("claude", [cfg.get("claude_cli")])
    if not cli:
        raise RuntimeError("Claude Code tak dijumpai dalam Mac mini.")
    prompt = PROMPT.format(sub=doc.get("sub") or vid, folder=doc.get("folder") or "", ayat="\n".join("%d. %s" % (i + 1, a) for i, a in enumerate(ayat)),
                           lib="\n".join(rows) or "(library kosong)")
    cmd = [cli, "-p", prompt, "--model", cfg.get("claude_model", "sonnet"), "--tools", "", "--system-prompt", W.AI_SYSTEM,
           "--no-session-persistence", "--output-format", "json", "--setting-sources", "", "--strict-mcp-config"]  # 3 Dis: hadkan MCP.
    with __import__("tempfile").TemporaryDirectory(prefix="miracikcit-voshots-") as tmp:
        r = subprocess.run(cmd, capture_output=True, text=True, timeout=600, cwd=tmp)
    try:
        d = json.loads(r.stdout)
    except Exception:
        raise RuntimeError("Claude tak jawab: " + (r.stderr or r.stdout or "")[-200:])
    txt = str(d.get("result") or "")
    if d.get("is_error") or "not logged in" in txt.lower():
        raise W.claude_err(txt)
    m = re.search(r"\{.*\}", txt, re.S)
    if not m:
        raise RuntimeError("Jawapan Claude bukan JSON")
    got = {int(x.get("n") or 0): x for x in (json.loads(m.group(0)).get("shots") or []) if isinstance(x, dict)}
    shots = []
    for i, a in enumerate(ayat, 1):
        x = got.get(i) or {}
        have = [k for k in (x.get("have") or []) if k in keys][:3]
        shots.append({"n": i, "ayat": a, "shot": str(x.get("shot") or ""), "how": str(x.get("how") or ""), "have": have})
    u = d.get("usage") or {}
    _merge(sheet, vid, {"shots": shots, "shotsAt": int(time.time() * 1000), "shotsN": len(shots), "shotsHave": sum(1 for s in shots if s["have"]),
                        "shotsSt": "siap", "shotsMsg": "", "shotsUsage": {"in": u.get("input_tokens", 0) + u.get("cache_read_input_tokens", 0), "out": u.get("output_tokens", 0)}})
    return len(shots)


def _merge(sheet, vid, fields):
    cur = sheet.call("dget", path="vo/" + vid).get("doc") or {}
    cur.update(fields)
    cur["updated"] = int(time.time() * 1000)
    sheet.call("dset", path="vo/" + vid, data=cur)


def start(sheet, W, vid, text, cfg=None):
    """Jalan dalam thread; status dalam vo/<vid>.shotsSt supaya Studio tunjuk loader / amaran."""
    cfg = cfg or getattr(W, "CFG", None) or json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "config.json")))
    if not str(text or "").strip():
        return

    def run():
        try:
            _merge(sheet, vid, {"shotsSt": "proses", "shotsMsg": "", "shotsT0": int(time.time() * 1000)})
            n = make(sheet, W, vid, text, cfg)
            log.info("Shot list B-roll VO siap: %s (%d shot)", vid, n)
        except Exception as e:
            log.exception("Shot list B-roll VO gagal: %s", vid)
            try:
                _merge(sheet, vid, {"shotsSt": "error", "shotsMsg": str(e)[:200]})
            except Exception:
                pass
    threading.Thread(target=run, daemon=True).start()
