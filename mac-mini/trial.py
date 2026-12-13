"""Trial Reels IG (29 Nov 2026, Mira): setiap video final dapat dua versi untuk Trial Reels Instagram.

  Trial A = zoom 1.05x (IG baca macam upload baru)
  Trial B = hook baru: 2 saat pertama kabur + teks hook baru, kemudian video asal

Fail ke `00. SIAP POST/TRIAL REELS/` dan Drive `TO POST FINAL/TRIAL REELS`. Status dalam doc
`trials/<id>` (worker sahaja tulis); tick Posted / views / tarikh dalam `trialmeta/<id>` (app sahaja tulis).
Final yang dah ada masa mula (29 Nov) = `old` (video lama yang dah di feed). IG sahaja; peraturan opening
berbeza TAK terpakai untuk trial. Hook baru video lama dari `trial_seed.json`; video baru: Claude (Sonnet) sekali.
0 token untuk render. Ujian: TRIAL_SRC / TRIAL_OUT / TRIAL_NOUP=1.

30 Nov 2026 (Trial Reels Auto, Mira lulus): tambah Trial B2 / B3 (hookb, hookc: hook lain untuk video sama) dan
Trial C (hookx: peluang kedua bila A, B1, B2, B3 semua bawah separuh biasa). B2 / B3 / C hanya dirender bila langkah
tu ada dalam doc `trauto/plan` (jimat Drive). Hook ditulis Claude Sonnet dengan pelajaran yang Mira lulus
(igpost.approved). Hasil post IG (igpost.py) disimpan dalam `e.ig[k]` dan keluar dalam doc trials.
"""
import json, os, re, shutil, subprocess, sys, tempfile, threading, time

HOME = os.path.dirname(os.path.abspath(__file__))
STATE = os.environ.get("TRIAL_STATE") or os.path.join(HOME, "trial_state.json")
SEED = os.path.join(HOME, "trial_seed.json")
SRC = os.environ.get("TRIAL_SRC") or os.path.expanduser("~/Desktop/WORK 2026/CLAUDE EDITS/00. SIAP POST")
OUT = os.environ.get("TRIAL_OUT") or os.path.join(SRC, "TRIAL REELS")
NOUP = os.environ.get("TRIAL_NOUP") == "1"
FONT = os.path.join(HOME, "fonts", "DMSans[opsz,wght].ttf")
VEXT = (".mp4", ".mov", ".m4v")
STEPS = ("zoom", "hook", "hookb", "hookc", "hookx")
LAZY = ("hookb", "hookc", "hookx")   # render hanya bila ada dalam trauto/plan
# 11 Dis 2026 (Mira, lakaran Trial 3): Mac buat trial sendiri tapi BREK bila bank penuh (21 trial belum post = 7 hari x 3)
# atau dah buat 4 hari ni. Trial B (hook) hanya dirender selepas Mira APPROVE hook dalam Studio (e.ok[k]); tiada lagi hook
# ditulis Claude secara auto. Skip dalam Studio = trialmeta.skipAll: semua fail trial video tu dibuang, Mac tak buat lagi.
BANK_MAX, DAY_MAX = 21, 4
TAG = {"zoom": "TRIAL-A-ZOOM", "hook": "TRIAL-B-HOOK", "hookb": "TRIAL-B2-HOOK", "hookc": "TRIAL-B3-HOOK", "hookx": "TRIAL-C-HOOK"}


def hook_of(e, k):
    return e.get("hook2", "") if k == "hook" else (e.get("hooks") or {}).get(k, "") if k in LAZY else ""
_lock = threading.RLock()
_run = {"busy": False, "t": 0}


def log(*a):
    print("[trial]", *a, flush=True)


def slug(fn):
    s = re.sub(r"\.(mp4|mov|m4v)$", "", fn, flags=re.I)
    s = re.sub(r"_FINAL$", "", s, flags=re.I)
    return re.sub(r"[^a-z0-9]+", "-", s.lower()).strip("-")[:60]


def nice(fn):
    s = re.sub(r"\.(mp4|mov|m4v)$", "", fn, flags=re.I)
    s = re.sub(r"_FINAL$", "", s, flags=re.I)
    s = re.sub(r"(?<=[a-z])(?=[A-Z])", " ", s)
    return re.sub(r"[_-]+", " · ", s).strip()


def load():
    try:
        with open(STATE) as fh:
            return json.load(fh)
    except Exception:
        return None


def save(st):
    tmp = STATE + ".tmp"
    with open(tmp, "w") as fh:
        json.dump(st, fh, ensure_ascii=False, indent=1)
    os.replace(tmp, STATE)


def seeds():
    try:
        return json.load(open(SEED))
    except Exception:
        return {}


def finals():
    out = {}
    if not os.path.isdir(SRC):
        return out
    for fn in os.listdir(SRC):
        full = os.path.join(SRC, fn)
        if fn.startswith(".") or not fn.lower().endswith(VEXT) or not os.path.isfile(full):
            continue
        if time.time() - os.path.getmtime(full) < 120:
            continue   # masih ditulis
        out[fn] = full
    try:   # final dah post yang dipindah ke PERTAMA (posted.py): kekal, bukan "gone"
        import posted
        for fn, full in posted.archived().items():
            out.setdefault(fn, full)
    except Exception:
        pass
    # 7 Dis 2026: klip POV ada satu ayat tetap atas video dan tiada VO, jadi tiada versi Trial (hook baru bertindih ayat)
    return {fn: full for fn, full in out.items() if not re.match(r"Pov[A-Z]", fn)}


def src_of(fn):
    p = os.path.join(SRC, fn)
    if os.path.exists(p):
        return p
    try:
        import posted
        return posted.archived().get(fn) or p
    except Exception:
        return p


def probe(path):
    r = subprocess.run(["ffprobe", "-v", "error", "-select_streams", "v:0", "-show_entries", "stream=width,height",
                        "-show_entries", "format=duration", "-of", "json", path], capture_output=True, text=True)
    d = json.loads(r.stdout or "{}")
    s = (d.get("streams") or [{}])[0]
    return int(s.get("width") or 1080), int(s.get("height") or 1920), float((d.get("format") or {}).get("duration") or 0)


def _enc(src, out, vf=None, extra_in=(), fc=None):
    cmd = ["ffmpeg", "-y", "-v", "error", "-i", src, *extra_in]
    if fc:
        cmd += ["-filter_complex", fc, "-map", "[v]"]
    else:
        cmd += ["-vf", vf, "-map", "0:v:0"]
    cmd += ["-map", "0:a:0?", "-c:v", "h264_videotoolbox", "-b:v", "12M", "-maxrate", "16M", "-pix_fmt", "yuv420p",
            "-c:a", "aac", "-b:a", "192k", "-movflags", "+faststart", out]
    r = subprocess.run(cmd, capture_output=True, text=True)
    if r.returncode or not os.path.exists(out) or os.path.getsize(out) < 10000:
        raise RuntimeError("ffmpeg gagal: " + (r.stderr or "")[-300:])


