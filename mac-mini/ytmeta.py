#!/usr/bin/env python3
"""YouTube thumbnail + tajuk + description (5 Dis 2026, Mira lulus lakaran https://claude.ai/artifact/4vWmwqtz78D6hrQzoFigAA).

Untuk setiap Short (koleksi ytplan) dan video panjang yang dah export (ytlong st=export):
  1. frames  : 24 frame calon dari video, skor (tajam + muka + mata terbuka, cv2), 6 terbaik -> Drive TO POST FINAL/YOUTUBE/THUMBS (0 token)
  2. teks    : transkrip Whisper (0 token) + Claude Sonnet tulis tajuk, description, hook thumbnail (EN lalai, BM kalau lang=ms) ikut
               nota gaya Mira (settings/main ytStyle). Hanya isi medan kosong: tulisan Mira tak pernah ditimpa.
  3. thumb   : frame pilihan (fsel) + hook dalam fon Set Gaya video (gsfont.final_set) atau Mira Berus -> 1080x1920 / 1280x720 (0 token)
Medan doc: tm{frames,at,err,src} fsel hook thumb thumbKey desc lang ai{title,desc,hook,lang,at}.
quick() = gelung worker setiap 10 min (satu Claude call satu pusingan). job_yt_thumb = butang Studio (lukis semula / frame lain / tulis semula BM-EN).
"""
import json, os, re, shutil, subprocess, tempfile, threading, time

HOME = os.path.dirname(os.path.abspath(__file__))
LOCAL = os.path.join(HOME, "ytthumb")
SHORTS_EN = os.path.expanduser("~/Desktop/WORK 2026/CLAUDE EDITS/00. SIAP POST/YOUTUBE/SHORTS EN")
_run = {"busy": False, "t": 0}
_lock = threading.Lock()


def log(*a):
    print(time.strftime("%H:%M:%S"), "[ytmeta]", *a, flush=True)


def key_of(kind, id_):
    return (("L-" if kind == "long" else "S-") + re.sub(r"[^A-Za-z0-9]+", "", str(id_)))[:60]


def _col(kind):
    return "ytlong" if kind == "long" else "ytplan"


def get_doc(sheet, kind, id_):
    return sheet.call("dget", path=_col(kind) + "/" + id_).get("doc")


def merge(sheet, kind, id_, fields, only_empty=()):
    """Baca doc terkini, ubah medan kita sahaja. only_empty = medan yang ditulis hanya kalau Mira belum isi."""
    with _lock:
        cur = get_doc(sheet, kind, id_)
        if cur is None:
            return None
        for k, v in fields.items():
            if k in only_empty and str(cur.get(k) or "").strip():
                continue
            cur[k] = v
        cur["updated"] = int(time.time() * 1000)
        sheet.call("dset", path=_col(kind) + "/" + id_, data=cur)
        return cur


def _thumbs_dir(sheet, cache={}):
    if "id" not in cache:
        cache["id"] = sheet.call("dpath", base="studio", path=["TO POST FINAL", "YOUTUBE", "THUMBS"], share=True)["id"]
    return cache["id"]


# ---------------------------------------------------------------- cari video
def src_short(d):
    if d.get("en") and d["en"].get("file") and not d.get("ms"):
        p = os.path.join(SHORTS_EN, d["en"]["file"])
        if os.path.exists(p):
            return p
    try:
        import trial
        p = trial.src_of(d["id"])
        if p and os.path.exists(p):
            return p
    except Exception:
        pass
    return None


def src_long(d):
    p = d.get("export") or ""
    if p and os.path.exists(os.path.expanduser(p)):
        return os.path.expanduser(p)
    dd = os.path.expanduser(d.get("dir") or "")
    if not os.path.isdir(dd):
        return None
    c = [os.path.join(dd, f) for f in os.listdir(dd) if f.lower().endswith((".mp4", ".mov")) and not re.match(r"^\d", f)]
    c.sort(key=lambda p: os.path.getmtime(p), reverse=True)
    return c[0] if c else None


