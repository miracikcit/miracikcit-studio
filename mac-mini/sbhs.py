#!/usr/bin/env python3
"""sbhs.py (29 Nov 2026, Fasa 4): storyboard Hard Sell ikut templat, dibuat Mac mini TANPA sesi Terminal, dilulus dalam app Editor.
Salinan hidup: ~/MiracikcitTranscribe/sbhs.py. worker.py panggil job_<jenis>(inp, sheet, cfg, W) untuk sb_hs / sb_hook / sb_redo / sb_ok.

sb_hs {key, stage, name, item?, product?}   (badge Sonnet L, ~25k token)
  1. Video dalam folder kad (01. HARD SELL/<kad>) ditranskrip satu-satu dengan MLX whisper (0 token, cache <kad>/sb/tx/).
  (30 Nov skrip v2: take dipadan ikut ISI percakapan, _classify2; HS1-3 take sendiri; HS4 faceless = VO dalam tab VO.)
  2. Take dipadan ikut label shot list (skrip products/<id>.skrip + items.shotDone): V4 Cerita, V1 hook A, V2 hook B, V3 take Hard Sell,
     C1-C7 close-up, C8 faceless. Susunan masa rakaman + teks skrip, bukan teka.
  3. Take V3 / C8 dipecah jadi ayat (potong hanya dalam jeda >= 0.12 s, 60 ms udara sebelum, 100 ms selepas), ditanda filler / ulang
     (simpan take terakhir) / harga (TIADA nombor harga) / loop (hook A disebut semula di hujung V3).
  4. brollpick.py pada SEMUA close-up (0 token) + contact sheet.
  5. SATU panggilan Claude Sonnet effort low (tool Read untuk sheet B-roll sahaja): pilih ayat, 3 hook setiap video, kata kunci kuning,
     B-roll ikut ayat, kad listing, komen pembeli, baris tajuk ke-2. Gagal = pelan asas tanpa Claude.
  6. <kad>/sb/plan.json + <kad>/sb/sb.json (parts HS1..HS4: Mod Hard Sell, tiada end card, loop) + sprite gambar babak ke Drive
     + doc Studio sb/<id tracker> (id = editor/ed-f-..., sama dengan tracker EDIT NOW).
sb_hook {id, k}        Claude Sonnet low (Rendah): 3 hook baru untuk satu video.
sb_redo {id, k, note}  Claude Sonnet low (Sederhana): susun semula satu video ikut nota Mira.
sb_ok   {id, ks, hooks}  0 token: setiap video -> approval.json -> sb_to_project.py -> make_page.py -> edpwa.py -> render draf 720x1280.
Pilihan hook Mira dalam app (0 token) juga disimpan dalam doc sbsel/<id> {k: index hook}.
Video Cerita (Cerita 1 / 2 / 3) TIDAK dibuat di sini: kekal sesi EDIT NOW (Mod Cerita perlukan effect berat)."""
import json
import os
import re
import shutil
import subprocess
import sys
import tempfile
import threading
import time

HOME = os.path.dirname(os.path.abspath(__file__))
TPL = os.path.expanduser("~/.claude/assets")
VENV_EDIT = os.path.expanduser("~/.claude/venv-edit/bin/python")
SKIP_DIRS = {"raw asal", "editor", "sb", "page", "draft", "render", "build", "gambar", "vo", "br", "listing", "photos"}
VEXT = (".mov", ".mp4", ".m4v")
FILLER = {"emm", "em", "erm", "eh", "ah", "aa", "aaa", "aah", "hmm", "hm", "um", "uh", "haa", "ha", "uhm", "mm", "mmm"}
STOP = set("ni tu yang dan ini itu dia kau aku saya mira kita korang kat dekat dah ada je la lah pun nak ke kan tak ya so macam pakai guna "
           "dengan untuk dalam sebab sebabnya lagi satu boleh memang betul tau weh ok okay the and".split())
PRICE = re.compile(r"\brm\s*\d|\brm\b|\bringgit\b|harga\s+asal|\bdiskaun\b|separuh\s+harga|\d+\s*%|\bpercent\b|\brp\s*\d|\bsen\b|\bdua\s+puluh\s+ringgit", re.I)
MICTEST = re.compile(r"\btest(ing|a)?\b.*\b(1|satu|one)\b", re.I)
KW_RE = re.compile(r"\b(promo|murah|jimat|combo|stok|terhad|terjual|repeat|senang|mudah|cepat|kering|tahan|tebal|lembut|wangi|besar|kecil|muat|percuma|free|"
                   r"original|ori|kualiti|elok|best|selesa|ringan|kuat|\d+)\b", re.I)
HS_KINDS = ("hs", "faceless")
BUSY = {}          # id sb -> thread yang sedang jalan (elak dua kerja serentak pada set yang sama)
LOCK = threading.Lock()
OKQ = {}           # id sb -> Lock: kerja Lulus satu set berjalan satu-satu (Lulus video ni + Lulus semua tak bertindih)
DOCLOCK = threading.RLock()   # baca-ubah-tulis doc sb/<id> satu thread pada satu masa (bina draf + Tukar hook serentak)
PLOCK = threading.RLock()     # plan.json + sb.json satu thread pada satu masa


# ---------------------------------------------------------------- utiliti
def _now():
    return int(time.time() * 1000)


def _toks(t):
    return [x for x in re.findall(r"[a-z0-9]+", str(t or "").lower()) if len(x) >= 3 and x not in STOP]


def _cov(text, ref):
    """Berapa banyak perkataan penting dalam ref yang ada dalam text (0..1)."""
    R, T = set(_toks(ref)), set(_toks(text))
    return len(R & T) / max(1, len(R)) if R else 0.0


def _fz(text, ref):
    """Persamaan ejaan teks penuh (tahan salah dengar Whisper: mod / mop, korang / kau orang). 0..1, ikut panjang ref."""
    import difflib
    a, b = " ".join(re.findall(r"[a-z0-9]+", str(text or "").lower())), " ".join(re.findall(r"[a-z0-9]+", str(ref or "").lower()))
    if not a or not b:
        return 0.0
    m = difflib.SequenceMatcher(None, a, b, autojunk=False)
    return sum(x.size for x in m.get_matching_blocks()) / max(len(b), min(len(a), 2 * len(b)))


def _jac(a, b):
    A, B = set(_toks(a)), set(_toks(b))
    return len(A & B) / max(1, len(A | B)) if A and B else 0.0


def _slug(s):
    return re.sub(r"[^a-z0-9]+", "-", str(s or "").lower()).strip("-")[:40] or "v"


def _sbid(key):
    return "ed-f-" + re.sub(r"[^a-z0-9]+", "", str(key).lower())[:40]


def _ff(W):
    return W.find_tool("ffmpeg") or "ffmpeg", W.find_tool("ffprobe") or "ffprobe"


def _probe(W, path):
    _, fp = _ff(W)
    r = subprocess.run([fp, "-v", "error", "-show_entries", "format=duration:format_tags=creation_time,com.apple.quicktime.creationdate:stream=index,codec_type,codec_name",
                        "-of", "json", path], capture_output=True, text=True, timeout=60)
    try:
        j = json.loads(r.stdout or "{}")
    except Exception:
        j = {}
    fmt = j.get("format") or {}
    tags = fmt.get("tags") or {}
    ct = tags.get("com.apple.quicktime.creationdate") or tags.get("creation_time") or ""
    try:
        import datetime
        t0 = datetime.datetime.fromisoformat(ct.replace("Z", "+00:00")).timestamp() if ct else os.path.getmtime(path)
    except Exception:
        t0 = os.path.getmtime(path)
    aud = [s for s in (j.get("streams") or []) if s.get("codec_type") == "audio"]
    good = [s for s in aud if "apac" not in str(s.get("codec_name") or "")] or aud   # audio spatial iPhone (apac) tak boleh dibaca ffmpeg
    return {"dur": float(fmt.get("duration") or 0), "t0": t0, "a": (good[0]["index"] if good else None)}


# Gaya Mira Fasa 1 (11 Dis 2026, Mira): draf pertama auto ikut set lalai, bukan font lama "mont".
# Kad gaya (11 Dis, Fasa 5 C): jenis video ikut folder (01 = hs, 06 = ai, projek "POV ..." = pov, lain = cr) -> kad lalai
# settings/main.gcDef[jenis] (gcard/<id>, status 'aktif' sahaja) -> kad.s ('' / '*' = set bintang) -> set bintang gsStar
# -> settings/main.gsFold (lama) sebagai sandaran terakhir. SAMA dengan ED_GSDEF dalam enjin Editor (ed-boot.js) dan gcard.py lalai.
# Gaya caption, kata kunci dan palet sahaja (gsFromDoc / GSETS, src/editor.js); tajuk templat set masuk bila video dibuka dalam Editor (p44). Apa-apa gagal = gaya lama.
GS_BUILT = {"halus": "bigkey", "pastel": "bigkey", "butter": "bigkey", "sign": "bigkey"}


GS_HLK = {"block": "hl", "line": "underline", "big": "bigkey", "colour": "biasa", "color": "biasa"}   # sama p111 enjin Editor
GS_TRN = {"cut": "cut", "fade": "dip", "slide": "whip", "zoom": "zoomin"}
GS_PALT = {}   # warna teks palet gs-<set> (lain = putih)


def gs_style(sid, doc=None):
    """Gaya video + medan skrin Set (hlk, mo.tr, col.k salinan bina dalam). None = tak dikenali."""
    st = gs_style0(sid, doc)
    o = doc or {}
    if st is None or not o:
        return st
    if GS_HLK.get(o.get("hlk")):
        st["capStyle"] = GS_HLK[o["hlk"]]
    tr = GS_TRN.get((o.get("mo") or {}).get("tr") or "")
    if tr:
        st["trans"] = tr
    col = o.get("col") or {}
    if o.get("base") in GS_BUILT and o.get("ck") and re.fullmatch(r"#[0-9a-fA-F]{6}", str(col.get("k") or "")):
        st["pal"], st["palDef"] = "gsx", [GS_PALT.get(o["base"], "#ffffff"), col["k"]]
    return st


def gs_style0(sid, doc=None):
    if sid in GS_BUILT:
        return {"pal": "gs-" + sid, "font": "gs-" + sid, "capStyle": GS_BUILT[sid]}
    o = doc or {}
    b = o.get("b") or {}
    if not b.get("f") or o.get("status") == "semak" or o.get("off"):
        return None
    if o.get("base") in GS_BUILT:   # salinan set bina dalam: gaya asal + font caption kalau Mira tukar
        st = gs_style(o["base"])
        cap = o.get("cap") or {}
        if o.get("capx") and cap.get("f"):
            st["capFont"] = {"f": str(cap["f"]), "w": int(cap.get("w") or 400), "z": float(cap.get("z") or 1)}
        return st
    a = o.get("a") or b
    cap = o.get("cap") or {"f": a.get("f"), "w": a.get("w")}
    key = o.get("key") or b
    col = o.get("col") or {}
    it = lambda q: "italic" if q.get("i") else "normal"
    return {"pal": "gsx", "font": "gsx", "capStyle": o.get("capStyle") or "bigkey",
            "fontDef": [a.get("f"), int(a.get("w") or 400), it(a), key.get("f"), int(key.get("w") or 400), it(key), cap.get("f"), int(cap.get("w") or 400), 1, 1, float(cap.get("z") or 1)],
            "palDef": [col.get("t") or "#ffffff", col.get("k") or "#ffd447"]}


# Caption pilihan Mira (13 Dis 2026): 7 font x 6 gaya sahaja, bergilir ikut video. Sama dengan suis caption dalam fonts/index.json + OPTS.capStyle enjin.
CAP_F = [("Poppins", 500, 1), ("Mira Berus", 400, 1.5), ("Outfit", 600, 1), ("Mira Pen", 400, 1.5), ("Plus Jakarta Sans", 800, 1), ("Mira Berus Rapat", 400, 1.5), ("Inter", 700, 1)]
CAP_S = ["biasa", "bigkey", "karaoke", "underline", "hl", "bigbold"]


def cap_pick(st, ci, folder, n):
    """Draf auto tanpa Set Gaya: font + gaya caption daripada pilihan Mira, video sebelah-menyebelah berbeza. Set yang Mira pilih tak diusik."""
    if st.get("capStyle"):
        return st, ci
    i = sum(map(ord, os.path.basename(str(folder or "").rstrip("/")))) + n
    f = CAP_F[i % len(CAP_F)]
    st = dict(st, sus=1, capStyle=CAP_S[i % len(CAP_S)], capFont={"f": f[0], "w": f[1], "z": f[2]}, capPin=1)
    return st, (dict(ci, capSize=1) if st["capStyle"] == "bigbold" else ci)   # Big bold dah 2.1x


def sus_kw(words, clips=None, offs=None):
    """Template highlight SUSUNAN (Mira 13 Dis 2026): kata kunci selang satu jadi frasa sampai 3 perkataan (template berselang-seli, style.sus);
    yang lain kekal highlight dalam caption (hlx.cap). Pulang (words, hlx). Masa sebenar video = ikut klip kalau ada."""
    def vt(w):
        if clips is None:
            return w["s"]
        for c in clips:
            o = offs.get(c["file"])
            if o is not None and o + c["in"] <= w["s"] < o + c["out"]:
                return c["t"] + w["s"] - o - c["in"]
        return None
    ks = sorted((vt(w), i) for i, w in enumerate(words) if w.get("hl") and vt(w) is not None)
    hlx, last, big = {}, -9.0, True
    taken = {i for _, i in ks}
    for t, i in ks:
        if not big or t - last < 3.0 or t < 2.0:
            hlx[str(i)] = {"cap": 1}
            big = True
            continue
        j = i
        while j > 0 and i - j < 2 and j - 1 not in taken:
            a, b = words[j - 1], words[j]
            ta = vt(a)
            if ta is None or b["s"] - a["e"] > 0.3 or not -0.05 <= vt(b) - ta < 1.5 or re.search(r"[.?!,]$", a["t"]):
                break
            j -= 1
            words[j]["hl"] = 1
        last, big = t, False
    return words, hlx