def render_zoom(src, out):
    w, h, _ = probe(src)
    zw, zh = int(round(w * 1.05 / 2)) * 2, int(round(h * 1.05 / 2)) * 2
    _enc(src, out, vf=f"scale={zw}:{zh}:flags=lanczos,crop={w}:{h},setsar=1")


def hook_png(text, w, h, path, set_font=None):
    """set_font (30 Nov 2026) = laluan TTF fon Set Gaya video tu (gsfont.final_set); tiada = DM Sans macam biasa."""
    from PIL import Image, ImageDraw, ImageFilter, ImageFont
    size = int(w * 0.088)
    font = None
    if set_font:
        try:
            font = ImageFont.truetype(set_font, size)
        except Exception:
            font = None
    if font is None:
        font = ImageFont.truetype(FONT, size)
        try:
            font.set_variation_by_axes([size / 2.5 if size < 60 else 40, 800])
        except Exception:
            pass
    maxw = int(w * 0.74)   # safe zone x 120-960 pada 1080
    words, lines, cur = text.split(), [], ""
    d0 = ImageDraw.Draw(Image.new("L", (w, h)))
    for wd in words:
        t = (cur + " " + wd).strip()
        if d0.textlength(t, font=font) <= maxw or not cur:
            cur = t
        else:
            lines.append(cur)
            cur = wd
    if cur:
        lines.append(cur)
    lh = int(size * 1.12)
    top = int(h * 0.40) - (lh * len(lines)) // 2   # tengah safe zone y 220-1440
    sh = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    ds = ImageDraw.Draw(sh)
    tx = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    dt = ImageDraw.Draw(tx)
    for i, ln in enumerate(lines):
        x = (w - dt.textlength(ln, font=font)) / 2
        y = top + i * lh
        ds.text((x, y + size * 0.05), ln, font=font, fill=(0, 0, 0, 170))
        dt.text((x, y), ln, font=font, fill=(255, 255, 255, 255))
    sh = sh.filter(ImageFilter.GaussianBlur(size * 0.12))
    Image.alpha_composite(sh, tx).save(path)


def render_hook(src, out, text):
    w, h, _ = probe(src)
    with tempfile.TemporaryDirectory(prefix="trial-") as tmp:
        png = os.path.join(tmp, "hook.png")
        sf = None
        try:   # fon hook ikut Set Gaya video asal, kalau direkod masa render final
            import gsfont
            g = gsfont.final_set(src)
            sf = gsfont.ttf(g["f"], g.get("w"), g.get("i")) if g else None
        except Exception:
            sf = None
        hook_png(text, w, h, png, sf)
        fc = ("[0:v]split=2[base][b];"
              "[b]trim=0:2.3,setpts=PTS-STARTPTS,gblur=sigma=38,eq=brightness=-0.13:saturation=0.85,format=yuva420p,"
              "fade=t=out:st=1.8:d=0.5:alpha=1[bl];"
              "[base][bl]overlay=eof_action=pass[v1];"
              "[1:v]format=rgba,fade=t=in:st=0:d=0.15:alpha=1,fade=t=out:st=1.8:d=0.4:alpha=1[tx];"
              "[v1][tx]overlay=eof_action=pass,format=yuv420p[v]")
        _enc(src, out, extra_in=["-loop", "1", "-framerate", "30", "-t", "2.3", "-i", png], fc=fc)


OPEN = os.path.join(HOME, "trial_open.json")
WM = os.path.expanduser("~/.claude/assets/watermark-miracikcit.png")


# 7 Dis 2026 (Mira: "stop dulu production"): fail ni ada = tiada render / hook trial baru. Sambung = buang fail ni. Trial yang dah post tetap dikemas.
PAUSE = os.path.join(HOME, "trial_pause")


def paused():
    return os.path.exists(PAUSE)


def push_pause(sheet):
    """Beritahu app (trauto/prod) bila status berhenti / sambung berubah."""
    p = paused()
    if NOUP or sheet is None or _run.get("pz") == p:
        return
    sheet.call("dset", path="trauto/prod", data={"paused": p, "at": int(time.time() * 1000)})
    _run["pz"] = p


def open_of(eid, k):
    """Resipi pembukaan baru (7 Dis 2026, Mira lulus): trial_open.json["<id>|<langkah>"]. Tiada = None (cara lama, kabur)."""
    try:
        return json.load(open(OPEN)).get("%s|%s" % (eid, k))
    except Exception:
        return None


def _open_png(text, size, col, y, path):
    from PIL import Image, ImageDraw, ImageFilter, ImageFont
    fp = os.path.expanduser("~/.claude/assets/capcut-fonts/Poppins-800.ttf")
    im = Image.new("RGBA", (1080, 1920), (0, 0, 0, 0))
    sh = im.copy()
    a, b = ImageDraw.Draw(im), ImageDraw.Draw(sh)
    f = ImageFont.truetype(fp, size)
    while a.textlength(text, font=f) > 820:
        size -= 2
        f = ImageFont.truetype(fp, size)
    x = (1080 - a.textlength(text, font=f)) / 2
    b.text((x, y + 5), text, font=f, fill=(0, 0, 0, 210), stroke_width=5, stroke_fill=(0, 0, 0, 150))
    a.text((x, y), text, font=f, fill=col)
    Image.alpha_composite(sh.filter(ImageFilter.GaussianBlur(9)), im).save(path)


