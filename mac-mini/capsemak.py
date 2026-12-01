"""Semak Caption (1 Dis 2026, Mira lulus lakaran https://claude.ai/artifact/8vgWDWNhECYHbS3GfrK7yw: "1. Bina 2. Aku Tekan").

Kerja ed_foot mode "capsemak" {vid, key} (dihantar oleh butang ✦ dalam tab Caption app Editor; TIADA semakan automatik):
  Claude Sonnet effort low baca transkrip video (page data.json "words") SEKALI dan tanda perkataan yang mesin salah dengar.
  Diukur 1 Dis: 325 perkataan = ~2.2k token masuk + 0.2k hingga 0.6k keluar (lencana Rendah). ~1.2k tetap + ~3 token setiap perkataan.
Hasil: doc Studio capsug/<key> {sug: [{i, f, t, c}], off: {<i>: ms}, at, by, usage: {in, out}, n, runs}
  i = indeks perkataan dalam transkrip asal, f = teks asal, t = cadangan, c = "y" yakin / "m" mungkin.
  <key> = capKey() editor (sama dengan capfix), jadi semua video yang kongsi transkrip nampak cadangan yang sama. off = cadangan yang Mira ✕.
Status + peratus: doc edcap/<vid> {status: proses | sedia | error, pct, step, key, n, usage, msg, at}.
Tiada perkataan diubah di sini: Mira dengar, kemudian tekan ✓ / ✕ dalam editor.
Claude dipanggil melalui pembalut worker (bin/claude, token 1 tahun) + --strict-mcp-config, supaya connector claude.ai tak dimuat (tanpa tu +34k token)."""
import json, os, re, subprocess, tempfile, threading, time

MAXW = 4000        # transkrip lebih panjang dari ni ditolak (anggaran > 13k token)
MAXSUG = 60
_BUSY = set()
_LOCK = threading.Lock()

PROMPT = """Transkrip di bawah dibuat mesin (Whisper) dari video TikTok @miracikcit. Bahasa: Melayu harian campur English. Ada perkataan yang mesin salah dengar.
Tugas: cari perkataan yang salah dengar dan beri perkataan yang paling mungkin dia sebut, ikut konteks ayat%s.
Peraturan:
- Hanya salah dengar yang jelas (ayat jadi tak masuk akal). Kalau ayat masih masuk akal, biarkan.
- Jangan baiki tatabahasa, gaya bercakap, slang, perkataan berulang atau tanda baca.
- Satu entri = SATU perkataan. "from" = perkataan salah tu, disalin tepat dari ayat. "to" = penggantinya (1 atau 2 perkataan). Dua perkataan berturut salah = dua entri.
- "c": "y" kalau yakin, "m" kalau mungkin.
%sAYAT:
%s
Balas: {"fix":[{"s":3,"from":"...","to":"...","c":"y"}]} (senarai kosong kalau tiada)"""


def _norm(t):
    return re.sub(r"^[^\w]+|[^\w]+$", "", str(t or "").lower(), flags=re.U)


def sents(words):
    """Ayat = senarai indeks perkataan; pecah di noktah / soal / seru, atau selepas 28 perkataan."""
    out, cur = [], []
    for i, w in enumerate(words):
        cur.append(i)
        if re.search(r"[.?!]$", str(w.get("t") or "")) or len(cur) >= 28:
            out.append(cur)
            cur = []
    if cur:
        out.append(cur)
    return out


def build_prompt(words, name="", hint=""):
    S = sents(words)
    lines = "\n".join("%d %s" % (n + 1, " ".join(str(words[i].get("t") or "") for i in s)) for n, s in enumerate(S))
    head = ("PRODUK: %s\n" % name if name else "") + ("PERKATAAN PRODUK: %s\n" % hint if hint else "")
    return PROMPT % (" dan produk" if name else "", head, lines), S