def gs_default(ctx, folder):
    try:
        st = ctx.sheet.call("dget", path="settings/main").get("doc") or {}
        m = re.search(r"CLAUDE EDITS/(\d\d)\.[^/]*(?:/([^/]+))?", str(folder or ""))
        typ = ("hs" if m.group(1) == "01" else "ai" if m.group(1) == "06" else "pov" if (m.group(2) or "").startswith("POV ") else "cr") if m else ""
        cid = str((st.get("gcDef") or {}).get(typ) or "") if typ else ""
        card = (ctx.sheet.call("dget", path="gcard/" + cid).get("doc") or {}) if re.fullmatch(r"[A-Za-z0-9_-]{2,90}", cid) else {}
        cs = str(card.get("s") or "").strip() if card.get("status") == "aktif" else ""
        sid = (cs if cs not in ("", "*") else "") or st.get("gsStar") or ((st.get("gsFold") or {}).get(m.group(1)) if m else "") or ""
        if not sid:
            return {"font": "pop"}
        doc = ctx.sheet.call("dget", path="gsets/" + sid[2:]).get("doc") if sid.startswith("u-") else None
        got = gs_style(sid, doc)
        star = str(st.get("gsStar") or "")
        if got is None and star and star != sid:   # set kad dah dipadam = guna set bintang (Codex 11 Dis)
            got = gs_style(star, ctx.sheet.call("dget", path="gsets/" + star[2:]).get("doc") if star.startswith("u-") else None)
        return got or {"font": "pop"}
    except Exception:
        return {"font": "pop"}


class Ctx:
    def __init__(self, sheet, W, sid):
        self.sheet, self.W, self.sid = sheet, W, sid

    def get(self):
        return self.sheet.call("dget", path="sb/" + self.sid).get("doc") or {}

    def put(self, d):
        d["updated"] = _now()
        s = json.dumps(d, ensure_ascii=False)
        if len(s) > 47000:   # had satu sel Sheet: buang babak yang panjang dulu
            for v in d.get("vids") or []:
                for sc in v.get("sc") or []:
                    if len(sc) > 1:
                        sc[1] = str(sc[1])[:70]
        self.sheet.call("dset", path="sb/" + self.sid, data=d)

    def merge(self, **kw):
        with DOCLOCK:
            d = self.get()
            d.update(kw)
            self.put(d)
            return d

    def vid(self, k, **kw):
        with DOCLOCK:
            d = self.get()
            for v in d.get("vids") or []:
                if v.get("k") == k:
                    v.update(kw)
            self.put(d)
            return d


# ---------------------------------------------------------------- 1. transkrip
# 1 Dis 2026 (Mira lulus "kamus transkripsi"): petunjuk ejaan dari nota / skrip produk. Diuji pada rakaman Joybos (143 s): "mop" betul 12 -> 19 daripada 21 ("mob / mok / mod"
# hilang), "balgi" -> "baldi", "perak / pera" -> "perah". Ia TAK membetulkan salah dengar umum (cth "besi" didengar "bersih"): 2 daripada 12 pembetulan tangan Mira, sama
# dengan tanpa petunjuk. mlx_whisper hanya guna initial_prompt pada tetingkap 30 s PERTAMA (condition_on_previous_text=False), jadi audio dipotong di tempat senyap
# setiap 20-28 s dan setiap keping ditranskrip dengan petunjuk yang sama. Apa-apa gagal = cara lama (satu laluan, tanpa petunjuk).
TXSTOP = STOP | set("atau pada dari di ke oleh juga lebih bila kalau sudah telah akan sedang masih hanya sahaja saja semua setiap tanpa tiada bukan jadi buat".split())


def _tx_prompt(prod, cap=70):
    """Jenama + nama produk, kemudian perkataan khas produk ikut kekerapan (nota: Idea, Hook, Point, USP, Spesifikasi; skrip + kamus kalau ada)."""
    if not isinstance(prod, dict):
        return ""
    texts = [str(prod.get(k) or "") for k in ("brand", "name", "subtitle", "jenis")]

    def walk(o):
        if isinstance(o, str):
            texts.append(o)
        elif isinstance(o, list):
            for x in o:
                walk(x)
        elif isinstance(o, dict):
            for k, v in o.items():
                if k in ("items", "groups", "title", "text", "lines", "hook", "say", "scripts", "sections", "t", "m", "kamus"):
                    walk(v)

    walk(prod.get("sections") or [])
    sk = prod.get("skrip") or {}
    walk(sk.get("scripts") or [])
    walk(sk.get("kamus") or [])
    cnt, first = {}, {}
    for i, w in enumerate(re.findall(r"[A-Za-z][A-Za-z\-']{2,}", " ".join(texts))):
        k = w.lower()
        if k in TXSTOP:
            continue
        cnt[k] = cnt.get(k, 0) + 1
        first.setdefault(k, (i, w))
    if len(cnt) < 5:
        return ""
    brand = str(prod.get("brand") or "").lower()
    words = [first[k][1] if k in brand else k for k in sorted(cnt, key=lambda k: (-cnt[k], first[k][0]))][:cap]
    return (str(prod.get("name") or "").strip() + ". " + ", ".join(words) + ".").strip(". ") + "."


def _tx_chunks(wav, lo=20.0, hi=28.0):
    """(audio float32, kadar sampel, [(mula, tamat)]): potong di bingkai 50 ms paling senyap antara saat ke-20 dan ke-28 setiap keping."""
    import wave
    import numpy as np
    w = wave.open(wav)
    sr = w.getframerate()
    a = np.frombuffer(w.readframes(w.getnframes()), dtype=np.int16).astype(np.float32) / 32768.0
    w.close()
    fr = int(sr * 0.05)
    n = len(a) // fr
    rms = np.sqrt(np.mean(a[:n * fr].reshape(n, fr) ** 2, axis=1) + 1e-12) if n else np.zeros(0)
    out, s0, total = [], 0.0, len(a) / sr
    while total - s0 > 30.0:   # keping akhir sampai 30 s (satu tetingkap). Baki 30-36 s dibahagi dua sama, supaya tiada ekor pendek (ekor 1.3 s buat whisper reka "Selamat menikmati.")
        rem = total - s0
        w0, w1 = (rem / 2 - 3, rem / 2 + 3) if rem < 36.0 else (lo, hi)
        i0, i1 = int((s0 + w0) / 0.05), int((s0 + w1) / 0.05)
        c = (i0 + int(np.argmin(rms[i0:i1])) + 0.5) * 0.05
        out.append((s0, c))
        s0 = c
    out.append((s0, total))
    return a, sr, out


TXHALLU = re.compile(r"^(selamat menikmati|sampai jumpa( lagi)?|terima kasih( (kerana|sudah|telah|kerana sudi))? ?(menonton|menyaksikan)?|jangan lupa (like|subscribe|follow).*|sekian)[.! ]*$", re.I)


def _tx(W, cfg, path, info, cache, prompt=""):
    """Perkataan dengan masa (MLX whisper, percuma). Cache ikut saiz + masa fail. prompt = petunjuk ejaan produk (_tx_prompt)."""
    os.makedirs(cache, exist_ok=True)
    st = os.stat(path)
    key = "%d-%d" % (st.st_size, int(st.st_mtime))
    cf = os.path.join(cache, os.path.basename(path) + ".json")
    try:
        c = json.load(open(cf))
        if c.get("key") == key:
            return c["words"]
    except Exception:
        pass
    words = []
    if info.get("a") is not None:
        if W.backend(cfg) != "mlx":
            raise RuntimeError("Transkrip perlukan MLX whisper dalam Mac mini")
        import mlx_whisper
        ff, _ = _ff(W)
        tmp = tempfile.mkdtemp(prefix="sbhs-")
        try:
            wav = os.path.join(tmp, "a.wav")
            r = subprocess.run([ff, "-v", "error", "-y", "-i", path, "-map", "0:%d" % info["a"], "-vn", "-ac", "1", "-ar", "16000", wav],
                               capture_output=True, timeout=600)
            if r.returncode == 0 and os.path.exists(wav):
                def take(res, off=0.0):
                    for sg in res.get("segments", []):
                        if W.HALLU.match((sg.get("text") or "").strip()) or TXHALLU.match((sg.get("text") or "").strip()):
                            continue
                        for x in sg.get("words", []) or []:
                            t = (x.get("word") or "").strip()
                            if t:
                                words.append({"t": t, "s": round(float(x["start"]) + off, 3), "e": round(float(x["end"]) + off, 3), "p": round(float(x.get("probability") or 1), 2)})

                done = False
                if prompt:
                    try:
                        a, sr, cs = _tx_chunks(wav)
                        with W.TLOCK:
                            for c0, c1 in cs:
                                seg = a[int(c0 * sr):int(c1 * sr)]
                                if len(seg) < sr * 0.3:
                                    continue
                                take(mlx_whisper.transcribe(seg, path_or_hf_repo=cfg["mlx_model"], language="ms", task="transcribe", initial_prompt=prompt,
                                                            condition_on_previous_text=False, word_timestamps=True, verbose=None), c0)
                        done = True
                    except Exception as e:
                        W.log.warning("transkrip dengan petunjuk gagal (%s), guna cara lama: %s", os.path.basename(path), e)
                        del words[:]
                if not done:
                    with W.TLOCK:
                        res = mlx_whisper.transcribe(wav, path_or_hf_repo=cfg["mlx_model"], language="ms", task="transcribe",
                                                     condition_on_previous_text=False, word_timestamps=True, verbose=None)
                    take(res)
        finally:
            shutil.rmtree(tmp, ignore_errors=True)
    json.dump({"key": key, "words": words}, open(cf, "w"), ensure_ascii=False)
    return words


def _videos(folder):
    out = []
    for f in sorted(os.listdir(folder)):
        p = os.path.join(folder, f)
        if f.startswith(".") or not f.lower().endswith(VEXT) or not os.path.isfile(p):
            continue
        stem, ext = os.path.splitext(f)
        if stem.endswith(" 2") and os.path.exists(os.path.join(folder, stem[:-2] + ext)):   # salinan kembar AirDrop
            continue
        out.append(f)
    if not out:   # footage dalam subfolder satu tingkat (cth VIDEO/)
        for d in sorted(os.listdir(folder)):
            dp = os.path.join(folder, d)
            if os.path.isdir(dp) and d.lower() not in SKIP_DIRS and not d.startswith("."):
                out += [os.path.join(d, f) for f in sorted(os.listdir(dp)) if f.lower().endswith(VEXT) and not f.startswith(".")]
    return out


# ---------------------------------------------------------------- 2. padan take
def _speech(words, dur):
    return sum(max(0.0, w["e"] - w["s"]) for w in words) / max(1.0, dur)


def _noise(words):
    """1 Dis 2026 (Mira: "klip yang aku tak bercakap tu B-roll"): transkrip klip senyap selalunya bunyi berulang yang direka MLX
    ("Ii! Ii! Ii!", "thea thea thea"). Bukan percakapan = sedikit perkataan berbeza, atau satu perkataan menguasai."""
    tk = [re.sub(r"[^a-z0-9]", "", str(w.get("t") or "").lower()) for w in words]
    tk = [t for t in tk if t]
    if len(tk) >= 60:   # 9 Dis: take panjang (15 min) ada rekaan MLX berulang ("and and and" x200) di bahagian senyap: buang larian >= 5 dulu
        out, k = [], 0
        while k < len(tk):
            e = k
            while e < len(tk) and tk[e] == tk[k]:
                e += 1
            out += tk[k:e] if e - k < 5 else []
            k = e
        if len(out) < len(tk) * 0.5:
            return True   # kebanyakannya rekaan berulang = bukan percakapan
        tk = out
    if len(tk) < 2:
        return True
    top = max(tk.count(t) for t in set(tk))
    uniq = len(set(tk)) >= 80 if len(tk) >= 300 else len(set(tk)) / len(tk) >= 0.3   # take panjang: nisbah perkataan berbeza memang jatuh
    return len(tk) >= 6 and (not uniq or top / len(tk) > 0.45)


def _kind(t):
    """talk = take bercakap; C = B-roll (senyap / bunyi sahaja / cakap jarang); R = ditolak (cakap sebenar kurang 3 s: Mira lupa buang)."""
    w = t["words"]
    if _noise(w):
        return "C"
    secs = sum(max(0.0, x["e"] - x["s"]) for x in w)
    if secs < 3.0:
        return "R"
    if len(w) >= 4 and _speech(w, t["dur"]) >= 0.18 and not MICTEST.search(t["text"]):
        return "talk"
    return "C"


def sheet_ovr(ctx):
    return (ctx.sheet.call("dget", path="sbsel/" + ctx.sid).get("doc") or {}).get("lab") or {}


NOSKRIP = {"noskrip": 1, "scripts": [
    {"label": "Cerita 1", "kind": "cerita", "acc": "miracikcit", "gaya": "soft", "title": "Cerita 1"},
    {"label": "Cerita 2", "kind": "cerita", "acc": "miracikcit", "gaya": "soft", "title": "Cerita 2"},
    {"label": "HS1", "kind": "hs", "acc": "miracikcit", "gaya": "hard", "ttOnly": True, "title": "HS1"},
    {"label": "HS2", "kind": "hs", "acc": "miracikcitjuga", "gaya": "hard", "title": "HS2"},
    {"label": "HS3", "kind": "hs", "acc": "miracikcitjuga", "gaya": "hard", "title": "HS3"}]}   # tiada HS4: faceless perlu VO / take tangan