def render_open(src, out, r, text):
    """Pembukaan lama (0..join) DIGANTI: shot bersih dari raw + ayat kuat VO final (a..b) + hook 2 baris, kemudian video asal.
    r = {h, a, b, join, l1, l2, c2, t2, shots: [[fail, saat, panjang, crop, x, y], ...]}"""
    l1, l2 = r["l1"], r["l2"]
    if text != r["h"]:          # Mira tukar teks dalam app: dua perkataan akhir jadi baris besar
        w = text.split()
        l1, l2 = " ".join(w[:-2]) or text, " ".join(w[-2:]) if len(w) > 2 else ""
    a, b, join = r["a"], r["b"], r["join"]
    D, t2, n = b - a, r.get("t2", 0), len(r["shots"])
    for s in r["shots"]:
        if not os.path.exists(s[0]):
            raise RuntimeError("raw tak dijumpai (sambung PERTAMA): " + s[0])
    with tempfile.TemporaryDirectory(prefix="trial-") as tmp:
        p1, p2 = os.path.join(tmp, "1.png"), os.path.join(tmp, "2.png")
        _open_png(l1, 84, "#ffffff", 240, p1)
        _open_png(l2 or " ", 150, r.get("c2", "#fff07a"), 335, p2)
        inp, fc = [], ""
        for i, (f, t, L, c, x, y) in enumerate(r["shots"], 1):
            inp += ["-ss", str(t), "-t", "%.3f" % L, "-i", f]
            fc += (f"[{i}:v]fps=30,crop=iw*{c}:ih*{c}:iw*{x}:ih*{y},scale=1080:1920:flags=lanczos,eq=brightness=0.04:contrast=1.06:saturation=1.3,"
                   "unsharp=5:5:0.5,scale=w='trunc(1080*(1+0.05*t)/2)*2':h='trunc(1920*(1+0.05*t)/2)*2':eval=frame:flags=bicubic,"
                   f"crop=1080:1920,setsar=1,format=yuv420p[s{i}];")
        for q in (p1, p2):
            inp += ["-loop", "1", "-framerate", "30", "-t", "%.3f" % D, "-i", q]
        inp += ["-i", WM]
        fc += "".join(f"[s{i}]" for i in range(1, n + 1)) + f"concat=n={n}:v=1:a=0[o];[{n+3}:v]scale=514:514[w];[o][w]overlay=283:1347[o1];[o1][{n+1}:v]overlay=0:0[o2];"
        fc += (f"[o2][{n+2}:v]overlay=x=0:y='if(lt(t-{t2},0.16),-40*(1-(t-{t2})/0.16),0)':enable='gte(t,{t2})',trim=0:{D:.3f},setpts=PTS-STARTPTS,format=yuv420p[hv];"
               f"[0:v]trim=start={join},setpts=PTS-STARTPTS,fps=30,scale=1080:1920,setsar=1,format=yuv420p[mv];")
        if r.get("own"):     # 11 Dis 2026: suara dari klip raw itu sendiri (klip hook Hard Sell yang Mira sebut)
            fc += (f"[1:a]atrim=0:{D:.3f},asetpts=PTS-STARTPTS,aresample=48000,afade=t=in:d=0.03,afade=t=out:st={D-0.03:.3f}:d=0.03[ha];"
                   f"[0:a]atrim=start={join},asetpts=PTS-STARTPTS,aresample=48000,afade=t=in:d=0.02[ma];")
        else:
            fc += (f"[0:a]asplit[p][q];[p]atrim={a}:{b},asetpts=PTS-STARTPTS,afade=t=in:d=0.03,afade=t=out:st={D-0.03:.3f}:d=0.03[ha];"
                   f"[q]atrim=start={join},asetpts=PTS-STARTPTS,afade=t=in:d=0.02[ma];")
        fc += "[hv][ha][mv][ma]concat=n=2:v=1:a=1[v][au]"
        cmd = ["ffmpeg", "-y", "-v", "error", "-i", src, *inp, "-filter_complex", fc, "-map", "[v]", "-map", "[au]", "-c:v", "h264_videotoolbox",
               "-b:v", "12M", "-maxrate", "16M", "-pix_fmt", "yuv420p", "-c:a", "aac", "-b:a", "192k", "-movflags", "+faststart", out]
        g = subprocess.run(cmd, capture_output=True, text=True)
        if g.returncode or not os.path.exists(out) or os.path.getsize(out) < 10000:
            raise RuntimeError("ffmpeg gagal: " + (g.stderr or "")[-300:])


_ap = {"t": 0, "v": {}}


def _approved(sheet):
    """Pelajaran Trial Reels yang Mira lulus (cache 10 minit)."""
    if sheet is None:
        return {}
    if time.time() - _ap["t"] > 600:
        try:
            import igpost
            _ap["v"] = igpost.approved(sheet)
        except Exception:
            _ap["v"] = {}
        _ap["t"] = time.time()
    return _ap["v"]


_TX = os.path.join(os.path.dirname(os.path.abspath(__file__)), "cache", "trial_tx.json")


def _norm(t):
    return re.sub(r"[^a-z0-9 ]+", " ", str(t).lower()).split()


def transkrip(e, W):
    """Apa yang Mira SEBUT dalam video final (Whisper Mac mini, 0 token), disimpan dalam cache/trial_tx.json.
    Hook Trial B mesti datang dari sini (6 Dis 2026: hook 'masak dinner guna AI' untuk video review periuk)."""
    src = src_of(e.get("src") or "")
    try:
        key = "%s|%d" % (e.get("src"), int(os.path.getmtime(src)))
    except OSError:
        return ""
    try:
        C = json.load(open(_TX))
    except Exception:
        C = {}
    if key in C:
        return C[key]
    try:
        import icloud_local
        if not icloud_local.ensure_local(src):
            return ""
    except ImportError:
        pass
    try:
        with tempfile.TemporaryDirectory(prefix="trial-tx-") as tmp:
            _, segs = W.transcribe(W.to_wav(src, tmp), W.load_cfg())
        tx = " ".join(t for _, _, t in segs)[:2500]
    except Exception as ex:
        log("transkrip gagal:", e.get("src"), ex)
        return ""
    C = {k: v for k, v in C.items() if k.split("|")[0] != e.get("src")}
    C[key] = tx
    os.makedirs(os.path.dirname(_TX), exist_ok=True)
    json.dump(C, open(_TX, "w"), ensure_ascii=False)
    return tx


def hook_sah(hook, bukti, tx, produk=""):
    """Kod (bukan AI) semak hook Trial B. Lulus hanya bila: (1) bukti = petikan BERTURUT (>= 3 perkataan) dari transkrip;
    (2) setiap nombor dalam hook ada TEPAT dalam transkrip; (3) sekurang-kurangnya 40% perkataan isi hook (>= 4 huruf)
    ada dalam transkrip atau nama produk (padan 4 huruf pertama), supaya hook tak lari dari apa yang disebut."""
    T = _norm(tx)
    B = _norm(bukti)
    if len(B) < 3 or (" " + " ".join(B) + " ") not in (" " + " ".join(T) + " "):
        return False
    Ts = set(T)
    for num in re.findall(r"\d+", str(hook)):
        if num not in Ts:
            return False
    kenal = {w[:4] for w in T if len(w) >= 4} | {w[:4] for w in _norm(produk) if len(w) >= 4}
    isi = [w for w in _norm(hook) if len(w) >= 4]
    if isi and sum(1 for w in isi if w[:4] in kenal) < 0.4 * len(isi):
        return False
    return True