def _dur(W, src):
    fp = W.find_tool("ffprobe") or "ffprobe"
    try:
        return float(subprocess.run([fp, "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", src],
                                    capture_output=True, text=True, timeout=60).stdout.strip() or 0)
    except Exception:
        return 0


# ---------------------------------------------------------------- 1. frame terbaik
def _score(path):
    import cv2
    im = cv2.imread(path)
    if im is None:
        return -1
    g = cv2.cvtColor(im, cv2.COLOR_BGR2GRAY)
    h, w = g.shape
    sc = min(1.0, 480.0 / max(h, w))
    s = cv2.resize(g, (int(w * sc), int(h * sc)))
    sharp = cv2.Laplacian(s, cv2.CV_64F).var()
    bright = s.mean()
    score = min(sharp, 400) / 400 * 40
    score -= abs(bright - 130) / 130 * 15            # terlalu gelap / terang
    fc = cv2.CascadeClassifier(cv2.data.haarcascades + "haarcascade_frontalface_default.xml")
    ec = cv2.CascadeClassifier(cv2.data.haarcascades + "haarcascade_eye_tree_eyeglasses.xml")
    faces = fc.detectMultiScale(s, 1.15, 5, minSize=(int(s.shape[1] * 0.08),) * 2)
    if len(faces):
        x, y, fw, fh = max(faces, key=lambda f: f[2] * f[3])
        score += 30 + min(20, fw * fh / (s.shape[0] * s.shape[1]) * 200)
        eyes = ec.detectMultiScale(s[y:y + fh // 2 + fh // 6, x:x + fw], 1.1, 4)
        score += 15 if len(eyes) >= 2 else 6 if len(eyes) == 1 else 0
    return score


def make_frames(sheet, W, kind, d, jitter=0.0):
    id_ = d["id"]
    src = src_long(d) if kind == "long" else src_short(d)
    if not src:
        raise RuntimeError("Video not found on the Mac mini" + (" (put your CapCut export in the clips folder)" if kind == "long" else ""))
    try:   # fail iCloud belum dimuat turun ("Resource deadlock avoided"): minta muat turun dulu
        with open(src, "rb") as fh:
            fh.read(1)
    except OSError:
        subprocess.run(["brctl", "download", src], timeout=60)
        for _ in range(90):
            time.sleep(2)
            try:
                with open(src, "rb") as fh:
                    fh.read(1)
                break
            except OSError:
                pass
    k = key_of(kind, id_)
    out = os.path.join(LOCAL, k)
    new = out + ".new"
    shutil.rmtree(new, ignore_errors=True)
    os.makedirs(new, exist_ok=True)
    ff = W.find_tool("ffmpeg") or "ffmpeg"
    dur = _dur(W, src)
    tmp = tempfile.mkdtemp(prefix="ytf-")
    try:
        cand = []
        n = 24
        for i in range(n):
            t = max(0.4, dur * (0.12 + 0.84 * (i + jitter) / n)) if dur else 0.5 + i + jitter
            o = os.path.join(tmp, f"c{i:02d}.jpg")
            subprocess.run([ff, "-v", "error", "-y", "-ss", f"{t:.2f}", "-i", src, "-frames:v", "1", "-q:v", "2", o], timeout=120)
            if os.path.exists(o):
                cand.append((_score(o), i, o))
        if not cand:
            raise RuntimeError("Could not read frames from the video")
        cand.sort(reverse=True)
        pick = []
        for sc, i, o in cand:   # jarak sekurang-kurangnya 2 calon supaya 6 gambar berbeza
            if all(abs(i - j) >= 2 for _, j, _ in pick):
                pick.append((sc, i, o))
            if len(pick) == 6:
                break
        pick.sort(key=lambda p: p[1])
        parent = _thumbs_dir(sheet)
        old = (d.get("tm") or {}).get("frames") or []
        ids = []
        from PIL import Image
        for j, (_, _, o) in enumerate(pick):
            full = os.path.join(new, f"f{j}.jpg")
            shutil.copy(o, full)
            sm = os.path.join(tmp, f"s{j}.jpg")
            im = Image.open(o).convert("RGB")
            im.thumbnail((360, 360))
            im.save(sm, quality=82)
            ids.append(W.drive_upload(sheet, sm, parent, f"{k}_f{j}.jpg"))
        shutil.rmtree(out, ignore_errors=True)
        os.replace(new, out)
        for fid in old:
            try:
                sheet.call("dtrash", id=fid)
            except Exception:
                pass
        return {"frames": ids, "at": int(time.time() * 1000), "err": "", "src": os.path.basename(src)}, src
    finally:
        shutil.rmtree(tmp, ignore_errors=True)
        shutil.rmtree(new, ignore_errors=True)


# ---------------------------------------------------------------- 2. tajuk + description + hook
def _style(sheet):
    try:
        st = (sheet.call("dget", path="settings/main").get("doc") or {}).get("ytStyle") or {}
    except Exception:
        st = {}
    return st


def _transcript(W, cfg, src):
    tmp = tempfile.mkdtemp(prefix="ytw-")
    try:
        wav = W.to_wav(src, tmp)
        r = W.transcribe(wav, cfg)
        segs = r[1] if isinstance(r, tuple) else (r.get("segments") or [])
        txt = " ".join((s[2] if isinstance(s, (list, tuple)) else s.get("text", "")) for s in segs)
        return re.sub(r"\s+", " ", txt).strip()[:3000]
    except Exception as ex:
        log("transkrip gagal", ex)
        return ""
    finally:
        shutil.rmtree(tmp, ignore_errors=True)


PROMPT = """You write YouTube metadata for Mira (@miracikcit), a Malaysian home / lifestyle / family creator.
Video type: {kind}. File name: {name}.
{known}
What she says in the video (Malay voiceover, auto transcript, may have errors):
\"\"\"{tr}\"\"\"
{style}
Write in {lang}. {langnote}
Rules: title max 70 characters, curiosity + clear topic, no clickbait lies, no price numbers, never invent years or facts, at most one emoji.
Description: {desc_rule} End with 3-5 relevant hashtags on the last line{short_tag}.
Thumbnail hook: 2-4 big punchy words for the thumbnail (no emoji, not the same as the title).
Reply JSON only: {{"title":"...","desc":"...","hook":"..."}}"""


def write_text(sheet, W, cfg, kind, d, src, lang, keep=None):
    st = _style(sheet)
    style = ""
    if st.get("summary") or st.get("notes"):
        style = "HOW MIRA WRITES (learned from her edits, follow closely):\n" + str(st.get("summary") or "") + "\n" + "\n".join("- " + str(n) for n in (st.get("notes") or [])[:8])
    ex = st.get("examples") or []
    if ex:
        style += "\nHer own final versions:\n" + "\n".join("- " + str(e)[:300] for e in ex[:4])
    known = ""
    if keep:
        known = "Mira's current version (keep her meaning, only translate / adapt):\n" + json.dumps(keep, ensure_ascii=False)
    elif kind == "long" and (d.get("title") or d.get("desc")):
        known = "Existing notes from the edit session:\n" + str(d.get("title") or "") + "\n" + str(d.get("desc") or "")[:1200]
    tr = _transcript(W, cfg, src) if src else ""
    en = lang != "ms"
    p = PROMPT.format(kind="YouTube Short (vertical, under 60 s)" if kind != "long" else "long YouTube vlog (16:9)",
                      name=os.path.basename(str(d.get("id") or d.get("name") or "")), known=known, tr=tr or "(no transcript)",
                      style=style, lang="English" if en else "Malay (casual Malaysian, rojak English allowed like Mira)",
                      langnote="Main audience is international, keep Malaysian words only when they are the topic (e.g. place names)." if en else "",
                      desc_rule="2-3 short lines, warm and personal, first line hooks." if kind != "long" else "3-5 short lines, then 'Chapters:' with timestamps ONLY if they exist in the existing notes.",
                      short_tag=", include #shorts" if kind != "long" else "")
    o = W.run_claude(p, dict(cfg, claude_model=cfg.get("sb_model", "claude-sonnet-5-5")))
    j = o.get("json") or {}
    out = {k: re.sub(r"\s+$", "", str(j.get(k) or "")).strip() for k in ("title", "desc", "hook")}
    out["title"] = out["title"][:100]
    out["hook"] = " ".join(out["hook"].split()[:5]).upper()
    if not out["title"]:
        raise RuntimeError("Claude gave no title")
    return out, o.get("usage") or {}


# ---------------------------------------------------------------- 3. lukis thumbnail
def _font(src):
    import gsfont
    try:
        g = gsfont.final_set(src) if src else None
        if g:
            f = gsfont.ttf(g["f"], g.get("w"), g.get("i"))
            if f:
                return f, g.get("c")
    except Exception:
        pass
    for f in ("Mira Berus", "Permanent Marker"):
        p = gsfont.ttf(f, 400)
        if p:
            return p, None
    return os.path.join(HOME, "fonts", "DMSans[opsz,wght].ttf"), None


def _hex(c, dflt):
    m = re.match(r"^#?([0-9a-fA-F]{6})$", str(c or ""))
    return tuple(int(m.group(1)[i:i + 2], 16) for i in (0, 2, 4)) if m else dflt


def render_thumb(kind, frame, hook, out, src=None):
    from PIL import Image, ImageDraw, ImageFilter, ImageFont, ImageEnhance
    W_, H_ = (1280, 720) if kind == "long" else (1080, 1920)
    im = Image.open(frame).convert("RGB")
    s = max(W_ / im.width, H_ / im.height)
    im = im.resize((int(im.width * s + 0.5), int(im.height * s + 0.5)), Image.LANCZOS)
    l, t = (im.width - W_) // 2, (im.height - H_) // 2
    im = im.crop((l, t, l + W_, t + H_))
    im = ImageEnhance.Contrast(ImageEnhance.Color(im).enhance(1.12)).enhance(1.06)
    hook = re.sub(r"\s+", " ", str(hook or "")).strip()
    if hook:
        fp, col = _font(src)
        fill = _hex(col, (255, 255, 255))
        if sum(fill) < 200:   # warna Set terlalu gelap untuk atas gambar
            fill = (255, 255, 255)
        box_w = int(W_ * (0.74 if kind != "long" else 0.56))   # Short: safe zone x 120-960; long: separuh kiri
        size = int(W_ * (0.15 if kind != "long" else 0.11))
        d0 = ImageDraw.Draw(Image.new("L", (10, 10)))
        while size > 30:
            font = ImageFont.truetype(fp, size)
            words, lines, cur = hook.split(), [], ""
            for wd in words:
                tt = (cur + " " + wd).strip()
                if d0.textlength(tt, font=font) <= box_w or not cur:
                    cur = tt
                else:
                    lines.append(cur)
                    cur = wd
            lines.append(cur)
            if len(lines) <= 3 and max(d0.textlength(x, font=font) for x in lines) <= box_w:
                break
            size -= 6
        lh = int(size * 1.08)
        th = lh * len(lines)
        layer = Image.new("RGBA", (W_, H_), (0, 0, 0, 0))
        sh = Image.new("RGBA", (W_, H_), (0, 0, 0, 0))
        dl, ds = ImageDraw.Draw(layer), ImageDraw.Draw(sh)
        sw = max(4, size // 11)
        top = int(H_ * 0.22) if kind != "long" else (H_ - th) // 2
        for i, ln in enumerate(lines):
            tw = dl.textlength(ln, font=font)
            x = (W_ - tw) / 2 if kind != "long" else int(W_ * 0.06)
            y = top + i * lh
            ds.text((x + sw * 0.6, y + sw * 1.2), ln, font=font, fill=(0, 0, 0, 200), stroke_width=sw, stroke_fill=(0, 0, 0, 200))
            dl.text((x, y), ln, font=font, fill=fill + (255,), stroke_width=sw, stroke_fill=(20, 20, 20, 255))
        sh = sh.filter(ImageFilter.GaussianBlur(size * 0.10))
        comp = Image.alpha_composite(sh, layer).rotate(2.5 if kind != "long" else 2, resample=Image.BICUBIC, center=(W_ / 2, top + th / 2))
        im = Image.alpha_composite(im.convert("RGBA"), comp).convert("RGB")
    im.save(out, quality=92)
    return out


def thumb_up(sheet, W, kind, d, fsel, hook):
    k = key_of(kind, d["id"])
    frame = os.path.join(LOCAL, k, f"f{int(fsel)}.jpg")
    if not os.path.exists(frame):
        raise RuntimeError("Frames are gone from the Mac mini. Tap 'New frames'")
    src = src_long(d) if kind == "long" else src_short(d)
    tmp = tempfile.mkdtemp(prefix="ytt-")
    try:
        out = render_thumb(kind, frame, hook, os.path.join(tmp, k + "_thumb.jpg"), src)
        fid = W.drive_upload(sheet, out, _thumbs_dir(sheet), f"{k}_thumb.jpg")
        old = d.get("thumb")
        if old and old != fid:
            try:
                sheet.call("dtrash", id=old)
            except Exception:
                pass
        return fid
    finally:
        shutil.rmtree(tmp, ignore_errors=True)


def thumb_key(fsel, hook, frames):
    return "%s|%s|%s" % (int(fsel or 0), str(hook or "").strip(), (frames or [""])[0])


# ---------------------------------------------------------------- satu item penuh
def process(sheet, W, cfg, kind, d, allow_claude=True):
    """Pulang True kalau Claude dipanggil."""
    id_ = d["id"]
    used = False
    tm = d.get("tm") or {}
    src = src_long(d) if kind == "long" else src_short(d)
    if tm.get("frames") and src and tm.get("src") and tm["src"] != os.path.basename(src):
        tm = {}
        d = merge(sheet, kind, id_, {"thumbKey": "", "ok": False if kind == "short" else d.get("ok"), "okAt": 0}) or d
    if not tm.get("frames"):
        if tm.get("err") and time.time() * 1000 - (tm.get("at") or 0) < 6 * 3600 * 1000:
            return False
        try:
            tm, src = make_frames(sheet, W, kind, d)
            d = merge(sheet, kind, id_, {"tm": tm, "fsel": 0}) or d
        except Exception as ex:
            merge(sheet, kind, id_, {"tm": {"frames": [], "at": int(time.time() * 1000), "err": str(ex)[:200]}})
            log(id_, "frames gagal", ex)
            return False
    if not d.get("ai") and allow_claude:
        src = src or (src_long(d) if kind == "long" else src_short(d))
        lang = d.get("lang") or ("en" if (d.get("en") or kind == "long") else "ms")
        try:
            out, use = write_text(sheet, W, cfg, kind, d, src, lang)
            used = True
            f = {"ai": dict(out, lang=lang, at=int(time.time() * 1000), use=use), "title": out["title"], "desc": out["desc"], "hook": out["hook"]}
            d = merge(sheet, kind, id_, f, only_empty=("title", "desc", "hook")) or d
        except Exception as ex:
            log(id_, "teks gagal", ex)
            if "Had usage" in str(ex) or "terlog" in str(ex):
                raise
    if (d.get("tm") or {}).get("frames") and str(d.get("hook") or "").strip():
        tk = thumb_key(d.get("fsel"), d.get("hook"), d["tm"]["frames"])
        if d.get("thumbKey") != tk:
            try:
                fid = thumb_up(sheet, W, kind, d, d.get("fsel") or 0, d.get("hook"))
                merge(sheet, kind, id_, {"thumb": fid, "thumbKey": tk, "thumbAt": int(time.time() * 1000)})
            except Exception as ex:
                log(id_, "thumb gagal", ex)
    return used


def _items(sheet):
    out, docs, off = [], {}, False
    for x in sheet.call("pull", since=0).get("docs", []):
        if x.get("p") == "tpbank/on" and (x.get("d") or {}).get("yt") is False:
            off = True   # 10 Dis 2026 (Mira): Bank › YouTube OFF = tiada kerja Claude untuk Short baru yang belum lulus
        c, _, i = str(x.get("p") or "").partition("/")
        if c in ("ytplan", "ytlong") and x.get("d"):
            docs.setdefault(c, []).append(dict(x["d"], id=i))
    for kind, col in (("short", "ytplan"), ("long", "ytlong")):
        for d in docs.get(col, []):
            if not isinstance(d, dict) or not d.get("id"):
                continue
            if kind == "short" and (d.get("done") or d.get("skip") or (off and not d.get("ok"))):
                continue
            if kind == "long" and d.get("st") != "export":
                continue
            out.append((kind, d))
    return out


def sweep(sheet, W, cfg):
    claude_left = 1
    for kind, d in _items(sheet):
        try:
            if process(sheet, W, cfg, kind, d, allow_claude=claude_left > 0):
                claude_left -= 1
        except Exception as ex:
            log("berhenti:", ex)
            return


def quick(sheet, W, cfg):
    if _run["busy"] or time.time() - _run["t"] < 600:
        return
    _run["busy"], _run["t"] = True, time.time()

    def go():
        try:
            sweep(sheet, W, cfg)
        except Exception as ex:
            log("sweep gagal", ex)
        finally:
            _run["busy"] = False
    threading.Thread(target=go, daemon=True).start()


# ---------------------------------------------------------------- butang Studio
def job_yt_thumb(inp, sheet, cfg, W):
    """inp {kind, id, act}: act = draw (lukis semula ikut fsel + hook dalam doc) | frames (6 frame baru) | text (tulis semula, lang dalam doc)
    | style (Studio dah simpan; tiada kerja)."""
    kind = "long" if inp.get("kind") == "long" else "short"
    id_ = str(inp.get("id") or "")
    act = str(inp.get("act") or "draw")
    d = get_doc(sheet, kind, id_)
    if not d:
        raise RuntimeError("Video not found in Studio")
    over = {k: v for k, v in (inp.get("over") or {}).items() if k in ("fsel", "hook", "lang", "title", "desc")}
    if over:
        d = merge(sheet, kind, id_, over) or dict(d, **over)
    if act == "frames":
        import random
        tm, _ = make_frames(sheet, W, kind, d, jitter=random.uniform(0.25, 0.75))
        d = merge(sheet, kind, id_, {"tm": tm, "fsel": 0, "thumbKey": ""}) or d
        process(sheet, W, cfg, kind, d, allow_claude=False)
        return {"ok": True, "frames": len(tm["frames"])}
    if act == "text":
        lang = d.get("lang") or ("en" if (d.get("en") or kind == "long") else "ms")
        keep = {k: d.get(k) for k in ("title", "desc", "hook") if str(d.get(k) or "").strip()} if inp.get("keep") else None
        src = src_long(d) if kind == "long" else src_short(d)
        out, use = write_text(sheet, W, cfg, kind, d, src, lang, keep)
        d = merge(sheet, kind, id_, {"ai": dict(out, lang=lang, at=int(time.time() * 1000), use=use), "title": out["title"], "desc": out["desc"], "hook": out["hook"], "ok": False, "okAt": 0}) or d
        process(sheet, W, cfg, kind, d, allow_claude=False)
        return {"ok": True, "usage": use}
    if not (d.get("tm") or {}).get("frames"):
        tm, _ = make_frames(sheet, W, kind, d)
        d = merge(sheet, kind, id_, {"tm": tm, "fsel": 0}) or d
    fid = thumb_up(sheet, W, kind, d, d.get("fsel") or 0, d.get("hook") or "")
    merge(sheet, kind, id_, {"thumb": fid, "thumbKey": thumb_key(d.get("fsel"), d.get("hook"), d["tm"]["frames"]), "thumbAt": int(time.time() * 1000)})
    return {"ok": True, "thumb": fid}