def _classify(takes, skrip, done):
    """takes: [{f, dur, t0, words, text}] ikut masa rakaman. Pulang {f: (label, nama)} + senarai shot yang tiada."""
    sc = {s.get("label"): s for s in (skrip.get("scripts") or [])}
    say = lambda lab: " ".join([str((sc.get(lab) or {}).get("hook", {}).get("say") or "")])
    hs_text = " ".join(str(b.get("say") or "") for lab in ("HS1", "HS2", "HS3") for b in ((sc.get(lab) or {}).get("beats") or []))
    cer_text = " ".join(str(p) for lab in ("Cerita 1", "Cerita 2") for p in ((sc.get(lab) or {}).get("lines") or (sc.get(lab) or {}).get("points") or []))
    talk = [t for t in takes if _kind(t) == "talk"]
    shorts = [t for t in talk if t["dur"] <= 15]
    longs = [t for t in talk if t["dur"] > 15]
    lab = {}
    # V3: take panjang yang paling ikut skrip Hard Sell (retake: ambil yang TERAKHIR yang hampir sama markah)
    if longs:
        sc3 = [(_cov(t["text"], hs_text) if hs_text else 0) for t in longs]
        best = max(sc3)
        cand = [t for t, s in zip(longs, sc3) if s >= best - 0.06]
        v3 = cand[-1] if hs_text else (longs[1] if len(longs) > 1 else longs[0])
        lab[v3["f"]] = "V3"
        before = [t for t in longs if t["t0"] < v3["t0"] and t["f"] not in lab]
        after = [t for t in longs if t["t0"] > v3["t0"] and t["f"] not in lab]
        if before:   # Cerita dirakam DULU
            v4 = max(before, key=lambda t: (_cov(t["text"], cer_text), t["dur"])) if cer_text else before[-1]
            lab[v4["f"]] = "V4"
        if after and (not done or "C8" in done):    # take panjang selepas V3 = faceless (C8), hanya bila C8 memang dirakam
            lab[after[-1]["f"]] = "C8"
        rest = [t for t in longs if t["f"] not in lab]
        if rest and "V4" not in lab.values():
            lab[rest[0]["f"]] = "V4"
    # V1 / V2: pasangan terbaik ikut teks hook skrip (HS1 / HS2), seri = ikut susunan rakaman (V1 dulu). Retake: yang terakhir.
    pool = [t for t in shorts if t["f"] not in lab]
    rA, rB = say("HS1"), say("HS2")
    sA = [_fz(t["text"], rA) if rA.strip() else 0 for t in pool]
    sB = [_fz(t["text"], rB) if rB.strip() else 0 for t in pool]
    best, pair = -1.0, (None, None)
    for i in range(len(pool)):
        for j in [None] + list(range(len(pool))):
            if j == i:
                continue
            sc_ = sA[i] + (sB[j] if j is not None else 0) + (0.02 if j is not None and pool[i]["t0"] <= pool[j]["t0"] else 0)
            if sc_ > best + 1e-6:
                best, pair = sc_, (i, j)
    i, j = pair
    last = lambda ks: max(ks, key=lambda k: pool[k]["t0"])   # retake hook yang sama: guna yang TERAKHIR
    if i is not None and rA.strip() and sA[i] >= 0.35:
        i = last([k for k in range(len(pool)) if k != j and sA[k] >= sA[i] - 0.05 and sA[k] >= sB[k]] or [i])
        lab[pool[i]["f"]] = "V1"
    if j is not None and rB.strip() and sB[j] >= 0.35:
        j = last([k for k in range(len(pool)) if pool[k]["f"] not in lab and sB[k] >= sB[j] - 0.05 and sB[k] >= sA[k]] or [j])
        if pool[j]["f"] not in lab:
            lab[pool[j]["f"]] = "V2"
    left = [t for t in pool if t["f"] not in lab]
    for hk in ("V1", "V2"):   # tiada padanan teks: ikut susunan rakaman
        if hk not in lab.values() and left and (not done or hk in done):
            lab[left.pop(0)["f"]] = hk
    cids = [s for s in done if re.match(r"^C[1-7]$", s)] or ["C%d" % i for i in range(1, 8)]
    i = 0
    for t in takes:
        if t["f"] in lab:
            continue
        if t in talk and t["dur"] <= 15:
            lab[t["f"]] = "X"   # take bercakap pendek lain (retake hook): tak diguna
            continue
        lab[t["f"]] = cids[i] if i < len(cids) else "C"
        i += 1
    have = set(lab.values())
    need = [s for s in (done or ["V4", "V1", "V2", "V3", "C8"]) if re.match(r"^(V[1-4]|C8)$", s)]
    miss = [s for s in need if s not in have]
    return lab, miss


POOL2 = {"HS1": "a", "HS2": "b", "HS3": "c"}   # skrip v2: setiap HS guna take sendiri (H1 / H2 / H3)
TAKE2 = {"H1": "a", "H2": "b", "H3": "c"}


def _classify2(takes, skrip):
    """30 Nov (skrip v2, Mira shoot ikut susunan sendiri): padan take ikut ISI percakapan, bukan tick / susunan.
    Setiap take bercakap dibanding dengan setiap skrip (HS1-3 ayat penuh, Cerita hook + soalan); label = skrip paling hampir.
    Retake: yang TERAKHIR antara markah hampir sama. HS yang tiada padanan: take bercakap 6-70 s yang berbaki, ikut susunan rakaman."""
    sc = [s for s in (skrip.get("scripts") or []) if s.get("kind") in ("hs", "cerita")]
    def ref(s):
        h = str((s.get("hook") or {}).get("say") or "")
        if s.get("kind") == "hs" or s.get("lines"):   # 11 Dis: Cerita skrip v3 pun ayat penuh
            return " ".join([h] + [str(x) for x in (s.get("lines") or [])])
        return " ".join([h] + [str(x) for x in (s.get("points") or [])] + [str(s.get("cta") or "")])
    refs = {}
    for s in sc:
        lab = str(s.get("label") or "")
        tid = ("H" + lab[2:]) if s.get("kind") == "hs" else "V%d" % (3 + int((re.findall(r"\d+", lab) or ["1"])[0]))
        refs[tid] = ref(s)
    talk = [t for t in takes if _kind(t) == "talk"]
    score = {}
    for t in talk:
        for tid, r in refs.items():
            x = max(_cov(t["text"], r), _fz(t["text"], r))
            if tid[0] == "V" and t["dur"] < 25:
                x *= 0.6   # Cerita = take panjang
            score[(t["f"], tid)] = x
    lab = {}
    for t in talk:
        best = max(refs, key=lambda k: score[(t["f"], k)]) if refs else None
        if best and score[(t["f"], best)] >= 0.25:
            t["_b"], t["_s"] = best, score[(t["f"], best)]
    for tid in refs:
        cand = [t for t in talk if t.get("_b") == tid]
        if cand:
            top = max(c["_s"] for c in cand)
            lab[max((c for c in cand if c["_s"] >= top - 0.06), key=lambda c: c["t0"])["f"]] = tid
    left = [t for t in talk if t["f"] not in lab and 6 <= t["dur"] <= 70 and not t.get("_b")]
    for tid in [k for k in refs if k[0] == "H" and k not in lab.values()]:
        if left:
            lab[left.pop(0)["f"]] = tid
    for t in takes:
        if t["f"] not in lab:
            lab[t["f"]] = "X" if t in talk else _kind(t)
    miss = [k for k in refs if k[0] == "H" and k not in lab.values()]
    return lab, miss


# ---------------------------------------------------------------- 3. ayat
def _segs(words, dur, f, take, pfx):
    out, cur = [], []
    ln = lambda c: c[-1]["e"] - c[0]["s"]
    for w in words:
        if cur:
            gap = w["s"] - cur[-1]["e"]
            if gap >= 0.35 or (gap >= 0.15 and re.search(r"[.?!,]$", cur[-1]["t"]) and ln(cur) >= 1.2) or (ln(cur) >= 7.0 and gap >= 0.12):
                out.append(cur)
                cur = []
        cur.append(w)
    if cur:
        out.append(cur)
    # ayat pendek (<1.5 s) dicantum dengan jiran yang rapat
    merged = []
    for c in out:
        if merged and (ln(c) < 1.5 or ln(merged[-1]) < 1.5) and c[0]["s"] - merged[-1][-1]["e"] < 0.6:
            merged[-1] = merged[-1] + c
        else:
            merged.append(c)
    segs = []
    for i, c in enumerate(merged):
        prev_e = merged[i - 1][-1]["e"] if i else 0.0
        next_s = merged[i + 1][0]["s"] if i + 1 < len(merged) else dur
        a = max(prev_e + 0.02, c[0]["s"] - 0.06, 0.0)
        b = min(next_s - 0.02, c[-1]["e"] + 0.10, dur)
        text = " ".join(w["t"] for w in c).strip()
        toks = re.findall(r"[a-z]+", text.lower())
        flag = ""
        if toks and all(t in FILLER for t in toks):
            flag = "filler"
        elif MICTEST.search(text):
            flag = "filler"
        elif PRICE.search(text):
            flag = "harga"
        segs.append({"id": "%s%d" % (pfx, i + 1), "f": f, "take": take, "in": round(a, 3), "out": round(b, 3), "say": text, "flag": flag,
                     "w": [[round(w["s"], 3), round(w["e"], 3), w["t"]] for w in c]})
    for i, s in enumerate(segs):   # ayat diulang: simpan take TERAKHIR
        for j in (i + 1, i + 2):
            if j < len(segs) and not s["flag"] and len(_toks(s["say"])) >= 3 and _jac(s["say"], segs[j]["say"]) >= 0.55:
                s["flag"] = "ulang"
    return segs


# ---------------------------------------------------------------- 5. Claude
PLAN_PROMPT = """Kau susun video HARD SELL TikTok Shop untuk @miracikcit dari transkrip take sebenar. Balas SATU objek JSON sahaja, tanpa markdown.

PRODUK: {name}
Ayat promo (tiada beg kuning): {bag}
JANGAN SEBUT (dari nota): {banned}
REVIEW / KOMEN PEMBELI DALAM NOTA (guna HANYA ini untuk "comment", jangan reka): {reviews}

VIDEO YANG PERLU (skrip asal, hook dah dikunci jenis):
{vids}

AYAT TAKE (id [mula-tamat s] teks {{tanda}}). a = V1 hook A, b = V2 hook B, s = V3 take Hard Sell, f = C8 faceless (tangan sahaja):
{segs}

B-ROLL CLOSE-UP yang lulus brollpick (id [label shot] panjang s skor):
{picks}
{sheet}
PERATURAN (Mod Hard Sell, Mira 29 Nov):
- Setiap video 45-60 saat jumlah (hook + body), paling lama 62 s. Body ikut SUSUNAN ASAL ayat (id naik), bukan bercerita.
- Struktur: hook -> siapa + masalah -> nama produk + kelebihan utama -> 3-6 benefit dengan demo / nombor guna -> komen pembeli di tengah (~35 s) -> promo + desakan + CTA "link kat bio" / "komen NAK" (JANGAN sebut beg kuning: Mira tiada beg kuning).
- JANGAN guna ayat bertanda {{harga}}, {{ulang}}, {{filler}}, {{loop}}. TIADA nombor harga, tiada health claim, ikut JANGAN SEBUT.
- HS1 hook dari ayat a, HS2 hook dari ayat b (kalau tiada a / b: ayat s paling punchy), HS3 hook = ayat s PALING KUAT, HS4 hook + body dari ayat f sahaja.
- Ayat hook TAK masuk body video tu. 3 pilihan hook setiap video, pilihan PERTAMA setiap video berbeza (tiada dua video buka dengan ayat sama).
- "text" hook = teks atas skrin max 7 perkataan Melayu santai, SATU kata kunci HURUF BESAR, tiada harga.
- "top2" = baris ke-2 tajuk (keluar masa hook sahaja): "PROMO MURAH" atau satu benefit dengan ✓ (cth "✓ tak payah baldi"), max 22 aksara, lain setiap video.
- "kw" = 3-8 perkataan (tepat macam dalam transkrip, satu perkataan setiap satu) untuk caption kuning: promo, murah, benefit, nombor guna.
- "broll" = 2-3 B-roll atas suara pada ayat benefit yang RELATE dengan shot (bukan dalam 2 s pertama). Satu pick sekali sahaja setiap video. Tiada yang sesuai = [].
- "listing" = id ayat bila Mira sebut bahan / kelebihan / spesifikasi (kad gambar listing), atau "".
- "comment" = satu komen pembeli pendek dari REVIEW di atas, atau "" kalau tiada.

BENTUK JSON:
{{"videos": [{{"label": "HS1", "hooks": [{{"seg": "a1", "text": "teks atas skrin", "type": "rezeki|tunjuk|jangan|masalah|carabaru"}}],
  "body": ["s1", "s2"], "top2": "PROMO MURAH", "kw": ["murah"], "broll": [{{"seg": "s4", "pick": "k2"}}], "listing": "s6", "comment": "", "note": "satu baris kenapa"}}],
 "bad_picks": ["k5"], "notes": ["nota pendek untuk Mira, cth shot yang kurang"]}}"""

PLAN_PROMPT2 = """Kau susun video HARD SELL TikTok Shop untuk @miracikcit dari transkrip take sebenar. Balas SATU objek JSON sahaja, tanpa markdown.

PRODUK: {name}
Ayat promo (tiada beg kuning): {bag}
JANGAN SEBUT (dari nota): {banned}
REVIEW / KOMEN PEMBELI DALAM NOTA (guna HANYA ini untuk "comment", jangan reka): {reviews}

VIDEO YANG PERLU (skrip asal, Mira mungkin cakap ikut ayat sendiri):
{vids}

AYAT TAKE (id [mula-tamat s] teks {{tanda}}). SETIAP VIDEO ADA TAKE SENDIRI: a = take HS1, b = take HS2, c = take HS3:
{segs}

B-ROLL CLOSE-UP yang lulus brollpick (id [label shot] panjang s skor):
{picks}
{sheet}
PERATURAN (Mod Hard Sell, skrip v2 Mira 30 Nov, panjang Mira 7 Dis):
- HS1 guna ayat a SAHAJA, HS2 ayat b SAHAJA, HS3 ayat c SAHAJA. Jangan campur ayat take lain.
- Hook = ayat pertama take tu (atau ayat paling kuat dalam take tu kalau ayat pertama lemah). Body = ayat lain take tu ikut SUSUNAN ASAL (id naik).
- Panjang 45-60 s (hook + body), paling lama 62 s. Buang ayat yang Mira ulang / tersasul. Take lebih pendek dari 45 s: guna SEMUA ayat yang elok, jangan ulang ayat untuk panjangkan.
- JANGAN guna ayat bertanda {{harga}}, {{ulang}}, {{filler}}, {{loop}}. TIADA nombor harga, tiada health claim, ikut JANGAN SEBUT.
- Ayat hook TAK masuk body video tu. 2-3 pilihan hook setiap video (dari take tu sendiri), pilihan PERTAMA setiap video berbeza.
- "text" hook = teks atas skrin max 7 perkataan Melayu santai, SATU kata kunci HURUF BESAR, tiada harga.
- "top2" = baris ke-2 tajuk (keluar masa hook sahaja): "PROMO MURAH" atau satu benefit dengan ✓, max 22 aksara, lain setiap video.
- "kw" = 3-8 perkataan (tepat macam dalam transkrip, satu perkataan setiap satu) untuk caption kuning: promo, murah, benefit.
- "broll" = 1-3 B-roll atas suara pada ayat benefit yang RELATE dengan shot (bukan dalam 2 s pertama). Satu pick sekali sahaja setiap video. Tiada yang sesuai = [].
- "listing" = id ayat bila Mira sebut kelebihan produk (kad gambar listing), atau "".
- "comment" = satu komen pembeli pendek dari REVIEW di atas, atau "" kalau tiada.

BENTUK JSON:
{{"videos": [{{"label": "HS1", "hooks": [{{"seg": "a1", "text": "teks atas skrin", "type": "rezeki|tunjuk|jangan|masalah|carabaru"}}],
  "body": ["a2", "a3"], "top2": "PROMO MURAH", "kw": ["murah"], "broll": [{{"seg": "a3", "pick": "k2"}}], "listing": "a2", "comment": "", "note": "satu baris kenapa"}}],
 "bad_picks": ["k5"], "notes": ["nota pendek untuk Mira, cth shot yang kurang"]}}"""