def gen_hooks(e, W, n=1, sheet=None, kind="baru"):
    """Claude (Sonnet) tulis n hook baru, suara Mira, berbeza dari semua hook yang dah ada untuk video ni.
    kind 'c' = peluang kedua: ikut gaya hook yang menang."""
    try:
        cfg = W.load_cfg()
        ada = [x for x in [e.get("hook0"), e.get("hook2")] + list((e.get("hooks") or {}).values()) if x]
        ap = _approved(sheet)
        tambah = ""
        if ap.get("hooks"):
            tambah += " Hook yang MENANG dalam Trial Reels Mira (tiru gaya, jangan salin): " + " | ".join(ap["hooks"][-8:]) + "."
        if ap.get("avoid"):
            tambah += " ELAK corak ni (kalah): " + " | ".join(ap["avoid"][-4:]) + "."
        if kind == "c":
            tambah += " Video ni kalah dalam trial sebelum ni: tulis hook yang SANGAT berbeza, ikut gaya hook yang menang."
        # 6 Dis 2026: nama fail sahaja buat Claude reka cerita ("masak guna AI"). Beri projek + larang dakwaan rekaan.
        proj = ""
        try:
            proj = json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "finals_src.json"))).get(e.get("src") or "") or ""
        except Exception:
            pass
        ai = bool(re.search(r"AI(?:[_-]\d+)?\.(mp4|mov|m4v)$", e.get("src") or "")) or proj.startswith("06. AI/")
        produk = re.sub(r"^AI\s+", "", os.path.basename(proj))
        if produk:
            tambah += f" Projek / produk: {produk} (folder {proj.split('/')[0]})."
        if ai:
            tambah += " Video ni review produk tu. Ia dibuat dengan avatar AI tapi AI BUKAN topik video: jangan sebut AI dalam hook."
        tx = transkrip(e, W)
        if tx:
            tambah += (" TRANSKRIP (apa yang Mira sebut dalam video ni): <<" + tx + ">>. Hook MESTI berdasarkan satu ayat dalam transkrip: "
                       "sudut baru boleh, fakta baru tak boleh. Tiada nombor, masa, harga atau hasil yang tak disebut dalam transkrip."
                       + (f" Transkrip ditaip mesin dan kadang salah dengar: nama produk yang betul ialah '{produk}', eja ikut ni dalam hook." if produk else ""))
        else:
            tambah += " Jangan reka dakwaan, angka, masa atau hasil yang tiada dalam maklumat di sini."
        prompt = (f"Tulis {n} teks hook baru (maks 7 perkataan setiap satu) untuk dipapar di 2 saat pertama reel Instagram @" + ("miracikcitjuga" if ai else "miracikcit") + ". "
                  "Suara Mira: rojak Melayu-English santai, punchy, cerita pengalaman sendiri, tak salesy, tiada emoji, tiada hashtag, "
                  "tiada 'anda' / 'korang pernah tak' / 'jom kita'. Setiap hook MESTI lain sudut dari hook yang dah ada dan dari satu sama lain."
                  f"{tambah} Video: {e.get('title')}. Hook yang dah ada: {' | '.join(ada) or '-'}. "
                  + ('Jawab JSON sahaja: {"hooks": [{"t": "teks hook", "bukti": "petikan TEPAT dari transkrip yang menyokong hook"}]}' if tx
                     else 'Jawab JSON sahaja: {"hooks": ["...", "..."]}'))
        out = []
        for cuba in range(2 if tx else 1):     # hook tanpa bukti ditolak oleh kod; satu cubaan lagi, kemudian biar kosong (dicuba pusingan depan)
            j = W.run_claude(prompt, cfg)["json"]
            hs = j.get("hooks") or ([j["hook"]] if j.get("hook") else [])
            for h in hs:
                t, b = (h.get("t"), h.get("bukti")) if isinstance(h, dict) else (h, "")
                t = str(t or "").strip().strip('"')[:70]
                if not t or t in out:
                    continue
                if tx and not hook_sah(t, b, tx, produk):
                    log("hook ditolak (tiada bukti dalam transkrip):", e.get("src"), "|", t, "|", str(b)[:80])
                    continue
                out.append(t)
            if len(out) >= n:
                break
        return out[:n]
    except Exception as ex:
        log("hook Claude gagal:", ex)
        return []


def gen_hook(e, W, sheet=None):
    h = gen_hooks(e, W, 1, sheet)
    return h[0] if h else ""


def _planned(sheet, cache={"t": 0, "v": set(), "c": set()}, want="v"):
    """Langkah (id|k) yang ada dalam trauto/plan app (7 hari ke depan). want="c" = senarai needC app."""
    if sheet is None or NOUP:
        return set()
    if time.time() - cache["t"] > 240:
        try:
            p = sheet.call("dget", path="trauto/plan").get("doc") or {}
            cache["v"] = {"%s|%s" % (i.get("id"), i.get("k")) for i in p.get("items") or []}
            cache["c"] = {str(x) for x in p.get("needC") or []}
        except Exception:
            pass
        cache["t"] = time.time()
    return cache[want]


def plan_c(sheet):
    """3 Dis 2026 (Mira): B2 / B3 hanya untuk video berpotensi. App kira dari views bacaan Ahad (trauto/views):
    Trial A dan B1 dua-dua bawah separuh biasa = id masuk `trauto/plan.needC` -> terus Trial C (hook gaya menang)."""
    ids = _planned(sheet, want="c")
    if not ids:
        return
    ch = []
    with _lock:
        st = load() or {}
        for eid in ids:
            e = st.get(eid)
            if e and not (e.get("needC") or e.get("cleared") or e.get("gone")):
                e["needC"] = True
                ch.append(eid)
        if ch:
            save(st)
    for eid in ch:
        put(sheet, eid, st[eid])
        log("Trial C diperlukan (A + B1 lemah)", eid)


def _proj(fn, cache={"t": 0, "v": {}}):
    """Folder projek video final (finals_src.json), supaya app boleh cari hook storyboard produk tu (0 token)."""
    if time.time() - cache["t"] > 300:
        try:
            cache["v"] = json.load(open(os.path.join(HOME, "finals_src.json")))
        except Exception:
            pass
        cache["t"] = time.time()
    return cache["v"].get(fn) or ""


def _sr(fn, cache={"t": 0, "v": {}}):
    """Baris Sheet video final (cache/final_rows.json, ditulis masa render final). 11 Dis 2026: nombor fail
    (GentingAwana_1) TAK sama nombor kad Sheet (GENTING AWANA 4), jadi app padan ikut baris ni dulu, bukan nama."""
    if time.time() - cache["t"] > 300:
        try:
            cache["v"] = json.load(open(os.path.join(HOME, "cache", "final_rows.json")))
        except Exception:
            pass
        cache["t"] = time.time()
    r = cache["v"].get(fn) or {}
    return {k: r[k] for k in ("tab", "row", "vid", "name") if r.get(k) is not None} if r.get("tab") else None


def _bank(st):
    """Trial siap yang belum post (fail masih ada)."""
    return sum(1 for e in st.values() if not e.get("cleared") and not e.get("skipAll")
               for s in (e.get("steps") or {}).values() if s.get("st") == "ready" and not s.get("purged") and (s.get("file") or s.get("drive")))