def map_fixes(fixes, S, words, skip=()):
    """Jawapan Claude -> [{i, f, t, c}] ikut indeks perkataan. Entri yang tak dapat dipadankan dengan tepat dibuang."""
    out, used = [], set(skip)
    for f in fixes if isinstance(fixes, list) else []:
        try:
            s = S[int(f.get("s")) - 1]
        except Exception:
            continue
        a = [x for x in str(f.get("from") or "").split() if _norm(x)]
        b = [x.strip("\"'“”") for x in str(f.get("to") or "").split() if _norm(x)]
        if not a or not b:
            continue
        an = [_norm(x) for x in a]
        pos = next((k for k in range(len(s) - len(an) + 1)
                    if all(_norm(words[s[k + j]].get("t")) == an[j] for j in range(len(an))) and not any(s[k + j] in used for j in range(len(an)))), None)
        if pos is None:
            continue
        idx = s[pos:pos + len(an)]
        while an and b and an[0] == _norm(b[0]):          # buang perkataan sama di depan / belakang ("ada nak kecil" -> "ada anak kecil" = nak -> anak)
            an, b, idx = an[1:], b[1:], idx[1:]
        while an and b and an[-1] == _norm(b[-1]):
            an, b, idx = an[:-1], b[:-1], idx[:-1]
        if not an or not b:
            continue
        pairs = [(idx[0], " ".join(b))] if len(an) == 1 else list(zip(idx, b)) if len(an) == len(b) else []
        c = "y" if str(f.get("c") or "").lower().startswith("y") else "m"
        for i, t in pairs:
            t = re.sub(r"[.,?!]+$", "", t).strip()
            if not t or len(t) > 32 or len(t.split()) > 3 or _norm(t) == _norm(words[i].get("t")) or i in used:
                continue
            used.add(i)
            out.append({"i": i, "f": str(words[i].get("t") or ""), "t": t, "c": c})
    out.sort(key=lambda x: x["i"])
    return out[:MAXSUG]


def _product(sheet, doc):
    """(nama, petunjuk perkataan produk). Nama = folder footage projek; nota produk dicuba dengan dua id yang biasa (0 token, paling banyak 2 panggilan)."""
    name, hint = "", ""
    try:
        import edfoot
        src = edfoot._src_root(doc)
        name = os.path.basename(src) if src else ""
    except Exception:
        pass
    if not name:
        return "", ""
    slug = re.sub(r"[^a-z0-9]+", "-", name.lower()).strip("-")
    for pid in (slug.split("-")[0] + "-" + slug, slug):
        try:
            prod = sheet.call("dget", path="products/" + pid).get("doc")
            if prod:
                import sbhs
                hint = sbhs._tx_prompt(prod, cap=40)
                name = str(prod.get("name") or name)
                break
        except Exception:
            pass
    return name, hint


def ask(W, cfg, prompt, timeout=240):
    """Satu panggilan Claude tanpa alat. Pulang (objek JSON, {"in", "out"}). Ralat sebelum Claude jawab = tiada token dipakai."""
    cli = W.find_tool("claude", [cfg.get("claude_cli")])
    if not cli:
        raise RuntimeError("Claude Code tak dijumpai dalam Mac mini.")
    cmd = [cli, "-p", prompt, "--model", cfg.get("sb_model", "claude-sonnet-5-5"), "--effort", "low", "--tools", "", "--system-prompt", W.AI_SYSTEM,
           "--no-session-persistence", "--output-format", "json", "--setting-sources", "", "--strict-mcp-config"]
    with tempfile.TemporaryDirectory(prefix="miracikcit-capsemak-") as tmp:
        r = subprocess.run(cmd, capture_output=True, text=True, timeout=timeout, cwd=tmp)
    try:
        d = json.loads(r.stdout)
    except Exception:
        raise W.claude_err((r.stderr or r.stdout or "")[-300:])
    txt = str(d.get("result") or "")
    if d.get("is_error") or "not logged in" in txt.lower():
        raise W.claude_err(txt)
    u = d.get("usage") or {}
    usage = {"in": int(u.get("input_tokens", 0) + u.get("cache_read_input_tokens", 0) + u.get("cache_creation_input_tokens", 0)), "out": int(u.get("output_tokens", 0))}
    m = re.search(r"\{.*\}", txt, re.S)
    try:
        return json.loads(m.group(0)), usage
    except Exception:
        e = RuntimeError("Jawapan Claude tak boleh dibaca")
        e.usage = usage
        raise e


