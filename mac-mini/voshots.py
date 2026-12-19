#!/usr/bin/env python3
"""Shot list B-roll ikut ayat VO (29 Nov 2026, Fasa 3 workflow baru, Mira: "VO dulu, video ikut VO").

Bila VO siap (vo.py vo_final atau vo_split._cut_run), setiap ayat VO dapat satu shot B-roll. Klip yang dah ada dalam
~/Movies/B-ROLL LIBRARY/index.json (tag + tempat) dipadankan dulu; shot yang tiada = perlu shoot (Kalendar / tab VO).
Claude Sonnet, tanpa gambar (~5k-12k token, tier Rendah / Sederhana kecil). Jalan dalam thread supaya job VO tak tunggu.
Tulis ke doc vo/<id>: shots [{n, ayat, shot, how, have[kunci]}], shotsAt, shotsN, shotsHave, shotsSt (proses|siap|error), shotsMsg.
19 Dis 2026 (Mira setuju pelan aliran v5 https://claude.ai/artifact/7v72gNxXzoeuVX2bdixzmV): sumber = ayat cerita klip (desc.json) SHOOT PROJEK NI dulu,
kemudian BANK projek lain (padan.bank: belum dipakai dulu) untuk Creative + Soft Sell SAHAJA. Folder 01. HARD SELL / 06. AI = shoot projek tu sahaja,
tiada bank. Hanya ayat yang masih tiada klip masuk senarai shoot."""
import json, logging, os, re, subprocess, threading, time

log = logging.getLogger("worker")
INDEX = os.path.expanduser("~/Movies/B-ROLL LIBRARY/index.json")
MAX_LIB = 320

PROMPT = """Kau sediakan SHOT LIST B-ROLL untuk video voiceover content creator Malaysia @miracikcit.
Video ikut VO: setiap ayat VO dapat SATU shot B-roll yang tunjuk apa yang disebut (tiada bercakap depan kamera). Balas SATU objek JSON sahaja.

PROJEK: {sub} (folder {folder})

AYAT VO (ikut susunan):
{ayat}

KLIP YANG DAH ADA (kunci | sumber | tempat | kategori | cerita klip | saat | dah dipakai):
sumber INI = shoot projek ni sendiri, BANK = projek lain.
{lib}

PERATURAN:
- Satu entri setiap ayat (nombor sama dengan ayat). Shot mesti betul-betul tunjuk isi ayat.
- "have": kunci klip yang SESUAI untuk ayat tu, paling banyak 3. Pilih INI dulu; kalau INI tak cukup, BANK (yang "used 0" dulu).
  BANK hanya bila klip tu betul-betul tunjuk benda yang disebut: JANGAN klip yang tunjuk produk / jenama lain, atau tempat lain yang VO sebut namanya.
  Tiada yang sesuai = [] (jangan paksa); ayat tu masuk senarai shoot.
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


def _bank_rows(folder, sub):
    """Ayat cerita klip: shoot projek ni (INI) dulu, kemudian bank projek lain (Creative + Soft Sell sahaja). None = alat tak ada, guna cara lama."""
    import sys
    tools = os.path.expanduser("~/.claude/assets/cut-tools")
    if tools not in sys.path:
        sys.path.insert(0, tools)
    try:
        import kapsyen, padan
    except Exception as e:
        log.warning("voshots: padan / kapsyen tak dapat dimuat (%s), guna index.json", e)
        return None
    me = str(sub or "").strip().lower()
    own = lambda t: bool(me) and (re.sub(r"^raw\s+", "", t.lower()) in me or me in t.lower())
    hard = bool(re.match(r"^0[16]\.", str(folder or "")))
    K, D = padan.kod_map(), kapsyen.load_desc()
    U = padan._used() if not hard else {}
    ini, bank, keys = [], [], set()
    for kod, c in K.items():
        v = D.get(c["kunci"])
        if not v or kapsyen.awas(c, v):
            continue
        src = str(c.get("raw") or (c.get("asal") or {}).get("rel") or "")
        if own(c["tempat"]):
            ini.append("%s | INI | %s | %s | %s | %.1f" % (kod, c["tempat"], v.get("kat"), v.get("desc"), c["len"]))
            keys.add(kod)
        elif not hard and not padan.NO_BANK.match(src) and v.get("kat") not in ("produk", "animasi") and not c["tempat"].upper().startswith("AI "):
            n = len({p for s_ in padan._sigs(c) for p in U.get(s_, ())})
            bank.append((n, -int(v.get("cantik") or 0), "%s | BANK | %s | %s | %s | %.1f | used %d" % (kod, c["tempat"], v.get("kat"), v.get("desc"), c["len"], n), kod))
    bank.sort(key=lambda r: r[:2])
    rows = ini[:220] + [r[2] for r in bank[:260]]
    keys |= {r[3] for r in bank[:260]}
    return rows, keys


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
    got_rows = _bank_rows(doc.get("folder"), doc.get("sub"))
    rows, keys = got_rows if got_rows is not None else _lib()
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