def _today_n():
    d = time.strftime("%Y-%m-%d")
    if _run.get("dd") != d:
        _run["dd"], _run["dn"] = d, 0
    return _run["dn"]


def doc_of(eid, e):
    return {"src": e["src"], "title": e.get("title"), "hook0": e.get("hook0", ""), "hook2": e.get("hook2", ""),
            "hooks": e.get("hooks") or {}, "needC": bool(e.get("needC")), "ig": e.get("ig") or {},
            "made": e["made"], "old": e.get("old", False), "gone": e.get("gone", False),
            "proj": _proj(e["src"]), "sr": _sr(e["src"]), "alts": [{"h": x["h"], "say": x.get("say", "")} for x in e.get("alts") or []], "ok": e.get("ok") or {}, "sugg": e.get("sugg") or [], "skipAll": bool(e.get("skipAll")),
            "steps": {k: {kk: v for kk, v in (e.get("steps") or {}).get(k, {}).items()} for k in STEPS},
            "updated": int(time.time() * 1000)}


def put(sheet, eid, e):
    if NOUP or sheet is None:
        return
    try:
        sheet.call("dset", path="trials/" + eid, data=doc_of(eid, e))
    except Exception as ex:
        log("dset gagal", eid, ex)


def _parent(sheet, cache={}):
    if "id" not in cache:
        cache["id"] = sheet.call("dpath", base="studio", path=["TO POST FINAL", "TRIAL REELS"], share=True)["id"]
    return cache["id"]


def _trash(path):
    if path and os.path.exists(path):
        dst = os.path.expanduser("~/.Trash/" + os.path.basename(path))
        if os.path.exists(dst):
            dst = dst[:-4] + "-" + str(int(time.time())) + dst[-4:]
        shutil.move(path, dst)


def sync_entries(W=None):
    """Tambah final baru ke state. Kali pertama (tiada state) = semua final sedia ada ditanda old."""
    with _lock:
        st = load()
        first = st is None
        st = st or {}
        fs = finals()
        sd = seeds()
        hooks = {}
        try:
            hooks = W.final_hooks() if W else {}
        except Exception:
            pass
        for fn, full in fs.items():
            eid = slug(fn)
            if eid in st:
                if st[eid].get("gone"):
                    st[eid]["gone"] = False
                continue
            m = re.match(r"(.+?)_(\d+)\.", fn)
            nk = lambda x: re.sub(r"[^a-z0-9]", "", str(x).lower())
            h0 = hooks.get(nk(m.group(1)) + "|" + m.group(2), "") if m else ""
            st[eid] = {"src": fn, "title": nice(fn), "hook0": h0, "hook2": sd.get(fn, ""),
                       "made": int(os.path.getmtime(full) * 1000), "old": first, "steps": {k: {"st": "wait"} for k in STEPS}}
        for eid, e in st.items():
            if e["src"] not in fs and not e.get("gone"):
                e["gone"] = True
        save(st)
        return st


def work(sheet, W=None):
    st = sync_entries(W)
    try:
        refresh_alts(sheet, W)
        st = load() or st
    except Exception as ex:
        log("alts gagal", ex)
    os.makedirs(OUT, exist_ok=True)
    for eid in sorted(st, key=lambda k: -st[k]["made"]):   # terbaru dulu, sama macam jadual app
        for k in STEPS:
            if paused():
                return
            with _lock:
                st = load()
                e = st[eid]
                s = e["steps"].setdefault(k, {"st": "wait"})
                src = src_of(e["src"])
                if e.get("cleared") or e.get("skipAll"):
                    break
                if s.get("purged") or not os.path.exists(src):
                    continue
                if k != "zoom" and not open_of(eid, k):
                    # 11 Dis 2026: hook dah approve tapi shot pembuka belum dipilih = beritahu app (bukan ralat)
                    if (e.get("ok") or {}).get(k) and s.get("st") not in ("ready", "needshot"):
                        _set(sheet, eid, k, st="needshot")
                    continue   # 7 Dis 2026 (Mira: gaya kabur "burok sungguh"): tiada resipi pembukaan baru = JANGAN render
                if k in LAZY and ("%s|%s" % (eid, k)) not in _planned(sheet) and s.get("st") != "ready":
                    continue
                if k == "hookx" and not e.get("needC"):
                    continue
                # 11 Dis 2026 (Mira): hook baru mesti Mira approve dulu. Tiada hook auto oleh Claude.
                if k != "zoom" and not ((e.get("ok") or {}).get(k) and hook_of(e, k)):
                    continue
                need = s.get("st") != "ready" or (k != "zoom" and s.get("h") != hook_of(e, k))
                if not need or e.get("gone") or s.get("st") == "error" and s.get("tries", 0) >= 2:
                    continue
                # brek: bank penuh atau dah cukup hari ni (render semula hook yang Mira tukar tak dikira)
                if s.get("st") != "ready" and (_bank(st) >= BANK_MAX or _today_n() >= DAY_MAX):
                    return
            base = re.sub(r"\.(mp4|mov|m4v)$", "", e["src"], flags=re.I)
            base = re.sub(r"_FINAL$", "", base, flags=re.I)
            out = os.path.join(OUT, f"{base}__{TAG[k]}.mp4")
            tmp_out = out[:-4] + ".part.mp4"
            try:
                _set(sheet, eid, k, st="render", pct=0)
                if k == "zoom":
                    render_zoom(src, tmp_out)
                else:
                    r = open_of(eid, k)
                    _set(sheet, eid, k, look="baru" if r else None)
                    if not r:
                        raise RuntimeError("Tiada resipi pembukaan baru")
                    render_open(src, tmp_out, r, hook_of(e, k))
                old = (load()[eid]["steps"].get(k) or {})
                if old.get("drive") and not NOUP:
                    try:
                        sheet.call("dtrash", id=old["drive"])
                    except Exception:
                        pass
                if os.path.exists(out):
                    _trash(out)
                os.replace(tmp_out, out)
                fid = ""
                if not NOUP and not _skip(eid):
                    _set(sheet, eid, k, st="upload", pct=0, file=os.path.basename(out))
                    last = {"t": 0}

                    def prog(p, eid=eid, k=k):
                        if time.time() - last["t"] > 8:
                            last["t"] = time.time()
                            _set(sheet, eid, k, st="upload", pct=p)
                    fid = W.drive_upload(sheet, out, _parent(sheet), progress=prog)
                _set(sheet, eid, k, st="ready", pct=100, file=os.path.basename(out), drive=fid,
                     h=hook_of(e, k) if k != "zoom" else None, at=int(time.time() * 1000), tries=0)
                if _skip(eid):     # 13 Dis: Mira tekan Skip masa render / upload masih jalan = hasil ni pun dibuang
                    put(sheet, eid, purge_step(sheet, eid, k) or (load() or {}).get(eid))
                    log("dibuang, Skip ditekan masa kerja", eid, k)
                    break
                _today_n()
                _run["dn"] += 1
                log("siap", eid, k)
            except Exception as ex:
                if os.path.exists(tmp_out):
                    os.remove(tmp_out)
                with _lock:
                    t = (load()[eid]["steps"].get(k) or {}).get("tries", 0) + 1
                _set(sheet, eid, k, st="error", err=str(ex)[:200], tries=t)
                log("gagal", eid, k, ex)