HOOK_PROMPT = """Cadang 3 HOOK BARU (2 saat pertama) untuk video Hard Sell {label} produk {name}. Balas SATU objek JSON sahaja.
Hook = SATU ayat sebenar dari take di bawah (guna id), jenis berlainan dari yang dah ada. Tiada nombor harga, tiada health claim.
Dah ada (jangan ulang): {have}
Video lain dah guna: {others}{trial}
AYAT (id [mula-tamat] teks {{tanda}}):
{segs}
BENTUK: {{"hooks": [{{"seg": "s3", "text": "teks atas skrin max 7 perkataan, SATU kata kunci HURUF BESAR", "type": "rezeki|tunjuk|jangan|masalah|carabaru"}}]}}"""

REDO_PROMPT = """Susun SEMULA video Hard Sell {label} produk {name} ikut nota Mira. Balas SATU objek JSON sahaja (satu video, bentuk sama).
NOTA MIRA: {note}
Susunan sekarang: hook {hook}, body {body}
Peraturan sama: 45-60 s, body ikut susunan asal, tiada ayat {{harga}} / {{ulang}} / {{filler}} / {{loop}}, tiada nombor harga, hook tak masuk body.
AYAT (id [mula-tamat] teks {{tanda}}):
{segs}
B-ROLL (id [label] panjang): {picks}
BENTUK: {{"hooks": [{{"seg": "s1", "text": "...", "type": "..."}}], "body": ["s2"], "top2": "...", "kw": ["..."], "broll": [{{"seg": "s4", "pick": "k1"}}], "listing": "", "comment": "", "note": "apa yang diubah"}}"""


def _claude(W, cfg, prompt, read_dir=None, effort="low", timeout=600):
    cli = W.find_tool("claude", [cfg.get("claude_cli")])
    if not cli:
        raise RuntimeError("Claude Code tak dijumpai dalam Mac mini.")
    cmd = [cli, "-p", prompt, "--model", cfg.get("sb_model", "claude-sonnet-5-5"), "--effort", effort, "--system-prompt", W.AI_SYSTEM,
           "--no-session-persistence", "--output-format", "json", "--setting-sources", "", "--strict-mcp-config"]  # 3 Dis: hadkan MCP.
    cmd += (["--tools", "Read", "--allowedTools", "Read", "--add-dir", read_dir] if read_dir else ["--tools", ""])
    with tempfile.TemporaryDirectory(prefix="miracikcit-sbhs-") as tmp:
        r = subprocess.run(cmd, capture_output=True, text=True, timeout=timeout, cwd=tmp)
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
    u = d.get("usage") or {}
    return json.loads(m.group(0)), {"in": u.get("input_tokens", 0) + u.get("cache_read_input_tokens", 0) + u.get("cache_creation_input_tokens", 0),
                                    "out": u.get("output_tokens", 0)}


def _segtxt(segs, pfx=None):
    return "\n".join("%s [%.1f-%.1f] %s%s" % (s["id"], s["in"], s["out"], s["say"], (" {%s}" % s["flag"]) if s["flag"] else "")
                     for s in segs if not pfx or s["id"][0] in pfx)


def _picktxt(picks):
    return "\n".join("%s [%s] %.1f s skor %.2f" % (k, p.get("lab") or "close-up", p["out"] - p["in"], p.get("score") or 0) for k, p in picks.items()) or "(tiada)"


def _nota_bits(prod):
    banned, reviews = [], []
    for s in prod.get("sections") or []:
        t = str(s.get("title") or "")
        items = [str(x) for x in (s.get("items") or [])] + [str(x) for g in (s.get("groups") or []) for x in (g.get("items") or [])]
        if re.search(r"jangan", t, re.I):
            banned += items
        if re.search(r"review|komen|trust", t, re.I):
            reviews += [x for x in items if re.search(r"review|komen|\"|“|rating|bintang|terjual|sold", x, re.I)]
    return banned[:12], reviews[:6]