def start(inp, sheet, cfg, W, vid, doc, put):
    key = str(inp.get("key") or "")
    st = lambda **kw: put(sheet, vid, _doc="edcap/" + vid, mode="capsemak", key=key, **kw)
    if not re.fullmatch(r"w[a-z0-9]{1,12}n\d{1,6}", key):
        st(status="error", msg="Kunci transkrip tak sah. Muat semula editor")
        return {"vid": vid, "mode": "capsemak"}
    with _LOCK:
        if key in _BUSY:
            return {"vid": vid, "mode": "capsemak", "busy": 1}
        _BUSY.add(key)
    st(status="proses", pct=10, step="Mac mini terima")
    threading.Thread(target=_run, args=(sheet, cfg, W, vid, doc, key, st), daemon=True).start()
    return {"vid": vid, "mode": "capsemak"}


def _run(sheet, cfg, W, vid, doc, key, st):
    usage = None
    try:
        words = json.load(open(os.path.join(doc["dir"], "data.json"))).get("words") or []
        if not words or int(key.rsplit("n", 1)[1]) != len(words):
            raise RuntimeError("Transkrip dalam Mac mini tak sepadan dengan editor. Muat semula editor")
        if len(words) > MAXW:
            raise RuntimeError("Transkrip terlalu panjang untuk disemak sekali (%d perkataan)" % len(words))
        st(status="proses", pct=22, step="Baca transkrip")
        fixed = {}
        try:   # pembetulan yang Mira dah buat (dikongsi): Claude baca teks terkini, dan perkataan tu tak dicadang lagi
            F = (sheet.call("dget", path="capfix/" + key).get("doc") or {}).get("fixes") or {}
            fixed = {int(k): str(v.get("t")) for k, v in F.items() if isinstance(v, dict) and v.get("t") and str(k).isdigit() and int(k) < len(words)}
        except Exception:
            pass
        now = [dict(w, t=fixed.get(i, w.get("t"))) for i, w in enumerate(words)]
        name, hint = _product(sheet, doc)
        prompt, S = build_prompt(now, name, hint)
        st(status="proses", pct=40, step="Claude membaca")
        j, usage = ask(W, cfg, prompt)
        st(status="proses", pct=88, step="Simpan cadangan", usage=usage)
        sug = map_fixes(j.get("fix"), S, now, skip=fixed.keys())
        for x in sug:
            x["f"] = str(words[x["i"]].get("t") or "")
        old = {}
        try:
            old = sheet.call("dget", path="capsug/" + key).get("doc") or {}
        except Exception:
            pass
        at = int(time.time() * 1000)
        sheet.call("dset", path="capsug/" + key, data={"sug": sug, "off": old.get("off") or {}, "at": at, "by": vid, "usage": usage, "n": len(words), "runs": int(old.get("runs") or 0) + 1})
        st(status="sedia", pct=100, n=len(sug), usage=usage)
        W.log.info("capsemak %s: %d cadangan, %s token masuk + %s keluar", vid, len(sug), usage["in"], usage["out"])
    except Exception as e:
        usage = usage or getattr(e, "usage", None)
        W.log.warning("capsemak gagal (%s): %s", vid, e)
        try:
            st(status="error", msg=str(e)[:300], **({"usage": usage} if usage else {}))
        except Exception:
            pass
    finally:
        with _LOCK:
            _BUSY.discard(key)