def _skip(eid):
    with _lock:
        return bool(((load() or {}).get(eid) or {}).get("skipAll"))


def _set(sheet, eid, k, **kw):
    with _lock:
        st = load()
        s = st[eid]["steps"].setdefault(k, {})
        for a, b in kw.items():
            if b is None:
                s.pop(a, None)
            else:
                s[a] = b
        save(st)
        e = st[eid]
    put(sheet, eid, e)


def quick(sheet, W):
    """Dipanggil dari gelung worker: setiap 5 minit, thread sendiri."""
    if _run["busy"] or time.time() - _run["t"] < 300:
        return
    _run["busy"] = True
    _run["t"] = time.time()

    def go():
        try:
            if not _run.get("pushed"):
                for eid, e in (sync_entries(W) or {}).items():
                    if not e.get("cleared"):
                        put(sheet, eid, e)
                _run["pushed"] = True
            try:
                sweep_posted(sheet)
            except Exception as ex:
                log("sweep gagal", ex)
            try:
                push_pause(sheet)
            except Exception as ex:
                log("push_pause gagal", ex)
            try:
                plan_c(sheet)
            except Exception as ex:
                log("plan_c gagal", ex)
            st0 = json.dumps(load(), sort_keys=True)
            work(sheet, W)
            st = load() or {}
            if json.dumps(st, sort_keys=True) != st0 or not _run.get("pushed"):
                for eid, e in st.items():
                    if not e.get("cleared"):
                        put(sheet, eid, e)
                _run["pushed"] = True
        except Exception as ex:
            log("tick gagal", ex)
        finally:
            _run["busy"] = False
    threading.Thread(target=go, daemon=True).start()


def job_trial_hook(inp, sheet, cfg, W):
    """App: Mira approve / tukar teks hook Trial B (11 Dis 2026: approve = e.ok[k]). Render bila production hidup."""
    eid, h = inp.get("id", ""), str(inp.get("hook", "")).strip()[:90]
    if not h:
        raise RuntimeError("Hook kosong")
    with _lock:
        st = load() or {}
        if eid not in st:
            raise RuntimeError("Video trial tak dijumpai")
        k = inp.get("k") or "hook"
        if k not in STEPS or k == "zoom":
            raise RuntimeError("Langkah salah")
        if k == "hook":
            st[eid]["hook2"] = h
        else:
            st[eid].setdefault("hooks", {})[k] = h
        st[eid].setdefault("ok", {})[k] = True
        st[eid]["steps"][k] = dict(st[eid]["steps"].get(k) or {}, st="wait", tries=0)
        save(st)
        e = st[eid]
    try:      # 11 Dis 2026: resipi pembuka dari klip yang aliran video dah pilih (0 token)
        build_open(eid, k, inp.get("alt"), W)
    except Exception as ex:
        log("resipi gagal", eid, k, ex)
    put(sheet, eid, e)
    _run["t"] = 0
    return {"ok": True}


def ig_set(sheet, eid, k, only_st=None, **kw):
    """igpost.py: simpan hasil post IG satu langkah (st posting|posted|error|check|manual, media, link, stats, win)."""
    with _lock:
        st = load() or {}
        e = st.get(eid)
        if not e:
            return False
        g = e.setdefault("ig", {}).setdefault(k, {})
        if only_st is not None and g.get("st") not in only_st:
            return False
        for a, b in kw.items():
            if b is None:
                g.pop(a, None)
            else:
                g[a] = b
        if not g:
            e["ig"].pop(k, None)
        save(st)
    put(sheet, eid, e)
    return True  # 3 Dis: sahkan tanda cubaan terbit sudah disimpan.


def check_c(sheet, base):
    """Trial C (peluang kedua): A, B1, B2, B3 semua dah ada stats hari ke-3 dan semua bawah separuh biasa."""
    ch = []
    with _lock:
        st = load() or {}
        for eid, e in st.items():
            if e.get("needC") or e.get("cleared") or e.get("gone"):
                continue
            ig = e.get("ig") or {}
            gs = [ig.get(k) or {} for k in ("zoom", "hook", "hookb", "hookc")]
            if not all((g.get("stats") or {}).get("d3") for g in gs):
                continue
            if all((g["stats"]["d3"].get("views") or 0) < base.get(g.get("acc"), 3000) / 2 for g in gs):
                e["needC"] = True
                ch.append(eid)
        if ch:
            save(st)
    for eid in ch:
        put(sheet, eid, st[eid])
        log("Trial C diperlukan", eid)


def purge_step(sheet, eid, k):
    """Trial dah post (2 Dis 2026, Mira): fail Mac ke Trash + Drive ke tong sampah terus."""
    with _lock:
        st = load() or {}
        e = st.get(eid)
        s = (e or {}).get("steps", {}).get(k)
        if not s or s.get("purged") or not (s.get("file") or s.get("drive")):
            return None
        if s.get("file"):
            _trash(os.path.join(OUT, s["file"]))
        if s.get("drive") and not NOUP:
            try:
                sheet.call("dtrash", id=s["drive"])
            except Exception:
                pass
        s.update(purged=True, file="", drive="")
        save(st)
    log("dah post, dibuang", eid, k)
    return e


def sweep_posted(sheet):
    """Setiap 10 minit: langkah yang Mira tanda Posted (trialmeta) atau igpost dah post -> purge_step."""
    if NOUP or time.time() - _run.get("sw", 0) < 600:
        return
    _run["sw"] = time.time()
    st = load() or {}
    for eid, e in st.items():
        live = [k for k, s in (e.get("steps") or {}).items() if not s.get("purged") and (s.get("file") or s.get("drive"))]
        if not live or e.get("cleared") or e.get("skipAll"):
            continue
        p = {}
        try:
            m = sheet.call("dget", path="trialmeta/" + eid).get("doc") or {}
            p = m.get("p") or {}
        except Exception:
            continue
        ch = None
        if m.get("skipAll"):        # 11 Dis 2026: Skip dalam Studio (kalau job trial_skip tak sampai)
            ch = _purge_all(sheet, eid)
            if ch:
                put(sheet, eid, ch)
            continue
        for k in live:
            if (p.get(k) or {}).get("posted") or ((e.get("ig") or {}).get(k) or {}).get("st") == "posted":
                ch = purge_step(sheet, eid, k) or ch
        if ch:
            put(sheet, eid, ch)