# ---------------------------------------------------------------- pelan setiap video
def _fallback(plan):
    """Pelan asas tanpa Claude: body ikut susunan, hook = V1 / V2 / ayat pendek paling punchy."""
    S = plan["segs"]
    s3 = [s for s in S.values() if s["id"][0] == "s" and not s["flag"]]
    used = set()

    def body_of(pool, hook):
        b = [s["id"] for s in pool if s["id"] != hook]
        while len(b) > 3 and sum(S[x]["out"] - S[x]["in"] for x in b) + (S[hook]["out"] - S[hook]["in"]) > 58:
            b.pop(len(b) // 2)
        return b

    def punchy(pool):
        c = sorted((s for s in pool if s["id"] not in used and 1.5 <= s["out"] - s["in"] <= 5), key=lambda s: (-len(KW_RE.findall(s["say"])), s["out"] - s["in"]))
        return c[0]["id"] if c else (pool[0]["id"] if pool else None)

    out = {}
    for v in plan["videos"]:
        if v["kind"] not in HS_KINDS:
            continue
        if plan.get("v2"):
            pre = POOL2.get(v["label"])
            pool = [s for s in S.values() if pre and s["id"][0] == pre and not s["flag"]]
            hk = pool[0]["id"] if pool else None   # ayat pertama take = hook
        else:
            pool = [s for s in S.values() if s["id"][0] == "f" and not s["flag"]] if v["kind"] == "faceless" else s3
            pre = {"HS1": "a", "HS2": "b"}.get(v["label"])
            hk = next((s["id"] for s in S.values() if pre and s["id"][0] == pre and not s["flag"]), None) or punchy(pool)
        if not hk:
            continue
        used.add(hk)
        alts = [x for x in [punchy([s for s in pool if s["id"] != hk])] if x]
        kw = sorted({m.group(0).lower() for s in pool for m in KW_RE.finditer(s["say"]) if not m.group(0).isdigit()})[:6]
        out[v["label"]] = {"hooks": [{"seg": h, "text": S[h]["say"][:48], "type": ""} for h in [hk] + alts], "body": body_of(pool, hk),
                           "top2": "PROMO MURAH", "kw": kw, "broll": [], "listing": "", "comment": "", "note": "pelan asas (Claude tak jawab)"}
    return out


def _clean_vplan(plan, v, j):
    """Sahkan jawapan Claude untuk satu video: id wujud, susunan, tiada ayat bertanda, panjang 45-62 s."""
    S, P = plan["segs"], plan["picks"]
    pool_pfx = (POOL2.get(v["label"], "-"),) if plan.get("v2") else ("f",) if v["kind"] == "faceless" else ("s",)
    hooks = []
    for h in j.get("hooks") or []:
        sid = str(h.get("seg") or "")
        if sid in S and S[sid]["flag"] not in ("harga", "filler") and sid not in [x["seg"] for x in hooks]:
            txt = re.sub(r"\s+", " ", str(h.get("text") or S[sid]["say"])).strip()
            if PRICE.search(txt):
                txt = S[sid]["say"][:48]
            hooks.append({"seg": sid, "text": txt[:60], "type": str(h.get("type") or "")[:12]})
    if not hooks:
        return None
    hk = hooks[0]["seg"]
    body = []
    for sid in j.get("body") or []:
        sid = str(sid)
        if sid in S and sid[0] in pool_pfx and not S[sid]["flag"] and sid not in body and sid != hk:
            body.append(sid)
    body.sort(key=lambda x: (S[x]["f"], S[x]["in"]))
    dur = lambda ids: sum(S[x]["out"] - S[x]["in"] for x in ids)
    while len(body) > 3 and dur(body) + dur([hk]) > 62:
        body.pop(len(body) // 2)
    tot = dur(body) + dur([hk])
    pendek = "Video %d s sahaja (sasaran 45-60 s), take pendek. " % round(tot) if tot < 43 else ""
    seen, br = set(), []
    for b in j.get("broll") or []:
        sid, pk = str(b.get("seg") or ""), str(b.get("pick") or "")
        if sid in body and pk in P and pk not in seen and pk not in plan.get("badPicks", []):
            seen.add(pk)
            br.append({"seg": sid, "pick": pk})
    lst = str(j.get("listing") or "")
    kw = []   # satu perkataan setiap kata kunci (Claude kadang beri frasa): pecah, buang perkataan biasa
    for x in j.get("kw") or []:
        for w in re.findall(r"[^\W_]+", str(x).lower()):
            if (len(w) >= 3 or w.isdigit()) and w not in STOP and w not in kw:
                kw.append(w)
    kw = kw[:8]
    top2 = re.sub(r"\s+", " ", str(j.get("top2") or "PROMO MURAH")).strip()
    if len(top2) > 24:   # potong pada sempadan perkataan
        top2 = top2[:25].rsplit(" ", 1)[0]
    if PRICE.search(top2):
        top2 = "PROMO MURAH"
    cm = re.sub(r"\s+", " ", str(j.get("comment") or "")).strip()[:90]
    return {"hooks": hooks[:6], "body": body, "top2": top2, "kw": [k for k in kw if k], "broll": br[:3], "listing": lst if lst in body else "",
            "comment": "" if PRICE.search(cm) else cm, "note": (pendek + str(j.get("note") or ""))[:180]}


# ---------------------------------------------------------------- garis masa satu video
def _clip_of(s, a=None, b=None, cid=None, lab=""):
    return {"id": cid or ("c_" + s["id"]), "file": s["f"], "in": round(a if a is not None else s["in"], 3), "out": round(b if b is not None else s["out"], 3),
            "say": s["say"], "lab": lab or s["take"], "seg": s["id"]}


def _loop_clip(plan, v, hseg):
    """Hujung = permulaan ayat hook (dipotong di TENGAH ayat) supaya video sambung balik ke saat pertama.
    HS1: guna hook A yang Mira sebut semula di hujung take V3 (kalau ada). Lain: separuh pertama ayat hook itu sendiri."""
    S = plan["segs"]
    src = S[hseg]
    if v["label"] == "HS1" and src["take"] == "V1" and plan.get("loopSeg") in S:
        src = S[plan["loopSeg"]]
    elif plan.get("v2") and (plan.get("loopSegs") or {}).get(v["label"]) in S and src["id"][0] == POOL2.get(v["label"]):
        src = S[plan["loopSegs"][v["label"]]]   # v2: hook yang Mira ulang di hujung take sendiri
    w = src["w"]
    if len(w) < 2:
        return _clip_of(src, cid="l_" + hseg, lab="loop ke hook")
    k = max(1, int(round(len(w) * 0.5)))
    end = min(w[k - 1][1] + 0.03, (w[k][0] if k < len(w) else src["out"]))
    a = max(src["in"], w[0][0] - 0.06)
    if end - a < 0.6:
        end = min(src["out"], a + 0.6)
    c = _clip_of(src, a, end, "l_" + hseg, "loop ke hook")
    c["say"] = " ".join(x[2] for x in w[:k]) + "…"
    return c


def _timeline_vo(plan, v, h):
    """HS4 faceless (Fasa C): suara = VO, gambar = aksi tangan (pick brollpick) berganti ikut panjang setiap ayat VO."""
    S, vp = plan["segs"], v["plan"]
    P = [plan["picks"][k] for k in vp.get("picks") or [] if k in plan["picks"]] or list(plan["picks"].values())
    clips, t, n = [], 0.0, 0
    for j, sid in enumerate([h["seg"]] + [x for x in vp["body"] if x != h["seg"]]):
        sg = S[sid]
        need, first = sg["out"] - sg["in"], True
        while need > 0.3 and P:
            pk = P[n % len(P)]
            n += 1
            room = max(1.0, float((plan.get("cdur") or {}).get(pk["file"], pk["out"] + 0.5)) - pk["in"] - 0.1)
            d = round(min(need, 3.0, room), 2)
            clips.append({"id": "%s_%s_%d" % ("h" if j == 0 else "c", sid, n), "file": pk["file"], "in": pk["in"], "out": round(pk["in"] + d, 3),
                          "say": sg["say"] if first else "", "lab": "VO + " + (pk.get("lab") or "aksi tangan"), "seg": sid, "t": round(t, 2)})
            t += d
            need -= d
            first = False
    return clips, round(t, 2), h


def _timeline(plan, v, hi=0):
    S = plan["segs"]
    vp = v["plan"]
    h = vp["hooks"][min(hi, len(vp["hooks"]) - 1)]
    if vp.get("vo"):
        return _timeline_vo(plan, v, h)
    hs = S[h["seg"]]
    clips = [_clip_of(hs, cid="h_" + hs["id"], lab={"V1": "V1 hook A", "V2": "V2 hook B"}.get(hs["take"], hs["take"] + " hook"))]
    for sid in [x for x in vp["body"] if x != h["seg"]]:
        s = S[sid]
        last = clips[-1]
        if len(clips) > 1 and last["file"] == s["f"] and 0 <= s["in"] - last["out"] <= 0.25 and not last["id"].startswith("h_"):
            last["out"], last["say"] = s["out"], last["say"] + " " + s["say"]   # ayat bersambung: satu klip
            last.setdefault("segs", [last["seg"]]).append(sid)
            continue
        clips.append(_clip_of(s))
    clips.append(_loop_clip(plan, v, hs["id"]))
    for c in clips[1:-1]:   # id ikut ayat dalam klip: klip sama = id sama untuk semua pilihan hook
        c["id"] = "c_" + "_".join(c.get("segs") or [c["seg"]])
    t = 0.0
    for c in clips:
        c["t"] = round(t, 2)
        t += c["out"] - c["in"]
    return clips, round(t, 2), h


def _seg_clip(clips, sid):
    for c in clips:
        if c.get("seg") == sid or sid in (c.get("segs") or []):
            return c
    return None


def _overlays(plan, v, clips, T):
    """B-roll atas suara (e-cut), kad listing (e-polg), komen pembeli (e-note): diikat pada klip + saat dalam klip (sb.json)."""
    S, P, vp = plan["segs"], plan["picks"], v["plan"]
    st, busy = [], []
    if vp.get("vo"):
        return st   # video VO: seluruh video dah B-roll
    free = lambda a, b: all(b <= x or a >= y for x, y in busy)
    for b in vp.get("broll") or []:
        c, s, pk = _seg_clip(clips, b["seg"]), S.get(b["seg"]), P.get(b["pick"])
        if not c or not s or not pk:
            continue
        at = max(0.2, s["in"] - c["in"] + 0.3)
        d = round(min(pk["out"] - pk["in"], s["out"] - s["in"] - 0.3, 3.2, c["out"] - c["in"] - at - 0.1), 2)
        T0 = c["t"] + at
        if d < 1.2 or T0 < 2.0 or T0 + d > T - 1.0 or not free(T0, T0 + d):
            continue
        busy.append((T0, T0 + d))
        st.append({"k": "e-cut", "clip": c["id"], "at": round(at, 2), "d": d, "file": "../" + pk["file"], "src_in": pk["in"], "src_out": round(pk["in"] + d + 0.05, 2),
                   "label": pk.get("lab") or "B-roll", "_T": round(T0, 2), "_lab": "B-roll " + (pk.get("lab") or "")})
    if vp.get("listing") and plan.get("photos"):
        c, s = _seg_clip(clips, vp["listing"]), S.get(vp["listing"])
        if c and s:
            at = max(0.2, s["in"] - c["in"] + 0.2)
            d = round(min(2.6, c["out"] - c["in"] - at - 0.1), 2)
            T0 = c["t"] + at
            if d >= 1.4 and free(T0, T0 + d):
                busy.append((T0, T0 + d))
                st.append({"k": "e-polg", "clip": c["id"], "at": round(at, 2), "d": d, "x": .5, "y": .5, "s": .19, "text": "", "ph": 1, "photos": ["p0"],
                           "_T": round(T0, 2), "_lab": "kad gambar listing"})
    if vp.get("comment"):
        tgt = min(35.0, T * 0.6)
        cands = [c for c in clips[1:-1] if c["out"] - c["in"] >= 2.6]
        if cands:
            c = min(cands, key=lambda c: abs(c["t"] - tgt))
            at = 0.2
            T0 = c["t"] + at
            st.append({"k": "e-note", "clip": c["id"], "at": at, "d": round(min(3.0, c["out"] - c["in"] - 0.3), 2), "x": .5, "y": .6, "s": .17,
                       "a": "komen pembeli", "items": [vp["comment"]], "_T": round(T0, 2), "_lab": "K2 komen pembeli"})
    return st


def _sbpart(plan, v, pi):
    """Satu part sb.json (format storyboard-template): semua klip hook pilihan + body + klip loop setiap hook."""
    S, vp = plan["segs"], v["plan"]
    clips, ids = [], set()
    for hi, h in enumerate(vp["hooks"]):
        cl, T, _ = _timeline(plan, v, hi)
        for c in cl:
            if c["id"] in ids:
                continue
            ids.add(c["id"])
            clips.append({"id": c["id"], "file": c["file"], "in": c["in"], "out": c["out"], "label": c["lab"], "beat": "Hook" if c["id"].startswith("h_") else "Loop" if c["id"].startswith("l_") else "Body",
                          "say": c["say"]})
    cl, T, h = _timeline(plan, v, 0)
    st = [{k: x for k, x in s.items() if not k.startswith("_")} for s in _overlays(plan, v, cl, T)]
    hooks = [{"id": chr(65 + i), "stop": h2.get("type") or "", "text": h2["text"], "shot": "h_" + h2["seg"], "first": S[h2["seg"]]["say"], "why": ""}
             for i, h2 in enumerate(vp["hooks"])]
    acc = "@" + v["acc"] + " · HARD" + (" · TikTok sahaja" if v.get("ttOnly") else "")
    return {"id": "p%d" % (pi + 1), "title": "%s · %s" % (v["label"], acc), "kind": "hs", "endcard": False, "clips": clips, "hooks": hooks, "usp": [],
            "stickers": st, "notes": [vp.get("note") or "", "Tajuk masa hook: %s / %s" % (plan["short"], vp["top2"]), "Kata kunci kuning: " + ", ".join(vp["kw"])]}


def _order(plan, v, hi):
    cl, T, h = _timeline(plan, v, hi)
    return [c["id"] for c in cl], T, h, cl


# ---------------------------------------------------------------- doc untuk app Editor
def _vdoc(plan, v, sprite_idx):
    vp = v.get("plan")
    base = {"k": v["label"], "kind": v["kind"], "acc": v["acc"], "tt": 1 if v.get("ttOnly") else 0, "gaya": v.get("gaya") or "",
            "title": v.get("title") or v["label"]}
    if v["kind"] not in HS_KINDS:
        return dict(base, st="cerita", dur=0, note="Cerita: sesi EDIT NOW (Claude)")
    if not vp:
        return dict(base, st="kurang", dur=0, note=v.get("why") or "Footage tak cukup")
    def scenes(hi, n):
        cl, T, h = _timeline(plan, v, hi)
        ov = _overlays(plan, v, cl, T)
        sc = []
        for c in cl:
            lab = c["lab"] + (" · tajuk + zoom" if c["id"].startswith("h_") else "")
            sc.append([c["t"], c["say"][:n], lab, sprite_idx.get((c["file"], round(c["in"], 2)), -1)])
        for o in ov:
            sc.append([o["_T"], "", o["_lab"], sprite_idx.get((o.get("file", "")[3:], round(o.get("src_in", -1), 2)), -1)])
        sc.sort(key=lambda x: x[0])
        track, cur = [], 0.0
        for o in sorted([o for o in ov if o["k"] == "e-cut"], key=lambda o: o["_T"]):
            if o["_T"] > cur:
                track.append([round(o["_T"] - cur, 2), 0])
            track.append([o["d"], 1])
            cur = o["_T"] + o["d"]
        if T > cur:
            track.append([round(T - cur, 2), 0])
        return cl, T, sc, track
    cl, T, sc, track = scenes(0, 90)
    kw = vp["kw"]
    cap = ""
    for c in cl[1:]:
        ws = c["say"].split()
        for i, w in enumerate(ws):
            if re.sub(r"[^\w]", "", w).lower() in kw:
                cap = " ".join(ws[max(0, i - 1):i + 3])
                break
        if cap:
            break
    hooks = [{"say": plan["segs"][x["seg"]]["say"][:90], "text": x["text"], "type": x.get("type") or "", "lab": {"V1": "V1 hook A", "V2": "V2 hook B"}.get(plan["segs"][x["seg"]]["take"], plan["segs"][x["seg"]]["take"]),
              "i": sprite_idx.get((cl[0]["file"], round(cl[0]["in"], 2)) if vp.get("vo") else (plan["segs"][x["seg"]]["f"], round(plan["segs"][x["seg"]]["in"], 2)), -1)} for x in vp["hooks"]]
    for hi, hx in enumerate(hooks[1:], 1):   # babak + panjang + trek untuk setiap pilihan hook (app tukar paparan bila Mira pilih hook lain)
        _, Th, sch, trh = scenes(hi, 60)
        hx.update(dur=round(Th, 1), sc=sch, track=trh)
    if vp.get("vo"):
        base["vo"] = 1
    return dict(base, st="draf", dur=round(T + 0.0, 1), top=[plan["short"], vp["top2"]], cap=cap or (kw[0] if kw else ""), kw=kw, hooks=hooks, hook=0,
                track=track, sc=sc, note=vp.get("note") or "")


def _sprite(W, plan, folder, out):
    """Satu gambar kecil (90x160) setiap klip / B-roll / hook semua video, dalam satu grid JPEG."""
    ff, _ = _ff(W)
    keys = []
    for v in plan["videos"]:
        if not v.get("plan"):
            continue
        for hi in range(len(v["plan"]["hooks"])):
            cl, T, _ = _timeline(plan, v, hi)
            keys += [(c["file"], round(c["in"], 2)) for c in cl]
            if hi == 0:
                keys += [(o["file"][3:], round(o["src_in"], 2)) for o in _overlays(plan, v, cl, T) if o["k"] == "e-cut"]
    uniq = []
    for k in keys:
        if k not in uniq:
            uniq.append(k)
    if not uniq:
        return {}, None
    tmp = tempfile.mkdtemp(prefix="sbspr-")
    try:
        for i, (f, t) in enumerate(uniq):
            dst = os.path.join(tmp, "%03d.jpg" % i)
            r = subprocess.run([ff, "-v", "error", "-y", "-ss", "%.2f" % (t + 0.4), "-i", os.path.join(folder, f), "-frames:v", "1",
                                "-vf", "scale=90:160:force_original_aspect_ratio=increase,crop=90:160", "-q:v", "5", dst], capture_output=True, timeout=60)
            if r.returncode or not os.path.exists(dst):
                subprocess.run([ff, "-v", "error", "-y", "-f", "lavfi", "-i", "color=c=0x23262e:s=90x160", "-frames:v", "1", dst], capture_output=True)
        cols = 20
        rows = -(-len(uniq) // cols)
        subprocess.run([ff, "-v", "error", "-y", "-framerate", "1", "-i", os.path.join(tmp, "%03d.jpg"), "-vf", "tile=%dx%d:color=0x16181e" % (cols, rows),
                        "-frames:v", "1", "-q:v", "6", out], check=True, capture_output=True, timeout=120)
    finally:
        shutil.rmtree(tmp, ignore_errors=True)
    return {k: i for i, k in enumerate(uniq)}, {"w": 90, "h": 160, "cols": 20, "rows": rows, "n": len(uniq)}


def _write_sb(plan, folder):
    sbd = os.path.join(folder, "sb")
    os.makedirs(sbd, exist_ok=True)
    hs = [v for v in plan["videos"] if v.get("plan")]
    sb = {"title": plan["name"], "src": "..", "kind": "hs", "endcard": False, "banned": plan.get("banned") or [],
          "meta": "Mod Hard Sell (sbhs.py): take %s" % ", ".join("%s=%s" % (l, f) for f, l in sorted(plan["labels"].items(), key=lambda x: x[1])),
          "parts": [_sbpart(plan, v, i) for i, v in enumerate(hs)],
          "notes": ["Watermark MIRACIKCIT tengah bawah sepanjang video.", "Mod Hard Sell: tiada end card, loop ke hook, tiada nombor harga."] + plan.get("notes", [])}
    json.dump(sb, open(os.path.join(sbd, "sb.json"), "w"), ensure_ascii=False, indent=1)
    json.dump(plan, open(os.path.join(sbd, "plan.json"), "w"), ensure_ascii=False)


RUNTIME = ("st", "pct", "step", "err", "busy", "bt0", "dt0", "vid", "draft", "okAt", "old", "hook", "usage", "updated")


def _publish(ctx, plan, folder, extra=None, only=None):
    """sb.json + plan.json + sprite + doc sb/<id>. Status kerja setiap video (bina, draf, vid, hook) dikekalkan:
    only = k (Tukar hook / Buat semula satu video): video lain tak disentuh langsung. Tanpa only (storyboard dibuat semula):
    video yang draf dah siap jadi "Storyboard baru" (perlu Lulus semula), yang sedang dibina dibiarkan."""
    with PLOCK:
        _write_sb(plan, folder)
    spr = os.path.join(folder, "sb", "sprite.jpg")
    idx, meta = _sprite(ctx.W, plan, folder, spr)
    sp = None
    if meta:
        try:
            pid = ctx.sheet.call("dpath", base="studio", path=["EDITOR PWA", "sb-" + ctx.sid], share=True)["id"]
            old = (ctx.get().get("sprite") or {}).get("id")
            fid = ctx.W.drive_upload(ctx.sheet, spr, pid, "sprite-%d.jpg" % (int(time.time()) % 100000))
            if old and old != fid:
                try:
                    ctx.sheet.call("dtrash", id=old)
                except Exception:
                    pass
            sp = dict(meta, id=fid)
        except Exception as e:
            ctx.W.log.warning("sprite storyboard tak dapat dimuat naik: %s", e)
    with DOCLOCK:
        return _publish_doc(ctx, plan, idx, sp, extra, only)


def _publish_doc(ctx, plan, idx, sp, extra, only):
    cur = ctx.get()
    oldv = {v.get("k"): v for v in cur.get("vids") or []}
    vids = []
    for v in plan["videos"]:
        d = _vdoc(plan, v, idx)
        o = oldv.get(d["k"]) or {}
        if extra and d["k"] in extra:
            d.update(extra[d["k"]])
        elif o and d["st"] == "draf":
            keep = {k: o[k] for k in RUNTIME if k in o}
            if only and d["k"] != only:
                d.update(keep)                    # video lain: kekal macam sekarang
            elif o.get("st") == "build":
                d.update(keep)                    # sedang dibina: biar siap dulu
            elif o.get("st") == "sedia":
                d.update({k: keep[k] for k in ("vid", "draft", "okAt") if k in keep}, st="draf", old=1)   # draf lama ikut storyboard lama
            elif only:
                d.update({k: keep[k] for k in ("vid", "draft", "okAt") if k in keep})
        vids.append(d)
    doc = dict(cur, v=1, title=plan["name"], key=plan["key"], stage=plan["stage"], name=plan["fname"], product=plan.get("product") or "", item=plan.get("item") or "",
               status="sedia", pct=100, step="", msg="", at=_now(), miss=plan.get("miss") or [], notes=plan.get("notes") or [], vids=vids,
               usage=plan.get("usage") or {}, takes=[[f, l, round(float((plan.get("cdur") or {}).get(f) or 0), 1), str((plan.get("csay") or {}).get(f) or "")[:70]] for f, l in sorted(plan["labels"].items(), key=lambda x: x[1])])
    if sp:
        doc["sprite"] = sp
    ctx.put(doc)
    return doc


# ---------------------------------------------------------------- job sb_hs
def _load_ctx(inp, sheet, W):
    key = str(inp.get("key") or "").strip().strip("/")
    if not key and inp.get("id"):
        d = sheet.call("dget", path="sb/" + re.sub(r"[^a-z0-9-]", "", str(inp["id"]))).get("doc") or {}
        key = d.get("key") or ""
    if "/" not in key:
        raise RuntimeError("Folder projek tak diberi")
    stage, name = key.split("/", 1)
    folder = os.path.join(W.STUDIO_BASE, stage, name)
    if not os.path.isdir(folder):
        raise RuntimeError("Folder tak dijumpai: " + key)
    return key, stage, name, folder, _sbid(key)


def _find_item(sheet, inp, name):
    iid = str(inp.get("item") or "")
    if iid:
        it = sheet.call("dget", path="items/" + iid).get("doc")
        if it:
            return iid, it
    try:   # tiada senarai koleksi dalam Apps Script: tarik semua doc sekali, tapis items/
        items = [dict(x["d"], id=x["p"][6:]) for x in sheet.call("pull", since=0).get("docs", []) if str(x.get("p", "")).startswith("items/") and x.get("d")]
    except Exception:
        items = []
    n = re.sub(r"[^a-z0-9]", "", name.lower())
    for it in items:
        t = re.sub(r"[^a-z0-9]", "", str(it.get("title") or "").lower())
        if t and (t == n or (len(n) >= 5 and (t.startswith(n) or n.startswith(t)))):
            return it.get("id"), it
    return "", {}


def job_sb_hs(inp, sheet, cfg, W):
    key, stage, name, folder, sid = _load_ctx(inp, sheet, W)
    import enhance
    if enhance.live(sheet, key):
        raise RuntimeError("Enhance belum siap untuk projek ni. Tunggu, atau tekan Skip retouch dulu")
    with LOCK:
        if BUSY.get(sid):
            return {"id": sid, "busy": 1}
        BUSY[sid] = "sb_hs"
    try:
        ctx = Ctx(sheet, W, sid)
        cur = ctx.get()
        cur.update({"v": 1, "title": cur.get("title") or name, "key": key, "stage": stage, "name": name, "status": "proses", "pct": 2, "step": "Mac mini terima kerja",
                    "msg": "", "t0": _now()})
        cur.setdefault("created", _now())
        ctx.put(cur)
        threading.Thread(target=_sb_hs_run, args=(ctx, inp, cfg, key, stage, name, folder), daemon=True).start()
    except Exception:
        BUSY.pop(sid, None)          # 13 Dis: Sheet tak jawab sebelum kerja bermula = jangan tinggal tanda sibuk sampai restart
        raise
    return {"id": sid}


def _step(ctx, pct, step):
    try:
        ctx.merge(status="proses", pct=int(pct), step=step)
    except Exception:
        pass


def _sb_hs_run(ctx, inp, cfg, key, stage, name, folder):
    W, sheet = ctx.W, ctx.sheet
    try:
        iid, item = _find_item(sheet, inp, name)
        pid = str(inp.get("product") or item.get("productId") or item.get("product") or "")
        prod = sheet.call("dget", path="products/" + pid).get("doc") if pid else None
        if not prod:
            raise RuntimeError("Nota produk tiada. Buat nota + skrip HARD SELL dulu (kad Shoot)")
        skrip = prod.get("skrip") or {}
        if skrip.get("mode") == "vo":
            raise RuntimeError("Produk ni guna skrip VO. Storyboard auto untuk take Hard Sell depan kamera sahaja")
        if not skrip.get("scripts"):
            skrip = NOSKRIP   # 9 Dis (Mira): dah shoot tanpa skrip, cakap ikut suka; video dipecah dari apa yang Mira cakap sahaja
        vids = _videos(folder)
        if not vids:
            raise RuntimeError("Tiada video dalam folder " + key)
        try:
            tx_hint = _tx_prompt(prod)   # 1 Dis 2026: petunjuk ejaan dari nota / skrip produk
        except Exception:
            tx_hint = ""
        takes = []
        for i, f in enumerate(vids):
            _step(ctx, 5 + 45 * i / len(vids), "Dengar take %d daripada %d" % (i + 1, len(vids)))
            p = os.path.join(folder, f)
            info = _probe(W, p)
            words = _tx(W, cfg, p, info, os.path.join(folder, "sb", "tx"), tx_hint)
            takes.append({"f": f, "dur": info["dur"], "t0": info["t0"], "words": words, "text": " ".join(w["t"] for w in words)})
        cdur = {t["f"]: t["dur"] for t in takes}
        takes.sort(key=lambda t: (t["t0"], t["f"]))
        done = [str(x).upper() for x in (item.get("shotDone") or [])]
        v2 = (skrip.get("v") or 0) >= 2   # 11 Dis: skrip v3 guna padanan v2 (satu take satu video)
        try:
            ovr = (sheet_ovr(ctx) or {})
        except Exception:
            ovr = {}
        if v2:
            labels, miss = _classify2(takes, skrip)
            for f, l in ovr.items():   # 1 Dis: label ditukar dalam app Editor (senarai Footage)
                if f in labels and re.match(r"^(H[1-3]|V[4-6]|C|R|X)$", str(l)):
                    for g in [g for g, x in labels.items() if x == l and l[0] in "HV" and g != f]:
                        labels[g] = "X"
                    labels[f] = str(l)
            miss = [m for m in miss if m not in labels.values()]
            if not any(l in TAKE2 for l in labels.values()):
                raise RuntimeError("Take Hard Sell (cakap depan kamera, 20-40 s) tak dijumpai dalam folder ni")
        else:
            labels, miss = _classify(takes, skrip, done)
            if any(s.get("label") == "HS4" or s.get("kind") == "faceless" for s in skrip.get("scripts") or []) and "C8" not in labels.values() and "C8" not in miss:
                miss.append("C8")
            if "V3" not in labels.values():
                raise RuntimeError("Take Hard Sell (V3, cakap ikut skrip 45-60 s) tak dijumpai dalam folder ni")
        _step(ctx, 52, "Pecah ayat take")
        by = {t["f"]: t for t in takes}
        segs = {}
        for f, lab in labels.items():
            pfx = TAKE2.get(lab) if v2 else {"V1": "a", "V2": "b", "V3": "s", "C8": "f"}.get(lab)
            if pfx:
                for s in _segs(by[f]["words"], by[f]["dur"], f, lab, pfx):
                    segs[s["id"]] = s
        sc = {s.get("label"): s for s in skrip.get("scripts") or []}
        hookA = str((sc.get("HS1") or {}).get("hook", {}).get("say") or "")
        s3 = [s for s in segs.values() if s["id"][0] == "s"]
        loop, loops = None, {}
        if v2:   # setiap take: ayat hook (pertama) diulang di hujung = loop
            for vl, px in POOL2.items():
                tk = sorted((s for s in segs.values() if s["id"][0] == px), key=lambda s: s["in"])
                tk = [s for s in tk if s["flag"] != "filler"]
                if len(tk) >= 3:
                    for s in tk[-2:]:
                        if _cov(s["say"], tk[0]["say"]) >= 0.45:
                            loops[vl] = s["id"]
                    if vl in loops:
                        segs[loops[vl]]["flag"] = "loop"
            s3 = []
        if s3:   # Mira sebut hook A semula di hujung V3 (untuk loop)
            a_txt = " ".join(s["say"] for s in segs.values() if s["id"][0] == "a") or hookA
            for s in s3[-2:]:
                if a_txt and _cov(s["say"], a_txt) >= 0.45:
                    loop = s["id"]
            if loop:
                segs[loop]["flag"] = "loop"
        # 4. B-roll
        _step(ctx, 58, "Pilih B-roll close-up (brollpick)")
        cfiles = [f for f, l in labels.items() if re.match(r"^C[1-7]?$", l)]
        picks, sheet_img = {}, ""
        if cfiles and os.path.exists(VENV_EDIT):
            bdir = os.path.join(folder, "sb", "broll")
            os.makedirs(bdir, exist_ok=True)
            oj, sh = os.path.join(bdir, "picks.json"), os.path.join(bdir, "sheet.jpg")
            r = subprocess.run([VENV_EDIT, os.path.join(TPL, "cut-tools/brollpick.py"), oj] + [os.path.join(folder, f) for f in cfiles] +
                               ["--len", "2.5", "--top", "12", "--sheet", sh], capture_output=True, text=True, timeout=1500)
            if r.returncode == 0 and os.path.exists(oj):
                for i, pk in enumerate(json.load(open(oj)).get("picks") or []):
                    f = os.path.relpath(pk["file"], folder) if os.path.isabs(pk["file"]) else pk["file"]
                    if not os.path.exists(os.path.join(folder, f)):
                        f = os.path.basename(pk["file"])
                    lab = labels.get(f, "C")
                    nm = next((s.get("shot") for s in skrip.get("shots") or [] if s.get("id") == lab), "")
                    picks["k%d" % (i + 1)] = {"file": f, "in": round(float(pk["in"]), 2), "out": round(float(pk["out"]), 2), "score": round(float(pk.get("score") or 0), 2),
                                              "lab": (lab + " " + nm).strip()}
                sheet_img = sh if os.path.exists(sh) else ""
            else:
                W.log.warning("brollpick gagal: %s", (r.stderr or r.stdout)[-300:])
        # pelan video (label / akaun dikunci ikut skrip)
        short = re.sub(r"\s+", " ", str(prod.get("name") or name)).strip().upper()
        short = " ".join(short.split()[:3])[:24]
        banned, reviews = _nota_bits(prod)
        videos = []
        for s in skrip.get("scripts") or []:
            kind = s.get("kind") or ("faceless" if s.get("label") == "HS4" else "hs" if str(s.get("label", "")).startswith("HS") else "cerita")
            v = {"label": s.get("label"), "kind": kind, "acc": s.get("acc") or "miracikcit", "gaya": s.get("gaya") or "", "ttOnly": bool(s.get("ttOnly")),
                 "title": s.get("title") or s.get("label"), "hookType": s.get("hookType") or "", "plan": None}
            if v2 and kind == "faceless":
                v["why"] = "Faceless guna VO: rakam VO dalam tab VO dulu (video dibina lepas VO ada)"
            elif v2 and kind == "hs" and ("H" + str(v["label"])[2:]) not in labels.values():
                v["why"] = "Take %s tak dijumpai dalam footage" % v["label"]
            elif kind == "faceless" and "C8" not in labels.values():
                v["why"] = "Take faceless C8 tiada, HS4 tak boleh dibuat"
            videos.append(v)
        fsc = next((x for x in skrip.get("scripts") or [] if x.get("kind") == "faceless" and x.get("vo")), None)
        if v2 and fsc:   # HS4 faceless: VO dirakam asing, masuk senarai tab VO (VO.wav ke <kad>/VO/ bila dihantar)
            try:   # 7 Dis 2026: kad dah dibuat masa skrip siap (worker.vo_card_hs4); di sini paut ke folder sebenar dan ambil VO yang dirakam awal
                import vo as VOM
                vid = W.vo_card_hs4(sheet, prod, "", skrip.get("voId") or "", stage, name, ayat=False)
                cur = sheet.call("dget", path="vo/" + vid).get("doc") or {}
                ch = VOM.ambil_tunggu(cur, stage, name)
                if ch:
                    VOM._merge(sheet, vid, ch)
            except Exception as e:
                W.log.info("VO faceless tak dapat ditulis (%s)", e)
        plan = {"id": ctx.sid, "key": key, "stage": stage, "fname": name, "name": prod.get("name") or name, "short": short, "product": pid, "item": iid,
                "labels": labels, "segs": segs, "picks": picks, "loopSeg": loop, "loopSegs": loops, "v2": v2, "cdur": cdur, "csay": {t["f"]: ("" if _noise(t["words"]) else t["text"][:70]) for t in takes}, "videos": videos, "banned": banned, "reviews": reviews, "miss": [],
                "photos": [], "bag": skrip.get("bagLabel") or "", "notes": []}
        lf = (item.get("listing") or {}).get("folder") or ""
        try:
            _, ld = W.listing_folder(prod.get("name") or name, lf)
            if os.path.isdir(ld):
                plan["photos"] = sorted(os.path.join(ld, f) for f in os.listdir(ld) if f.lower().endswith((".jpg", ".jpeg", ".png")))[:4]
        except Exception:
            pass
        names = {"V4": "V4 take Cerita", "V1": "V1 hook A", "V2": "V2 hook B", "V3": "V3 take Hard Sell", "C8": "C8 faceless"}
        if v2:
            plan["miss"] = ["Take HS%s tak dijumpai (cakap depan kamera)" % m[1:] for m in miss]
        else:
            plan["miss"] = [("C8 faceless tiada: HS4 tak boleh dibuat (shoot take tangan sahaja)" if m == "C8" else "%s tiada dalam folder" % names.get(m, m)) for m in miss]
            if skrip.get("noskrip"):
                plan["miss"] = [m for m in plan["miss"] if not m.startswith(("V1", "V2", "C8"))]   # tanpa skrip: hook diambil dari take, tiada HS4
        if not picks:
            plan["miss"].append("Tiada B-roll close-up yang lulus brollpick: video guna A-roll sahaja")
        # 5. Claude
        _step(ctx, 66, "Claude susun 4 video (Sonnet)")
        need = [v for v in videos if v["kind"] in HS_KINDS and not v.get("why")]
        vtxt = "\n".join("- %s · @%s%s · hook jenis %s · skrip hook: %s" % (v["label"], v["acc"], " · TikTok sahaja" if v["ttOnly"] else "", v["hookType"] or "-",
                                                                         str(((sc.get(v["label"]) or {}).get("hook") or {}).get("say") or "")) for v in need)
        res, usage = {}, {}
        try:
            prompt = (PLAN_PROMPT2 if v2 else PLAN_PROMPT).format(name=plan["name"], bag=plan["bag"] or "-", banned="; ".join(banned) or "-", reviews="; ".join(reviews) or "(tiada)",
                                        vids=vtxt, segs=_segtxt(list(segs.values())), picks=_picktxt(picks),
                                        sheet=("Contact sheet B-roll (3 frame setiap pick, label k1.. ikut susunan): baca SEKALI dengan tool Read: %s. Buang pick yang produk tak penuh dalam frame, kabur, orang masuk / keluar frame (letak dalam bad_picks).\n" % sheet_img) if sheet_img else "")
            j, usage = _claude(W, cfg, prompt, read_dir=os.path.dirname(sheet_img) if sheet_img else None)
            plan["badPicks"] = [str(x) for x in (j.get("bad_picks") or [])]
            plan["notes"] = [str(x)[:160] for x in (j.get("notes") or [])][:5]
            for jv in j.get("videos") or []:
                v = next((x for x in need if x["label"] == jv.get("label")), None)
                if v:
                    res[v["label"]] = _clean_vplan(plan, v, jv)
        except Exception as e:
            W.log.warning("sb_hs Claude gagal, guna pelan asas: %s", e)
            plan["notes"].append("Claude tak jawab (%s): pelan asas dipakai, semak dulu" % str(e)[:80])
        fb = _fallback(plan)
        used = set()
        for v in need:
            vp = res.get(v["label"]) or fb.get(v["label"])
            if vp and vp["hooks"][0]["seg"] in used:   # pilihan pertama mesti lain setiap video
                vp["hooks"] = [h for h in vp["hooks"] if h["seg"] not in used] or vp["hooks"]
            if vp:
                used.add(vp["hooks"][0]["seg"])
            v["plan"] = vp
            if not vp:
                v["why"] = "Tak cukup ayat untuk video ni"
        plan["usage"] = usage
        if v2:
            try:
                if _vo_plan(W, cfg, plan, folder, skrip):
                    _step(ctx, 84, "Faceless: VO + aksi tangan")
            except Exception as e:
                W.log.warning("HS4 VO gagal: %s", e)
            plan["pickup"] = _pickup(plan, skrip, labels)
            _learn(W, sheet, plan, skrip)
        _step(ctx, 86, "Tulis storyboard + gambar babak")
        _publish(ctx, plan, folder, extra=None)
        if v2:
            ctx.merge(pickup=plan.get("pickup") or [])
        W.log.info("Storyboard Hard Sell siap: %s (%d video)", ctx.sid, len(need))
        try:
            W.push_send(sheet, "Storyboard siap", plan["name"] + ": buka app Editor", "")
        except Exception:
            pass
    except Exception as e:
        W.log.exception("sb_hs gagal: %s", ctx.sid)
        try:
            ctx.merge(status="error", msg=str(e)[:240], step="")
        except Exception:
            pass
    finally:
        with LOCK:
            BUSY.pop(ctx.sid, None)


# ---------------------------------------------------------------- Fasa C (30 Nov): HS4 faceless dari VO, rakam tambah, belajar cara Mira cakap
def _vo_src(W, folder):
    """VO faceless dalam <kad>/VO/VO-NN-*.wav (tab VO). Lebih dari satu bahagian = disambung ikut nombor."""
    d = os.path.join(folder, "VO")
    fs = sorted(f for f in os.listdir(d) if re.match(r"VO-\d+.*\.wav$", f, re.I)) if os.path.isdir(d) else []
    if not fs:
        return None
    if len(fs) == 1:
        return os.path.join("VO", fs[0])
    out = os.path.join(folder, "sb", "vo_all.wav")
    os.makedirs(os.path.dirname(out), exist_ok=True)
    if not os.path.exists(out) or os.path.getmtime(out) < max(os.path.getmtime(os.path.join(d, f)) for f in fs):
        ff, _ = _ff(W)
        lst = os.path.join(folder, "sb", "vo_list.txt")
        open(lst, "w").write("".join("file '%s'\n" % os.path.join(d, f).replace("'", "'\\''") for f in fs))
        subprocess.run([ff, "-v", "error", "-y", "-f", "concat", "-safe", "0", "-i", lst, "-c", "copy", out], check=True, capture_output=True, timeout=300)
    return os.path.join("sb", "vo_all.wav")


def _vo_plan(W, cfg, plan, folder, skrip):
    """Pelan HS4 faceless dari VO + pick aksi tangan. 0 token. Pulang True bila video VO dapat dibuat."""
    v = next((x for x in plan["videos"] if x["kind"] == "faceless"), None)
    rel = _vo_src(W, folder)
    if not v or not rel:
        return False
    if not plan.get("picks"):
        v["why"] = "VO ada, tapi tiada aksi tangan (close-up senyap) yang lulus brollpick"
        return False
    path = os.path.join(folder, rel)
    info = _probe(W, path)
    words = _tx(W, cfg, path, info, os.path.join(folder, "sb", "tx"))
    for k in [k for k in plan["segs"] if k.startswith("v")]:
        plan["segs"].pop(k)
    segs = [x for x in _segs(words, info["dur"], rel, "VO", "v") if x["flag"] not in ("filler",)]
    for x in segs:
        plan["segs"][x["id"]] = x
    ok = [x["id"] for x in segs if x["flag"] not in ("harga", "ulang")]
    if not ok:
        v["why"] = "VO tak ada ayat yang boleh dipakai"
        return False
    sc = next((x for x in skrip.get("scripts") or [] if x.get("kind") == "faceless"), {}) or {}
    act = [str(a).upper() for a in sc.get("actions") or []]
    picks = [k for k, pk in plan["picks"].items() if k not in plan.get("badPicks", [])]
    picks.sort(key=lambda k: (0 if (plan["picks"][k].get("lab") or "").split(" ")[0] in act else 1, -plan["picks"][k].get("score", 0)))
    kw = []
    for x in segs:
        for m in KW_RE.finditer(x["say"]):
            w = m.group(0).lower()
            if not w.isdigit() and w not in kw:
                kw.append(w)
    txt = str((sc.get("hook") or {}).get("text") or "") or plan["segs"][ok[0]]["say"][:48]
    v["plan"] = {"vo": rel, "hooks": [{"seg": ok[0], "text": txt[:60], "type": sc.get("hookType") or ""}], "body": ok[1:], "top2": "PROMO MURAH",
                 "kw": kw[:6], "broll": [], "listing": "", "comment": "", "note": "Faceless: VO kau + aksi tangan berganti", "picks": picks}
    v.pop("why", None)
    return True


def _pickup(plan, skrip, labels):
    """Rakam tambah (1 minit): ayat pendek untuk take yang tiada / tak lengkap, supaya tak perlu shoot semula semua."""
    sc = {x.get("label"): x for x in skrip.get("scripts") or []}
    out = []
    for vl, px in POOL2.items():
        s = sc.get(vl)
        if not s:
            continue
        mine = [x for x in plan["segs"].values() if x["id"][0] == px]
        if not mine:
            out.append({"k": vl, "why": "Take tiada", "lines": [str((s.get("hook") or {}).get("say") or "")] + [str(x) for x in s.get("lines") or []]})
            continue
        said = " ".join(x["say"] for x in mine).lower()
        if not re.search(r"beg kuning|tekan|link|promo", said):
            out.append({"k": vl, "why": "Tiada ayat penutup (CTA)", "lines": [str(s.get("cta") or "Tengah promo, link ada kat bio.")]})
    f = next((x for x in skrip.get("scripts") or [] if x.get("kind") == "faceless" and x.get("vo")), None)
    v4 = next((x for x in plan["videos"] if x["kind"] == "faceless"), None)
    if f and v4 and not (v4.get("plan") or {}).get("vo"):
        out.append({"k": f.get("label") or "HS4", "why": "VO faceless belum dirakam (tab VO)", "lines": [str(x) for x in f["vo"]], "vo": 1})
    return out


def _learn(W, sheet, plan, skrip):
    """Belajar cara Mira cakap: ayat sebenar dari take HS (bukan ulang / filler) + ayat skrip yang Mira langsung tak sebut."""
    try:
        say = [x["say"] for x in sorted(plan["segs"].values(), key=lambda x: (x["f"], x["in"]))
               if x["id"][0] in "abc" and not x["flag"] and len(x["say"].split()) >= 4][:30]
        drop = []
        for vl, px in POOL2.items():
            s = next((x for x in skrip.get("scripts") or [] if x.get("label") == vl), None)
            said = " ".join(x["say"] for x in plan["segs"].values() if x["id"][0] == px)
            if not s or not said:
                continue
            for ln in [str((s.get("hook") or {}).get("say") or "")] + [str(x) for x in s.get("lines") or []]:
                if ln and _cov(said, ln) < 0.3:
                    drop.append(ln)
        if say or drop:
            W.cakap_add(sheet, say=say, drop=drop[:10])
    except Exception as e:
        W.log.info("belajar cara cakap gagal: %s", e)


def vo_attach(sheet, W, cfg, key):
    """Dipanggil selepas VO faceless disimpan (vo.py): tambah HS4 ke storyboard sedia ada, tanpa Claude, video lain tak disentuh."""
    try:
        if not os.path.isdir(os.path.join(W.STUDIO_BASE, key)):
            return   # VO dirakam sebelum footage masuk (vo.TUNGGU): sb_hs ambil nanti
        key, stage, name, folder, sid = _load_ctx({"key": key}, sheet, W)
        pf = os.path.join(folder, "sb", "plan.json")
        if not os.path.exists(pf):
            return   # storyboard belum dibuat: sb_hs akan guna VO ni sendiri
        ctx = Ctx(sheet, W, sid)
        with PLOCK:
            plan = json.load(open(pf))
        prod = sheet.call("dget", path="products/" + str(plan.get("product") or "")).get("doc") or {}
        skrip = prod.get("skrip") or {}
        if not plan.get("v2") or not _vo_plan(W, cfg, plan, folder, skrip):
            return
        plan["pickup"] = _pickup(plan, skrip, plan.get("labels") or {})
        _publish(ctx, plan, folder, only=next((x["label"] for x in plan["videos"] if x["kind"] == "faceless"), "HS4"))
        ctx.merge(pickup=plan["pickup"])
        try:
            W.push_send(sheet, "Faceless siap", plan["name"] + ": video VO masuk storyboard", "")
        except Exception:
            pass
    except Exception as e:
        W.log.exception("vo_attach gagal: %s (%s)", key, e)


# ---------------------------------------------------------------- sb_hook / sb_redo (Claude, satu video)
def _trial_tip(sheet):
    """Trial Reels Auto (30 Nov): pelajaran trial yang Mira lulus, jadi panduan pilih hook."""
    try:
        import igpost
        ap = igpost.approved(sheet)
    except Exception:
        return ""
    t = ""
    if ap.get("hooks"):
        t += "\nHook yang menang dalam Trial Reels Mira (pilih ayat yang paling dekat gayanya): " + " | ".join(ap["hooks"][-6:])
    if ap.get("avoid"):
        t += "\nElak (kalah dalam trial): " + " | ".join(ap["avoid"][-3:])
    return t


def _plan_of(inp, sheet, W):
    key, stage, name, folder, sid = _load_ctx(inp, sheet, W)
    pf = os.path.join(folder, "sb", "plan.json")
    if not os.path.exists(pf):
        raise RuntimeError("Storyboard belum dibuat untuk projek ni")
    return json.load(open(pf)), folder, Ctx(sheet, W, sid)


def job_sb_hook(inp, sheet, cfg, W):
    plan, folder, ctx = _plan_of(inp, sheet, W)
    k = str(inp.get("k") or "")
    ctx.vid(k, busy="hook", bt0=_now(), err="")
    threading.Thread(target=_one_run, args=(ctx, plan, folder, k, cfg, "hook", ""), daemon=True).start()
    return {"id": ctx.sid}


def job_sb_redo(inp, sheet, cfg, W):
    plan, folder, ctx = _plan_of(inp, sheet, W)
    k = str(inp.get("k") or "")
    ctx.vid(k, busy="redo", bt0=_now(), err="")
    threading.Thread(target=_one_run, args=(ctx, plan, folder, k, cfg, "redo", re.sub(r"\s+", " ", str(inp.get("note") or "")).strip()[:500]), daemon=True).start()
    return {"id": ctx.sid}


def _one_run(ctx, plan, folder, k, cfg, mode, note):
    W = ctx.W
    try:
        v = next((x for x in plan["videos"] if x["label"] == k and x.get("plan")), None)
        if not v:
            raise RuntimeError("Video %s tiada dalam storyboard" % k)
        if v["plan"].get("vo"):
            raise RuntimeError("Video ni guna VO: rakam VO semula dalam tab VO untuk tukar ayat (storyboard dikemaskini sendiri)")
        pfx = POOL2.get(k, "-") if plan.get("v2") else "f" if v["kind"] == "faceless" else "abs"
        segs = [s for s in plan["segs"].values() if s["id"][0] in pfx]
        vp = v["plan"]
        if mode == "hook":
            others = [x["plan"]["hooks"][0]["seg"] for x in plan["videos"] if x.get("plan") and x is not v]
            j, u = _claude(W, cfg, HOOK_PROMPT.format(label=k, name=plan["name"], have=", ".join("%s (%s)" % (h["seg"], h["text"]) for h in vp["hooks"]),
                                                     others=", ".join(others) or "-", segs=_segtxt(segs), trial=_trial_tip(sheet)))
            got = _clean_vplan(plan, v, {"hooks": j.get("hooks"), "body": vp["body"], "top2": vp["top2"], "kw": vp["kw"], "broll": vp["broll"],
                                         "listing": vp["listing"], "comment": vp["comment"]}) or {}
            new = [h for h in got.get("hooks") or [] if h["seg"] not in [x["seg"] for x in vp["hooks"]]]
            if not new:
                raise RuntimeError("Claude tak jumpa hook baru dari take ni")
            vp["hooks"] = (vp["hooks"] + new)[:6]
            vp["body"] = [x for x in vp["body"]]
        else:
            j, u = _claude(W, cfg, REDO_PROMPT.format(label=k, name=plan["name"], note=note or "(tiada nota: cuba susunan lain yang lebih padat)",
                                                     hook=vp["hooks"][0]["seg"], body=", ".join(vp["body"]), segs=_segtxt(segs), picks=_picktxt(plan["picks"])))
            got = _clean_vplan(plan, v, j)
            if not got:
                raise RuntimeError("Jawapan Claude tak boleh dipakai")
            first = got["hooks"][0]["seg"]   # hook pilihan lain dikekalkan selepas hook baru (Tukar hook masih ada pilihan)
            got["hooks"] = (got["hooks"] + [h for h in vp["hooks"] if h["seg"] not in [x["seg"] for x in got["hooks"]] and h["seg"] not in got["body"]])[:6]
            v["plan"] = got
        with PLOCK:   # gabung dengan plan.json terkini (video lain mungkin berubah sementara Claude jawab)
            pf = os.path.join(folder, "sb", "plan.json")
            fresh = json.load(open(pf))
            for i, x in enumerate(fresh["videos"]):
                if x["label"] == k:
                    fresh["videos"][i] = v
            plan = fresh
            json.dump(plan, open(pf, "w"), ensure_ascii=False)
        old = next((x for x in ctx.get().get("vids") or [] if x.get("k") == k), {})
        keep = {"busy": "", "err": "", "usage": u}
        if mode == "redo":
            keep.update(st="draf", old=1 if old.get("vid") else 0, hook=0)
        else:
            keep.update(hook=len(vp["hooks"]) - len(new))   # terus pilih hook baru yang pertama
            if old.get("st") not in ("sedia", "build"):
                keep["st"] = "draf"
        _publish(ctx, plan, folder, only=k)
        ctx.vid(k, **keep)
        try:   # pilihan hook Mira dalam app ikut senarai hook baru
            sel = ctx.sheet.call("dget", path="sbsel/" + ctx.sid).get("doc") or {}
            sel[k] = keep.get("hook", 0)
            ctx.sheet.call("dset", path="sbsel/" + ctx.sid, data=sel)
        except Exception:
            pass
    except Exception as e:
        W.log.exception("sb_%s gagal: %s %s", mode, ctx.sid, k)
        try:
            ctx.vid(k, busy="", err=str(e)[:200])
        except Exception:
            pass


# ---------------------------------------------------------------- sb_ok: lulus -> draf (0 token)
def job_sb_ok(inp, sheet, cfg, W):
    plan, folder, ctx = _plan_of(inp, sheet, W)
    ks = [str(k) for k in (inp.get("ks") or [])] or [v["label"] for v in plan["videos"] if v.get("plan")]
    hooks = inp.get("hooks") if isinstance(inp.get("hooks"), dict) else {}
    try:
        sel = sheet.call("dget", path="sbsel/" + ctx.sid).get("doc") or {}
    except Exception:
        sel = {}
    d = ctx.get()
    fresh = lambda v: v.get("st") == "build" and _now() - (v.get("bt0") or 0) < 40 * 60000
    ks = [k for k in ks if not any(v.get("k") == k and fresh(v) for v in d.get("vids") or [])]   # dah dalam giliran: jangan bina dua kali
    for v in d.get("vids") or []:
        if v.get("k") in ks and v.get("st") not in ("kurang", "cerita"):
            hi = hooks.get(v["k"], sel.get(v["k"], v.get("hook", 0)))
            v.update(st="build", pct=3, step="Menunggu giliran", err="", hook=int(hi or 0), okAt=_now(), bt0=_now())
    ctx.put(d)
    threading.Thread(target=_ok_run, args=(ctx, plan, folder, ks, hooks, sel), daemon=True).start()
    return {"id": ctx.sid, "ks": ks}


def _words_for(plan, folder, files, kw):
    """words.json mod talking-head: masa = offsets[fail] + saat dalam fail. Kata kunci video ni = hl 1 (kuning dalam caption)."""
    offs, words, cum = {}, [], 0.0
    cache = os.path.join(folder, "sb", "tx")
    for f in files:
        if f in offs:
            continue
        offs[f] = round(cum, 3)
        try:
            ws = json.load(open(os.path.join(cache, os.path.basename(f) + ".json")))["words"]
        except Exception:
            ws = []
        dur = max([w["e"] for w in ws] + [0.0])
        try:
            dur = max(dur, float(subprocess.run(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", os.path.join(folder, f)],
                                                capture_output=True, text=True, timeout=60).stdout.strip() or 0))
        except Exception:
            pass
        for w in ws:
            x = {"t": w["t"], "s": round(offs[f] + w["s"], 3), "e": round(offs[f] + w["e"], 3)}
            if (w.get("p") or 1) < 0.5:
                x["unsure"] = True
            c = re.sub(r"[^\w]", "", w["t"]).lower()
            if c in kw or (c.isdigit() and len(c) <= 3):
                x["hl"] = 1
            words.append(x)
        cum += dur + 1.0
    return words, offs


def _ok_vo(ctx, plan, folder, v, k, pi, hs):
    """Lulus HS4 faceless (Fasa C): prep_vo (buang senyap + perkataan, 0 token) -> project.json mod VO.
    Klip = aksi tangan (pick brollpick) berganti 2-3 s sepanjang VO. Tajuk masa hook sahaja + caption kuning sama macam HS lain."""
    vp = v["plan"]
    ed = os.path.join(folder, "editor", _slug(k))
    os.makedirs(ed, exist_ok=True)
    env = dict(os.environ, PATH="/opt/homebrew/opt/ffmpeg-full/bin:/opt/homebrew/bin:/usr/local/bin:" + os.environ.get("PATH", ""))
    r = subprocess.run([sys.executable, os.path.join(TPL, "reel-page-template/prep_vo.py"), os.path.join(folder, vp["vo"]), ed],
                       capture_output=True, text=True, timeout=1800, env=env)
    if r.returncode != 0:
        raise RuntimeError("prep_vo: " + (r.stderr or r.stdout)[-200:])
    wj = json.load(open(os.path.join(ed, "words.json")))
    kw = set(vp.get("kw") or [])
    for w in wj.get("words") or []:
        c = re.sub(r"[^\w]", "", str(w.get("t") or "")).lower()
        if c in kw:
            w["hl"] = 1
    wj["words"], hlx = sus_kw(wj.get("words") or [])
    json.dump(wj, open(os.path.join(ed, "words.json"), "w"), ensure_ascii=False)
    _, fp = _ff(ctx.W)
    dur = float(subprocess.run([fp, "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", os.path.join(ed, "vo_cut.m4a")],
                               capture_output=True, text=True, timeout=60).stdout.strip() or 0)
    P = [plan["picks"][x] for x in vp.get("picks") or [] if x in plan["picks"]] or list(plan["picks"].values())
    if not P:
        raise RuntimeError("Tiada aksi tangan untuk video VO")
    clips, t, n = [], 0.0, 0
    while t < dur - 0.05:
        pk = P[n % len(P)]
        n += 1
        room = max(1.0, float((plan.get("cdur") or {}).get(pk["file"], pk["out"] + 0.5)) - pk["in"] - 0.1)
        d = round(min(dur - t, 2.6 if n > 1 else 2.0, room), 2)
        clips.append({"file": pk["file"], "in": pk["in"], "out": round(pk["in"] + d, 3)})
        t += d
    used = {(c["file"], c["in"]) for c in clips}
    pool = [{"file": pk["file"], "in": pk["in"], "out": pk["out"]} for pk in plan["picks"].values() if (pk["file"], pk["in"]) not in used]
    ww, nh = wj.get("words") or [], len((vp["hooks"][0]["text"] or "").split())   # tajuk masa hook sahaja (Mira 13 Dis 2026)
    hd = float(ww[min(nh, len(ww)) - 1].get("e") or 3) if ww and nh else 3.0
    title = {"k": "e-gtype", "t": 0, "d": round(min(dur, max(1.5, min(hd, 6.0))), 2), "x": .5, "y": .14, "s": .2, "a": plan["short"], "text": vp["top2"]}
    acc = "@" + v["acc"]
    Pj = {"title": "Edit %s %s · %s · HARD · faceless VO" % (plan["short"], k, acc), "src": os.path.relpath(folder, ed), "vo": "vo_cut.m4a", "words": "words.json",
          "hook": vp["hooks"][0]["text"], "clips": clips, "pool": pool, "handle": 1.0, "stickers": [title],
          "zooms": [{"t": 0.05, "z": 1.12, "k": "punch"}], "capInit": {"capMode": "single", "capSize": 1.6, "hlPlace": "cap", "hlMode": "manual", "hlx": hlx},
          "style": gs_default(ctx, folder), "series": {"part": pi + 1, "total": len(hs)}, "kind": "hs"}
    if plan.get("photos"):
        Pj["photos"] = plan["photos"]
    Pj["style"], Pj["capInit"] = cap_pick(Pj["style"], Pj["capInit"], folder, pi)
    pj = os.path.join(ed, "project.json")
    json.dump(Pj, open(pj, "w"), ensure_ascii=False, indent=1)
    return ed, pj


def _ok_talk(ctx, plan, folder, v, k, pi, hs, hi, sb, part):
    """Lulus video bercakap (HS1-3): sb_to_project -> project.json mod talking-head (kod asal _ok_run)."""
    order, T, h, cl = _order(plan, v, hi)
    ed = os.path.join(folder, "editor", _slug(k))
    os.makedirs(ed, exist_ok=True)
    ap = {"status": "approved", "parts": {part["id"]: {"order": order, "off": [], "hook": chr(65 + hi), "status": "approved"}}}
    apf = os.path.join(folder, "sb", "approval-%s.json" % _slug(k))
    json.dump(ap, open(apf, "w"), ensure_ascii=False, indent=1)
    pj = os.path.join(ed, "project.json")
    # stiker e-cut / listing / komen ikut hook yang dipilih: salinan sb.json khas video ni (sb.json kongsi tak diubah)
    part = dict(part, stickers=[{kk: x for kk, x in s.items() if not kk.startswith("_")} for s in _overlays(plan, v, cl, T)])
    sbv = os.path.join(folder, "sb", "sb-%s.json" % _slug(k))
    json.dump(dict(sb, parts=[part]), open(sbv, "w"), ensure_ascii=False, indent=1)
    r = subprocess.run([sys.executable, os.path.join(TPL, "storyboard-template/sb_to_project.py"), sbv, apf, pj, "--part", part["id"]],
                       capture_output=True, text=True, timeout=900)
    if r.returncode != 0:
        raise RuntimeError("sb_to_project: " + (r.stderr or r.stdout)[-200:])
    P = json.load(open(pj))
    vp = v["plan"]
    words, offs = _words_for(plan, folder, [c["file"] for c in P["clips"]], set(vp["kw"]))
    kwt = [w["s"] - offs[c["file"]] - c["in"] + c["t"] for c in cl for w in words
           if w.get("hl") and offs.get(c["file"]) is not None and offs[c["file"]] + c["in"] <= w["s"] < offs[c["file"]] + c["out"]]
    words, hlx = sus_kw(words, cl, offs)
    json.dump({"words": words}, open(os.path.join(ed, "words.json"), "w"), ensure_ascii=False)
    acc = "@" + v["acc"]
    zooms = [{"t": 0.05, "z": 1.12, "k": "punch"}]
    for n, c in enumerate(cl[1:], 1):   # setiap cut dalam shot sama tukar skala (100 % <-> 112-118 %)
        if n % 2 == 1 and c["t"] > 2.5:
            zooms.append({"t": round(c["t"] + 0.05, 2), "z": 1.14, "k": "push" if n % 4 == 1 else "punch"})
    for t in sorted(kwt)[1::3][:3]:   # zoom ringkas pada kata kunci
        if t > 3 and all(abs(t - z["t"]) > 1.8 for z in zooms):
            zooms.append({"t": round(t - 0.1, 2), "z": 1.16, "k": "punch"})
    zooms.sort(key=lambda z: z["t"])
    hd = cl[1]["t"] if len(cl) > 1 else T   # tajuk masa hook sahaja (Mira 13 Dis 2026)
    title = {"k": "e-gtype", "t": 0, "d": round(min(T, max(1.5, hd)), 2), "x": .5, "y": .14, "s": .2, "a": plan["short"], "text": vp["top2"]}
    P.update(title="Edit %s %s · %s · HARD%s" % (plan["short"], k, acc, " · TikTok sahaja" if v.get("ttOnly") else ""),
             hook=h["text"], talk=True, offsets=offs, words="words.json", zooms=zooms,
             stickers=[title] + [s for s in P.get("stickers", []) if not s.get("end")],
             capInit={"capMode": "single", "capSize": 1.6, "hlPlace": "cap", "hlMode": "manual", "hlx": hlx}, style=gs_default(ctx, folder),
             series={"part": pi + 1, "total": len(hs)}, kind="hs")
    P["style"], P["capInit"] = cap_pick(P["style"], P["capInit"], folder, pi)
    if plan.get("photos"):
        P["photos"] = plan["photos"]
    P.pop("voScript", None)
    json.dump(P, open(pj, "w"), ensure_ascii=False, indent=1)
    return ed, pj, acc


def _ok_run(ctx, plan, folder, ks, hooks, sel):
    W, sheet = ctx.W, ctx.sheet
    with LOCK:
        q = OKQ.setdefault(ctx.sid, threading.Lock())
    q.acquire()
    try:
        sbjson = os.path.join(folder, "sb", "sb.json")
        trk = sheet.call("dget", path="editor/" + ctx.sid).get("doc") or {}
        for k in ks:
            with PLOCK:   # plan terkini (Buat semula / hook baru selepas Lulus ditekan) -> part sb.json dibina semula dari plan
                plan = json.load(open(os.path.join(folder, "sb", "plan.json")))
                sb = json.load(open(sbjson))
                hs = [x for x in plan["videos"] if x.get("plan")]
                v = next((x for x in hs if x["label"] == k), None)
                if not v:
                    continue
                pi = hs.index(v)
                own = str(((sel.get("txt") or {}) if isinstance(sel.get("txt"), dict) else {}).get(k) or "").strip()[:80]
                if own and not v["plan"].get("vo"):   # 1 Dis (Mira): teks hook tulis sendiri ganti teks hook yang dipilih; ayat pembuka (suara) kekal
                    hi0 = int(hooks.get(k, sel.get(k, 0)) or 0)
                    hk = v["plan"].get("hooks") or []
                    if hk:
                        hk[max(0, min(hi0, len(hk) - 1))]["text"] = own
                part = _sbpart(plan, v, pi)
                sb["parts"] = [part if (x.get("title") or "").split(" ·")[0] == k else x for x in sb.get("parts") or []]
                if part not in sb["parts"]:
                    sb["parts"].append(part)
                json.dump(sb, open(sbjson, "w"), ensure_ascii=False, indent=1)
            dv = next((x for x in ctx.get().get("vids") or [] if x.get("k") == k), {})
            hi = int(hooks.get(k, sel.get(k, dv.get("hook", 0))) or 0)
            hi = max(0, min(hi, len(v["plan"]["hooks"]) - 1))
            try:
                ctx.vid(k, st="build", pct=8, step="Susun klip ikut storyboard", err="")
                if v["plan"].get("vo"):
                    ed, pj = _ok_vo(ctx, plan, folder, v, k, pi, hs)
                    acc = "@" + v["acc"]
                else:
                    ed, pj, acc = _ok_talk(ctx, plan, folder, v, k, pi, hs, hi, sb, part)
                ctx.vid(k, pct=22, step="Sediakan video untuk editor")
                env = dict(os.environ, EDPWA="0", PATH="/opt/homebrew/opt/ffmpeg-full/bin:/opt/homebrew/bin:/usr/local/bin:" + os.environ.get("PATH", ""))
                page = os.path.join(ed, "page")   # page berasingan dari project.json (make_page salin br/ dari folder project ke page)
                r = subprocess.run([sys.executable, os.path.join(TPL, "reel-page-template/make_page.py"), pj, page], capture_output=True, text=True, timeout=3600, env=env)
                if r.returncode != 0:
                    raise RuntimeError("make_page: " + (r.stderr or r.stdout)[-200:])
                ctx.vid(k, pct=55, step="Hantar ke app Editor")
                vt = "%s %s" % (plan["name"], k)
                r = subprocess.run([sys.executable, os.path.join(HOME, "edpwa.py"), page, "--title", vt, "--project", pj], capture_output=True, text=True, timeout=3600)
                if r.returncode != 0:
                    raise RuntimeError("edpwa: " + (r.stderr or r.stdout)[-200:])
                sys.path.insert(0, HOME)
                import edpwa
                vid = edpwa.vid_of(page)
                ctx.vid(k, pct=72, step="Render draf 720x1280", vid=vid, dt0=_now())
                doc = sheet.call("dget", path="edpwa/" + vid).get("doc") or {}
                doc["draft"] = {"status": "proses", "at": _now()}
                sheet.call("dset", path="edpwa/" + vid, data=doc)
                W._ed_draft_run(sheet, vid, doc)
                dr = (sheet.call("dget", path="edpwa/" + vid).get("doc") or {}).get("draft") or {}
                if dr.get("status") == "sedia":
                    ctx.vid(k, st="sedia", pct=100, step="", draft=dr.get("id") or "", old=0)
                else:
                    ctx.vid(k, st="sedia", pct=100, step="", err="Editor sedia, tapi draf gagal: " + str(dr.get("msg") or "")[:120], old=0)
                parts_t = [p for p in (trk.get("parts") or []) if isinstance(p, dict) and p.get("id") != k]
                parts_t.append({"id": k, "name": "%s · %s" % (k, acc), "status": "Draf", "url": ""})
                trk = sheet.call("dget", path="editor/" + ctx.sid).get("doc") or trk
                trk.update({"name": trk.get("name") or plan["name"], "folder": plan["key"], "parts": sorted(parts_t, key=lambda p: str(p.get("id"))),
                            "videos": max(int(trk.get("videos") or 0), len(plan["videos"])), "status": "Draf", "updated": _now(), "sb": ctx.sid})
                trk.setdefault("created", _now())
                sheet.call("dset", path="editor/" + ctx.sid, data=trk)
            except Exception as e:
                W.log.exception("sb_ok gagal: %s %s", ctx.sid, k)
                ctx.vid(k, st="error", pct=0, step="", err=str(e)[:200])
    finally:
        q.release()