def job_trial_clear(inp, sheet, cfg, W):
    """App: semua langkah siap -> buang fail trial (Mac ke Trash, Drive ke tong sampah) dan doc."""
    eid = inp.get("id", "")
    with _lock:
        st = load() or {}
        e = st.get(eid)
        if not e:
            raise RuntimeError("Video trial tak dijumpai")
        for k in STEPS:
            s = e["steps"].get(k) or {}
            if s.get("file"):
                _trash(os.path.join(OUT, s["file"]))
            if s.get("drive"):
                try:
                    sheet.call("dtrash", id=s["drive"])
                except Exception:
                    pass
        e["cleared"] = True
        e["steps"] = {}
        save(st)
    sheet.call("dset", path="trials/" + eid, data=None)
    return {"ok": True}


if __name__ == "__main__" and sys.argv[1:2] != ["buka"]:   # ujian: python3 trial.py <fail> <hook>
    import sys
    src, out = sys.argv[1], os.environ.get("TRIAL_OUT", "/tmp")
    render_zoom(src, os.path.join(out, "t_zoom.mp4"))
    render_hook(src, os.path.join(out, "t_hook.mp4"), sys.argv[2] if len(sys.argv) > 2 else "Ujian hook baru")
    print("OK")


def _purge_all(sheet, eid):
    ch = None
    with _lock:                  # 13 Dis: tanda DULU, supaya render yang siap masa pembuangan ni pun nampak Skip dan buang hasilnya
        st = load() or {}
        e = st.get(eid)
        if e and not e.get("skipAll"):
            e["skipAll"] = True
            save(st)
            ch = e
    for k in STEPS:
        ch = purge_step(sheet, eid, k) or ch
    return ch


def job_trial_skip(inp, sheet, cfg, W):
    """11 Dis 2026 (Mira): Skip sekali = buang semua fail trial video tu (Mac Trash, Drive tong). Mac tak buat lagi."""
    eid = inp.get("id", "")
    with _lock:
        if eid not in (load() or {}):
            raise RuntimeError("Video trial tak dijumpai")
    e = _purge_all(sheet, eid) or (load() or {}).get(eid)
    put(sheet, eid, e)
    return {"ok": True}


def job_trial_prod(inp, sheet, cfg, W):
    """11 Dis 2026: suis 'Mac buat trial sendiri' dalam Studio. on = buang trial_pause, off = cipta trial_pause."""
    if inp.get("on"):
        if os.path.exists(PAUSE):
            os.remove(PAUSE)
    else:
        open(PAUSE, "w").write("Studio " + time.strftime("%Y-%m-%d %H:%M"))
    _run["pz"] = None
    push_pause(sheet)
    _run["t"] = 0
    return {"ok": True, "paused": paused()}


def job_trial_sugg(inp, sheet, cfg, W):
    """Butang 'Cadang hook' (Claude Sonnet, Low): 3 hook dari transkrip video. Disimpan e.sugg, Mira pilih dalam Studio."""
    eid = inp.get("id", "")
    with _lock:
        e = (load() or {}).get(eid)
    if not e:
        raise RuntimeError("Video trial tak dijumpai")
    hs = gen_hooks(e, W, 3, sheet)
    if not hs:
        raise RuntimeError("Claude tak dapat hook yang ada bukti dalam video")
    with _lock:
        st = load() or {}
        st[eid]["sugg"] = hs
        save(st)
        e = st[eid]
    put(sheet, eid, e)
    return {"ok": True, "hooks": hs}



# ---------- 11 Dis 2026 (Mira "Okay bina"): pembuka Trial B datang dari aliran video baru, Mac 0 token ----------
# Hard Sell: storyboard dah ada 3 klip raw Mira sebut hook; satu dipakai final, yang lain jadi pembuka Trial B (suara klip itu sendiri).
# Creative: sesi One Shoot pilih hook + 2-3 shot raw bersih setiap video: `trial.py buka <oneshoot id> <k> '<json>'` -> trial_alts.json.
# Video lama tanpa storyboard / One Shoot = Trial A sahaja (Mira setuju 11 Dis).
ROOTS = [os.path.expanduser("~/Desktop/WORK 2026/CLAUDE EDITS"), "/Volumes/PERTAMA/WORK 2026/CLAUDE EDITS"]
ALTS = os.path.join(HOME, "trial_alts.json")
_SEGF = os.path.join(HOME, "cache", "trial_segs.json")
_ac = {"t": 0, "pov": {}}


def _rawp(proj, f):
    if f and os.path.isabs(f):
        if os.path.exists(f):
            return f
        f2 = f.replace(ROOTS[0], ROOTS[1])
        return f2 if os.path.exists(f2) else ""
    for rt in ROOTS:
        for q in (os.path.join(rt, proj, f), os.path.join(rt, proj, "RAW ASAL", f)):
            if os.path.exists(q):
                return q
    return ""


def _tid(proj):
    return "ed-f-" + re.sub(r"[^a-z0-9]", "", proj.lower())


def _part_of(sheet, proj, fn):
    """(id tracker / oneshoot, id bahagian) untuk fail final ni."""
    tid = _tid(proj) if proj else ""
    try:
        d = (sheet.call("dget", path="editor/" + tid).get("doc") or {}) if tid else {}
    except Exception:
        d = {}
    for p in d.get("parts") or []:
        if str(p.get("final") or "") == fn:
            return tid, str(p.get("id") or "")
    if time.time() - _ac["t"] > 3600:      # kad POV One Shoot (final terus, tiada Editor)
        try:
            docs = sheet.call("pull", since=0).get("docs", [])
            _ac["pov"] = {os.path.basename(str(x["d"].get("file") or "")): (x["d"].get("os"), x["d"].get("osk"))
                          for x in docs if x["p"].startswith("pov/") and x.get("d") and x["d"].get("os")}
            _ac["t"] = time.time()
        except Exception:
            pass
    return _ac["pov"].get(fn) or (None, None)


def _hs_alts(proj, pid):
    pid = pid.lower()
    for rt in ROOTS:
        sbd = os.path.join(rt, proj, "sb")
        f = os.path.join(sbd, "sb-%s.json" % pid)
        if os.path.exists(f):
            break
    else:
        return []
    try:
        part = (json.load(open(f)).get("parts") or [{}])[0]
        ap = json.load(open(os.path.join(sbd, "approval-%s.json" % pid)))
        used = (list((ap.get("parts") or {}).values()) or [{}])[0].get("hook") or "A"
    except Exception:
        return []
    clips = {c["id"]: c for c in part.get("clips") or []}
    hk = {h["id"]: h for h in part.get("hooks") or []}
    cu = clips.get((hk.get(used) or {}).get("shot"))
    try:     # panjang pembuka asal dalam final = klip pertama projek Editor
        c0 = (json.load(open(os.path.join(rt, proj, "editor", pid, "project.json"))).get("clips") or [{}])[0]
        join = round(float(c0["out"]) - float(c0["in"]), 3)
    except Exception:
        join = round(cu["out"] - cu["in"], 3) if cu else 0
    if join <= 0.5:
        return []
    out = []
    for h in part.get("hooks") or []:
        c = clips.get(h.get("shot"))
        if h.get("id") == used or not c or c is cu:
            continue
        raw = _rawp(proj, c["file"])
        D = round(c["out"] - c["in"], 3)
        if not raw or not (0.8 <= D <= 8):
            continue
        out.append({"h": str(h.get("text") or "").strip(), "say": str(h.get("first") or ""),
                    "rec": {"own": 1, "a": 0, "b": D, "join": join, "shots": [[raw, c["in"], D, 1, 0, 0]]}})
    return out


def _os_alts(proj, oid, k):
    try:
        L = json.load(open(ALTS)).get("%s|%s" % (oid, k)) or []
    except Exception:
        return []
    out = []
    for x in L:
        sh = [[_rawp(proj, s[0]), float(s[1]), float(s[2]), 1, 0, 0] for s in x.get("shots") or []]
        if sh and all(s[0] for s in sh) and x.get("h"):
            out.append({"h": x["h"], "say": x.get("say", ""), "rec": {"shots": sh, "say": x.get("say", "")}})
    return out


def refresh_alts(sheet, W=None):
    """Pilihan pembuka Trial B setiap video (cache 6 jam). Hook dah approve tapi tiada resipi = bina sekarang."""
    if sheet is None:
        return
    with _lock:
        st = load() or {}
    for eid, e in st.items():
        if e.get("cleared") or e.get("skipAll") or e.get("gone"):
            continue
        if time.time() - e.get("altsAt", 0) > 6 * 3600:
            proj = _proj(e["src"])
            al = []
            tid, pid = _part_of(sheet, proj, e["src"])     # final POV One Shoot tiada dalam finals_src: dicari ikut kad POV
            if pid:
                al = _hs_alts(proj, pid) if proj.startswith("01.") else _os_alts(proj, tid, pid)
            with _lock:
                st2 = load() or {}
                if eid not in st2:
                    continue
                ch = [x["h"] for x in st2[eid].get("alts") or []] != [x["h"] for x in al]
                st2[eid]["alts"], st2[eid]["altsAt"] = al, time.time()
                save(st2)
                e = st2[eid]
            if ch:
                put(sheet, eid, e)
        for k in STEPS[1:]:
            if (e.get("ok") or {}).get(k) and hook_of(e, k) and e.get("alts") and not open_of(eid, k):
                try:
                    build_open(eid, k, None, W)
                except Exception as ex:
                    log("resipi gagal", eid, k, ex)


def _fsegs(e, W):
    """Ayat dalam video final [(mula, tamat, teks)] (Whisper Mac mini, 0 token, cache ikut mtime)."""
    src = src_of(e.get("src") or "")
    try:
        key = "%s|%d" % (e.get("src"), int(os.path.getmtime(src)))
        C = json.load(open(_SEGF)) if os.path.exists(_SEGF) else {}
    except Exception:
        return []
    if key in C:
        return C[key]
    if W is None:
        return []
    with tempfile.TemporaryDirectory(prefix="trial-sg-") as tmp:
        _, segs = W.transcribe(W.to_wav(src, tmp), W.load_cfg())
    out = [[round(float(a), 2), round(float(b), 2), str(t).strip()] for a, b, t in segs]
    C = {kk: v for kk, v in C.items() if kk.split("|")[0] != e.get("src")}
    C[key] = out
    os.makedirs(os.path.dirname(_SEGF), exist_ok=True)
    json.dump(C, open(_SEGF, "w"), ensure_ascii=False)
    return out


def build_open(eid, k, alt, W=None):
    """Resipi trial_open.json["<id>|<k>"] dari pilihan pembuka (alts) + hook yang Mira approve."""
    with _lock:
        e = (load() or {}).get(eid) or {}
    h, al = hook_of(e, k), e.get("alts") or []
    if not h or not al:
        return None
    i = next((j for j, x in enumerate(al) if x["h"] == h), None)
    if i is None:
        i = alt if isinstance(alt, int) and 0 <= alt < len(al) else 0
    rec = dict(al[i]["rec"])
    if not rec.get("own"):     # Creative: suara = ayat final yang paling padan dengan `say`, tiada = suara pembuka asal
        segs = _fsegs(e, W)
        join = 2.5
        if segs and 1.2 <= segs[0][1] <= 4.5:
            join = round(segs[0][1], 3)
        want = set(_norm(rec.get("say") or al[i]["h"]))
        best, bs = None, 0.0
        for a, b, t in segs:
            sc = len(want & set(_norm(t))) / max(1, len(want))
            if a >= join - 0.1 and sc > bs:
                best, bs = (a, b), sc
        if best and bs >= 0.4:
            a, b = best[0], min(best[1], best[0] + 4.6)
            b = max(b, a + 1.8)
        else:
            a, b = 0.0, join
        L = round((b - a) / len(rec["shots"]) + 0.05, 3)
        rec.update(a=round(a, 2), b=round(b, 2), join=join, shots=[[s[0], s[1], max(L, 0.6), 1, 0, 0] for s in rec["shots"]])
    w = h.split()
    rec.update(h=h, l1=" ".join(w[:-2]) or h, l2=" ".join(w[-2:]) if len(w) > 2 else "", c2="#fff07a", t2=0, auto=True)
    with _lock:
        try:
            O = json.load(open(OPEN))
        except Exception:
            O = {}
        O["%s|%s" % (eid, k)] = rec
        tmp = OPEN + ".tmp"
        json.dump(O, open(tmp, "w"), ensure_ascii=False, indent=1)
        os.replace(tmp, OPEN)
    return rec


if __name__ == "__main__" and sys.argv[1:2] == ["buka"]:
    # One Shoot: python3 trial.py buka <oneshoot id> <k> '[{"h":"hook atas skrin","say":"ayat Mira dalam video","shots":[["<raw>",saat,panjang],...]}]'
    oid, k, js = sys.argv[2], sys.argv[3], json.loads(sys.argv[4])
    assert isinstance(js, list) and all(x.get("h") and x.get("shots") for x in js), "perlu senarai {h, say, shots}"
    with _lock:
        try:
            A = json.load(open(ALTS))
        except Exception:
            A = {}
        A["%s|%s" % (oid, k)] = js[:3]
        json.dump(A, open(ALTS, "w"), ensure_ascii=False, indent=1)
    print("OK", len(js[:3]), "pembuka Trial B disimpan untuk", oid, k)
