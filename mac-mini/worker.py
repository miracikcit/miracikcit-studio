#!/usr/bin/env python3
"""Miracikcit Transcribe worker.

Jalan di belakang dalam Mac mini. Setiap minit ia tanya Google Sheet
"CONTENT 2026" (tab Transcribe) melalui Apps Script, ambil video yang
"Dalam giliran" atau "Jana semula", muat turun audio (yt-dlp), transkrip
secara local (mlx-whisper atau whisper.cpp), buat isi penting dengan
Ollama, dan tulis hasil balik ke Sheet. Semua percuma, semua dalam Mac.

Ujian tanpa Sheet:  python3 worker.py --test <link>
"""
import datetime, gc, glob, json, logging, logging.handlers, os, platform, re, shutil
import mimetypes, subprocess, sys, tempfile, threading, time, urllib.request

HOME = os.path.dirname(os.path.abspath(__file__))
CFG_PATH = os.path.join(HOME, "config.json")
LOG_DIR = os.path.join(HOME, "logs")
os.makedirs(LOG_DIR, exist_ok=True)

DEFAULTS = {
    "sheet_url": "",            # URL web app Apps Script
    "key": "",                  # kunci rahsia, sama dengan dalam Apps Script
    "backend": "auto",          # auto | mlx | whispercpp
    "mlx_model": "mlx-community/whisper-large-v3-turbo",
    "ggml_model": "models/ggml-large-v3-turbo-q5_0.bin",
    "whisper_cli": "",          # kosong = cari sendiri
    "ollama_url": "http://127.0.0.1:11434",
    "ollama_model": "qwen2.5:7b",
    "poll_seconds": 60,
    "max_minutes": 90,          # video lebih panjang ditolak
    "prefer_malay": True,       # Whisper selalu kesan Melayu sebagai Indonesia
    "cookies_browser": "",      # cth "chrome" kalau Instagram perlu login
}

log = logging.getLogger("transcribe")


def setup_log():
    log.setLevel(logging.INFO)
    h = logging.handlers.RotatingFileHandler(os.path.join(LOG_DIR, "worker.log"),
                                             maxBytes=1_000_000, backupCount=3, encoding="utf-8")
    h.setFormatter(logging.Formatter("%(asctime)s %(levelname)s %(message)s"))
    log.addHandler(h)
    if sys.stdout.isatty() or "--test" in sys.argv:
        s = logging.StreamHandler(sys.stderr)
        s.setFormatter(logging.Formatter("%(asctime)s %(message)s"))
        log.addHandler(s)


_last_cfg = None


def load_cfg():
    global _last_cfg
    # 3 Dis: cuba lagi tiga kali jika fail config sedang ditulis.
    for attempt in range(4):
        try:
            with open(CFG_PATH, encoding="utf-8") as f:
                data = json.load(f)
            if not isinstance(data, dict):
                raise ValueError("Config mesti objek JSON")
            _last_cfg = dict(DEFAULTS, **data)
            return dict(_last_cfg)
        except (OSError, ValueError) as e:
            if attempt == 3:
                log.warning("Config tak dapat dibaca, guna tetapan simpanan: %s", e)
            else:
                time.sleep(0.5)
    return dict(_last_cfg if _last_cfg is not None else DEFAULTS)


def p(path):
    return path if os.path.isabs(path) else os.path.join(HOME, path)


def find_tool(name, extra=()):
    for c in list(extra) + [os.path.join(HOME, "bin", name), f"/opt/homebrew/bin/{name}",
                            f"/usr/local/bin/{name}", os.path.expanduser(f"~/.local/bin/{name}")]:
        if c and os.path.isfile(c) and os.access(c, os.X_OK):
            return c
    return shutil.which(name)


def ed_clean(sheet, vid, log=None):
    """1 Dis 2026 (Mira: "Buang"): sebaik final siap, salinan kerja Editor video tu dibuang ke Trash (boleh pulih):
    folder Drive EDITOR PWA/<id> (proxy, poster, gambar; fail kongsi _shared TAK disentuh), draf mp4 di Drive, dan folder `page` di Mac mini.
    Video final (00. SIAP POST + Drive), project.json, edit yang disimpan dan footage asal TAK disentuh. Doc edpwa kekal dengan `cleaned`."""
    log = log or logging.getLogger("worker")
    vid = re.sub(r"[^a-z0-9-]", "", str(vid or ""))
    d = sheet.call("dget", path="edpwa/" + vid).get("doc") or {}
    if not vid or d.get("final") != "siap" or d.get("cleaned") or d.get("finStatus") == "proses":
        return False
    done = []
    try:
        if d.get("files"):
            fid = sheet.call("dpath", base="studio", path=["EDITOR PWA", vid])["id"]
            sheet.call("dtrash", id=fid); done.append("Drive")
    except Exception as e:
        log.warning("ed_clean %s: Drive tak dapat dibuang: %s", vid, e)
    try:
        did = (d.get("draft") or {}).get("id")
        if did:
            sheet.call("dtrash", id=did); done.append("draf")
    except Exception as e:
        log.warning("ed_clean %s: draf tak dapat dibuang: %s", vid, e)
    try:
        pg = os.path.realpath(str(d.get("dir") or ""))
        root = os.path.realpath(os.path.expanduser("~/Desktop/WORK 2026/CLAUDE EDITS"))
        if os.path.basename(pg) == "page" and pg.startswith(root + os.sep) and os.path.isdir(pg):
            dst = os.path.expanduser("~/.Trash/editor-page-%s-%s" % (vid[:50], time.strftime("%m%d%H%M%S")))
            shutil.move(pg, dst); done.append("page")
    except Exception as e:
        log.warning("ed_clean %s: folder page tak dapat dibuang: %s", vid, e)
    try:   # 7 Dis 2026 (Mira): folder render draf (hf_draft / hf_final) pun dibuang sebaik final siap; dulu tertinggal
        import cleaner
        if cleaner.buang_render(d):
            done.append("render")
    except Exception as e:
        log.warning("ed_clean %s: folder render tak dapat dibuang: %s", vid, e)
    cur = sheet.call("dget", path="edpwa/" + vid).get("doc") or d
    cur.pop("files", None)
    cur.update({"cleaned": int(time.time() * 1000), "n": 0})
    sheet.call("dset", path="edpwa/" + vid, data=cur)
    log.info("Salinan kerja Editor dibuang (%s): %s", ", ".join(done) or "tiada apa", vid)
    return True


def rc_cli(cli):
    """1 Dis 2026: sesi yang Mira kawal dari phone (--remote-control) perlukan LOGIN BIASA claude.ai.
    bin/claude (token 1 tahun, 29 Nov) tak boleh buka Remote Control, jadi link chat tak pernah keluar.
    Login biasa masih sah = guna ~/.local/bin/claude; kalau tak, kekal dengan token (sesi jalan, tanpa link chat)."""
    real = os.path.expanduser("~/.local/bin/claude")
    try:
        if os.path.isfile(real) and os.access(real, os.X_OK):
            env = {k: v for k, v in os.environ.items() if k != "CLAUDE_CODE_OAUTH_TOKEN"}
            r = subprocess.run([real, "auth", "status"], capture_output=True, text=True, timeout=60, cwd="/tmp", env=env)
            d = json.loads(r.stdout or "{}")
            if d.get("loggedIn") and d.get("authMethod") == "claude.ai":
                return real
    except Exception:
        pass
    return cli


# ---------------------------------------------------------------- Sheet API
_baca = threading.local()     # rekod terakhir yang dibaca oleh thread ni: {laluan: (masa, json)}


def _beza(a, b, path, out):
    """Medan yang berubah dari a ke b, sama macam diff() dalam js/runtime.js: objek dibanding sampai 4 tingkat, senarai = satu nilai."""
    for k, y in b.items():
        k = str(k)
        if k not in a:
            out.append([path + [k], y])
        elif a[k] != y:
            if isinstance(a[k], dict) and isinstance(y, dict) and len(path) < 3:
                _beza(a[k], y, path + [k], out)
            else:
                out.append([path + [k], y])
    for k in a:
        if k not in b:
            out.append([path + [k]])
    return out


class Sheet:
    def __init__(self, cfg):
        self.url, self.key = cfg["sheet_url"].strip(), cfg["key"].strip()
        self.lock = threading.Lock()

    def call(self, action, **kw):
        """13 Dis 2026: baca -> ubah -> simpan (dget kemudian dset laluan sama, thread sama) hanya hantar medan yang BERUBAH, supaya
        perubahan Mira di phone pada medan lain tak tertimpa. Simpan tanpa baca dulu = rekod penuh macam biasa."""
        st = _baca.__dict__.setdefault("d", {})
        if action == "dset":
            was = st.pop(kw.get("path"), None)
            if was and isinstance(kw.get("data"), dict) and time.time() - was[0] < 900:
                try:
                    new = json.loads(json.dumps(kw["data"]))
                    ops = _beza(json.loads(was[1]), new, [], [])
                    if not ops:
                        return {"ok": True, "same": 1}
                    r = (self._call("put2", writes=[{"p": kw["path"], "ops": ops}]).get("res") or [{}])[0]
                    if r.get("u"):
                        return {"ok": True, "u": r["u"]}
                    if r.get("e"):
                        raise RuntimeError(str(r["e"]))
                except (TypeError, ValueError):
                    pass          # tak boleh dibanding: hantar penuh
        out = self._call(action, **kw)
        if action == "dget" and isinstance(out.get("doc"), dict):
            if len(st) > 40:
                st.clear()
            st[kw.get("path")] = (time.time(), json.dumps(out["doc"]))
        return out

    def _call(self, action, **kw):
        body = json.dumps(dict(kw, key=self.key, action=action)).encode("utf-8")
        req = urllib.request.Request(self.url, data=body, headers={"Content-Type": "application/json"})
        with self.lock:
            with urllib.request.urlopen(req, timeout=60) as r:   # urllib ikut redirect Apps Script
                out = json.loads(r.read().decode("utf-8"))
        if not out.get("ok"):
            raise RuntimeError(out.get("error") or "Apps Script tolak permintaan")
        return out

    def update(self, job, **fields):
        self.call("update", row=job["row"], id=job["id"], fields=fields)


# ---------------------------------------------------------------- yt-dlp
PLATFORM = {"tiktok": "TikTok", "instagram": "Instagram", "facebook": "Facebook",
            "fbreel": "Facebook", "youtube": "YouTube"}


def guess_platform(url, extractor=""):
    u = url.lower()
    if "/shorts/" in u:
        return "YouTube Shorts"
    for k, v in PLATFORM.items():
        if k in (extractor or "").lower() or k in u or (k == "youtube" and "youtu.be" in u) or (k == "facebook" and "fb.watch" in u):
            return v
    return extractor or "Lain-lain"


_last_update = 0


def ytdlp_bin():
    return find_tool("yt-dlp")


def update_ytdlp():
    """TikTok / IG selalu tukar sistem; kemas kini yt-dlp sekali sehari."""
    global _last_update
    if time.time() - _last_update < 86400:
        return
    _last_update = time.time()
    b = ytdlp_bin()
    if b and b.startswith(HOME):
        try:
            r = subprocess.run([b, "-U"], capture_output=True, text=True, timeout=180)
            log.info("yt-dlp: %s", (r.stdout or r.stderr).strip().splitlines()[-1:])
        except Exception as e:
            log.warning("yt-dlp -U gagal: %s", e)


def download(url, tmp, cfg):
    b = ytdlp_bin()
    if not b:
        raise RuntimeError("yt-dlp tak dijumpai. Jalankan pasang.command semula.")
    ff = find_tool("ffmpeg")
    base = [b, "--no-playlist", "--no-warnings", "-f", "ba/b", "-o", os.path.join(tmp, "audio.%(ext)s"),
            "-j", "--no-simulate", "--match-filter", f"duration<{int(cfg['max_minutes']) * 60}", "--match-filter", "!duration"]
    if ff:
        base += ["--ffmpeg-location", os.path.dirname(ff)]
    tries = [base]
    if cfg.get("cookies_browser"):
        tries.append(base + ["--cookies-from-browser", cfg["cookies_browser"]])
    err = ""
    for cmd in tries:
        r = subprocess.run(cmd + [url], capture_output=True, text=True, timeout=900)
        files = [f for f in glob.glob(os.path.join(tmp, "audio.*")) if not f.endswith(".part")]
        if r.returncode == 0 and files:
            info = {}
            for line in r.stdout.splitlines():
                if line.startswith("{"):
                    info = json.loads(line)
            return files[0], info
        err = (r.stderr or r.stdout or "").strip().splitlines()
        err = err[-1] if err else "tiada mesej"
        if r.returncode == 0 and not files:
            err = f"video lebih {cfg['max_minutes']} minit atau bukan video"
    low = err.lower()
    if "login" in low or "private" in low or "cookies" in low or "rate-limit" in low:
        hint = "Video mungkin private atau platform minta login."
    elif "unsupported url" in low:
        hint = "Link ni bukan link video yang disokong."
    elif "minit" in low:
        hint = "Video terlalu panjang."
    else:
        hint = "Video tak dapat dimuat turun."
    raise RuntimeError(f"{hint} ({err[:300]})")


def to_wav(src, tmp):
    ff = find_tool("ffmpeg")
    if not ff:
        raise RuntimeError("ffmpeg tak dijumpai. Jalankan pasang.command semula.")
    out = os.path.join(tmp, "audio16k.wav")
    r = subprocess.run([ff, "-y", "-loglevel", "error", "-i", src, "-ar", "16000", "-ac", "1", out],
                       capture_output=True, text=True, timeout=600)
    if r.returncode != 0 or not os.path.exists(out):
        raise RuntimeError("Audio tak dapat ditukar (" + (r.stderr or "").strip()[-200:] + ")")
    return out


# ---------------------------------------------------------------- Whisper
def backend(cfg):
    b = cfg.get("backend", "auto")
    if b != "auto":
        return b
    if platform.machine() == "arm64":
        try:
            import mlx_whisper  # noqa: F401
            return "mlx"
        except Exception:
            pass
    return "whispercpp"


def run_mlx(wav, cfg, lang):
    import mlx_whisper
    r = mlx_whisper.transcribe(wav, path_or_hf_repo=cfg["mlx_model"], language=lang, task="transcribe",
                               condition_on_previous_text=False, verbose=None)
    segs = [(s["start"], s["end"], s["text"].strip()) for s in r.get("segments", []) if s["text"].strip()]
    try:
        import mlx.core as mx
        mx.clear_cache() if hasattr(mx, "clear_cache") else mx.metal.clear_cache()
    except Exception:
        pass
    gc.collect()
    return r.get("language") or lang or "", segs


def run_whispercpp(wav, cfg, lang):
    cli = find_tool("whisper-cli", [cfg.get("whisper_cli")])
    model = p(cfg["ggml_model"])
    if not cli or not os.path.exists(model):
        raise RuntimeError("whisper.cpp atau model ggml tak dijumpai.")
    outbase = wav[:-4]
    threads = str(max(2, (os.cpu_count() or 4)))
    cmd = [cli, "-m", model, "-f", wav, "-l", lang or "auto", "-oj", "-of", outbase, "-np", "-t", threads, "-mc", "0"]
    r = subprocess.run(cmd, capture_output=True, text=True, timeout=7200)
    if r.returncode != 0 or not os.path.exists(outbase + ".json"):
        raise RuntimeError("whisper.cpp gagal (" + (r.stderr or "").strip()[-200:] + ")")
    with open(outbase + ".json", encoding="utf-8", errors="replace") as f:
        j = json.load(f)
    segs = []
    for s in j.get("transcription", []):
        t = s.get("text", "").strip()
        if t:
            o = s.get("offsets", {})
            segs.append((o.get("from", 0) / 1000, o.get("to", 0) / 1000, t))
    detected = (j.get("result") or {}).get("language") or lang or ""
    return detected, segs


TLOCK = threading.Lock()   # satu transkrip pada satu masa (tab Transcribe dan A-roll B-roll)


def transcribe(wav, cfg):
    with TLOCK:
        return _transcribe(wav, cfg)


def _transcribe(wav, cfg):
    fn = run_mlx if backend(cfg) == "mlx" else run_whispercpp
    lang, segs = fn(wav, cfg, None)          # None = kesan bahasa sendiri, transkrip dalam bahasa asal
    if cfg.get("prefer_malay") and lang == "id":
        lang, segs = fn(wav, cfg, "ms")      # Melayu Malaysia selalu dikesan sebagai Indonesia
        lang = "ms"
    segs = clean_segments(segs)
    return lang, segs


HALLU = re.compile(r"^(terima kasih( kerana menonton)?|thank you( for watching)?|subtitles? by.*|\[.*\]|\(.*\)|♪+)[.!]*$", re.I)


def clean_segments(segs):
    out, prev = [], None
    for st, en, t in segs:
        t = re.sub(r"\s+", " ", t).strip()
        if not t or HALLU.match(t) or t == prev:
            continue
        out.append((st, en, t))
        prev = t
    return out


def fmt_ts(sec):
    sec = int(sec)
    return f"{sec // 3600}:{sec % 3600 // 60:02d}:{sec % 60:02d}" if sec >= 3600 else f"{sec // 60}:{sec % 60:02d}"


def build_texts(segs):
    stamped = "\n".join(f"[{fmt_ts(s)}] {t}" for s, _, t in segs)
    plain, last_end = "", None
    for s, e, t in segs:
        if plain:
            plain += "\n\n" if (last_end is not None and s - last_end > 1.5) else " "
        plain += t
        last_end = e
    return plain.strip(), stamped


# ---------------------------------------------------------------- Ollama
LANG_NAME = {"ms": "Melayu", "en": "English", "id": "Indonesia", "zh": "Cina", "ta": "Tamil", "ar": "Arab",
             "ja": "Jepun", "ko": "Korea", "th": "Thai", "hi": "Hindi", "tl": "Filipino", "vi": "Vietnam"}


def ollama_ready(cfg):
    try:
        with urllib.request.urlopen(cfg["ollama_url"] + "/api/tags", timeout=5) as r:
            return r.status == 200
    except Exception:
        return False


def key_points(text, lang, cfg):
    text = text[:15000]
    if lang == "ms":
        prompt = ("Berikut ialah transkrip sebuah video.\n\nTulis 3 hingga 7 isi penting yang ringkas dan jelas "
                  "dalam Bahasa Melayu, iaitu bahasa yang sama dengan transkrip. JANGAN terjemah ke bahasa lain. "
                  "Kalau transkrip campur Melayu dan English, kekalkan perkataan English seperti dalam transkrip. "
                  "Setiap isi satu ayat pendek. Jangan tambah fakta yang tiada dalam transkrip.\n"
                  'Balas JSON sahaja dalam bentuk: {"isi": ["isi pertama", "isi kedua"]}\n\nTRANSKRIP:\n' + text)
    else:
        name = {"en": "English"}.get(lang, f"the same language as the transcript (language code: {lang or 'unknown'})")
        prompt = ("Below is the transcript of a video.\n\nWrite 3 to 7 short, clear key points in "
                  f"{name}, the same language as the transcript. Do NOT translate. If the transcript mixes "
                  "languages, keep the mix as it is. One short sentence per point. Do not add facts that are not "
                  'in the transcript.\nReply with JSON only, in this shape: {"isi": ["first point", "second point"]}'
                  "\n\nTRANSCRIPT:\n" + text)
    body = {"model": cfg["ollama_model"], "prompt": prompt, "stream": False, "format": "json",
            "keep_alive": "2m", "options": {"temperature": 0.3, "num_ctx": 8192}}
    req = urllib.request.Request(cfg["ollama_url"] + "/api/generate", data=json.dumps(body).encode(),
                                 headers={"Content-Type": "application/json"})
    with urllib.request.urlopen(req, timeout=1800) as r:
        resp = json.loads(r.read().decode("utf-8")).get("response", "")
    items = []
    try:
        j = json.loads(resp)
        items = j.get("isi") or next((v for v in j.values() if isinstance(v, list)), [])
    except Exception:
        items = [l for l in resp.splitlines() if l.strip()]
    items = [re.sub(r"^\s*(\d+[.)]|[-*•])\s*", "", str(x)).strip() for x in items]
    items = [x for x in items if x][:7]
    if not items:
        raise RuntimeError("Ollama tak pulangkan isi penting")
    return "\n".join(f"{i}. {x}" for i, x in enumerate(items, 1))


# ---------------------------------------------------------------- satu kerja
def now_iso():
    return time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime())


def process(job, cfg, sheet=None):
    """Pulangkan dict hasil. Kalau sheet diberi, tulis terus ke Sheet."""
    url = job["link"].strip()
    if job.get("status") == "Jana semula" and job.get("transkrip", "").strip():
        log.info("Jana semula isi penting: %s", url)
        isi = key_points(job["transkrip"], job.get("bahasa_kod") or guess_lang_code(job.get("bahasa", "")), cfg)
        res = {"status": "Siap", "isi_penting": isi, "ralat": "", "tarikh_siap": now_iso()}
        if sheet:
            sheet.update(job, **res)
        return res
    update_ytdlp()
    t0 = time.time()
    with tempfile.TemporaryDirectory(prefix="miracikcit-") as tmp:   # fail audio dibuang sendiri
        src, info = download(url, tmp, cfg)
        plat = guess_platform(url, info.get("extractor_key", ""))
        title = (info.get("title") or info.get("description") or "").strip().split("\n")[0][:200]
        dur = int(info.get("duration") or 0)
        if sheet:
            sheet.update(job, platform=plat, tajuk=title, tempoh=str(dur))
        wav = to_wav(src, tmp)
        lang, segs = transcribe(wav, cfg)
    if not segs:
        raise RuntimeError("Tiada suara yang boleh ditranskrip (mungkin muzik sahaja).")
    plain, stamped = build_texts(segs)
    isi, ralat = "", ""
    try:
        isi = key_points(plain, lang, cfg)
    except Exception as e:
        ralat = f"Transkrip siap, tapi isi penting gagal: {e}"
        log.warning(ralat)
    res = {"status": "Siap", "platform": plat, "tajuk": title, "tempoh": str(dur),
           "bahasa": LANG_NAME.get(lang, lang or "?"), "transkrip": plain, "transkrip_timestamp": stamped,
           "isi_penting": isi, "ralat": ralat, "tarikh_siap": now_iso()}
    log.info("Siap dalam %ds: %s (%s, %s)", time.time() - t0, title[:60], plat, res["bahasa"])
    if sheet:
        sheet.update(job, **res)
    return res


def guess_lang_code(name):
    for k, v in LANG_NAME.items():
        if v.lower() == str(name).lower():
            return k
    return "ms" if not name else ""


# ---------------------------------------------------------------- Studio: kerja dari app
STUDIO_BASE = os.path.expanduser("~/Desktop/WORK 2026/CLAUDE EDITS")
VIDEO_EXT = (".mp4", ".mov", ".m4v")
IMG_EXT = (".jpg", ".jpeg", ".png", ".heic", ".webp")
AI_SYSTEM = "Kau pembantu content creator. Balas dengan satu objek JSON sahaja, tanpa teks lain, tanpa markdown."


def _walk_stats(path):
    clips = images = 0
    pdf = False
    newest = 0
    for root, dirs, files in os.walk(path):
        dirs[:] = [d for d in dirs if not d.startswith(".") and d != "RAW ASAL" and not (d == "enhance" and os.path.basename(root) == "build")]   # 9 Dis: fail asal Enhance tak dikira dua kali
        for fn in files:
            if fn.startswith("."):
                continue
            low = fn.lower()
            try:
                newest = max(newest, os.path.getmtime(os.path.join(root, fn)))
            except OSError:
                pass
            if low.endswith(VIDEO_EXT):
                clips += 1
            elif low.endswith(IMG_EXT):
                images += 1
            elif low.endswith(".pdf"):
                pdf = True
    if not newest:
        newest = os.path.getmtime(path)
    return clips, images, pdf, int(newest * 1000)


# ---------------------------------------------------------------- Drive (melalui Apps Script)
FINALS_STATE = os.path.join(os.path.dirname(os.path.abspath(__file__)), "finals.json")
_finals = {"running": False}


class _Prog:
    """Pembaca fail yang lapor % (bar upload dalam To Publish)."""
    def __init__(self, fh, size, cb):
        self.fh, self.size, self.cb, self.n, self.last = fh, size, cb, 0, -1
    def read(self, k=-1):
        b = self.fh.read(1 << 20 if k is None or k < 0 else min(k, 1 << 20))
        self.n += len(b)
        p = int(self.n * 100 / max(1, self.size)) // 10 * 10
        if p != self.last:
            self.last = p
            try:
                self.cb(p)
            except Exception:
                pass
        return b
    def __len__(self):
        return self.size


def drive_upload(sheet, path, parent, name=None, progress=None):
    """Apps Script buka sesi muat naik sekali guna; Mac mini hantar bait fail terus ke Drive."""
    size = os.path.getsize(path)
    mime = mimetypes.guess_type(path)[0] or "application/octet-stream"
    url = sheet.call("rstart", name=name or os.path.basename(path), parent=parent, size=size, mime=mime)["url"]
    with open(path, "rb") as fh0:
        fh = _Prog(fh0, size, progress) if progress else fh0
        req = urllib.request.Request(url, data=fh, method="PUT",
                                     headers={"Content-Length": str(size), "Content-Type": mime})
        with urllib.request.urlopen(req, timeout=1800) as r:
            return json.loads(r.read().decode("utf-8"))["id"]


def load_finals():
    try:
        with open(FINALS_STATE) as fh:
            return json.load(fh)
    except Exception:
        return {}


def save_finals(d):
    tmp = FINALS_STATE + ".tmp%d" % os.getpid()
    with open(tmp, "w") as fh:
        json.dump(d, fh)
    os.replace(tmp, FINALS_STATE)


def finals_edit(fn):
    """13 Dis 2026: ubah finals.json SATU rekod dalam satu kunci (baca semula, ubah, simpan). Dulu upload dan Settled
    masing-masing simpan seluruh senarai, jadi ID Drive yang dah dibuang boleh hidup semula. Kunci fail: kemas_malam.py proses lain."""
    import fcntl
    with open(FINALS_STATE + ".lock", "w") as lk:
        fcntl.flock(lk, fcntl.LOCK_EX)
        d = load_finals()
        r = fn(d)
        save_finals(d)
        return r


def finals_sync(sheet):
    """Salin video dalam 00. SIAP POST ke Drive supaya phone boleh download. Buang dari Drive bila fail hilang dari folder."""
    if _finals["running"]:
        return
    _finals["running"] = True
    threading.Thread(target=_finals_run, args=(sheet,), daemon=True).start()


def _finals_run(sheet):
    try:
        tp = os.path.join(STUDIO_BASE, "00. SIAP POST")
        if not os.path.isdir(tp):
            return
        state = load_finals()
        names = {}
        for fn in os.listdir(tp):
            full = os.path.join(tp, fn)
            if fn.lower().endswith(VIDEO_EXT) and os.path.isfile(full) and not fn.startswith("."):
                names[fn] = os.stat(full)
        parent = None
        for fn, rec in list(state.items()):   # 3 Dis: final lama yang gagal dibuang dulu
            if isinstance(rec, dict) and rec.get("old"):
                try:
                    sheet.call("dtrash", id=rec["old"])
                    rec.pop("old", None)
                    finals_edit(lambda d, fn=fn: d.get(fn, {}).pop("old", None))
                except Exception:
                    pass
        for fn in sorted(names, key=lambda n: -names[n].st_mtime):   # 17 Dis 2026 (Mira): salinan tengok dulu; gagal = cuba lagi pusingan seterusnya
            try:
                import tengok
                if time.time() - names[fn].st_mtime >= 120 and tengok.perlu(os.path.join(tp, fn)):
                    tengok.satu(sheet, os.path.join(tp, fn), drive_upload)
            except Exception:
                log.exception("Salinan tengok gagal: %s", fn)
        for fn in sorted(names, key=lambda n: -names[n].st_mtime):
            st, rec = names[fn], state.get(fn)
            if rec and rec.get("size") == st.st_size and rec.get("mtime") == int(st.st_mtime):
                continue
            if time.time() - st.st_mtime < 120:
                continue   # masih ditulis (render belum habis)
            parent = parent or sheet.call("dpath", base="studio", path=["TO POST FINAL"], share=True)["id"]
            todo = [n for n in sorted(names, key=lambda n: -names[n].st_mtime) if n != fn and not (state.get(n) and state[n].get("size") == names[n].st_size)]
            up = lambda p, fn=fn, todo=todo: sheet.call("dset", path="sync/finalsup", data={"name": fn, "pct": p, "queue": todo, "at": int(time.time() * 1000)})
            up(0)
            fid = drive_upload(sheet, os.path.join(tp, fn), parent, progress=up)
            # 3 Dis: rekod versi baru sebelum pindah versi lama ke Trash.
            _sv_drop(sheet, (rec or {}).get("sv"), fn)   # 15 Dis: salinan Shopee versi lama tak sah lagi
            state[fn] = {"id": fid, "size": st.st_size, "mtime": int(st.st_mtime)}
            new = dict(state[fn])
            finals_edit(lambda d: d.__setitem__(fn, dict(new)))
            old = (rec or {}).get("id")
            if old and old != fid:
                try:
                    sheet.call("dtrash", id=old)
                except Exception:
                    log.exception("Final lama tak dapat dipindah ke Trash: %s", fn)
                    finals_edit(lambda d: d.setdefault(fn, dict(new)).update(old=old))   # 3 Dis: cuba lagi pusingan seterusnya
            sheet.call("dset", path="sync/finalsup", data={"name": "", "pct": 100, "queue": todo, "done": fn, "at": int(time.time() * 1000)})
            _scan_last["t"] = 0
            log.info("Final dimuat naik ke Drive: %s", fn)
        for fn in [n for n in state if n not in names]:
            try:
                if state[fn].get("id"):
                    sheet.call("dtrash", id=state[fn]["id"])
            except Exception:
                pass
            _sv_drop(sheet, state[fn].get("sv"), fn)
            del state[fn]
            finals_edit(lambda d, fn=fn: d.pop(fn, None))
            _scan_last["t"] = 0
            log.info("Final dibuang dari Drive: %s", fn)
        sv_small_run(sheet, tp, names)
    except Exception:
        log.exception("Sync final ke Drive gagal")
    finally:
        _finals["running"] = False


# 15 Dis 2026 (Mira lulus): iOS tolak helaian kongsi untuk video besar (Joybos_2 116 MB Shopee, Kathwi_3 75 MB TikTok = AbortError terus).
# Final > SV_MAX dapat SALINAN KECIL yang phone guna untuk SEMUA platform (TikTok / IG / FB / Shopee / Shorts); komputer kekal fail asal.
# v2 (15 Dis malam, Mira: "pastikan tak pecah bila post"): HEVC libx265 crf 19, 1080x1920 + fps sama, audio disalin, ~36 MB
# (Kathwi_3 75 -> 37 MB, SSIM 0.990, nampak sama). TikTok / IG kodkan semula ke ~3 Mbps, salinan ni 4-6 Mbps: tiada beza selepas post.
# Fail asal tak disentuh. Salinan tak masuk 00. SIAP POST: dikod dalam cache, dimuat naik ke Drive TO POST FINAL/SHOPEE,
# rekod finals.json[fn]["sv"] = {id, size, src, v}; scan_folders letak "svd"/"svz" dalam sync/topost. Dibuang dari Drive bila asal
# hilang / diganti / Settled (posted.drop_drive). Salinan v1 (H.264 55-70 MB) dikod semula sekali. Tiada ffmpeg 5:00-7:00 pagi.
SV_MAX = 40 * 1000 * 1000
SV_V = 2
SV_DIR = os.path.join(os.path.dirname(os.path.abspath(__file__)), "cache", "shopee")


def _sv_drop(sheet, sv, fn=""):
    if isinstance(sv, dict) and sv.get("id"):
        try:
            sheet.call("dtrash", id=sv["id"])
        except Exception:
            log.warning("Salinan Shopee tak dapat dibuang dari Drive: %s", fn)


def sv_encode(src, out, budget=36 * 1000 * 1000, crf=19):
    """Salinan kecil untuk phone. HEVC crf 19, kadar bit dihadkan ikut tempoh (3-6 Mbps) supaya ~36 MB tanpa pecah."""
    ff = find_tool("ffmpeg") or "ffmpeg"
    fp = find_tool("ffprobe") or "ffprobe"
    dur = float(subprocess.run([fp, "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", src],
                               capture_output=True, text=True, timeout=60).stdout.strip() or 0)
    if dur <= 0:
        raise RuntimeError("tempoh video tak dapat dibaca")
    ac = subprocess.run([fp, "-v", "error", "-select_streams", "a:0", "-show_entries", "stream=codec_name", "-of", "csv=p=0", src],
                        capture_output=True, text=True, timeout=60).stdout.strip()
    vk = int(min(6000, max(3000, budget * 8 / dur / 1000 - 200)))
    tmp = out + ".part.mp4"
    cmd = [ff, "-y", "-v", "error", "-i", src, "-map", "0:v:0", "-map", "0:a?", "-c:v", "libx265", "-preset", "medium",
           "-crf", str(crf), "-maxrate", "%dk" % vk, "-bufsize", "%dk" % (vk * 2), "-pix_fmt", "yuv420p", "-tag:v", "hvc1",
           "-x265-params", "log-level=error"] + (["-c:a", "copy"] if ac == "aac" else ["-c:a", "aac", "-b:a", "192k"]) + [
           "-map_metadata", "0", "-movflags", "+faststart", tmp]
    subprocess.run(cmd, check=True, timeout=3600)
    os.replace(tmp, out)
    return os.path.getsize(out)


def sv_small_run(sheet, tp, names):
    """Salinan kecil (semua platform di phone) untuk final besar yang belum post. SATU fail setiap pusingan finals_sync, terbaru dulu."""
    parent = None
    for fn in sorted(names, key=lambda n: -names[n].st_mtime):
        if 5 <= time.localtime().tm_hour < 7:
            return   # restart Mac mini Isnin 6 pagi: tiada kerja berat 5-7
        st = names[fn]
        rec = load_finals().get(fn) or {}
        if st.st_size <= SV_MAX or not rec.get("id") or rec.get("posted") or rec.get("size") != st.st_size:
            continue
        old = rec.get("sv") or {}
        if old.get("src") == st.st_size and old.get("v") == SV_V:
            continue
        os.makedirs(SV_DIR, exist_ok=True)
        out = os.path.join(SV_DIR, fn.rsplit(".", 1)[0] + ".mp4")
        try:
            z = sv_encode(os.path.join(tp, fn), out)
            if z >= SV_MAX or z >= st.st_size:
                z = sv_encode(os.path.join(tp, fn), out, budget=30 * 1000 * 1000, crf=21)
            parent = parent or sheet.call("dpath", base="studio", path=["TO POST FINAL", "SHOPEE"], share=True)["id"]
            sid = drive_upload(sheet, out, parent, name=os.path.basename(out))
        except Exception:
            log.exception("Salinan Shopee gagal: %s", fn)
            continue
        finally:
            for p in (out, out + ".part.mp4"):
                try:
                    os.remove(p)
                except OSError:
                    pass
        new = {"id": sid, "size": z, "src": st.st_size, "v": SV_V}
        res = finals_edit(lambda d: (d[fn].__setitem__("sv", new), True)[1]
                          if (d.get(fn) or {}).get("size") == st.st_size and d[fn].get("id") and not d[fn].get("posted") else False)
        if not res:
            _sv_drop(sheet, new, fn)   # asal berubah / dah post masa dikod
            continue
        if old.get("id") and old.get("id") != sid:
            _sv_drop(sheet, old, fn)   # salinan v1 lama
        _scan_last["t"] = 0
        log.info("Salinan kecil siap: %s %.0f MB -> %.0f MB", fn, st.st_size / 1e6, z / 1e6)
        return   # satu fail setiap pusingan: upload final baru tak tertunggu lama


def _listing_src(folder):
    base = os.path.realpath(os.path.join(STUDIO_BASE, "R1. PRODUCT LISTING"))
    src = os.path.realpath(os.path.join(base, str(folder or "")))
    if not folder or os.path.dirname(src) != base or not os.path.isdir(src):
        raise RuntimeError("Folder listing tak dijumpai: " + str(folder))
    return src


def trash_local(src):
    dest = os.path.join(os.path.expanduser("~/.Trash"), os.path.basename(src))
    if os.path.exists(dest):
        dest += time.strftime(" %H.%M.%S")
    shutil.move(src, dest)


def _set_item(sheet, item_id, **fields):
    if not item_id:
        return
    doc = sheet.call("dget", path="items/" + item_id).get("doc")
    if doc:
        doc.update(fields)
        sheet.call("dset", path="items/" + item_id, data=doc)


def run_archive(inp, sheet):
    """Arkib satu folder product listing ke Drive ARCHIVE PRODUCT LISTING/<nama>, semak bilangan, baru buang ke Trash."""
    src = _listing_src(inp.get("folder"))
    name = str(inp.get("name") or os.path.basename(src)).strip()[:120]
    files = []
    for root, dirs, fns in os.walk(src):
        dirs[:] = [d for d in dirs if not d.startswith(".")]
        files += [os.path.join(root, f) for f in fns if not f.startswith(".")]
    if not files:
        raise RuntimeError("Folder kosong")
    parents = {}
    def parent_for(path):
        rel = os.path.relpath(os.path.dirname(path), src)
        parts = [] if rel == "." else rel.split(os.sep)
        k = tuple(parts)
        if k not in parents:
            parents[k] = sheet.call("dpath", base="archive", path=[name] + parts)["id"]
        return parents[k]
    top = parent_for(os.path.join(src, "x"))
    manifest = []
    for f in files:
        fid = drive_upload(sheet, f, parent_for(f))
        rel = os.path.relpath(os.path.dirname(f), src)
        manifest.append({"id": fid, "name": os.path.basename(f), "rel": "" if rel == "." else rel})
    n = sheet.call("dcount", id=top)["n"]
    if n < len(files):
        raise RuntimeError("Drive ada %d fail, folder ada %d. Folder asal tak dibuang." % (n, len(files)))
    link = "https://drive.google.com/drive/folders/" + top
    extra = {"listingBest": True} if inp.get("best") else {}
    _set_item(sheet, inp.get("item"), listingLink=link, listingAt=int(time.time() * 1000), listingFiles=manifest, **extra)
    trash_local(src)
    _scan_last["t"] = 0
    return {"link": link, "files": len(files), "manifest": manifest}


def run_listing_restore(inp, sheet):
    """Ambil balik listing barang best dari Drive ke R1. PRODUCT LISTING/<nama> untuk video seterusnya."""
    import base64
    base = os.path.join(STUDIO_BASE, "R1. PRODUCT LISTING")
    name = re.sub(r'[\\/:*?"<>|]+', " ", str(inp.get("name") or "Produk")).strip()[:60] or "Produk"
    dest = os.path.join(base, name)
    n = 0
    for m in inp.get("files") or []:
        rel = str(m.get("rel") or "")
        if rel.startswith("/") or ".." in rel.split(os.sep):
            continue
        d = os.path.join(dest, rel) if rel else dest
        os.makedirs(d, exist_ok=True)
        out = os.path.join(d, os.path.basename(str(m.get("name") or "fail")))
        if os.path.exists(out):
            continue
        f = sheet.call("file_get", id=m["id"])
        with open(out, "wb") as fh:
            fh.write(base64.b64decode(f["b64"]))
        n += 1
    if not os.path.isdir(dest):
        raise RuntimeError("Tiada fail untuk diambil balik")
    _scan_last["t"] = 0
    return {"folder": name, "restored": n}


def run_listing_delete(inp, sheet):
    src = _listing_src(inp.get("folder"))
    trash_local(src)
    _set_item(sheet, inp.get("item"), listingGone=int(time.time() * 1000))
    _scan_last["t"] = 0
    return {"trashed": os.path.basename(src)}


_hooks_cache = {"t": 0, "m": {}}


def final_hooks():
    """Nama kad New Videos (2026-11-23): fail <Produk>_<N>.mp4 dari editor berbilang part -> ayat hook part N
    (data.json hook, atau tajuk part). Cache 10 minit."""
    if time.time() - _hooks_cache["t"] < 600:
        return _hooks_cache["m"]
    m = {}
    nk = lambda x: re.sub(r"[^a-z0-9]", "", str(x).lower())
    for pj in glob.glob(os.path.join(STUDIO_BASE, "*", "*", "build", "*", "parts.json")):
        try:
            P = json.load(open(pj))
            proj = os.path.basename(os.path.dirname(os.path.dirname(os.path.dirname(pj))))
            for i, part in enumerate(P.get("parts") or [], 1):
                h = ""
                try:
                    d = json.load(open(os.path.join(os.path.dirname(pj), part.get("base") or "", "data.json")))
                    h = (d.get("hook") or "").strip()
                except Exception:
                    pass
                h = h or re.sub(r"^Edit\s+", "", part.get("title") or "")
                if h:
                    m[nk(proj) + "|" + str(i)] = h[:90]
        except Exception:
            continue
    _hooks_cache.update(t=time.time(), m=m)
    return m


def scan_folders():
    """Senarai folder untuk tab To Edit, Ready dan Links. Cuma baca nama fail, tak buka video."""
    base = STUDIO_BASE
    rel = os.path.relpath(base, os.path.expanduser("~"))
    now = int(time.time() * 1000)
    docs = {}
    tp = os.path.join(base, "00. SIAP POST")
    if os.path.isdir(tp):
        fin = load_finals()
        files = []
        for fn in os.listdir(tp):
            full = os.path.join(tp, fn)
            if fn.lower().endswith(VIDEO_EXT) and os.path.isfile(full):
                st = os.stat(full)
                rec = fin.get(fn) or {}
                drv = rec.get("id") if rec.get("size") == st.st_size else None
                rec2 = {"name": fn, "size": st.st_size, "mtime": int(st.st_mtime * 1000), "drive": drv}
                fr = _frows().get(fn)
                if fr and (not fr.get("size") or fr["size"] == st.st_size):   # 5 Dis 2026: baris Sheet sebenar dari final_pwa; saiz lain = fail lain
                    rec2["sr"] = {k: fr[k] for k in ("tab", "row", "vid", "name") if fr.get(k) is not None}
                sv = rec.get("sv") or {}
                if drv and sv.get("id") and sv.get("src") == st.st_size:   # 15 Dis: salinan kecil Shopee (phone guna untuk Shopee sahaja)
                    rec2["svd"], rec2["svz"] = sv["id"], sv.get("size") or 0
                mm = re.match(r"(.+?)_(\d+)\.(mp4|mov|m4v)$", fn, re.I)
                if mm:
                    hk = final_hooks().get(re.sub(r"[^a-z0-9]", "", mm.group(1).lower()) + "|" + mm.group(2))
                    if hk:
                        rec2["hook"] = hk
                files.append(rec2)
        files.sort(key=lambda x: -x["mtime"])
        docs["sync/topost"] = {"path": rel + "/00. SIAP POST", "syncedAt": now, "files": files}
    pl = os.path.join(base, "R1. PRODUCT LISTING")
    if os.path.isdir(pl):
        folders = []
        for fn in sorted(os.listdir(pl)):
            full = os.path.join(pl, fn)
            if os.path.isdir(full) and not fn.startswith("."):
                _, images, pdf, mt = _walk_stats(full)
                folders.append({"name": fn, "images": images, "hasNotaPdf": pdf, "mtime": mt})
        docs["sync/folders"] = {"path": rel + "/R1. PRODUCT LISTING", "syncedAt": now, "folders": folders}
    stages = []
    for fn in sorted(os.listdir(base)) if os.path.isdir(base) else []:
        m = re.match(r"^(\d+)\.", fn)
        if not m or not (1 <= int(m.group(1)) <= 9) or not os.path.isdir(os.path.join(base, fn)):
            continue
        items = []
        for sub in sorted(os.listdir(os.path.join(base, fn))):
            full = os.path.join(base, fn, sub)
            if os.path.isdir(full) and not sub.startswith("."):
                clips, images, _, mt = _walk_stats(full)
                it = {"name": sub, "clips": clips, "images": images, "mtime": mt, "born": int(getattr(os.stat(full), "st_birthtime", 0) * 1000)}   # 14 Dis: tarikh folder dibuat, Projects susun yang baru di atas
                try:   # 5 Dis (Mira): VO yang dia letak terus dalam folder projek (bukan VO-n.wav hasil pecah)
                    aud = sorted(a for a in os.listdir(full) if a.lower().endswith((".m4a", ".mp3", ".wav", ".aac", ".caf"))
                                 and not a.startswith(".") and not re.match(r"^VO(-\d+)?\.wav$", a, re.I))
                except OSError:
                    aud = []
                if aud:
                    it["aud"] = aud[:6]
                items.append(it)
        stages.append({"name": fn, "items": items})
    if os.path.isdir(base):
        docs["sync/toedit"] = {"path": rel, "syncedAt": now, "stages": stages}
    return docs


def _frows():
    try:
        return json.load(open(os.path.join(HOME, "cache", "final_rows.json")))
    except Exception:
        return {}


_scan_last = {"t": 0, "sig": {}}
_edit_cids = []


_ft_running = threading.Event()


def _footage_tick(sheet):
    """Aliran footage (B-roll auto pre-cut, klip terbaik, preview Drive) dalam thread sendiri supaya tak sekat kerja lain."""
    if _ft_running.is_set():
        return
    def run():
        _ft_running.set()
        try:
            import footage
            footage.tick(sheet, drive_upload)
        except Exception:
            log.exception("Footage tick gagal")
        finally:
            _ft_running.clear()
    threading.Thread(target=run, daemon=True).start()


_edsync = {"since": 0, "docs": {}, "t": 0}


# 26 Nov (Mira): GENTING 7 video ditanda Siap lepas video pertama. Projek banyak video (videos > 1 atau parts > 1)
# kini dikira ikut bahagian: setiap fail final baru masuk `finals`, dan bahagian yang `file`nya padan dapat `final`.
# Status Siap + final projek hanya bila SEMUA bahagian ada final (atau finals >= videos kalau tiada senarai parts).
def _ed_parts(d):
    return [p for p in (d.get("parts") or []) if isinstance(p, dict)]


def _ed_total(d):
    try:
        v = int(d.get("videos") or 0)
    except (TypeError, ValueError):
        v = 0
    return max(v, len(_ed_parts(d)))


def _ed_multi(d):
    return _ed_total(d) > 1


def _ed_done_n(d):
    P = _ed_parts(d)
    return sum(1 for p in P if p.get("final")) if P else len(d.get("finals") or [])


def _ed_parts_sync(d, files, nk):
    k = nk(str(d["folder"]).split("/")[-1])
    if len(k) < 4:
        return None
    t0 = d.get("created") or 0
    if isinstance(t0, str):                            # 10 Dis: tarikh teks "2026-12-02" (sama macam editor_autosync)
        try:
            t0 = int(datetime.datetime.strptime(t0[:10], "%Y-%m-%d").timestamp() * 1000)
        except Exception:
            t0 = 0
    after = t0 - 3600000
    finals = list(d.get("finals") or [])
    parts = [dict(p) for p in _ed_parts(d)]
    changed = False
    for f in sorted(files, key=lambda x: x.get("mtime") or 0):
        t = nk(re.split(r"[_]+", f["name"])[0])
        if not (len(t) >= 4 and (k.startswith(t) or t.startswith(k[:max(4, len(t))])) and (f.get("mtime") or 0) >= after):
            continue
        if f["name"] not in finals:
            finals.append(f["name"]); changed = True
        if any(p.get("final") == f["name"] for p in parts):
            continue
        fn = nk(f["name"].rsplit(".", 1)[0])
        for p in parts:                               # padan awalan nama fail yang sesi Claude daftar (cth Genting_1)
            pf = nk(p.get("file") or "")
            if not p.get("final") and len(pf) >= 4 and (fn == pf or fn.startswith(pf) and not fn[len(pf):len(pf) + 1].isdigit()):
                p.update(final=f["name"], status="Siap"); changed = True
                break
    if not changed:
        return None
    nd = dict(d, finals=finals, updated=int(time.time() * 1000))
    if parts:
        nd["parts"] = parts
    tot, n = _ed_total(nd), _ed_done_n(nd)
    if tot and n >= tot:
        nd.update(status="Siap", final=finals[-1])
    elif re.search(r"siap", str(nd.get("status") or ""), re.I):
        nd["status"] = "Draf"                         # belum semua: jangan biar "Siap"
    return nd


def _ed_pw_of(url):
    """11 Dis 2026 (Mira: tab Video tak sama dengan app Editor): doc edpwa yang dipaut oleh link Editor (?v=<id>), atau None."""
    m = re.search(r"/editor/\?(?:[^#]*&)?v=([^&#]+)", str(url or ""))
    if not m:
        return None
    import urllib.parse
    return _edsync["docs"].get("edpwa/" + urllib.parse.unquote(m.group(1)))


def _ed_pw_name(pw):
    ok = [r.get("name") for r in (pw.get("finRes") or []) if isinstance(r, dict) and r.get("ok") and r.get("name")]
    return ok[0] if len(ok) == 1 else "siap"


def _ed_pw_sync(d):
    """Bahagian tracker yang link Editornya dah final = tulis Siap + nama fail (dulu kekal 'Draf' selama-lamanya)."""
    parts = [dict(p) for p in _ed_parts(d)]
    changed = False
    for p in parts:
        pw = None if p.get("final") else _ed_pw_of(p.get("url"))
        if pw and pw.get("final") == "siap":
            p.update(final=_ed_pw_name(pw), status="Siap"); changed = True
    if not changed:
        return None
    nd = dict(d, parts=parts, updated=int(time.time() * 1000))
    tot, n = _ed_total(nd), _ed_done_n(nd)
    if tot and n >= tot:
        last = [p["final"] for p in parts if p.get("final") and p["final"] != "siap"]
        nd.update(status="Siap", final=(last[-1] if last else nd.get("final") or "siap"))
    return nd


def editor_autosync(sheet, files):
    """Tab Editor sync sendiri (2026-11-23, Mira): projek yang video finalnya dah ada dalam 00. SIAP POST ditanda Siap
    (editor/<id> status + final, edpwa/<id> final). Baca doc berubah sahaja (pull since), setiap 5 minit bersama scan."""
    j = sheet.call("pull", since=_edsync["since"])
    for x in j.get("docs", []):
        _edsync["since"] = max(_edsync["since"], x.get("u") or 0)
        pth = x.get("p") or ""
        if pth.startswith(("editor/", "edpwa/")):
            if x.get("d"):
                _edsync["docs"][pth] = x["d"]
            else:
                _edsync["docs"].pop(pth, None)
    nk = lambda t: re.sub(r"[^a-z0-9]", "", str(t).lower())
    def hit(name, after):
        k = nk(name)
        if len(k) < 4:
            return None
        for f in files:
            t = nk(re.split(r"[_]+", f["name"])[0])
            if len(t) >= 4 and (k.startswith(t) or t.startswith(k[:max(4, len(t))])) and f["mtime"] >= after:
                return f["name"]
        return None
    try:
        pwaf_all = set(json.load(open(os.path.join(HOME, "cache", "pwa_finals.json"))))
    except Exception:
        pwaf_all = set()
    for pth, d in list(_edsync["docs"].items()):
        if pth.startswith("editor/") and _ed_parts(d):
            nd = _ed_pw_sync(d)
            if nd:
                sheet.call("dset", path=pth, data=nd); _edsync["docs"][pth] = d = nd
                log.info("Tab Editor: %s ikut app Editor, %s/%s video siap", pth, _ed_done_n(nd), _ed_total(nd))
        if pth.startswith("editor/") and d.get("folder") and _ed_multi(d):
            nd = _ed_parts_sync(d, files, nk)          # projek banyak video: isi final setiap bahagian, jangan tanda Siap awal
            if nd:
                sheet.call("dset", path=pth, data=nd); _edsync["docs"][pth] = nd
                log.info("Tab Editor: %s %s/%s video siap", pth, _ed_done_n(nd), _ed_total(nd))
            continue
        if pth.startswith("editor/") and d.get("folder") and not d.get("final") and not re.search(r"siap", str(d.get("status") or ""), re.I):
            t0 = d.get("sessionAt") or d.get("created") or 0
            if isinstance(t0, str):                    # 9 Dis: sesetengah kad simpan tarikh sebagai teks "2026-12-02"
                try:
                    t0 = int(datetime.datetime.strptime(t0[:10], "%Y-%m-%d").timestamp() * 1000)
                except Exception:
                    t0 = 0
            # 11 Dis 2026 (Mira): final DDPAI batch 1 dulu tanda projek Batch 2 Siap juga (padanan awalan nama). Projek yang ada link Editor
            # ikut doc edpwa SENDIRI sahaja; projek tanpa link Editor tak lagi guna fail final yang datang dari butang Editor projek lain.
            links = [d.get("url")] + [p.get("url") for p in _ed_parts(d)]
            pws = [x for x in (_ed_pw_of(u) for u in links) if x]
            if any(re.search(r"/editor/\?", str(u or "")) for u in links):
                fn = _ed_pw_name(pws[0]) if pws and all(x.get("final") == "siap" for x in pws) else None
            else:
                files_k, files = files, [f for f in files if f["name"] not in pwaf_all]
                fn = hit(str(d["folder"]).split("/")[-1], t0 - 3600000)
                files = files_k
            if fn:
                d = dict(d, status="Siap", final=fn, updated=int(time.time() * 1000))
                sheet.call("dset", path=pth, data=d); _edsync["docs"][pth] = d
                log.info("Tab Editor: %s siap (%s)", pth, fn)
        elif pth.startswith("edpwa/") and d.get("files") and d.get("final") != "siap" and d.get("finStatus") != "proses":
            proj = (re.search(r"CLAUDE EDITS/[^/]+/([^/]+)", str(d.get("dir") or "")) or [None, ""])[1]
            # 5 Dis 2026 (Mira: Awana / SkyWorlds tak masuk schedule): satu final GentingAwana_1 dulu tanda SEMUA 6 projek GENTING siap
            # dan salinan kerja dibuang. Kini hanya bila projek tu satu-satunya edpwa aktif dalam folder, dan final lebih baru dari edit terakhir.
            pkey = lambda q: (re.search(r"CLAUDE EDITS/([^/]+/[^/]+)", str(q.get("dir") or "")) or [None, ""])[1]
            sib = [q for k2, q in _edsync["docs"].items() if k2.startswith("edpwa/") and q.get("files") and q.get("final") != "siap" and pkey(q) == pkey(d)]
            try:   # final dari butang Editor PWA milik doc lain (doc tu dah siap sendiri): jangan guna untuk doc ni
                pwaf = set(json.load(open(os.path.join(HOME, "cache", "pwa_finals.json"))))
            except Exception:
                pwaf = set()
            files_k, files = files, [f for f in files if f["name"] not in pwaf]
            fn = hit(proj, max(d.get("created") or 0, d.get("updated") or 0)) if len(sib) <= 1 and pkey(d) else None
            files = files_k
            if fn:   # 3 Dis 2026 (Mira): final dari sesi Claude (tanpa finAt/draf PWA) pun keluar dari senarai
                d = dict(d, final="siap")
                sheet.call("dset", path=pth, data=d); _edsync["docs"][pth] = d
                log.info("Tab Editor: %s final (%s)", pth, fn)
                try:
                    ed_clean(sheet, pth.split("/", 1)[1], log)   # 1 Dis: final siap = salinan kerja Editor dibuang
                    _edsync["docs"].pop(pth, None)
                except Exception as e:
                    log.warning("ed_clean gagal (tak kritikal): %s", e)


def push_scan(sheet, force=False):
    if not force and time.time() - _scan_last["t"] < 300:
        return None
    _scan_last["t"] = time.time()
    try:
        docs = scan_folders()
    except PermissionError:
        log.warning("Scan folder disekat macOS: beri Python akses folder Desktop (Full Disk Access).")
        return None
    try:
        import posted, malam
        if malam.ok():
            posted.run(sheet)   # video dah post menunggu PERTAMA disambung (6 Dis: 2-4 pagi sahaja, cakera tidur siang)
    except Exception:
        log.exception("posted.run gagal")
    finals_sync(sheet)
    for path, doc in docs.items():
        sig = json.dumps({k: v for k, v in doc.items() if k != "syncedAt"}, sort_keys=True)
        if force or _scan_last["sig"].get(path) != sig or time.time() - _scan_last.get("full", 0) > 3600:
            sheet.call("dset", path=path, data=doc)
            _scan_last["sig"][path] = sig
    _scan_last["full"] = time.time()
    try:
        editor_autosync(sheet, docs.get("sync/topost", {}).get("files", []))
    except Exception:
        log.exception("Auto sync tab Editor gagal")
    _footage_tick(sheet)
    return {"topost": len(docs.get("sync/topost", {}).get("files", [])),
            "toedit": sum(len(s["items"]) for s in docs.get("sync/toedit", {}).get("stages", []))}


def claude_err(txt):
    """Mesej ralat Claude yang Mira faham (29 Nov 2026)."""
    lo = (txt or "").lower()
    if any(k in lo for k in ("authenticat", "oauth", "not logged in", "login")):
        return RuntimeError("Claude Mac mini terlog keluar. Di Mac mini, double-click 'Sambung Claude' dalam folder MiracikcitTranscribe.")
    if any(k in lo for k in ("limit", "usage", "quota", "rate")):
        return RuntimeError("Had usage Claude penuh buat masa ni. Cuba lagi bila had reset.")
    return RuntimeError("Claude Mac mini ralat: " + (txt or "")[:200])


AI_REF = {"caption": ["voice.md", "platform.md"]}   # 15 Dis 2026 (Mira): butang tulis caption baca suara Mira PENUH, bukan ringkasan 10 baris
AI_MODEL = {"opus": ("claude-opus-5-5", "medium")}


def run_claude(prompt, cfg, model=None, ref=None):
    cli = find_tool("claude", [cfg.get("claude_cli")])
    if not cli:
        raise RuntimeError("Claude Code tak dijumpai dalam Mac mini.")
    if ref in AI_REF:
        d = os.path.expanduser("~/.claude/skills/caption-mira/")
        refs = "\n\n".join(open(d + f, encoding="utf-8").read() for f in AI_REF[ref] if os.path.exists(d + f))
        prompt = "RUJUKAN WAJIB (ikut sepenuhnya, ini menang atas arahan lain di bawah):\n\n" + refs + "\n\n=== TUGASAN ===\n" + prompt
    mdl, eff = AI_MODEL.get(model, (cfg.get("claude_model", "sonnet"), None))
    cmd = [cli, "-p", prompt, "--model", mdl] + (["--effort", eff] if eff else []) + ["--tools", "",
           "--system-prompt", AI_SYSTEM, "--no-session-persistence", "--output-format", "json", "--strict-mcp-config"]  # 3 Dis: hadkan MCP.
    if cfg.get("claude_bare_settings", True):
        cmd += ["--setting-sources", ""]
    with tempfile.TemporaryDirectory(prefix="miracikcit-ai-") as tmp:
        r = subprocess.run(cmd, capture_output=True, text=True, timeout=300, cwd=tmp)
    try:
        d = json.loads(r.stdout)
    except Exception:
        raise RuntimeError("Claude tak jawab: " + (r.stderr or r.stdout or "")[-300:])
    txt = str(d.get("result") or "")
    if d.get("is_error") or "not logged in" in txt.lower():
        raise claude_err(txt)
    m = re.search(r"\{.*\}", txt, re.S)
    if not m:
        raise RuntimeError("Jawapan Claude bukan JSON")
    u = d.get("usage") or {}
    return {"json": json.loads(m.group(0)),
            "usage": {"in": u.get("input_tokens", 0) + u.get("cache_read_input_tokens", 0) + u.get("cache_creation_input_tokens", 0),
                      "out": u.get("output_tokens", 0)}}


def run_voice(file_id, sheet, cfg):
    import base64
    f = sheet.call("file_get", id=file_id)
    with tempfile.TemporaryDirectory(prefix="miracikcit-v-") as tmp:
        ext = os.path.splitext(f.get("name") or "")[1] or ".m4a"
        src = os.path.join(tmp, "voice" + ext)
        with open(src, "wb") as fh:
            fh.write(base64.b64decode(f["b64"]))
        wav = to_wav(src, tmp)
        lang, segs = transcribe(wav, cfg)
    plain, _ = build_texts(segs)
    return {"text": plain, "bahasa": LANG_NAME.get(lang, lang or "")}


def run_ocr(file_id, sheet):
    """Baca teks dalam screenshot dengan Apple Vision (bin/ocr). Percuma, gambar tak keluar dari Mac."""
    import base64
    f = sheet.call("file_get", id=file_id)
    tool = os.path.join(os.path.dirname(os.path.abspath(__file__)), "bin", "ocr")
    with tempfile.TemporaryDirectory(prefix="miracikcit-ocr-") as tmp:
        src = os.path.join(tmp, "shot" + (os.path.splitext(f.get("name") or "")[1] or ".png"))
        with open(src, "wb") as fh:
            fh.write(base64.b64decode(f["b64"]))
        r = subprocess.run([tool, src], capture_output=True, text=True, timeout=60)
    return {"lines": json.loads(r.stdout or "[]")}


def run_subjek(file_id, sheet):
    """Topeng subjek gambar (Apple Vision, bin/subjek) untuk outline tab Threads. Percuma, gambar tak keluar dari Mac."""
    import base64
    f = sheet.call("file_get", id=file_id)
    tool = os.path.join(os.path.dirname(os.path.abspath(__file__)), "bin", "subjek")
    with tempfile.TemporaryDirectory(prefix="miracikcit-subjek-") as tmp:
        src = os.path.join(tmp, "g" + (os.path.splitext(f.get("name") or "")[1] or ".jpg"))
        out = os.path.join(tmp, "m.png")
        with open(src, "wb") as fh:
            fh.write(base64.b64decode(f["b64"]))
        r = subprocess.run([tool, src, out, "240"], capture_output=True, text=True, timeout=90)
        o = json.loads(r.stdout or "{}")
        if not o.get("w") or not os.path.exists(out):
            return {"none": True}
        with open(out, "rb") as fh:
            o["b64"] = base64.b64encode(fh.read()).decode()
    return o


def run_listing_save(inp, sheet):
    """Simpan gambar listing dari app ke R1. PRODUCT LISTING/<produk>, kemudian baca teks gambar (Apple Vision, percuma)."""
    import base64
    folder, dest = listing_folder(inp.get("name"), inp.get("folder"))
    os.makedirs(dest, exist_ok=True)
    files = []
    for fid in inp.get("files") or []:
        f = sheet.call("file_get", id=fid)
        files.append((f.get("name") or "", base64.b64decode(f["b64"])))
    out = listing_ingest(dest, str(inp.get("name") or "Produk"), files)
    links = [("Shopee", inp.get("shopee")), ("TikTok", inp.get("tiktok"))]
    if any(v for _, v in links):
        with open(os.path.join(dest, "link.txt"), "w") as fh:
            fh.write("".join("%s: %s\n" % (k, v) for k, v in links if v))
    out["folder"] = folder
    return out


def listing_folder(name, folder=""):
    """(nama folder, path) dalam R1. PRODUCT LISTING: folder sedia ada kalau sah, jika tidak padan nama produk."""
    base = os.path.join(STUDIO_BASE, "R1. PRODUCT LISTING")
    name = re.sub(r'[\\/:*?"<>|]+', " ", str(name or "Produk")).strip()[:60] or "Produk"
    folder = str(folder or "").strip()
    if not folder or os.path.sep in folder or not os.path.isdir(os.path.join(base, folder)):
        folder = name
        for d in (os.listdir(base) if os.path.isdir(base) else []):
            if d.lower() == name.lower():
                folder = d
                break
    return folder, os.path.join(base, folder)


def listing_ingest(dest, name, files):
    """files: [(nama asal, bytes)] -> JPEG 1600 px dalam dest + teks (Apple Vision). 29 Nov: dikongsi upload app dan AirDrop."""
    tag = re.sub(r"\W+", "", name.split()[0] if name.split() else "listing") or "listing"
    tool = os.path.join(os.path.dirname(os.path.abspath(__file__)), "bin", "ocr")
    texts, saved = [], 0
    for fname, raw in files:
        ext = (os.path.splitext(fname or "")[1]) or ".img"
        n = len([x for x in os.listdir(dest) if not x.startswith(".") and x != "link.txt"]) + 1
        path = os.path.join(dest, "%s_listing_%02d.jpg" % (tag, n))
        while os.path.exists(path):
            n += 1
            path = os.path.join(dest, "%s_listing_%02d.jpg" % (tag, n))
        # Jimat ruang: kecilkan ke 1600 px, JPEG 80 %. Kalau sips gagal, simpan fail asal.
        with tempfile.TemporaryDirectory(prefix="miracikcit-ls-") as tmp:
            src = os.path.join(tmp, "in" + ext)
            with open(src, "wb") as fh:
                fh.write(raw)
            r = subprocess.run(["sips", "-Z", "1600", "-s", "format", "jpeg", "-s", "formatOptions", "80", src, "--out", path],
                               capture_output=True, text=True, timeout=60)
            if r.returncode != 0 or not os.path.exists(path):
                path = os.path.splitext(path)[0] + (ext if ext != ".img" else ".jpg").lower()
                with open(path, "wb") as fh:
                    fh.write(raw)
        saved += 1
        try:
            r = subprocess.run([tool, path], capture_output=True, text=True, timeout=60)
            texts.append(" ".join(l.get("t", "") for l in json.loads(r.stdout or "[]")))
        except Exception:
            log.warning("OCR listing gagal: %s", path)
    total = len([x for x in os.listdir(dest) if not x.startswith(".") and x != "link.txt"])
    return {"saved": saved, "total": total, "text": "\n".join(t for t in texts if t.strip())[:12000]}


NOTA_PROMPT = """Kau sediakan NOTA VIDEO JUALAN untuk @miracikcit, content creator Malaysia yang jual produk melalui video pendek TikTok / Reels / Shopee (Bahasa Melayu santai). Ini nota rujukan dan idea, BUKAN skrip.

Produk: {name}
Platform sample: {plat}
Link: {link}
Gambar listing (baca SEMUA dengan tool Read, satu-satu): {files}

Langkah:
1. Baca setiap gambar dengan teliti. Ambil setiap claim, spesifikasi, saiz, bahan, sijil, amaran, harga/promo dan nombor pendaftaran yang tertulis.
2. Kenal pasti JENIS produk (contoh: kosmetik / penjagaan diri, suplemen, gadget / elektronik, barang rumah, mainan / produk anak, pakaian, makanan). Sesuaikan sub-tajuk USP, isi Bahan dan Cara Guna dengan jenis produk tu.
3. Semak claim promo dengan label / spesifikasi. Catat apa-apa yang bercanggah atau tak dapat disahkan.

Balas SATU objek JSON sahaja (tanpa markdown), bentuk:
{{"name": nama produk ringkas, "brand": jenama, "jenis": jenis produk, "subtitle": "saiz / model / warna / asal, dipisah ' · '",
 "assumption": "Andaian: TikTok / Reels, 30-60 saat, audiens ..., gaya santai. Nota rujukan, bukan skrip.",
 "sections": [
  {{"title": "Idea Video", "items": [5-7 sudut video yang sesuai dengan produk dan audiens, setiap satu: 'Nama idea: apa yang ditunjuk']}},
  {{"title": "Hook (3 saat pertama)", "items": [4 ayat pembuka santai]}},
  {{"title": "Point Utama Untuk Cakap", "items": [5-6 point jualan paling kuat]}},
  {{"title": "USP Lengkap", "groups": [{{"title": sub-tajuk ikut jenis produk, "items": [...]}}, ...]}},
  {{"title": "Bahan" (atau "Spesifikasi" untuk gadget / barang bukan bahan), "items": [setiap bahan / spesifikasi utama dengan manfaat satu baris, dan satu baris 'Pilih 3-4 point je untuk sebut.']}},
  {{"title": "Sesuai Untuk", "items": [siapa yang sesuai]}},
  {{"title": "Cara Guna / Tips", "items": [cara guna, dos and don'ts, amaran produk sendiri]}},
  {{"title": "Trust Points (B-roll / teks skrin)", "items": [close-up label, sijil, teks skrin yang boleh diguna]}},
  {{"title": "CTA", "items": [3 ayat penutup]}},
  {{"title": "JANGAN Sebut", "danger": true, "items": [frasa yang perlu dielak supaya video tak kena flag KKM / platform, dan percanggahan yang dijumpai, format 'JANGAN ... GUNA ...' bila sesuai]}}
 ]}}

Peraturan:
- USP Lengkap: SEMUA USP dari gambar, jangan tinggal satu pun, dikumpul bawah sub-tajuk (contoh kosmetik: Bau, Kesan pada kulit, Formula, Pengalaman, Harga & promo, Kepercayaan; gadget: Fungsi utama, Spesifikasi, Bateri & cas, Reka bentuk, Dalam kotak, Kepercayaan; mainan / anak: Cara main, Kebaikan untuk anak, Keselamatan, Dalam kotak). Tanda "(claim brand)" untuk dakwaan jenama sendiri.
- Bahasa Melayu santai, ayat pendek senang dibaca masa shoot. Tanpa emoji.
- Jangan reka fakta yang tiada dalam gambar. Kalau tiada maklumat, tulis 'tiada dalam gambar'.
- Pematuhan Malaysia: produk tradisional / suplemen tak boleh claim rawat / ubat / cegah penyakit; jangan 'FDA approved'; sertakan amaran produk; flag statistik yang tak dapat disahkan sebagai claim brand; flag nama jenama lain / 'dupe'; harga promo ada tarikh tamat.
- Contoh gaya (nota Bath Garden): Idea Video 'Test buih: picit atas loofah, gosok, tunjuk buih tebal close-up'; Hook 'Mandi pun boleh bau macam dessert ke?'; JANGAN Sebut 'JANGAN putihkan kulit / whitening. Niacinamide cuma nampak lebih cerah'."""


NOTA_SKILL_WRAP = """Ikut skill di bawah (skill nota-video-jualan Mira dari Claude chat) untuk sediakan nota video jualan.

=== SKILL ===
{skill}
=== TAMAT SKILL ===

MOD STUDIO (ganti bahagian PDF dalam skill):
- Gambar produk ada dalam fail ni; baca SEMUA dengan tool Read, satu-satu: {files}
- Produk: {name} · Platform sample: {plat} · Link: {link}
- JANGAN buat PDF, jangan render, jangan SendUserFile, jangan balas ayat. Balas SATU objek JSON sahaja (tanpa markdown) yang sama dengan `data` dalam PAYLOAD skill:
  {{"name", "brand", "jenis" (jenis produk), "subtitle", "assumption", "sections": [10 bahagian ikut susunan skill, setiap satu {{"title", "items"}}; USP Lengkap guna "groups"; JANGAN Sebut ada "danger": true]}}
- Sesuaikan sub-tajuk USP Lengkap dan bahagian Bahan (atau Spesifikasi untuk barang bukan bahan) dengan jenis produk.
- Tanpa emoji."""


def _nota_skill():
    """Baca SKILL.md nota-video-jualan yang Claude app sync ke Mac (skill sama yang Mira guna dalam Claude chat)."""
    import glob
    pats = [os.path.expanduser("~/Library/Application Support/Claude/local-agent-mode-sessions/skills-plugin/*/*/skills/nota-video-jualan/SKILL.md"),
            os.path.expanduser("~/.claude/skills/nota-video-jualan/SKILL.md")]
    found = [f for p in pats for f in glob.glob(p)]
    if not found:
        return ""
    try:
        txt = open(max(found, key=os.path.getmtime), encoding="utf-8").read()
        return re.sub(r"^---.*?---\s*", "", txt, flags=re.S)[:12000]
    except Exception:
        return ""


def run_nota(inp, sheet, cfg):
    """Nota video jualan dari gambar listing dalam R1, dibuat oleh Claude Opus (effort low) dalam Mac mini."""
    src = _listing_src(inp.get("folder"))
    imgs = sorted(f for f in os.listdir(src) if f.lower().endswith((".jpg", ".jpeg", ".png", ".webp", ".heic")))[:14]
    if not imgs:
        raise RuntimeError("Tiada gambar listing dalam folder")
    cli = find_tool("claude", [cfg.get("claude_cli")])
    if not cli:
        raise RuntimeError("Claude Code tak dijumpai dalam Mac mini.")
    files = ", ".join(os.path.join(src, f) for f in imgs)
    skill = _nota_skill()
    if skill:
        prompt = NOTA_SKILL_WRAP.format(skill=skill, name=inp.get("name") or os.path.basename(src),
                                        plat=inp.get("plat") or "-", link=inp.get("link") or "-", files=files)
    else:
        prompt = NOTA_PROMPT.format(name=inp.get("name") or os.path.basename(src), plat=inp.get("plat") or "-",
                                    link=inp.get("link") or "-", files=files)
    cmd = [cli, "-p", prompt, "--model", cfg.get("nota_model", "claude-opus-5-5"), "--effort", cfg.get("nota_effort", "low"),
           "--tools", "Read", "--allowedTools", "Read", "--add-dir", src,
           "--system-prompt", AI_SYSTEM, "--no-session-persistence", "--output-format", "json", "--setting-sources", "", "--strict-mcp-config"]  # 3 Dis: hadkan MCP.
    r = subprocess.run(cmd, capture_output=True, text=True, timeout=900, cwd=src)
    try:
        d = json.loads(r.stdout)
    except Exception:
        raise RuntimeError("Claude tak jawab: " + (r.stderr or r.stdout or "")[-300:])
    txt = str(d.get("result") or "")
    if d.get("is_error") or "not logged in" in txt.lower():
        raise claude_err(txt)
    m = re.search(r"\{.*\}", txt, re.S)
    if not m:
        raise RuntimeError("Jawapan Claude bukan JSON")
    j = json.loads(m.group(0))
    pid = re.sub(r"[^a-z0-9]+", "-", ((j.get("brand") or "") + " " + (j.get("name") or inp.get("name") or "produk")).lower()).strip("-")[:48] or "produk"
    now = int(time.time() * 1000)
    doc = {"id": pid, "name": j.get("name") or inp.get("name"), "brand": j.get("brand") or "", "jenis": j.get("jenis") or "",
           "subtitle": j.get("subtitle") or "", "assumption": j.get("assumption") or "",
           "folder": "R1. PRODUCT LISTING/" + os.path.basename(src), "sections": j.get("sections") or [],
           "created": now, "updated": now, "src": "listing"}
    sheet.call("dset", path="products/" + pid, data=doc)
    if inp.get("item"):
        item = sheet.call("dget", path="items/" + inp["item"]).get("doc")
        if item:
            item["productId"] = pid
            item.pop("nota", None)
            item["noteAt"] = now
            sheet.call("dset", path="items/" + inp["item"], data=item)
    u = d.get("usage") or {}
    # 29 Nov (Imbang Dua Akaun fasa 2): skrip dua muka terus selepas nota. Gagal = nota kekal, skrip boleh dibuat semula dari Studio.
    try:
        run_skrip({"product": pid, "item": inp.get("item")}, sheet, cfg)
        doc = sheet.call("dget", path="products/" + pid).get("doc") or doc   # app simpan r.product: mesti ada skrip
    except Exception as e:
        log.warning("skrip selepas nota gagal: %s", e)
    return {"productId": pid, "product": doc, "usage": {"in": u.get("input_tokens", 0) + u.get("cache_read_input_tokens", 0) + u.get("cache_creation_input_tokens", 0), "out": u.get("output_tokens", 0)}}


# ---------------------------------------------------------------- Skrip dua muka (29 Nov 2026, Imbang Dua Akaun fasa 2)
# 6 video setiap produk (Mira 29 Nov): @miracikcit Cerita 1, Cerita 2, HS1 (TikTok sahaja) + @miracikcitjuga HS2, HS3, HS4 faceless.
# 30 Nov (skrip v2, "Shoot cara Mira" Fasa A): ayat cara Mira (aku/korang, tiada istilah / spec / nota), satu take setiap video, HS 45-60 s (Mira 7 Dis 2026, dulu 20-30 s),
# HS4 faceless = aksi tangan senyap + VO asing, kamus istilah. products/<id>.skrip.v = 2.
# Mod VO (items.mode = 'vo'): point VO + shot B-roll, tulis vo/<id> untuk senarai VO Studio.
# Berdasarkan nota produk + formula Insight. Satu shot list gabungan supaya Mira shoot sekali. Simpan products/<id>.skrip.
SKRIP_HARD = [100, 75, 50, 25, 0]   # sama dengan IMB_HARD dalam imbang.js

# 11 Dis 2026 (Shoot gabung Fasa 2, Mira setuju 9 kelemahan skrip Boya): skrip v3. Mula dari KISAH MIRA (2 soalan dalam Studio: guna untuk apa,
# apa yang best), setiap saat ayat penuh (Cerita pun), paling banyak 2 fakta yang boleh ditunjuk, setiap HS rangka lain, shot boleh buat seorang diri,
# semak automatik 0 token (_skrip_semak) + satu pusingan baiki ayat yang ditanda (Sonnet low). products/<id>.skrip.v = 3, .cek = baki masalah.
SKRIP_PROMPT = """Kau tulis SKRIP SHOOT untuk video @miracikcit (content creator Malaysia, mak-mak, cakap rojak santai macam bersembang dengan kawan).
Satu produk = beberapa video dari SATU sesi shoot. Mira shoot SEORANG DIRI (tripod, di rumah). Balas SATU objek JSON sahaja, tanpa markdown.

KISAH MIRA (jawapan Mira sendiri dalam Studio. INI SUMBER UTAMA SEMUA SKRIP):
{kisah}

APA MIRA CAKAP MASA CUBA PRODUK (Voice Memo, transkrip; tambahan kepada kisah):
{rasa}

PRODUK (dari nota: rujukan FAKTA sahaja, JANGAN salin ayat nota):
{nota}

FORMULA YANG MENANG DALAM INSIGHT AKAUN MIRA (guna bila sesuai):
{insight}

CARA MIRA BERCAKAP (ayat sebenar dari take video lepas, tiru gaya, panjang ayat dan perkataan ni):
{cakap}

AYAT YANG MIRA BUANG DALAM SKRIP LEPAS (elak gaya macam ni):
{drop}

VIDEO YANG PERLU (ikut susunan ni):
{plan}

CARA TULIS (Mira 11 Dis 2026, WAJIB; skrip lama ditolak sebab beat kosong, bunyi risalah spec, bukan cerita Mira, rangka sama):
1. SETIAP SAAT ADA AYAT PENUH. Tiada beat kosong, tiada "(cakap bebas)", tiada soalan panduan, tiada tempat kosong "___". Mira baca terus dan rakam.
2. MULA DARI KISAH MIRA. Setiap video dibina dari situasi sebenar dalam KISAH MIRA (untuk apa dia guna, apa yang best). JANGAN reka situasi lain untuk Mira (anak buat apa, kenduri, live selling, cikgu, "aku dulu..."). Penonton boleh disebut ("korang yang ..."), tapi yang bercerita tetap pengalaman Mira dalam kisah. Kisah kosong = guna apa yang nampak dalam video sahaja.
3. PALING BANYAK 2 FAKTA PRODUK SETIAP VIDEO, dan setiap fakta mesti boleh DITUNJUK depan kamera masa ayat tu disebut. Tulis fakta tu dalam "fakta". Ayat lain = situasi, rasa, hasil.
4. Ayat cara Mira: "aku" dan "korang". JANGAN "saya", "anda", "Hai semua". Max 14 perkataan seayat, setiap ayat sambung ayat sebelum (sebab, jadi, lepas tu, sekarang).
5. TIADA istilah / singkatan / nombor spec (GB, mAh, meter, dB, GHz, mm, TX, RX, EQ ...). Tukar jadi apa orang rasa ("tahan seharian", "kecik macam ibu jari").
6. TIADA penafian dibaca kuat: "claim brand", "keadaan ideal", "ikut spec", "dicuba". Claim tak pasti = jangan sebut langsung.
7. TIADA harga: tiada RM, %, diskaun, "harga jatuh", "separuh harga", harga asal vs hari ni.
8. TIADA beg kuning (Mira tiada beg kuning). CTA = "komen NAK" (TIADA "link kat bio", Mira 16 Dis).
9. {desak}
10. Tiada health claim. Ikut "JANGAN Sebut" dalam nota. Jangan reka fakta.
11. Tiada dua video guna hook, ayat pertama atau penutup yang sama.

JENIS VIDEO:
- CERITA (Cerita 1, 2, 3; soft, @miracikcit): satu take depan kamera, 45-60 SAAT (WAJIB: hook + lines = 110-145 perkataan). Kisah Mira dari mula ke akhir macam sembang: situasi sebenar -> apa jadi -> apa yang best -> penutup lembut. Produk masuk secara semula jadi, tiada desakan. "lines" = 10-13 ayat penuh selepas hook; ayat terakhir = penutup lembut. Setiap Cerita sudut lain dari kisah.
- HS (HS1, HS2, HS3): satu take depan kamera, 45-60 SAAT (WAJIB: hook + lines = 115-145 perkataan), untuk SATU jenis pembeli dan SATU masalah (setiap HS orang / masalah lain). WAJIB ikut RANGKA yang diberi (setiap HS rangka LAIN):
{rangka}
  "lines" = 11-14 ayat selepas hook; ayat terakhir = CTA. Mira ulang ayat hook di hujung take untuk loop (jangan tulis dalam lines). "hookType" satu dari rezeki | tunjuk | jangan | masalah | carabaru, setiap HS lain.
- HS4 FACELESS: masa shoot tangan sahaja, senyap. "vo" = 12-15 ayat VO, 45-60 SAAT (WAJIB: 115-145 perkataan), Mira rakam asing. Setiap ayat boleh ditunjuk dengan tangan, kisah Mira tetap jadi asas. "actions" = id aksi tangan C yang dipakai.

SHOT (Mira seorang diri, tripod, rumah, satu sesi):
- Take depan kamera dah tetap (satu setiap Cerita dan HS1-HS3), tak perlu tulis.
- C1-C6: 6 aksi TANGAN SAHAJA, senyap, khas produk ni. "shot" = nama aksi bahasa biasa (cth "Tangan cucuk mic kat phone"), "how" = cara rakam satu baris bahasa biasa. MESTI boleh dibuat seorang diri: tiada orang kedua, tiada split-screen, tiada bunyi luar yang perlu dirancang.
- G1-G3: 3 gambar (atas meja, dalam tangan, Mira + produk senyum).
- JANGAN tulis kod shot (C1, V2, G3, K1 ...) dalam ayat cakap atau VO.

BENTUK JSON:
{{"scripts": [
  {{"label": "Cerita 1", "title": "nama pendek", "angle": "sudut satu baris", "hookType": "cerita", "fakta": ["fakta yang ditunjuk"], "hook": {{"say": "ayat pertama", "text": "teks atas skrin max 7 perkataan"}}, "lines": ["ayat 2", "... (10-13 ayat)", "ayat penutup"], "cta": "sama dengan ayat terakhir lines", "caption": "idea caption tanpa harga"}},
  {{"label": "HS1", "title": "...", "for": "siapa pembeli", "rangka": "kisah", "hookType": "rezeki", "fakta": ["...", "..."], "hook": {{"say": "ayat pertama", "text": "..."}}, "lines": ["ayat 2", "... (11-14 ayat)", "ayat terakhir CTA"], "cta": "sama dengan ayat terakhir lines", "caption": "..."}},
  {{"label": "HS4", "title": "...", "for": "...", "hookType": "masalah", "fakta": ["..."], "hook": {{"say": "ayat VO pertama", "text": "..."}}, "vo": ["ayat VO 1 (hook)", "ayat VO 2", "... (12-15 ayat)"], "actions": ["C2", "C4"], "cta": "...", "caption": "..."}}],
 "shots": [{{"id": "C1", "shot": "nama aksi", "how": "cara rakam"}}, {{"id": "G1", "shot": "...", "how": "..."}}],
 "kamus": [{{"t": "istilah dari listing / nota", "m": "maksud bahasa mudah satu baris, dan cara sebut (atau: tak perlu sebut)"}}],
 "bagLabel": "ayat promo pendek tanpa harga, max 25 aksara",
 "prep": ["paling banyak 5 persediaan penting"]}}
- Skrip ikut susunan VIDEO YANG PERLU. "kamus" 4-8 istilah yang ada dalam nota.
- Sebelum balas, baca semula setiap skrip dan betulkan: ada ayat kosong? lebih 2 fakta? beg kuning? harga? "saya"? cerita bukan dari kisah Mira? semua HS bunyi sama?"""

SKRIP_RANGKA = [("kisah", "KISAH DULU: buka dengan saat sebenar Mira guna produk (dari kisah), apa yang jadi, baru kenalkan produk sambil tunjuk, fakta yang ditunjuk, rasa lepas guna, CTA."),
                ("tunjuk", "TUNJUK DULU: ayat pertama sambil produk terus berfungsi depan kamera ('Tengok ni ...'), terangkan apa yang korang nampak, kenapa Mira suka (dari kisah), siapa patut ada, CTA."),
                ("masalah", "MASALAH DULU: buka dengan soalan masalah pembeli ('Korang pernah ...?'), Mira cerita dia pun sama (dari kisah), macam mana produk selesaikan sambil tunjuk, hasil, CTA."),
                ("banding", "SEBELUM DAN SELEPAS: cara lama Mira buat (susah, ditunjuk dengan tangan / benda biasa), lepas tu dengan produk, beza yang nampak, CTA. Tiada split-screen.")]
SKRIP_DESAK_SAMPLE = ("Produk ni BARU / sample, belum ada pembeli: JANGAN tulis 'ramai repeat', 'check komen', 'best seller', 'laris', 'stok terhad' atau 'promo' "
                      "(kecuali nota sendiri sebut promo atau review). Desakan cukup dengan sebab kenapa Mira suka + CTA.")
SKRIP_DESAK = ("Desakan (murah, tengah promo, stok terhad, ramai repeat) HANYA kalau nota sebut benda tu (promo, review, jualan). Tiada dalam nota = jangan reka; "
               "cukup dengan sebab kenapa Mira suka + CTA.")

SKRIP_VO_PROMPT = """Kau sediakan bahan video SOFT SELL melalui VOICEOVER untuk content creator Malaysia @miracikcit.
Produk ni Mira TAK nak hard sell. Aliran: Mira rakam VO dulu, kemudian shoot B-roll ikut ayat VO. Balas SATU objek JSON sahaja, tanpa markdown.

PRODUK (dari nota):
{nota}

PERATURAN:
- 4-6 POINT VO pendek ikut beat (bukan skrip penuh; Mira cakap ayat sendiri). Point pertama = hook (situasi / perasaan / soalan), point terakhir = penutup lembut. 45-75 saat.
- Tiada harga, tiada ayat desak, tiada "tekan beg kuning", tiada health claim. Ikut "JANGAN Sebut" dalam nota. Jangan reka fakta.
- Setiap point dapat 1-2 shot B-roll yang tunjuk apa yang disebut (tiada bercakap depan kamera). Shot mesti boleh dirakam di rumah dalam satu sesi.
- Bahasa santai rojak macam Mira cakap. Tanpa emoji.

BENTUK JSON:
{{"title": "nama pendek video", "points": ["..."], "banned": ["perkataan / claim yang jangan disebut"], "target": saat,
 "shots": [{{"id": "B1", "shot": "nama shot pendek", "how": "cara rakam", "for": [nombor point 1-6]}}],
 "caption": "idea caption satu baris", "prep": ["persediaan"]}}"""

SKRIP_SHOTS = [("V4", "Take Cerita", "Cakap bebas ikut 3-4 point Cerita, 60-90 s. Rakam DULU."),
               ("V1", "Hook A", "Ikut skrip, 3 s, produk paras dagu, tiada salam."),
               ("V2", "Hook B", "Setup sama, jenis hook lain, ekspresi lain."),
               ("V3", "Take Hard Sell", "Skrip 6 baris satu take 45-60 s; hujung sebut hook A semula (untuk loop)."),
               ("C1", "Produk depan", "Label jelas, statik, produk penuh dalam frame."), ("C2", "Buka / unboxing", "Tangan buka produk."),
               ("C3", "Isi / tekstur", "Dekat, tuang / picit / regang."), ("C4", "Demo guna", "Produk berfungsi depan kamera."),
               ("C5", "Saiz banding", "Dengan tangan atau benda harian."), ("C6", "Hasil / before-after", "Cahaya sama untuk kedua-dua."),
               ("C7", "Visual besar", "Semua varian / warna disusun atau bertingkat."), ("C8", "Faceless", "Satu take tangan sahaja, cakap sambil buat (untuk HS4)."),
               ("G1", "Gambar hero 3:4", "Latar kemas."), ("G2", "Gambar dalam tangan / dipakai", ""), ("G3", "Gambar flatlay isi kotak", ""),
               ("G4", "Gambar detail dekat", ""), ("G5", "Gambar Mira + produk", "Senyum ke kamera, untuk cover carousel / Threads."),
               ("K1", "Jenis promo + tarikh tamat", "Bukan harga."), ("K2", "Screenshot 2 review / komen", "Dari listing."), ("K3", "Ayat promo", "Tanpa harga.")]
SKRIP_FOR = {"V4": ["Cerita 1", "Cerita 2"], "V1": ["HS1"], "V2": ["HS2"], "V3": ["HS1", "HS2", "HS3"], "C8": ["HS4"]}


def _skrip_plan(sheet):
    """Set 6 video (Mira 29 Nov 2026): @miracikcit Cerita 1, Cerita 2, HS1 (TikTok sahaja); @miracikcitjuga HS2, HS3, HS4 faceless.
    Peringkat Imbang Dua Akaun: bila % hard TikTok @miracikcit jadi 0, HS1 jadi Cerita 3 (@miracikcit kekal 3 video)."""
    try:
        st = (sheet.call("dget", path="settings/main").get("doc") or {}).get("imbang") or {}
    except Exception:
        st = {}
    step = max(1, min(4, int(st.get("step") or 1))) if st.get("base") else 1
    hs1 = int(round(3 * SKRIP_HARD[step] / 100.0)) > 0
    vids = [{"label": "Cerita 1", "acc": "miracikcit", "gaya": "soft", "kind": "cerita"},
            {"label": "Cerita 2", "acc": "miracikcit", "gaya": "soft", "kind": "cerita"},
            ({"label": "HS1", "acc": "miracikcit", "gaya": "hard", "kind": "hs", "ttOnly": True} if hs1 else
             {"label": "Cerita 3", "acc": "miracikcit", "gaya": "soft", "kind": "cerita"}),
            {"label": "HS2", "acc": "miracikcitjuga", "gaya": "hard", "kind": "hs"},
            {"label": "HS3", "acc": "miracikcitjuga", "gaya": "hard", "kind": "hs"},
            {"label": "HS4", "acc": "miracikcitjuga", "gaya": "hard", "kind": "faceless"}]
    return step, vids


def _skrip_shots(model_shots, labels):
    """Shot list tetap (susunan shoot Cerita dulu) + 'how' khas produk dari model + shot X tambahan."""
    got = {str(x.get("id") or "").upper(): x for x in (model_shots or []) if isinstance(x, dict)}
    out = []
    for sid, name, how in SKRIP_SHOTS:
        m = got.get(sid) or {}
        f = [l for l in SKRIP_FOR.get(sid, ["HS1", "HS2", "HS3", "Cerita 1", "Cerita 2"] if sid[0] == "C" else []) if l in labels]
        out.append({"id": sid, "shot": name, "how": str(m.get("how") or how), "for": sorted(labels.index(l) + 1 for l in f)})
    for sid, m in got.items():
        if re.match(r"^X\d$", sid):
            out.append({"id": sid, "shot": str(m.get("shot") or "Shot khas"), "how": str(m.get("how") or ""), "for": [i + 1 for i in range(len(labels))]})
    return out


def _skrip_shots2(model_shots, scripts):
    """30 Nov (skrip v2): take depan kamera satu setiap video (Cerita n -> V3+n, HSn -> Hn), 6 aksi tangan senyap C1-C6, 3 gambar G1-G3.
    Tiada K (grafik dibuat editor), tiada C8 (faceless guna aksi C + VO). grp: cam / hand / foto."""
    got = {str(x.get("id") or "").upper(): x for x in (model_shots or []) if isinstance(x, dict)}
    labs = [str(s.get("label") or "") for s in scripts]
    hs = [i + 1 for i, s in enumerate(scripts) if s.get("kind") in ("hs", "faceless")]
    out = []
    for i, s in enumerate(scripts):
        lab = labs[i]
        if s.get("kind") == "cerita":
            sid = "V%d" % (3 + int((re.findall(r"\d+", lab) or ["1"])[0]))
            how = ("Depan kamera. Cakap ayat kad %s dalam satu take (45-60 s)." % lab) if s.get("lines") else "Cakap bebas ikut soalan, 60-90 s. Buka dan tutup dengan ayat dalam kad."
        elif s.get("kind") == "hs":
            sid = "H" + ((re.findall(r"\d+", lab) or [str(i + 1)])[0])
            how = "Depan kamera, produk dalam frame. Cakap ayat kad %s dalam satu take (45-60 s), hujung ulang ayat pertama." % lab
        else:
            continue
        out.append({"id": sid, "shot": "Take " + lab, "grp": "cam", "how": str((got.get(sid) or {}).get("how") or how), "for": [i + 1]})
    for k in range(1, 7):
        m = got.get("C%d" % k) or {}
        if m.get("shot") or m.get("how"):
            out.append({"id": "C%d" % k, "shot": str(m.get("shot") or "Aksi tangan"), "grp": "hand", "how": str(m.get("how") or ""), "for": hs})
    for k, (nm, hw) in enumerate([("Atas meja", "Latar kemas, cahaya tingkap."), ("Dalam tangan", ""), ("Mira + produk", "Senyum ke kamera.")], 1):
        m = got.get("G%d" % k) or {}
        out.append({"id": "G%d" % k, "shot": str(m.get("shot") or nm), "grp": "foto", "how": str(m.get("how") or hw), "for": []})
    return out


def _skrip_clean_v2(s):
    """Buang nota dalaman / istilah yang terlepas dari ayat, dan bina beats ringkas (serasi dengan kod lama)."""
    junk = re.compile(r"\s*[,(]?\s*(itu\s+)?claim brand\)?|\s*\(?keadaan ideal\)?|\s*\(ikut spec\)", re.I)
    cl = lambda t: re.sub(r"\s+", " ", junk.sub("", str(t or ""))).strip(" ,")
    for k in ("lines", "vo", "points"):
        if isinstance(s.get(k), list):
            s[k] = [cl(x) for x in s[k] if cl(x)][:6 if k == "points" else 16]   # 7 Dis 2026: skrip 45-60 s perlu 11-15 ayat
    if isinstance(s.get("hook"), dict):
        s["hook"]["say"] = cl(s["hook"].get("say"))
    s["cta"] = cl(s.get("cta") or ((s.get("lines") or s.get("vo") or [""])[-1]))
    lab = str(s.get("label") or "")
    sid = ("V%d" % (3 + int((re.findall(r"\d+", lab) or ["1"])[0]))) if s.get("kind") == "cerita" else ("H" + lab[2:]) if s.get("kind") == "hs" else "C"
    say = [(s.get("hook") or {}).get("say") or ""] + (s.get("vo") if s.get("kind") == "faceless" else s.get("lines") if s.get("kind") == "hs" or s.get("lines") else
                                                       ["(cakap bebas: %s)" % q for q in (s.get("points") or [])] + [s.get("cta") or ""])
    s["beats"] = [{"t": "", "shot": sid, "do": "", "say": x, "text": (s.get("hook") or {}).get("text", "") if i == 0 else ""} for i, x in enumerate(say) if x]
    return s


# ---- semak skrip automatik (11 Dis 2026, Fasa 2): 0 token. Betulkan sendiri yang pasti (saya / anda), tanda selebihnya (beg kuning pun, sebab tukar
# perkataan sahaja boleh rosakkan ayat) supaya _skrip_baiki tulis semula.
SK_BAD = [("harga", re.compile(r"\bRM\s?\d|\d+\s?%|\bdiskaun\b|harga\s+(jatuh|turun|asal)|separuh harga|\bpotongan harga\b", re.I)),
          ("ayat kosong", re.compile(r"_{2,}|\[|^\s*\(|\(\s*cakap bebas", re.I)),
          ("nombor spec", re.compile(r"\b\d+([.,]\d+)?\s?(gb|mb|tb|mah|ghz|khz|hz|db|mm|cm|km|meter|m|w|watt|v|volt|jam|hours?|fps|mp|k)\b", re.I)),
          ("penafian dibaca kuat", re.compile(r"claim brand|keadaan ideal|ikut spec|\bdicuba\b", re.I)),
          ("kod shot dalam ayat", re.compile(r"\b[CGVKHX][1-9]\b")),
          ("hai semua", re.compile(r"\bhai (semua|korang semua)\b", re.I)),
          ("beg kuning (Mira tiada beg kuning)", re.compile(r"beg kuning", re.I))]
SK_DESAK = re.compile(r"ramai\s+(dah\s+)?repeat|repeat order|(check|tengok|baca)\s+komen|best\s?seller|\blaris\b|stok terhad", re.I)


def _sk_fixword(t):
    t = re.sub(r"\bsaya\b", "aku", str(t or ""))
    t = re.sub(r"\bSaya\b", "Aku", t)
    t = re.sub(r"\banda\b", "korang", t)
    t = re.sub(r"\bAnda\b", "Korang", t)
    return re.sub(r"\s+", " ", t).strip()


def _sk_lines(sc):
    """Ayat ikut kunci semak Studio: hs / cerita v3 = 0 hook, 1.. lines; faceless = indeks vo."""
    if sc.get("kind") == "faceless":
        return [str(x) for x in (sc.get("vo") or [])]
    return [str((sc.get("hook") or {}).get("say") or "")] + [str(x) for x in (sc.get("lines") or [])]


def _skrip_semak(scripts, sample=False):
    """Pulang [{lab, i, why}] (i = -1 untuk satu video). Ubah terus ayat yang pasti (beg kuning, saya, anda)."""
    out = []
    for sc in scripts:
        k = sc.get("kind")
        if k not in ("hs", "cerita", "faceless"):
            continue
        lab = str(sc.get("label") or "")
        if k == "cerita" and not sc.get("lines"):
            out.append({"lab": lab, "i": -1, "why": "Cerita tiada ayat penuh"})
            continue
        if k == "faceless":
            sc["vo"] = [_sk_fixword(x) for x in sc.get("vo") or []]
        else:
            sc.setdefault("hook", {})["say"] = _sk_fixword((sc.get("hook") or {}).get("say"))
            sc["lines"] = [_sk_fixword(x) for x in sc.get("lines") or []]
            if sc["lines"]:
                sc["cta"] = sc["lines"][-1]
        L = _sk_lines(sc)
        for i, t in enumerate(L):
            why = [w for w, rx in SK_BAD if rx.search(t)]
            if not t.strip():
                why.append("ayat kosong")
            if sample and SK_DESAK.search(t):
                why.append("desakan rekaan untuk produk baru")
            if len(t.split()) > 16:
                why.append("ayat terlalu panjang")
            if why:
                out.append({"lab": lab, "i": i, "why": ", ".join(dict.fromkeys(why))})
        n = sum(len(t.split()) for t in L)
        lo = 105 if k == "cerita" else 110
        if n < lo or n > 155:
            out.append({"lab": lab, "i": -1, "why": "%d perkataan (sasaran %d-150, 45-60 saat)" % (n, lo)})
        if len(sc.get("fakta") or []) > 2:
            out.append({"lab": lab, "i": -1, "why": "%d fakta produk (paling banyak 2)" % len(sc["fakta"])})
    return out


SKBAIKI_PROMPT = """Baiki skrip video @miracikcit yang gagal semakan. Balas SATU objek JSON sahaja.
Produk: {name}
Kisah Mira (sumber cerita): {kisah}
Peraturan: "aku" / "korang", max 14 perkataan seayat, ayat penuh (tiada tempat kosong), tiada nombor spec / istilah, tiada harga, tiada beg kuning (CTA "komen NAK", TIADA "link kat bio"),
tiada "claim brand", tiada kod shot, {desak} Paling banyak 2 fakta produk. Jumlah 45-60 saat = 110-150 perkataan setiap video.
Ayat tanpa tanda: kekalkan SAMA kecuali perlu tambah / buang ayat untuk betulkan jumlah perkataan. Ayat mesti tetap bersambung jadi satu cerita.

SKRIP YANG PERLU DIBAIKI (no. ayat, [sebab] = ayat yang gagal):
{body}

BENTUK: {{"scripts": [{{"label": "HS1", "lines": ["ayat 0 (ayat pertama)", "ayat 1", "..."]}}]}} (setiap skrip di atas, semua ayat dari ayat pertama)"""


def _skrip_baiki(cli, cfg, p, scripts, flags, kisah, sample):
    """Satu pusingan baiki ayat yang gagal semakan (Sonnet low). Gagal = skrip kekal, flag kekal untuk Mira."""
    labs = list(dict.fromkeys(f["lab"] for f in flags))
    body = []
    for sc in scripts:
        lab = str(sc.get("label") or "")
        if lab not in labs:
            continue
        mk = {}
        for f in flags:
            if f["lab"] == lab:
                mk.setdefault(f["i"], []).append(f["why"])
        L = _sk_lines(sc)
        body.append("## %s (%s, sekarang %d perkataan)%s" % (lab, {"faceless": "VO", "cerita": "Cerita"}.get(sc.get("kind"), "Hard Sell"), sum(len(t.split()) for t in L),
                                                             (" [" + "; ".join(mk[-1]) + "]") if -1 in mk else ""))
        body += ["%d. %s%s" % (i, t, (" [" + "; ".join(mk[i]) + "]") if i in mk else "") for i, t in enumerate(L)]
    rs = str((p.get("rasa") or {}).get("text") or "").strip()[:1500]
    prompt = SKBAIKI_PROMPT.format(name=p.get("name") or "", kisah=(kisah or "-") + (("\nVoice Memo Mira: " + rs) if rs else ""), desak=SKRIP_DESAK_SAMPLE if sample else SKRIP_DESAK, body="\n".join(body))
    cmd = [cli, "-p", prompt, "--model", cfg.get("sb_model", "claude-sonnet-5-5"), "--effort", "low", "--tools", "", "--system-prompt", AI_SYSTEM,
           "--no-session-persistence", "--output-format", "json", "--setting-sources", "", "--strict-mcp-config"]
    try:
        r = subprocess.run(cmd, capture_output=True, text=True, timeout=300)
        d = json.loads(r.stdout)
        m = re.search(r"\{.*\}", str(d.get("result") or ""), re.S)
        got = {str(x.get("label")): [str(y).strip() for y in (x.get("lines") or []) if str(y).strip()] for x in (json.loads(m.group(0)).get("scripts") or []) if isinstance(x, dict)} if m else {}
    except Exception as e:
        log.info("baiki skrip gagal (%s)", e)
        return {}
    for sc in scripts:
        new = got.get(str(sc.get("label") or ""))
        if not new or len(new) < 6:
            continue
        if sc.get("kind") == "faceless":
            sc["vo"] = new
            sc.setdefault("hook", {})["say"] = new[0]
        else:
            sc.setdefault("hook", {})["say"] = new[0]
            sc["lines"] = new[1:]
            sc["cta"] = new[-1]
    return d.get("usage") or {}



def _skrip_nota_text(p):
    out = [p.get("name") or "", p.get("brand") or "", p.get("jenis") or "", p.get("subtitle") or ""]
    for s in p.get("sections") or []:
        out.append("## " + str(s.get("title") or ""))
        out += ["- " + str(x) for x in (s.get("items") or [])]
        for g in s.get("groups") or []:
            out.append("# " + str(g.get("title") or ""))
            out += ["- " + str(x) for x in (g.get("items") or [])]
    return "\n".join(x for x in out if x)[:9000]


def vo_card_drop(sheet, vid):
    """Sorok kad VO HS4 yang belum dirakam (produk ditukar ke SOFT SELL VO)."""
    if not vid:
        return
    try:
        cur = sheet.call("dget", path="vo/" + vid).get("doc") or {}
        if cur.get("status") == "perlu" and not cur.get("vos"):
            cur.update({"status": "buang", "prev": "perlu", "updated": int(time.time() * 1000)})
            sheet.call("dset", path="vo/" + vid, data=cur)
    except Exception as e:
        log.info("Kad VO %s tak dapat disorok (%s)", vid, e)


def vo_card_hs4(sheet, p, iid="", vid="", folder="", sub="", ayat=True):
    """Kad VO untuk HS4 tangan sahaja dalam senarai VO Studio. Dipanggil bila skrip siap / ayat ditulis semula / storyboard dibuat.
    folder + sub kosong = ikut kad Shoot (folder yang dipaut, atau tajuk kad). Kad siap atau yang Mira buang: ayat dan status tak disentuh.
    ayat=False = paut folder sahaja, point yang Mira dah edit dalam tab VO kekal."""
    f = next((x for x in (p.get("skrip") or {}).get("scripts") or [] if x.get("kind") == "faceless" and x.get("vo")), None)
    if not f:
        return vid or ""
    try:
        now = int(time.time() * 1000)
        if not sub:
            it = (sheet.call("dget", path="items/" + str(iid)).get("doc") or {}) if iid else {}
            fo = str(it.get("folder") or "")
            folder, sub = fo.split("/", 1) if "/" in fo else (fo or "01. HARD SELL", str(it.get("title") or p.get("name") or "produk"))
            sub = re.sub(r"\s+", " ", sub.replace("/", "-").replace("..", "")).strip()
        vid = vid or "vo-" + re.sub(r"[^a-z0-9]+", "-", (sub + " faceless").lower()).strip("-")[:60]
        cur = sheet.call("dget", path="vo/" + vid).get("doc") or {}
        if cur.get("status") in ("siap", "buang"):
            return vid
        cur.update({"folder": folder, "sub": sub, "kind": "faceless", "title": "%s · VO tangan sahaja (%s)" % (p.get("name") or sub, f.get("label") or "HS4"),
                    "points": [str(x) for x in f["vo"]] if ayat or not cur.get("points") else cur["points"], "updated": now})
        cur.setdefault("target", 55)
        cur.setdefault("status", "perlu")
        cur.setdefault("created", now)
        sheet.call("dset", path="vo/" + vid, data=cur)
    except Exception as e:
        log.warning("Kad VO HS4 tak dapat ditulis (%s)", e)
    return vid


def run_skrip(inp, sheet, cfg):
    """Skrip dua muka + shot list gabungan untuk satu produk (Claude Opus effort low, tanpa gambar, guna teks nota)."""
    pid = inp.get("product")
    p = sheet.call("dget", path="products/" + str(pid)).get("doc") if pid else None
    if not p:
        raise RuntimeError("Nota produk tiada, buat nota dulu")
    cli = find_tool("claude", [cfg.get("claude_cli")])
    if not cli:
        raise RuntimeError("Claude Code tak dijumpai dalam Mac mini.")
    try:
        ins = sheet.call("dget", path="insight/latest").get("doc") or {}
    except Exception:
        ins = {}
    fl = ["- %s%s: %s" % ("" if f.get("good", True) else "ELAK ", f.get("title", ""), f.get("stat", "")) for f in (ins.get("formulas") or [])[:8]]
    for k in ("tt", "ig", "ttj"):
        fl += ["- best %s: %s (%s view)" % (k, b.get("t", ""), b.get("v", "")) for b in ((ins.get("best") or {}).get(k) or [])[:2]]
    try:   # Trial Reels Auto (30 Nov): pelajaran yang Mira lulus
        import igpost
        ap = igpost.approved(sheet)
        fl += ["- Dari Trial Reels IG: " + x for x in ap.get("points", [])[-5:]]
        fl += ["- Hook trial yang menang: " + x for x in ap.get("hooks", [])[-6:]]
        fl += ["- ELAK (kalah dalam trial): " + x for x in ap.get("avoid", [])[-3:]]
    except Exception:
        pass
    mode = str(inp.get("mode") or "")
    if not mode and inp.get("item"):
        try:
            mode = str((sheet.call("dget", path="items/" + str(inp["item"])).get("doc") or {}).get("mode") or "")
        except Exception:
            mode = ""
    step, vids = _skrip_plan(sheet)
    # 11 Dis 2026 (Fasa 2): kisah Mira = 2 jawapan dari Studio {guna, best}; dihantar dalam inp dan disimpan dalam products/<id>.kisah
    kq = inp.get("kisah") if isinstance(inp.get("kisah"), dict) else None
    if kq and (str(kq.get("guna") or "").strip() or str(kq.get("best") or "").strip()):
        p["kisah"] = {"guna": str(kq.get("guna") or "").strip()[:1500], "best": str(kq.get("best") or "").strip()[:1500], "at": int(time.time() * 1000)}
    kis = p.get("kisah") or {}
    kisah = "\n".join(x for x in ["Mira guna benda ni untuk: " + str(kis.get("guna") or "").strip() if str(kis.get("guna") or "").strip() else "",
                                   "Yang paling best bagi Mira: " + str(kis.get("best") or "").strip() if str(kis.get("best") or "").strip() else ""] if x)
    rasa = str((p.get("rasa") or {}).get("text") or "").strip()
    sample = False
    if inp.get("item"):
        try:
            itd = sheet.call("dget", path="items/" + str(inp["item"])).get("doc") or {}
            sample = bool(itd.get("sample") or itd.get("paid") or itd.get("kind") == "job" or itd.get("brand"))
        except Exception:
            pass
    if mode == "vo":
        prompt = SKRIP_VO_PROMPT.format(nota=_skrip_nota_text(p))
    else:
        if not kisah and not rasa:
            raise RuntimeError("Jawab 2 soalan dulu (guna untuk apa, apa yang best), baru skrip ditulis")
        plan = "\n".join("%d. %s · @%s · %s" % (i + 1, v["label"], v["acc"], {"cerita": "CERITA (soft)", "hs": "HARD SELL" + (" · TikTok sahaja" if v.get("ttOnly") else ""), "faceless": "HARD SELL FACELESS"}[v["kind"]])
                         for i, v in enumerate(vids))
        hsl = [v["label"] for v in vids if v["kind"] == "hs"]
        rangka = "\n".join("  %s = rangka \"%s\": %s" % (lab, SKRIP_RANGKA[i % len(SKRIP_RANGKA)][0], SKRIP_RANGKA[i % len(SKRIP_RANGKA)][1]) for i, lab in enumerate(hsl)) or "  (tiada HS)"
        ck = _cakap_get(sheet)
        prompt = SKRIP_PROMPT.format(nota=_skrip_nota_text(p), insight="\n".join(fl) or "- (tiada data Insight)", plan=plan, rangka=rangka,
                                     kisah=kisah or "(kosong: guna Voice Memo di bawah)", rasa=rasa[:3500] or "(kosong)",
                                     desak=SKRIP_DESAK_SAMPLE if sample else SKRIP_DESAK,
                                     cakap="\n".join("- " + x for x in (ck.get("say") or [])[-25:]) or "(belum ada)",
                                     drop="\n".join("- " + x for x in (ck.get("drop") or [])[-20:]) or "(belum ada)")
    cmd = [cli, "-p", prompt, "--model", cfg.get("nota_model", "claude-opus-5-5"), "--effort", cfg.get("nota_effort", "low") if mode == "vo" else cfg.get("skrip_effort", "medium"),
           "--tools", "", "--system-prompt", AI_SYSTEM, "--no-session-persistence", "--output-format", "json", "--setting-sources", "", "--strict-mcp-config"]  # 3 Dis: hadkan MCP.
    r = subprocess.run(cmd, capture_output=True, text=True, timeout=900)
    try:
        d = json.loads(r.stdout)
    except Exception:
        raise RuntimeError("Claude tak jawab: " + (r.stderr or r.stdout or "")[-300:])
    txt = str(d.get("result") or "")
    if d.get("is_error") or "not logged in" in txt.lower():
        raise claude_err(txt)
    m = re.search(r"\{.*\}", txt, re.S)
    if not m:
        raise RuntimeError("Jawapan Claude bukan JSON")
    j = json.loads(m.group(0))
    now = int(time.time() * 1000)
    kis_new = p.get("kisah")
    p = sheet.call("dget", path="products/" + str(pid)).get("doc") or p
    if kis_new:
        p["kisah"] = kis_new
    u2 = {}
    if mode == "vo":
        pts = [str(x) for x in (j.get("points") or []) if str(x).strip()][:6]
        shots = [{"id": str(x.get("id") or "B%d" % (i + 1)), "shot": str(x.get("shot") or ""), "how": str(x.get("how") or ""), "for": x.get("for") or []}
                 for i, x in enumerate(j.get("shots") or []) if isinstance(x, dict)]
        shots += [{"id": sid, "shot": nm, "how": hw, "for": []} for sid, nm, hw in SKRIP_SHOTS if sid[0] in "GK"]
        sc = [{"label": "VO", "acc": "miracikcit", "gaya": "soft", "kind": "vo", "title": j.get("title") or p.get("name") or "",
               "hook": {"say": pts[0] if pts else "", "text": ""}, "points": pts,
               "beats": [{"t": "point %d" % (i + 1), "shot": ", ".join(s["id"] for s in shots if (i + 1) in [int(v) for v in s["for"] if str(v).isdigit()]), "do": "", "say": pt, "text": ""} for i, pt in enumerate(pts)],
               "cta": pts[-1] if pts else "", "caption": j.get("caption") or ""}]
        vo_card_drop(sheet, (p.get("skrip") or {}).get("voId"))   # dulu HARD SELL: kad VO tangan yang belum dirakam tak perlu lagi
        p["skrip"] = {"at": now, "step": step, "mode": "vo", "scripts": sc, "shots": shots, "prep": j.get("prep") or []}
        sub = str(p.get("name") or (inp.get("title") or "produk"))
        vid = "vo-" + re.sub(r"[^a-z0-9]+", "-", sub.lower()).strip("-")[:60]
        try:
            cur = sheet.call("dget", path="vo/" + vid).get("doc") or {}
            if cur.get("status") not in ("siap",):
                cur.update({"folder": "02. SOFT SELL VO", "sub": sub, "status": "perlu", "points": pts, "banned": j.get("banned") or [],
                            "target": int(j.get("target") or 60), "updated": now})
                cur.setdefault("created", now)
                sheet.call("dset", path="vo/" + vid, data=cur)
        except Exception as e:
            log.info("Point VO tak dapat ditulis ke vo/%s (%s)", vid, e)
    else:
        old_vo = (p.get("skrip") or {}).get("voId")
        sc = j.get("scripts") or []
        for i, s0 in enumerate(sc):   # kunci label / akaun / gaya ikut pelan, bukan ikut jawapan model
            if i < len(vids):
                s0.update({k: v for k, v in vids[i].items()})
                s0.setdefault("ttOnly", False)
        sc = [_skrip_clean_v2(x) for x in sc[:6]]
        cek = _skrip_semak(sc, sample)   # 11 Dis: semak 0 token, satu pusingan baiki ayat yang gagal
        if cek:
            u2 = _skrip_baiki(cli, cfg, p, sc, cek, kisah, sample) or {}
            sc = [_skrip_clean_v2(x) for x in sc]
            cek = _skrip_semak(sc, sample)
        sc = [_skrip_clean_v2(x) for x in sc]   # beats ikut ayat selepas semak
        km = [{"t": str(x.get("t") or "")[:40], "m": str(x.get("m") or "")[:160]} for x in (j.get("kamus") or []) if isinstance(x, dict) and x.get("t")][:8]
        p["skrip"] = {"v": 3, "at": now, "step": step, "mode": "hs", "scripts": sc, "shots": _skrip_shots2(j.get("shots"), sc), "kamus": km,
                      "cuba": bool((p.get("rasa") or {}).get("text")), "kisah": bool(kisah), "cek": cek[:30],
                      "bagLabel": str(j.get("bagLabel") or "")[:40], "prep": (j.get("prep") or [])[:5]}
        vid = vo_card_hs4(sheet, p, inp.get("item"), old_vo)   # 7 Dis 2026 (Mira): HS4 tangan terus masuk senarai VO supaya dia ingat
        if vid:
            p["skrip"]["voId"] = vid
    p["updated"] = now
    sheet.call("dset", path="products/" + str(pid), data=p)
    u = d.get("usage") or {}
    tin = lambda x: x.get("input_tokens", 0) + x.get("cache_read_input_tokens", 0) + x.get("cache_creation_input_tokens", 0)
    return {"productId": pid, "n": len(sc), "mode": mode or "hs", "product": p, "usage": {"in": tin(u) + tin(u2), "out": u.get("output_tokens", 0) + u2.get("output_tokens", 0)}}


# ---------------------------------------------------------------- Shoot cara Mira Fasa B / C (30 Nov 2026)
# rasa: Voice Memo "cuba dulu" (4 soalan) -> transkrip MLX (0 token) -> products/<id>.rasa; skrip seterusnya guna ayat Mira.
# skfix: ayat yang Mira tanda ? (tak faham) / x (buang) dalam kad skrip ditulis semula (Sonnet low, satu video).
# settings/cakap: {say: ayat sebenar Mira dari take (sbhs), drop: ayat skrip yang Mira tak guna / buang} -> masuk prompt skrip.
def _cakap_get(sheet):
    try:
        return sheet.call("dget", path="settings/cakap").get("doc") or {}
    except Exception:
        return {}


def cakap_add(sheet, say=(), drop=()):
    """Tambah ayat sebenar Mira / ayat yang dibuang (unik, simpan yang terbaru: say 60, drop 40)."""
    d = _cakap_get(sheet)
    norm = lambda t: re.sub(r"[^a-z0-9 ]", "", str(t).lower()).strip()
    for k, new, cap in (("say", say, 60), ("drop", drop, 40)):
        cur = [x for x in (d.get(k) or []) if norm(x) not in {norm(y) for y in new}]
        d[k] = (cur + [str(y).strip()[:160] for y in new if str(y).strip()])[-cap:]
    d["updated"] = int(time.time() * 1000)
    sheet.call("dset", path="settings/cakap", data=d)


def run_rasa(inp, sheet, cfg):
    import base64
    pid = re.sub(r"[^a-z0-9-]", "", str(inp.get("product") or ""))
    asset = str(inp.get("asset") or "")
    if not pid or not asset:
        raise RuntimeError("Produk atau rakaman tiada")
    f = sheet.call("file_get", id=asset)
    with tempfile.TemporaryDirectory(prefix="miracikcit-rasa-") as tmp:
        raw = os.path.join(tmp, "raw" + (os.path.splitext(f.get("name") or "")[1] or ".m4a"))
        with open(raw, "wb") as fh:
            fh.write(base64.b64decode(f["b64"]))
        wav = to_wav(raw, tmp)
        _, segs = transcribe(wav, cfg)
    text = " ".join(str(x[2]).strip() for x in segs or []).strip()
    if not text:
        raise RuntimeError("Tiada suara dikesan dalam rakaman")
    p = sheet.call("dget", path="products/" + pid).get("doc") or {}
    p["rasa"] = {"text": text[:6000], "dur": round(segs[-1][1], 1), "at": int(time.time() * 1000), "item": str(inp.get("item") or "")}
    p["updated"] = int(time.time() * 1000)
    sheet.call("dset", path="products/" + pid, data=p)
    try:
        sheet.call("file_delete", id=asset)
    except Exception:
        pass
    return {"productId": pid, "product": p, "n": len(text.split())}


SKFIX_PROMPT = """Tulis semula ayat skrip video {label} untuk @miracikcit yang Mira tanda. Balas SATU objek JSON sahaja.
Produk: {name}
Fakta (nota, rujukan sahaja): {facts}
Kamus: {kamus}
Ayat sekarang (no. tanda ayat): {lines}
Tanda Mira: "?" = Mira TAK FAHAM ayat tu: tulis semula lebih mudah, macam bercakap dengan kawan, tanpa istilah. "x" = Mira BUANG: ganti dengan ayat lain yang lebih relatable (atau "" kalau ayat tu tak perlu).
Ayat tanpa tanda: kekalkan SAMA seperti asal. Ayat mesti tetap bersambung dari mula ke akhir.
Peraturan: "aku" / "korang", max 14 perkataan, tiada istilah / singkatan / nombor spec, tiada "claim brand", tiada nombor harga, tiada beg kuning, tiada reka pengalaman peribadi Mira di luar kisah ni.
Kisah Mira: {kisah}
BENTUK: {{"lines": ["ayat 1", "ayat 2", "..."]}} (jumlah ayat sama dengan asal, "" = buang)"""


def run_skfix(inp, sheet, cfg):
    pid = re.sub(r"[^a-z0-9-]", "", str(inp.get("product") or ""))
    lab = str(inp.get("label") or "")
    p = sheet.call("dget", path="products/" + pid).get("doc") or {}
    sk = p.get("skrip") or {}
    sc = next((x for x in sk.get("scripts") or [] if x.get("label") == lab), None)
    if not sc:
        raise RuntimeError("Skrip %s tiada" % lab)
    marks = {k.split("|", 1)[1]: v for k, v in (sk.get("semak") or {}).items() if k.split("|", 1)[0] == lab and v in ("q", "x")}
    if not marks:
        raise RuntimeError("Tiada ayat bertanda ? atau x")
    key = "vo" if sc.get("kind") == "faceless" else "lines" if sc.get("kind") == "hs" or sc.get("lines") else None
    cur = ([str((sc.get("hook") or {}).get("say") or "")] + [str(x) for x in (sc.get(key) or [])]) if key == "lines" else \
          [str(x) for x in (sc.get("vo") or [])] if key == "vo" else [str((sc.get("hook") or {}).get("say") or ""), str(sc.get("cta") or "")]
    lines = "\n".join("%d. %s%s" % (i, t, (" [" + ("?" if marks.get(str(i)) == "q" else "x") + "]") if str(i) in marks else "") for i, t in enumerate(cur))
    cli = find_tool("claude", [cfg.get("claude_cli")])
    if not cli:
        raise RuntimeError("Claude Code tak dijumpai dalam Mac mini.")
    facts = _skrip_nota_text(p)[:2500]
    km = "; ".join("%s = %s" % (k.get("t"), k.get("m")) for k in sk.get("kamus") or [])
    kis = p.get("kisah") or {}
    prompt = SKFIX_PROMPT.format(label=lab, name=p.get("name") or pid, facts=facts, kamus=km or "-", lines=lines,
                                 kisah=("; ".join(str(kis.get(k) or "") for k in ("guna", "best") if kis.get(k)) or "-") +
                                       (("; Voice Memo: " + str((p.get("rasa") or {}).get("text") or "")[:1200]) if (p.get("rasa") or {}).get("text") else ""))
    cmd = [cli, "-p", prompt, "--model", cfg.get("sb_model", "claude-sonnet-5-5"), "--effort", "low", "--tools", "", "--system-prompt", AI_SYSTEM,
           "--no-session-persistence", "--output-format", "json", "--setting-sources", "", "--strict-mcp-config"]  # 3 Dis: hadkan MCP.
    r = subprocess.run(cmd, capture_output=True, text=True, timeout=300)
    try:
        d = json.loads(r.stdout)
    except Exception:
        raise RuntimeError("Claude tak jawab: " + (r.stderr or r.stdout or "")[-200:])
    txt = str(d.get("result") or "")
    if d.get("is_error") or "not logged in" in txt.lower():
        raise claude_err(txt)
    m = re.search(r"\{.*\}", txt, re.S)
    new = [str(x).strip() for x in (json.loads(m.group(0)).get("lines") or [])] if m else []
    if len(new) != len(cur):
        raise RuntimeError("Jawapan Claude tak lengkap, cuba lagi")
    dropped = [cur[int(i)] for i, v in marks.items() if v == "x" and i.isdigit() and int(i) < len(cur)]
    p = sheet.call("dget", path="products/" + pid).get("doc") or p
    sk = p.get("skrip") or sk
    sc = next((x for x in sk.get("scripts") or [] if x.get("label") == lab), sc)
    if key == "lines":
        sc.setdefault("hook", {})["say"] = new[0] or cur[0]
        sc["lines"] = [x for x in new[1:] if x]
        sc["cta"] = (sc["lines"] or [sc.get("cta") or ""])[-1]
    elif key == "vo":
        sc["vo"] = [x for x in new if x]
        sc.setdefault("hook", {})["say"] = sc["vo"][0] if sc["vo"] else ""
    else:
        sc.setdefault("hook", {})["say"] = new[0] or cur[0]
        sc["cta"] = new[1] or cur[1]
    _skrip_clean_v2(sc)
    if sk.get("v") == 3:   # 11 Dis: semakan automatik dikemaskini untuk video ni
        sk["cek"] = [f for f in (sk.get("cek") or []) if f.get("lab") != lab] + _skrip_semak([sc])
    sk["semak"] = {k: v for k, v in (sk.get("semak") or {}).items() if k.split("|", 1)[0] != lab}
    p["skrip"], p["updated"] = sk, int(time.time() * 1000)
    if key == "vo" and sk.get("voId"):
        vo_card_hs4(sheet, p, inp.get("item"), sk["voId"], *[str((sheet.call("dget", path="vo/" + sk["voId"]).get("doc") or {}).get(k) or "") for k in ("folder", "sub")])
    sheet.call("dset", path="products/" + pid, data=p)
    if dropped:
        try:
            cakap_add(sheet, drop=dropped)
        except Exception:
            pass
    u = d.get("usage") or {}
    return {"productId": pid, "product": p, "usage": {"in": u.get("input_tokens", 0) + u.get("cache_read_input_tokens", 0) + u.get("cache_creation_input_tokens", 0), "out": u.get("output_tokens", 0)}}


# ---------------------------------------------------------------- EDIT NOW, folder edit, paid job
EDIT_MODEL, EDIT_EFFORT = "claude-opus-5-5", "medium"
# 26 Nov (Mira): setiap video dalam projek banyak video mesti didaftar, supaya tiada storyboard yang terlepas (kes GENTING Awana P1/P2)
PARTS_RULE = (" PROJEK BANYAK VIDEO: kalau footage ni jadi lebih dari satu video atau storyboard, daftar SEMUA video dalam tracker "
              "sebaik pelan siap, sebelum render apa-apa: python3 ~/MiracikcitTranscribe/studio.py merge editor/{ed} "
              "'{{\"videos\":N,\"parts\":[{{\"id\":\"p1\",\"name\":\"<nama pendek video>\",\"file\":\"<awalan nama fail final, cth Genting_1>\","
              "\"url\":\"<link storyboard atau editor>\",\"status\":\"Storyboard\"}}]}}'. Hantar senarai parts PENUH setiap kali status "
              "satu video berubah (Storyboard > Draf > Siap). JANGAN tulis status Siap atau final untuk projek sebelum SEMUA video ada fail final; "
              "worker tanda sendiri bila fail muncul dalam 00. SIAP POST.")
# Jenis video "Satu Vlog Lima" (skrin Edit Style): kunci dari app -> (nama, cara)
EDIT_JENIS = {"pendek": ("Versi pendek + muzik", "Pendekkan vlog yang sama, tambah muzik dan teks, jadi video baru."),
              "split": ("Split screen", "Klip atas, klip atau gambar lain di bawah; teks tak wajib, biar video bercerita sendiri."),
              "broll": ("B-roll estetik + teks", "Ambil satu potongan B-roll (cth buat kopi) dan letak teks relatable."),
              "penuh": ("Vlog penuh", "Cerita penuh sesi tu, sama ada bercakap depan kamera atau guna VO.")}


def _edit_main(stage):
    base = os.path.realpath(STUDIO_BASE)
    main = os.path.realpath(os.path.join(base, str(stage or "")))
    m = re.match(r"^(\d+)\.", os.path.basename(main))
    if not m or os.path.dirname(main) != base or not os.path.isdir(main) or not (1 <= int(m.group(1)) <= 9):
        raise RuntimeError("Folder edit tak dijumpai: " + str(stage))
    return main, m.group(1)


def _safe_name(name):
    n = re.sub(r'[\\/:*?"<>|]+', " ", str(name or "")).strip().strip(".")[:60]
    if not n:
        raise RuntimeError("Nama projek kosong")
    return n


def ensure_edit_settings(main):
    """Setiap folder edit guna Opus 5.5 effort medium (.claude/settings.json), sama macam Work Sorter."""
    d = os.path.join(main, ".claude")
    os.makedirs(d, exist_ok=True)
    f = os.path.join(d, "settings.json")
    try:
        cur = json.load(open(f, encoding="utf-8"))
    except Exception:
        cur = {}
    if cur.get("model") != EDIT_MODEL or cur.get("effortLevel") != EDIT_EFFORT:
        cur["model"], cur["effortLevel"] = EDIT_MODEL, EDIT_EFFORT
        with open(f, "w", encoding="utf-8") as fh:
            json.dump(cur, fh, ensure_ascii=False, indent=2)


def run_mkfolder(inp, sheet):
    main, _ = _edit_main(inp.get("stage"))
    name = _safe_name(inp.get("name"))
    os.makedirs(os.path.join(main, name), exist_ok=True)
    _scan_last["t"] = 0
    push_scan(sheet, force=True)
    return {"name": name}


def open_claude_session(cwd, title, prompt, slug, cfg, model=None, effort=None, settings=True):
    """Buka satu sesi Claude Code dalam Terminal Mac mini (Remote Control hidup) dengan prompt diberi."""
    if settings:
        ensure_edit_settings(cwd)
    cli = find_tool("claude", [cfg.get("claude_cli")])
    if not cli:
        raise RuntimeError("Claude Code tak dijumpai dalam Mac mini.")
    q = lambda x: "'" + str(x).replace("'", "'\\''") + "'"
    d = os.path.join(HOME, "edit-now")
    os.makedirs(d, exist_ok=True)
    slug = re.sub(r"[^A-Za-z0-9]+", "-", slug)[:60]
    cmdf, logf = os.path.join(d, slug + ".command"), os.path.join(d, slug + ".log")
    if os.path.exists(logf):
        os.remove(logf)
    with open(cmdf, "w", encoding="utf-8") as fh:
        fh.write("#!/bin/zsh -l\n# Dibuat oleh Miracikcit Studio\n" f"cd {q(cwd)} || exit 1\n"
                 f"exec /usr/bin/script -q {q(logf)} {q(rc_cli(cli))} --model {model or EDIT_MODEL} --effort {effort or EDIT_EFFORT} -n {q(title)} --no-chrome --remote-control {q(title)} {q(prompt)}\n")
    os.chmod(cmdf, 0o755)
    r = subprocess.run(["/usr/bin/open", "-a", "Terminal", cmdf], capture_output=True, text=True, timeout=30)
    if r.returncode != 0:
        raise RuntimeError("Tak dapat buka Terminal: " + (r.stderr or "")[-200:])
    return logf


def run_edit_now(inp, sheet, cfg):
    """Buka sesi Claude Code baru dalam Terminal Mac mini: folder utama, Opus 5.5 medium, Remote Control hidup,
    terus jalan /edit-reel <no>/<projek>. Mira kawal dari app Claude di phone."""
    main, no = _edit_main(inp.get("stage"))
    name = _safe_name(inp.get("name"))
    os.makedirs(os.path.join(main, name), exist_ok=True)
    ensure_edit_settings(main)
    cli = find_tool("claude", [cfg.get("claude_cli")])
    if not cli:
        raise RuntimeError("Claude Code tak dijumpai dalam Mac mini.")
    key = os.path.basename(main) + "/" + name
    import enhance
    if enhance.live(sheet, key):
        raise RuntimeError("Enhance belum siap untuk projek ni. Tunggu, atau tekan Skip retouch dulu")
    import footset
    footset._mula[key] = time.time()                 # 14 Dis: folder ni ditutup mulai sekarang, klip lewat = Batch baru
    ed_id = "ed-f-" + re.sub(r"[^a-z0-9]+", "", key.lower())[:40]
    # 2026-11-25 (Mira): START EDIT dari Published = VIDEO BARU dari footage sama. Setiap pusingan ada tracker sendiri.
    try:
        rnd = max(0, min(99, int(inp.get("round") or 0)))
    except (TypeError, ValueError):
        rnd = 0
    fkey = key
    if rnd:
        ed_id += f"-r{rnd}"
        fkey = f"{key}#r{rnd}"
    jenis = EDIT_JENIS.get(str(inp.get("jenis") or ""))
    nota = re.sub(r"\s+", " ", str(inp.get("nota") or "")).strip()[:1900]   # 14 Dis: had arahan 600 -> 1500 (+ tajuk / produk dari Make New Video)
    prompt = f"/edit-reel {no}/{name} (tracker Studio: editor/{ed_id})"
    style = inp.get("style") if isinstance(inp.get("style"), dict) else {}
    if inp.get("gaya"):                              # butang lama "Guna style ni"
        style = {"tpl": str(inp["gaya"]), "looks": []}
    for ref in [style.get("tpl")] + list(style.get("looks") or []):
        if ref and not re.match(r"^[a-z0-9-]{4,40}(:\d+)?$", str(ref)):
            raise RuntimeError("id style tak sah")
    gid, gname = str(style.get("tpl") or ""), ""
    import gaya
    br = gaya.brief(sheet, no, style)               # skrin Edit Style: template + rupa pilihan Mira + tips folder
    if br.get("tips") or br.get("tips_cuba"):
        br["laporan"] = ("tips = WAJIB dipakai; tips_cuba = pakai bila sesuai. Lepas draf siap, lapor setiap tip (wajib dan cuba) sekali: "
                         f"python3 ~/MiracikcitTranscribe/gaya.py report {ed_id} "
                         "'[{\"id\":\"<id tip>\",\"tip\":\"<ayat tip>\",\"pakai\":true,\"cara\":\"di mana / macam mana dipakai, atau kenapa tak dipakai\"}]'")
    if jenis:
        br["jenis_video"] = {"nama": jenis[0], "cara": jenis[1]}
    if nota:
        br["nota_mira"] = nota
    if rnd:
        br["video_baru"] = {"nombor": rnd, "arahan": "Footage ni dah ada video yang published. Buat video BARU dengan gaya lain. "
                            "JANGAN ubah, ganti atau padam video lama dan fail finalnya. Opening dan ending mesti berbeza dari semua video lama projek ni."}
    if br.get("tips") or br.get("tips_cuba") or br.get("template") or br.get("rupa") or jenis or nota or rnd:
        br["updated"] = int(time.time() * 1000)
        sheet.call("dset", path="editstyle/" + ed_id, data=br)
        gname = re.sub(r"[^\w .&+-]", "", str((br.get("template") or {}).get("nama") or ""))[:40]
        picked = bool(br.get("template") or br.get("rupa"))
        prompt = (f"/edit-reel {no}/{name}" + (f" tiru \"{gname}\"" if gname else "") + f" (tracker Studio: editor/{ed_id}). "
                  f"EDIT STYLE: baca python3 ~/MiracikcitTranscribe/studio.py get editstyle/{ed_id} dulu. "
                  "template = susunan video yang mesti diikut, rupa = rupa teks / effect yang mesti dipakai (guna kod_siap kalau ada), "
                  "tips = peraturan folder ni yang WAJIB diikut, tips_cuba = pakai bila sesuai; ikut medan laporan lepas draf siap. Tiru gaya dan susunan sahaja, JANGAN salin ayat, skrip, muzik atau footage video asal."
                  + (" jenis_video = jenis post yang Mira nak (ikut cara tu)." if jenis else "")
                  + (" nota_mira = arahan Mira untuk video ni, utamakan." if nota else "")
                  + (f" VIDEO BARU #{rnd}: baca video_baru. Semak hook dan penutup video lama projek ni dulu supaya tak berulang; "
                     f"nama fail final mesti baru (jangan tindih fail lama dalam 00. SIAP POST)." if rnd else "")
                  + (" Terus draf (tiada storyboard): draf masuk Editor PWA dalam Studio, tunggu Mira lulus, final ke 00. SIAP POST." if picked else ""))
    else:
        sheet.call("dset", path="editstyle/" + ed_id, data=None)
    prompt += PARTS_RULE.format(ed=ed_id) + enhance.note(os.path.join(main, name))
    # 29 Nov (Imbang Dua Akaun fasa 3): skrip dua muka produk -> akaun + soft/hard setiap video
    pid = re.sub(r"[^a-z0-9-]", "", str(inp.get("product") or ""))[:60]
    if pid and not rnd:
        try:
            sk = (sheet.call("dget", path="products/" + pid).get("doc") or {}).get("skrip") or {}
        except Exception:
            sk = {}
        if sk.get("scripts"):
            lst = "; ".join("%s @%s %s%s: %s" % (s.get("label") or "V%d" % (i + 1), s.get("acc"), (s.get("kind") or s.get("gaya") or "").upper(), " (TikTok sahaja)" if s.get("ttOnly") else "", s.get("title", ""))
                            for i, s in enumerate(sk["scripts"]))
            prompt += (f" SKRIP DUA MUKA ada untuk produk ni: python3 ~/MiracikcitTranscribe/studio.py get products/{pid} (medan skrip: scripts + shots). "
                       f"Rancang 6 video ikut skrip tu (hook, beat, CTA), sesuaikan dengan footage sebenar: {lst}. "
                       "Ikut peraturan/SELL.md ('Gaya jualan soft / hard', 'Mod Hard Sell': HS 45-60 s, tiada nombor harga, loop, tiada end card; 'Mod Cerita'); tanda sell dan akaun selepas final ikut peraturan/RENDER.md. "
                       + ("Take footage ikut label shot list (V4 / V5 = Cerita, H1 / H2 / H3 = take HS1 / HS2 / HS3, C1-C6 = aksi tangan; HS4 = aksi tangan + VO dalam <kad>/VO/, VO belum ada = jangan buat HS4, pastikan kad ada dalam senarai VO), jangan teka."
                          + (" Skrip v3: Cerita pun ayat penuh dalam 'lines' (satu take, bukan cakap bebas)." if sk.get("v") == 3 else "")
                          if (sk.get("v") or 0) >= 2 else
                          "Skrip lama: V4 = Cerita, V1 / V2 = hook, V3 = take Hard Sell; HS4 = aksi tangan + VO dalam <kad>/VO/ (VO belum ada = jangan buat HS4, pastikan kad ada dalam senarai VO), jangan teka."))
    q = lambda x: "'" + str(x).replace("'", "'\\''") + "'"
    d = os.path.join(HOME, "edit-now")
    os.makedirs(d, exist_ok=True)
    for old in glob.glob(os.path.join(d, "*.command")) + glob.glob(os.path.join(d, "*.log")):
        if time.time() - os.path.getmtime(old) > 86400:
            os.remove(old)
    slug = re.sub(r"[^A-Za-z0-9]+", "-", fkey)[:60]
    cmdf = os.path.join(d, slug + ".command")
    logf = os.path.join(d, slug + ".log")
    title = f"{no} · {name}" + (f" (video {rnd})" if rnd else "")
    if os.path.exists(logf):
        os.remove(logf)
    with open(cmdf, "w", encoding="utf-8") as fh:
        fh.write("#!/bin/zsh -l\n# Dibuat oleh butang EDIT NOW dalam Miracikcit Studio\n"
                 f"cd {q(main)} || exit 1\n"
                 # script: rakam skrin supaya worker boleh ambil link Remote Control dan status
                 f"exec /usr/bin/script -q {q(logf)} {q(rc_cli(cli))} --model {EDIT_MODEL} --effort {EDIT_EFFORT} -n {q(title)} --no-chrome --remote-control {q(title)} {q(prompt)}\n")
    os.chmod(cmdf, 0o755)
    r = subprocess.run(["/usr/bin/open", "-a", "Terminal", cmdf], capture_output=True, text=True, timeout=30)
    if r.returncode != 0:
        raise RuntimeError("Tak dapat buka Terminal: " + (r.stderr or "")[-200:])
    now = int(time.time() * 1000)
    inp["_opened"] = now                              # newvid.py: rekod gagal selepas ni = sesi DAH terbuka, jangan buka lagi
    for n in range(3):
        try:
            cur = sheet.call("dget", path="editor/" + ed_id).get("doc") or {"created": now}
            break
        except Exception:
            if n == 2:
                raise
            time.sleep(4)
    cur.update({"name": name, "folder": fkey, "style": os.path.basename(main), "status": "Sesi dibuka", "updated": now, "sessionAt": now})
    if rnd:
        cur["round"] = rnd
        cur.pop("final", None)                        # pusingan baru: tunggu final baru
    if jenis:
        cur["jenis"] = jenis[0]
    if gid and gname:
        cur.update({"style": "Tiru: " + gname, "gaya": gid})
        g = sheet.call("dget", path="gaya/" + gid).get("doc") or {}
        gaya._merge(sheet, "gaya/" + gid, {"used": (g.get("used") or [])[-9:] + [{"folder": key, "at": now}]})
    cur.pop("chat", None)
    sheet.call("dset", path="editor/" + ed_id, data=cur)
    threading.Thread(target=_watch_session, args=(sheet, ed_id, logf), daemon=True).start()
    return {"editor": ed_id, "folder": key}


YT_LONG_BUILD = (
    "YOUTUBE LONG VIDEO untuk {no}/{name} (rekod Studio: ytlong/{yid}). Baca CLAUDE.md folder ni bahagian 'Mod YouTube Vlog 16:9' dan ikut "
    "'Aliran akhir' langkah (1): pilih + susun klip ikut timeline, mockup + suara asal + hook JOM, klip bernombor dari raw PENUH ke folder Desktop "
    "'<NAMA PROJEK> YOUTUBE KLIP', bina projek CapCut, buka folder tu. Builder contoh: GENTING/build/yt-long/ (salin ke {name}/build/yt-long/ dan "
    "sesuaikan; JANGAN ubah fail GENTING). Raw dah dipindah ke PERTAMA = salin balik dulu (rawfoot.py), jangan cari dalam video yang dah post. "
    "Tak pasti folder / batch mana masuk = tanya Mira dulu. Bila klip + projek CapCut siap: "
    "python3 ~/MiracikcitTranscribe/studio.py merge ytlong/{yid} '{{\"st\":\"clips\",\"clips\":<bilangan klip>,\"dir\":\"<folder Desktop>\"}}' "
    "kemudian beritahu Mira buka CapCut.")
YT_LONG_LEARN = (
    "YOUTUBE LONG VIDEO: Mira dah siap dalam CapCut untuk {no}/{name} (rekod Studio: ytlong/{yid}). Ikut 'Mod YouTube Vlog 16:9' langkah (3) dalam "
    "CLAUDE.md folder: cari export CapCut terbaru sendiri, banding dengan draf (klip dibuang, susunan, tulisan, font, perkataan), tulis pembelajaran "
    "dalam 'Gaya & pembelajaran'. Kemudian tulis untuk YouTube dalam English santai (suara Mira, bukan bunyi AI): title (maks 100 aksara), description "
    "(2-4 perenggan pendek, kemudian chapters ikut tempat dengan masa dari export akhir, baris pertama 00:00), tags (10-15, dipisah koma). Simpan: "
    "python3 ~/MiracikcitTranscribe/studio.py merge ytlong/{yid} '{{\"st\":\"export\",\"title\":\"...\",\"desc\":\"...\",\"tags\":\"...\",\"export\":\"<path export>\"}}'. "
    "JANGAN upload ke YouTube; Mira upload sendiri.")


def _yt_merge(sheet, yid, fields):
    try:
        cur = sheet.call("dget", path="ytlong/" + yid).get("doc") or {"id": yid}
        if cur.get("st") not in ("build", "learn"):
            fields.pop("status", None)              # sesi dah tulis st baru (clips / export): jangan timpa
        cur.update(fields)
        cur["updated"] = int(time.time() * 1000)
        sheet.call("dset", path="ytlong/" + yid, data=cur)
    except Exception as e:
        log.warning("Tak dapat kemas kini ytlong %s: %s", yid, e)


def run_yt_long(inp, sheet, cfg):
    """Tab YouTube › Long videos (5 Dis 2026): Build YouTube version (mode build) / I'm done in CapCut (mode learn).
    Buka sesi Claude Code dalam Terminal Mac mini (folder utama projek, Opus 5.5 medium, Remote Control), macam EDIT NOW."""
    mode = str(inp.get("mode") or "")
    if mode not in ("build", "learn"):
        raise RuntimeError("mode tak sah")
    stage, _, nm = str(inp.get("folder") or "").partition("/")
    main, no = _edit_main(stage)
    name = _safe_name(nm)
    if not os.path.isdir(os.path.join(main, name)):
        raise RuntimeError("Folder projek tak dijumpai: " + name)
    ensure_edit_settings(main)
    cli = find_tool("claude", [cfg.get("claude_cli")])
    if not cli:
        raise RuntimeError("Claude Code tak dijumpai dalam Mac mini.")
    key = os.path.basename(main) + "/" + name
    yid = "yt-" + re.sub(r"[^a-z0-9]+", "", key.lower())[:40]
    prompt = (YT_LONG_BUILD if mode == "build" else YT_LONG_LEARN).format(no=no, name=name, yid=yid)
    q = lambda x: "'" + str(x).replace("'", "'\\''") + "'"
    d = os.path.join(HOME, "edit-now")
    os.makedirs(d, exist_ok=True)
    slug = "yt-" + re.sub(r"[^A-Za-z0-9]+", "-", key)[:56]
    cmdf, logf = os.path.join(d, slug + ".command"), os.path.join(d, slug + ".log")
    title = f"YT · {name}"
    if os.path.exists(logf):
        os.remove(logf)
    with open(cmdf, "w", encoding="utf-8") as fh:
        fh.write("#!/bin/zsh -l\n# Dibuat oleh tab YouTube dalam Miracikcit Studio\n"
                 f"cd {q(main)} || exit 1\n"
                 f"exec /usr/bin/script -q {q(logf)} {q(rc_cli(cli))} --model {EDIT_MODEL} --effort {EDIT_EFFORT} -n {q(title)} --no-chrome --remote-control {q(title)} {q(prompt)}\n")
    os.chmod(cmdf, 0o755)
    r = subprocess.run(["/usr/bin/open", "-a", "Terminal", cmdf], capture_output=True, text=True, timeout=30)
    if r.returncode != 0:
        raise RuntimeError("Tak dapat buka Terminal: " + (r.stderr or "")[-200:])
    now = int(time.time() * 1000)
    cur = sheet.call("dget", path="ytlong/" + yid).get("doc") or {"created": now}
    cur.update({"id": yid, "name": name, "folder": key, "st": mode, "status": "Sesi dibuka", "updated": now, "sessionAt": now})
    cur.pop("chat", None)
    sheet.call("dset", path="ytlong/" + yid, data=cur)
    threading.Thread(target=_watch_session, args=(sheet, yid, logf), kwargs={"put": lambda f: _yt_merge(sheet, yid, f)}, daemon=True).start()
    return {"ytlong": yid, "folder": key}


def run_ed_send(inp, sheet, cfg):
    """Butang Siap dalam Editor PWA: buka sesi Claude Code dalam folder utama projek (gaya folder tu), Opus 5.5 medium,
    Remote Control hidup, dengan arahan yang sama macam butang Siap artifact + di mana edit disimpan."""
    vid = re.sub(r"[^a-z0-9-]", "", str(inp.get("vid") or ""))
    if not vid:
        raise RuntimeError("tiada id editor")
    pdir = str(inp.get("dir") or "")
    root = os.path.expanduser("~/Desktop/WORK 2026/CLAUDE EDITS")
    main = root
    if pdir.startswith(root + os.sep):
        main = os.path.join(root, pdir[len(root) + 1:].split(os.sep)[0])
    if not os.path.isdir(main):
        main = root
    cli = find_tool("claude", [cfg.get("claude_cli")])
    if not cli:
        raise RuntimeError("Claude Code tak dijumpai dalam Mac mini.")
    edits = "edx/%s~edits~current" % vid
    pay = inp.get("payload") or {}
    effort = EDIT_EFFORT
    if pay.get("action") in ("upload", "render-all") and pay.get("render") != "draft" and cfg.get("final_mode", "script") == "script":
        # FINAL skrip (26 Nov): langkah sama macam prompt FINAL PWA di bawah, tanpa sesi Claude; Claude hanya untuk caption
        sys.path.insert(0, HOME)
        import final_pwa
        ids = final_pwa.tempah(vid, pay)   # 13 Dis: draf yang sama sedang dirender = tolak (dulu dua final kongsi satu folder kerja)
        threading.Thread(target=final_pwa.run, args=(sheet, cfg, sys.modules[__name__], vid, inp, ids), daemon=True).start()
        return {"opened": False, "script": True, "folder": os.path.basename(main)}
    if pay.get("action") in ("upload", "render-all") and pay.get("render") != "draft":
        # FINAL mod jimat token (Mira 2026-11-23): senarai lengkap dalam prompt, tiada baca peraturan penuh, tiada semak frame
        # Sandaran bila cfg "final_mode" = "claude" (skrip jadi lalai: Mira lulus 26 Nov)
        effort = "low"
        multi = pay.get("action") == "render-all"
        prompt = (
            f"FINAL PWA (mod jimat token, arahan Mira 23 Nov). Ikut langkah di bawah SAHAJA. Ini pengecualian kepada arahan WAJIB baca PERATURAN-EDIT.md: "
            "JANGAN baca PERATURAN-EDIT.md, folder peraturan/, STYLE-REFERENCE, storyboard, nota atau footage. JANGAN tengok frame / gambar: tiada semak watermark, safe zone, opening atau ending. "
            "Fail sementara dalam scratchpad sesi. Jangan tanya kecuali butang tak beri jawapan yang perlu.\n"
            f"BAR PROGRESS (wajib, satu baris pendek, jangan cetak output): selepas setiap langkah jalankan python3 ~/MiracikcitTranscribe/studio.py merge 'edpwa/{vid}' '{{\"finPct\":N,\"finStep\":\"<apa sedang dibuat>\"}}'. "
            "N: lepas langkah 1 = 15; semasa render part k daripada T = 15 + 55*k/T; lepas 3 = 75; lepas 4 = 88; lepas 6 = 95. "
            f"Kalau gagal dan berhenti: python3 ~/MiracikcitTranscribe/studio.py merge 'edpwa/{vid}' '{{\"finStatus\":\"error\",\"finStep\":\"<sebab ringkas>\"}}'.\n"
            f"Arahan butang: {str(inp.get('text') or '')[:600]}\n"
            f"1. Edit: python3 ~/MiracikcitTranscribe/studio.py get '{edits if not multi else 'edx/' + vid + '~edits~pN'}' > edits.json"
            f"{' (setiap part N = 1..' + str(pay.get('total') or '') + ')' if multi else ''}. Kalau hasilnya ada _c, gabung medan s dari ~c0, ~c1 ... ikut turutan. "
            f"Project: medan project dalam studio.py get 'edpwa/{vid}'.\n"
            "2. Render: python3 ~/.claude/assets/reel-page-template/render_draft.py <project> edits.json <build dalam scratchpad> --final <Nama>.mp4 "
            "(nama mula dengan perkataan pertama nama produk, cth PintuKabinet_1.mp4). Satu demi satu kalau banyak part.\n"
            "3. Salin setiap mp4 dari <build>/**/renders/ ke '~/Desktop/WORK 2026/CLAUDE EDITS/00. SIAP POST/'.\n"
            "4. Sheet CONTENT 2026 (sekali untuk semua part): PRODUCTS = baca baris produk dulu, tambah satu baris setiap video (E VID, F caption), kemas kini D TOTAL VID, "
            "produk baru salin format baris lama (checkbox FALSE, Q templat TT:/IG:/FB:/SV:). NON PRODUCT = B nama, C caption. "
            "Caption: ayat hook santai dengan emoji, ayat kedua, baris kosong, baris terakhir #Produk #Kategori #shopeemy #shopeeaffiliatesmy #shopeelagimurah @shopee_my @shopeeaffiliates_my "
            "(bukan produk: 2 hashtag sahaja). Ikut peraturan TikTok Shop.\n"
            f"5. Studio: python3 ~/MiracikcitTranscribe/studio.py merge 'edpwa/{vid}' '{{\"final\":\"siap\"}}' dan python3 ~/MiracikcitTranscribe/studio.py scan.\n"
            + (f"6. Fail asal: PINDAH folder projek (yang ada footage asal) dengan mv ke '~/Desktop/WORK 2026/CLAUDE EDITS/{os.path.basename(str(pay.get('srcTo') or ''))}/' (jangan tindih folder sama nama; tambah ' 2'). Jangan buang apa-apa. "
               if str(pay.get("failAsal") or "").startswith("pindah") and pay.get("srcTo") else "6. Raw footage JANGAN dibuang. ") + "Folder 02 / 03 (VO): selepas semua part final, curl -X POST localhost:8787/api/scan -d '{\"path\":\"<folder utama>/<projek>\"}'. "
            "Storyboard artifact projek: padam bila semua video projek dah final.\n"
            "7. Kemas: build dan fail sementara ke Trash. Laporan 2-3 baris: fail final + baris Sheet. "
            f"Akhir sekali: python3 ~/MiracikcitTranscribe/studio.py merge 'edpwa/{vid}' '{{\"finPct\":100,\"finStatus\":\"siap\",\"finStep\":\"<nama fail final>\"}}'.")
    else:
      prompt = (str(inp.get("text") or "")[:3000] +
              f"\n\n(Dari Editor PWA Studio, bukan artifact. Edit Mira disimpan dalam Studio: python3 ~/MiracikcitTranscribe/studio.py get '{edits}'"
              f" (untuk projek berbilang part: edx/{vid}~edits~p1, p2, ...; prefs: edx/{vid}~prefs~style). Kalau doc ada _c, sambung edx/...~c0, ~c1 ... ikut turutan (medan s)."
              f" Folder page editor: {pdir}. Data butang: {json.dumps(inp.get('payload') or {}, ensure_ascii=False)[:1500]})")
    q = lambda x: "'" + str(x).replace("'", "'\\''") + "'"
    d = os.path.join(HOME, "edit-now")
    os.makedirs(d, exist_ok=True)
    title = (str(inp.get("title") or vid))[:50] + " · Siap"
    cmdf = os.path.join(d, "edsend-" + vid[:40] + ".command")
    logf = os.path.join(d, "edsend-" + vid[:40] + ".log")
    if os.path.exists(logf):
        os.remove(logf)
    with open(cmdf, "w", encoding="utf-8") as fh:
        fh.write("#!/bin/zsh -l\n# Dibuat oleh butang Siap dalam Editor PWA Studio\n"
                 f"cd {q(main)} || exit 1\n"
                 f"exec /usr/bin/script -q {q(logf)} {q(rc_cli(cli))} --model {EDIT_MODEL} --effort {effort} -n {q(title)} --no-chrome --remote-control {q(title)} {q(prompt)}\n")
    os.chmod(cmdf, 0o755)
    fin = effort == "low"   # final: bar % dan link chat dalam editor (p23)
    if fin:
        _fin(sheet, vid, finAt=int(time.time() * 1000), finPct=5, finStep="Sesi Claude sedang dibuka di Mac mini…", finStatus="proses", finChat="")
    r = subprocess.run(["/usr/bin/open", "-a", "Terminal", cmdf], capture_output=True, text=True, timeout=30)
    if r.returncode != 0:
        if fin:
            _fin(sheet, vid, finStatus="error", finStep="Tak dapat buka Terminal di Mac mini")
        raise RuntimeError("Tak dapat buka Terminal: " + (r.stderr or "")[-200:])
    if fin:
        threading.Thread(target=_watch_fin, args=(sheet, vid, logf), daemon=True).start()
    return {"opened": True, "folder": os.path.basename(main)}


def _fin(sheet, vid, **kw):
    try:
        cur = sheet.call("dget", path="edpwa/" + vid).get("doc") or {}
        cur.update(kw)
        sheet.call("dset", path="edpwa/" + vid, data=cur)
    except Exception as e:
        log.warning("Tak dapat kemas kini status final %s: %s", vid, e)


def _watch_fin(sheet, vid, logf, limit=900):
    """Sesi final: ambil link chat Remote Control dari skrin, simpan finChat (butang Buka chat dalam editor)."""
    end = time.time() + limit
    while time.time() < end:
        time.sleep(4)
        try:
            raw = _ANSI.sub("", open(logf, encoding="utf-8", errors="ignore").read()[-200000:])
        except Exception:
            continue
        m = re.search(r"https://claude\.ai/code/[A-Za-z0-9_\-]+(?:\?[A-Za-z0-9_=&\-]+)?", raw)
        if m:
            cur = (sheet.call("dget", path="edpwa/" + vid).get("doc") or {})
            kw = {"finChat": m.group(0)}
            if (cur.get("finPct") or 0) < 8:
                kw.update(finPct=8, finStep="Sesi Claude jalan, mula baca edit…")
            _fin(sheet, vid, **kw)
            return


OWN_DIR = "R3 OWN EDITS"            # 25 Nov 2026 (Mira): video yang dimuat naik dari phone melalui kotak New Video disimpan di sini
WHOLE_CAP, WHOLE_TOTAL = 300.0, 900.0   # "Seluruh klip": paling panjang 5 minit setiap klip, 15 minit semua sekali (selebihnya 6 s pertama)


def _ed_step(sheet, vid, pct, step):
    """Peratus dan langkah semasa untuk kad Editor (Mira nak % pada setiap tunggu)."""
    try:
        cur = sheet.call("dget", path="edpwa/" + vid).get("doc") or {}
        if cur.get("status") == "proses":
            cur.update({"pct": int(pct), "step": step, "updated": int(time.time() * 1000)})
            sheet.call("dset", path="edpwa/" + vid, data=cur)
    except Exception:
        pass


def run_ed_new(inp, sheet, cfg):
    """Kotak New Video / kad 'Edit sendiri': sediakan Editor PWA TANPA Claude (0 token).
    Dua sumber: (a) folder footage sedia ada {stage, item}; (b) video dari phone {files:[{id,name}]} yang dah dimuat naik ke Drive
    (ustart/uchunk): dimuat turun ke CLAUDE EDITS/R3 OWN EDITS/<nama>/, salinan Drive dibuang.
    Setiap video jadi klip timeline: 6 s pertama (lalai) atau seluruh klip (whole). make_page.py buat proxy, edpwa.py muat naik ke Drive.
    Jalan dalam thread; status dalam doc edpwa/<id> (proses + pct + step -> sedia / error)."""
    root = os.path.expanduser("~/Desktop/WORK 2026/CLAUDE EDITS")
    up = [f for f in (inp.get("files") or []) if isinstance(f, dict) and f.get("id")]
    whole = bool(inp.get("whole"))
    if up:
        title = str(inp.get("name") or "Video baru").strip()[:60] or "Video baru"
        name, base, k = _safe_name(title), os.path.join(root, OWN_DIR), 2
        folder = os.path.join(base, name)
        while os.path.isdir(folder) and os.listdir(folder):   # nama dah dipakai: tambah nombor, jangan campur footage dua video
            folder = os.path.join(base, "%s %d" % (name, k)); k += 1
        os.makedirs(folder, exist_ok=True)
    else:
        stage, item = _safe_name(inp.get("stage")), _safe_name(inp.get("item"))
        folder = os.path.join(root, stage, item)
        if not stage or not item or not os.path.isdir(folder):
            raise RuntimeError("Folder tak dijumpai: %s/%s" % (stage, item))
        title = str(inp.get("name") or item)[:60]
    out = os.path.join(folder, "editor", "sendiri")
    sys.path.insert(0, HOME)
    import edpwa
    vid = edpwa.vid_of(out)
    now = int(time.time() * 1000)
    sheet.call("dset", path="edpwa/" + vid, data={"title": title, "status": "proses", "src": "sendiri", "created": now, "updated": now, "files": {},
                                                  "pct": 2, "step": "Mac mini terima video" if up else "Baca folder footage", "from": "phone" if up else "folder"})
    threading.Thread(target=_ed_new_run, args=(sheet, folder, out, vid, title, cfg, up, whole), daemon=True).start()
    return {"vid": vid}


def _ed_fetch(sheet, vid, folder, up):
    """Muat turun video phone dari Drive ke folder projek (sama cara footin.py), buang salinan Drive. 2% -> 40%."""
    import base64
    for k, f in enumerate(up, 1):
        fn = re.sub(r'[\\/:*?"<>|]+', "_", os.path.basename(str(f.get("name") or "video.mov"))) or "video.mov"
        if not fn.lower().endswith((".mp4", ".mov", ".m4v")):
            fn += ".mov"
        dst = os.path.join(folder, "%02d_%s" % (k, fn))   # nombor di depan: susunan timeline ikut susunan Mira pilih
        start, total = 0, None
        with open(dst + ".part", "wb") as fh:
            while total is None or start < total:
                r = sheet.call("dchunk", id=f["id"], start=start, len=15000000)
                total = r["total"]
                b = base64.b64decode(r["b64"])
                if not b:
                    break
                fh.write(b)
                start += len(b)
                _ed_step(sheet, vid, 2 + 38 * ((k - 1) + start / max(total, 1)) / len(up), "Muat turun video %d daripada %d" % (k, len(up)))
        if start < (total or 1):
            raise RuntimeError("Muat turun tak lengkap: " + fn)
        os.replace(dst + ".part", dst)
        try:
            sheet.call("dtrash", id=f["id"])
        except Exception:
            pass


def _ed_words(folder, clips, handle, cfg):
    """Caption untuk Edit sendiri: transkrip suara dalam bahagian klip yang masuk timeline (whisper local, percuma).
    Pulang (words, offsets) ikut format talking-head make_page: masa = offsets[fail] + saat dalam fail."""
    if backend(cfg) != "mlx":
        return [], {}
    import mlx_whisper
    ffmpeg = find_tool("ffmpeg") or "ffmpeg"
    words, offsets, cum = [], {}, 0.0
    tmp = tempfile.mkdtemp(prefix="ednew-")
    try:
        for c in clips:
            f = c["file"]
            if f in offsets:
                continue
            offsets[f] = round(cum, 3)
            cum += float(c.get("dur", c["out"])) + 1.0
            span = min(float(c.get("dur", c["out"])), max(45.0, float(c["out"])))   # dengar 45 s pertama setiap klip; "Seluruh klip" = dengar semua yang masuk timeline
            wav = os.path.join(tmp, "a.wav")
            r = subprocess.run([ffmpeg, "-v", "error", "-y", "-i", os.path.join(folder, f), "-t", f"{span:.2f}", "-vn", "-ac", "1", "-ar", "16000", wav],
                               capture_output=True, timeout=300)
            if r.returncode != 0 or not os.path.exists(wav):
                continue
            with TLOCK:
                res = mlx_whisper.transcribe(wav, path_or_hf_repo=cfg["mlx_model"], language="ms", task="transcribe",
                                             condition_on_previous_text=False, word_timestamps=True, verbose=None)
            c["speech"] = False
            for sg in res.get("segments", []):
                if HALLU.match((sg.get("text") or "").strip()):
                    continue
                for x in sg.get("words", []) or []:
                    tx = (x.get("word") or "").strip()
                    if tx:
                        c["speech"] = True
                        words.append({"t": tx, "s": round(offsets[f] + x["start"], 3), "e": round(offsets[f] + x["end"], 3), "unsure": (x.get("probability") or 1) < 0.5})
        gc.collect()
    finally:
        shutil.rmtree(tmp, ignore_errors=True)
    return words, offsets


def _ed_new_run(sheet, folder, out, vid, title, cfg=None, up=None, whole=False):
    def fail(msg):
        log.warning("Edit sendiri gagal (%s): %s", vid, msg)
        try:
            cur = sheet.call("dget", path="edpwa/" + vid).get("doc") or {}
            cur.update({"status": "error", "msg": str(msg)[:300], "updated": int(time.time() * 1000)})
            sheet.call("dset", path="edpwa/" + vid, data=cur)
        except Exception:
            pass
    try:
        if up:
            _ed_fetch(sheet, vid, folder, up)
        _ed_step(sheet, vid, 42, "Baca video")
        ext = (".mp4", ".mov", ".m4v")
        files = sorted(f for f in os.listdir(folder) if f.lower().endswith(ext) and not f.startswith("."))
        if not files:   # footage dalam subfolder satu tingkat
            files = sorted(os.path.join(d, f) for d in os.listdir(folder) if os.path.isdir(os.path.join(folder, d)) and d not in ("editor", "page", "draft", "render", "VO")
                           for f in os.listdir(os.path.join(folder, d)) if f.lower().endswith(ext) and not f.startswith("."))
        if not files:
            return fail("Tiada video dalam folder ni")
        ffprobe = find_tool("ffprobe") or "ffprobe"
        clips, budget = [], WHOLE_TOTAL
        for f in files[:30]:
            r = subprocess.run([ffprobe, "-v", "error", "-show_entries", "format=duration", "-of", "default=nw=1:nk=1", os.path.join(folder, f)],
                               capture_output=True, text=True, timeout=60)
            try:
                d = float(r.stdout.strip())
            except ValueError:
                continue
            if d >= 0.5:
                o = min(d, 6.0)
                if whole and budget > 6.0:
                    o = min(d, WHOLE_CAP, budget); budget -= o
                clips.append({"file": f, "in": 0, "out": round(o, 2), "dur": round(d, 3)})
        if not clips:
            return fail("Video tak dapat dibaca")
        os.makedirs(out, exist_ok=True)
        pj = os.path.join(out, "project.json")
        proj = {"title": title, "src": "../..", "clips": [{k: c[k] for k in ("file", "in", "out")} for c in clips], "handle": 6.0}
        try:   # caption: transkrip suara (kalau ada) supaya tab Caption terus boleh guna
            _ed_step(sheet, vid, 48, "Dengar suara untuk caption")
            words, offsets = _ed_words(folder, clips, 6.0, cfg or {})
            talky = sum(1 for c in clips if c.get("speech")) >= max(1, round(len(clips) * 0.6))
            # mod talking-head: editor potong sendiri ikut ayat (klip tanpa suara tak masuk), jadi hanya bila kebanyakan klip ada suara
            if len(words) >= 3 and talky:
                proj["clips"] = [{"file": c["file"], "in": 0, "out": round(c["out"] if whole else min(c["dur"], 30.0), 2)} for c in clips]
                proj["handle"] = 10.0
                json.dump({"words": words}, open(os.path.join(out, "words.json"), "w"), ensure_ascii=False)
                proj.update({"talk": True, "words": "words.json", "offsets": offsets})
        except Exception as e:
            log.warning("Caption Edit sendiri dilangkau: %s", e)
        json.dump(proj, open(pj, "w"), ensure_ascii=False, indent=1)
        tpl = os.path.expanduser("~/.claude/assets/reel-page-template/make_page.py")
        env = dict(os.environ, EDPWA="0")
        _ed_step(sheet, vid, 60, "Sediakan video untuk editor")
        r = subprocess.run([sys.executable, tpl, pj, out], capture_output=True, text=True, timeout=3600, env=env)
        if r.returncode != 0:
            return fail("make_page: " + (r.stderr or r.stdout)[-250:])
        _ed_step(sheet, vid, 85, "Hantar ke editor")
        r = subprocess.run([sys.executable, os.path.join(HOME, "edpwa.py"), out, "--title", title], capture_output=True, text=True, timeout=3600)
        if r.returncode != 0:
            return fail("edpwa: " + (r.stderr or r.stdout)[-250:])
        log.info("Edit sendiri sedia: %s (%d klip)", vid, len(clips))
    except Exception as e:
        fail(e)


def run_ed_draft(inp, sheet, cfg):
    """Butang Siap (Draf) dalam Editor PWA: render draf 540x960 terus di Mac mini dengan render_draft.py (0 token Claude),
    muat naik ke Drive EDITOR PWA/<id>/draft.mp4, status dalam doc edpwa/<id> medan draft {status, id, at, msg}."""
    vid = re.sub(r"[^a-z0-9-]", "", str(inp.get("vid") or ""))
    doc = sheet.call("dget", path="edpwa/" + vid).get("doc") or {}
    if not doc.get("project") or not os.path.isfile(doc["project"]):
        raise RuntimeError("project.json untuk video ni tak dijumpai; minta Claude render")
    doc["draft"] = {"status": "proses", "at": int(time.time() * 1000)}
    sheet.call("dset", path="edpwa/" + vid, data=doc)
    threading.Thread(target=_ed_draft_run, args=(sheet, vid, doc), daemon=True).start()
    return {"vid": vid}


def push_send(sheet, title, body, vid=""):
    """Notifikasi ke phone Mira (Web Push app Studio, 25 Nov 2026). Senyap kalau belum dihidupkan di phone."""
    try:
        subs = (sheet.call("dget", path="push/subs").get("doc") or {}).get("subs") or {}
        if not subs:
            return
        from pywebpush import webpush, WebPushException
        key = json.load(open(os.path.join(HOME, "push_vapid.json")))["private"]
        dead = []
        for k, sub in subs.items():
            try:
                webpush(subscription_info=sub, data=json.dumps({"title": title, "body": body, "vid": vid}), vapid_private_key=key,
                        vapid_claims={"sub": "mailto:studio@miracikcit.github.io"}, ttl=3600)
            except WebPushException as e:
                if getattr(e, "response", None) is not None and e.response.status_code in (404, 410):
                    dead.append(k)
                else:
                    log.warning("Push gagal: %s", str(e)[:200])
        if dead:
            for k in dead:
                subs.pop(k, None)
            sheet.call("dset", path="push/subs", data={"subs": subs, "at": int(time.time() * 1000)})
    except Exception:
        log.exception("Push gagal")


def _ed_draft_run(sheet, vid, doc):
    def put(**kw):
        cur = sheet.call("dget", path="edpwa/" + vid).get("doc") or doc
        cur["draft"] = dict(kw, at=int(time.time() * 1000))
        sheet.call("dset", path="edpwa/" + vid, data=cur)
    try:
        base = "edx/%s~edits~current" % vid
        ed = sheet.call("dget", path=base).get("doc")
        if ed and ed.get("_c"):
            ed = json.loads("".join((sheet.call("dget", path="%s~c%d" % (base, i)).get("doc") or {}).get("s", "") for i in range(int(ed["_c"]))))
        try:   # 17 Dis 2026 (p116): autosave dari hantaran lama = Editor tak pakai, jadi draf pun tak
            import edpwa
            if ed and edpwa.basi(ed, doc.get("dir") or ""):
                log.info("Draf %s: autosave lama dilangkau, guna potongan baru Director", vid)
                ed = None
        except Exception:
            log.exception("semak autosave lama")
        build = os.path.join(HOME, "ed_drafts", vid)
        shutil.rmtree(build, ignore_errors=True)
        os.makedirs(build, exist_ok=True)
        edits = os.path.join(build, "edits.json")
        if ed:
            json.dump(ed, open(edits, "w"), ensure_ascii=False)
        tpl = os.path.expanduser("~/.claude/assets/reel-page-template/render_draft.py")
        env = dict(os.environ, PATH="/opt/homebrew/opt/ffmpeg-full/bin:/opt/homebrew/bin:/usr/local/bin:" + os.environ.get("PATH", ""))
        r = subprocess.run([sys.executable, tpl, doc["project"], edits if ed else "none", build], capture_output=True, text=True, timeout=5400, env=env)
        mp4 = os.path.join(build, "draft", "draft_540.mp4")
        if r.returncode != 0 or not os.path.isfile(mp4):
            push_send(sheet, "Draf gagal", str(doc.get("title") or vid), vid)
            return put(status="error", msg=("render: " + (r.stderr or r.stdout)[-240:]).strip())
        pid = sheet.call("dpath", base="studio", path=["EDITOR PWA", vid], share=True)["id"]
        old = (doc.get("draft") or {}).get("id")
        fid = drive_upload(sheet, mp4, pid, "draft.mp4")
        if old and old != fid:
            try:
                sheet.call("dtrash", id=old)
            except Exception:
                pass
        put(status="sedia", id=fid, mb=round(os.path.getsize(mp4) / 1e6, 1))
        if ed:   # belajar gaya edit akhir Mira (27 Nov 2026, 0 token)
            try:
                subprocess.run([sys.executable, os.path.join(HOME, "learn_edits.py"), doc["project"], edits, "--kind", "draft", "--vid", vid],
                               capture_output=True, timeout=60)
            except Exception:
                log.warning("learn_edits gagal: %s", vid)
        shutil.rmtree(build, ignore_errors=True)
        log.info("Draf Editor PWA siap: %s", vid)
        push_send(sheet, "Draf siap", str(doc.get("title") or vid), vid)
    except Exception as e:
        log.exception("Draf Editor PWA gagal: %s", vid)
        try:
            put(status="error", msg=str(e)[:240])
        except Exception:
            pass


_ANSI = re.compile(r"\x1b\[[0-9;?]*[ -/]*[@-~]|\x1b\][^\x07\x1b]*(\x07|\x1b\\)|\x1b[()][A-Z0-9]|[\x00-\x08\x0b-\x1f]")


def _watch_session(sheet, ed_id, logf, limit=900, put=None):
    """Baca skrin sesi EDIT NOW: simpan link chat Remote Control ke tracker (butang Buka chat dalam Studio),
    atau tanda status kalau sesi tunggu jawapan di Mac mini (persediaan pertama kali / Trust folder / log masuk)."""
    end, last = time.time() + limit, ""
    put = put or (lambda f: _ed_merge(sheet, ed_id, f))
    while time.time() < end:
        time.sleep(4)
        try:
            raw = open(logf, encoding="utf-8", errors="ignore").read()[-200000:]
        except Exception:
            continue
        m = re.search(r"https://claude\.ai/code/[A-Za-z0-9_\-]+(?:\?[A-Za-z0-9_=&\-]+)?", raw)
        txt = _ANSI.sub("", raw)
        m = m or re.search(r"https://claude\.ai/code/[A-Za-z0-9_\-]+", txt)
        if m:
            put({"chat": m.group(0), "status": "Sesi jalan"})
            return
        tail = txt[-3000:].lower()
        st = ("Perlu persediaan di Mac mini" if "text style" in tail or "choose the text" in tail else
              "Perlu jawab Trust di Mac mini" if "trust" in tail and "folder" in tail else
              "Perlu log masuk di Mac mini" if "log in" in tail or "login" in tail else "")
        if st and st != last:
            put({"status": st})
            last = st
    if not last:
        put({"status": "Sesi dibuka (tiada link)"})


def _ed_merge(sheet, ed_id, fields):
    try:
        cur = sheet.call("dget", path="editor/" + ed_id).get("doc") or {}
        if cur.get("status") not in ("Sesi dibuka", "Sesi jalan", None) and not str(cur.get("status", "")).startswith(("Perlu", "Sesi")):
            fields.pop("status", None)  # sesi dah sampai Storyboard / Draf: jangan undur status
        cur.update(fields)
        cur["updated"] = int(time.time() * 1000)
        sheet.call("dset", path="editor/" + ed_id, data=cur)
    except Exception as e:
        log.warning("Tak dapat kemas kini tracker %s: %s", ed_id, e)


JOB_PROMPT = """Ini screenshot (teks OCR) dan nota dari chat Shopee / TikTok / WhatsApp / email untuk content creator Malaysia @miracikcit.
Hari ini: {today}. Tarikh tanpa tahun: anggap tarikh akan datang yang paling dekat.

{text}

Tentukan jenis:
- "paid": brand bayar fee (duit) untuk content.
- "sample": barang percuma / kupon diskaun penuh / barter sebagai ganti review atau video (tiada fee duit).

Balas JSON dengan kunci:
kind ("paid" atau "sample"), brand (nama brand), product (nama produk penuh, ringkas, tanpa kod kedai), store (nama kedai / akaun kalau ada),
fee (paid sahaja: nombor RM sahaja, cth "800"; sample: ""), price (harga barang dalam RM, nombor sahaja, cth "708.10"; "" kalau tiada),
plat ("shopee", "tiktok" atau "whatsapp": dari mana job datang),
draftDate, postDate, submitDate (YYYY-MM-DD atau ""),
daysAfterReceive (nombor hari kalau deadline dikira dari tarikh terima barang, cth 7; 0 kalau tiada),
tasks (senarai tugasan, satu baris satu, Bahasa Melayu ringkas, cth "Ulasan Shopee 5 bintang (5 gambar + 1 video)"),
description (1-2 ayat Bahasa Melayu), deliverables (satu baris satu), requirements (syarat penting, satu baris satu),
contact (nama / nombor / email / nama kedai), clientName (nama syarikat kalau ada).
Kalau maklumat tiada, isi "". Jangan reka maklumat."""


def run_jobparse(inp, sheet, cfg):
    """Baca screenshot job (Apple Vision, percuma) + nota, kemudian Claude Opus (effort low) isi butiran job."""
    parts = []
    tool = os.path.join(os.path.dirname(os.path.abspath(__file__)), "bin", "ocr")
    for fid in (inp.get("files") or [])[:6]:
        if inp.get("local"):
            lines = json.loads(subprocess.run([tool, fid], capture_output=True, text=True, timeout=60).stdout or "[]")
        else:
            lines = run_ocr(fid, sheet).get("lines") or []
        parts.append("\n".join(str(l.get("t") or "") for l in sorted(lines, key=lambda l: (round(float(l.get("y") or 0), 2), float(l.get("x") or 0)))))
    if inp.get("text"):
        parts.append("NOTA:\n" + str(inp["text"]))
    text = "\n\n---\n\n".join(p for p in parts if p.strip())[:14000]
    if not text.strip():
        raise RuntimeError("Tiada teks dijumpai dalam screenshot")
    cli = find_tool("claude", [cfg.get("claude_cli")])
    if not cli:
        raise RuntimeError("Claude Code tak dijumpai dalam Mac mini.")
    cmd = [cli, "-p", JOB_PROMPT.format(today=inp.get("today") or time.strftime("%Y-%m-%d"), text=text),
           "--model", cfg.get("job_model", "claude-opus-5-5"), "--effort", cfg.get("job_effort", "low"), "--tools", "",
           "--system-prompt", AI_SYSTEM, "--no-session-persistence", "--output-format", "json", "--setting-sources", "", "--strict-mcp-config"]  # 3 Dis: hadkan MCP.
    with tempfile.TemporaryDirectory(prefix="miracikcit-job-") as tmp:
        r = subprocess.run(cmd, capture_output=True, text=True, timeout=300, cwd=tmp)
    try:
        d = json.loads(r.stdout)
    except Exception:
        raise RuntimeError("Claude tak jawab: " + (r.stderr or r.stdout or "")[-300:])
    txt = str(d.get("result") or "")
    if d.get("is_error"):
        raise claude_err(txt)
    m = re.search(r"\{.*\}", txt, re.S)
    if not m:
        raise RuntimeError("Jawapan Claude bukan JSON")
    u = d.get("usage") or {}
    return {"job": json.loads(m.group(0)), "usage": {"in": u.get("input_tokens", 0) + u.get("cache_read_input_tokens", 0) + u.get("cache_creation_input_tokens", 0), "out": u.get("output_tokens", 0)}}


def studio_jobs(sheet, cfg):
    try:
        jobs = sheet.call("jpoll").get("jobs", [])
    except Exception as e:
        log.warning("jpoll gagal: %s", e)
        return 0
    # 5 Dis 2026 (Mira: "simpan tapis tu fail sementara, giliran dia ke belakang, yang tetap masuk dulu"):
    # ft_save baca pilihan terkini dari Sheet, jadi banyak ft_save untuk projek sama = jalan yang terakhir sahaja.
    # Semua ft_save di hujung giliran; sebelum setiap ft_save, kerja lain yang baru masuk (EDIT NOW dll) didahulukan.
    LOW = ("ft_save",)
    lastj = {}
    for j in jobs:
        if j["type"] in LOW:
            lastj[(j["type"], str((j.get("input") or {}).get("id")))] = j["id"]
    for j in [j for j in jobs if j["type"] in LOW and lastj.get((j["type"], str((j.get("input") or {}).get("id")))) != j["id"]]:
        try:
            sheet.call("jdone", id=j["id"], output={"dup": 1})
            jobs.remove(j)
        except Exception:
            pass
    jobs.sort(key=lambda j: j["type"] in LOW)
    ids = {j["id"] for j in jobs}
    shown = False
    for k, j in enumerate(jobs):
        left = jobs[k + 1:]
        if left or shown or j["type"] in MACQ_SLOW:   # 5 Dis (Mira): tanda "Mac mini sibuk" atas tab Edit (doc sync/macq)
            shown = _macq(sheet, j["type"], left) or shown
        if j["type"] in LOW:
            try:
                fresh = sheet.call("jpoll").get("jobs", [])
            except Exception:
                log.info("jpoll semula gagal: simpan Tapis tunggu giliran seterusnya")
                break
            if any(f["type"] not in LOW and f["id"] not in ids for f in fresh):
                log.info("Kerja baru masuk: simpan Tapis tunggu giliran seterusnya")
                break
            mykey = str((j.get("input") or {}).get("id"))
            if any(f["type"] == j["type"] and f["id"] not in ids and str((f.get("input") or {}).get("id")) == mykey for f in fresh):
                try:   # simpan Tapis lebih baru untuk projek sama dah masuk: yang ni tak perlu
                    sheet.call("jdone", id=j["id"], output={"dup": 1})
                except Exception:
                    pass
                continue
        try:
            sheet.call("jstart", id=j["id"])
            inp = j.get("input") or {}
            if j["type"] == "ai":
                outp = run_claude(inp.get("prompt", ""), cfg, inp.get("model"), inp.get("ref"))
            elif j["type"] == "voice":
                outp = run_voice(inp.get("file", ""), sheet, cfg)
            elif j["type"] == "archive":
                outp = run_archive(inp, sheet)
            elif j["type"] == "listing_del":
                outp = run_listing_delete(inp, sheet)
            elif j["type"] == "nota":
                outp = run_nota(inp, sheet, cfg)
            elif j["type"] == "skrip":
                outp = run_skrip(inp, sheet, cfg)
            elif j["type"] == "rasa":     # 30 Nov Fasa B: Voice Memo cuba dulu (0 token)
                outp = run_rasa(inp, sheet, cfg)
            elif j["type"] == "skfix":    # 30 Nov Fasa B: tulis semula ayat bertanda ? / x (Sonnet low)
                outp = run_skfix(inp, sheet, cfg)
            elif j["type"] == "listing_restore":
                outp = run_listing_restore(inp, sheet)
            elif j["type"] == "listing_save":
                outp = run_listing_save(inp, sheet)
            elif j["type"] == "ocr":
                outp = run_ocr(inp.get("file", ""), sheet)
            elif j["type"] == "subjek":
                outp = run_subjek(inp.get("file", ""), sheet)
            elif j["type"] == "best_done":   # klip terbaik TO HARD DRIVE (bukan Picker), kekal
                import footage
                outp = footage.job_best_done(inp, sheet, drive_upload)
            elif j["type"] == "ft_best":   # 13 Dis: Try again klip terbaik (0 token)
                import footage
                outp = footage.job_ft_best(inp, sheet, drive_upload)
            elif j["type"] == "fl_send":   # 18 Dis: Footage › Best clips › Send to a project (footlib.py, salin kualiti penuh ke folder projek, 0 token)
                import footlib
                outp = footlib.job_send(inp, sheet)
            elif j["type"] in ("broll_done", "broll_start", "brtag"):
                raise RuntimeError("B-Roll Picker dah dibuang (3 Dis 2026). Guna Tapis footage dalam app Editor.")
            elif j["type"] == "disk_now":
                import brlib
                outp = brlib.job_disk_now(inp, sheet)
            elif j["type"] == "sorter_start":   # 3 Dis: Footage Sorter dah dibuang
                raise RuntimeError("Footage Sorter dah dibuang")
            elif re.match(r"^(pt|gm)_[a-z]+$", j["type"]):   # 3 Dis: PERTAMA (peta, kembar, pindah) + gambar iPhone (0 token)
                mod = __import__("pertama" if j["type"].startswith("pt_") else "gambar")
                fn = getattr(mod, "job_" + j["type"], None)
                if not fn:
                    raise RuntimeError("job tak dikenali: " + j["type"])
                outp = fn(inp, sheet, cfg, sys.modules[__name__])
            elif j["type"] in ("plan_make", "plan_fix"):   # 4 Dis: Pelan Bulan Creative (Opus medium sebulan sekali / Sonnet low satu idea)
                import plan
                outp = getattr(plan, "job_" + j["type"])(inp, sheet, cfg, sys.modules[__name__])
            elif j["type"] in ("car_scan", "car_make", "car_text"):   # carousel gambar 3:4 dari footage (car_text sahaja guna Claude)
                import carousel
                outp = getattr(carousel, "job_" + j["type"])(inp, sheet, cfg, sys.modules[__name__])
            elif j["type"] in ("raw_now", "raw_back"):   # raw footage projek published: salin ke / dari PERTAMA (0 token)
                import rawfoot
                outp = getattr(rawfoot, "job_" + j["type"])(inp, sheet)
            elif j["type"] == "gaya_scan":
                import gaya
                outp = gaya.job_gaya_scan(inp, sheet, cfg, drive_upload, sys.modules[__name__])
            elif j["type"] == "look_build":
                import gaya
                outp = gaya.job_look_build(inp, sheet, cfg, sys.modules[__name__])
            elif j["type"] == "gaya_del":
                import gaya
                outp = gaya.job_gaya_del(inp, sheet)
            elif j["type"] == "look_ok":     # Copy Style: Mira tekan Lulus pada rupa trial (0 token)
                import gaya
                outp = gaya.job_look_ok(inp, sheet)
            elif j["type"] in ("gaya_fix", "gaya_chat"):   # Copy Style: Betulkan dengan nota (Sonnet low) / Chat Claude (Sonnet medium)
                import gaya
                outp = getattr(gaya, "job_" + j["type"])(inp, sheet, cfg, sys.modules[__name__])
            elif j["type"] in ("vo_take", "vo_save", "vo_final", "vo_del"):
                import vo
                outp = getattr(vo, "job_" + j["type"])(inp, sheet, cfg, sys.modules[__name__])
            elif j["type"] == "ph_auto":   # 29 Nov Fasa 3: draf posting gambar dari <kad>/GAMBAR (butang Photo Editor)
                import phauto
                iid = re.sub(r"[^A-Za-z0-9_-]", "", str(inp.get("item") or ""))[:60]
                phauto._merge(sheet, iid, {"status": "proses", "pct": 5, "msg": "", "t0": int(time.time() * 1000)})
                try:
                    outp = phauto.make(sheet, sys.modules[__name__], iid, cfg)
                except Exception as e:
                    phauto._merge(sheet, iid, {"status": "error", "msg": str(e)[:200]})
                    raise
            elif j["type"] == "vo_shots":   # 29 Nov Fasa 3: shot list B-roll ikut ayat VO (butang dalam tab VO; auto selepas VO siap)
                import voshots
                vid = re.sub(r"[^a-z0-9-]", "", str(inp.get("id") or ""))[:70]
                vdoc = sheet.call("dget", path="vo/" + vid).get("doc") or {}
                text = " ".join(str(v.get("text") or "") for v in (vdoc.get("vos") or [])) or " ".join(str(p) for p in (vdoc.get("points") or []))
                voshots._merge(sheet, vid, {"shotsSt": "proses", "shotsMsg": "", "shotsT0": int(time.time() * 1000)})
                try:
                    outp = {"n": voshots.make(sheet, sys.modules[__name__], vid, text, cfg)}
                except Exception as e:
                    voshots._merge(sheet, vid, {"shotsSt": "error", "shotsMsg": str(e)[:200]})
                    raise
            elif j["type"] in ("vo_memo", "vo_plan", "vo_cut", "vo_sdel"):   # Tab VO: Voice Memo + Pecahan VO (29 Nov; hanya vo_plan guna token)
                import vo_split
                outp = getattr(vo_split, "job_" + j["type"])(inp, sheet, cfg, sys.modules[__name__])
            elif j["type"] == "ed_new":
                outp = run_ed_new(inp, sheet, cfg)
            elif j["type"] == "ed_draft":
                outp = run_ed_draft(inp, sheet, cfg)
            elif j["type"] == "ed_cut":   # cutout: tukar latar + "Belakang saya" dalam Editor PWA (0 token)
                import edcut
                outp = edcut.run(inp, sheet, cfg, sys.modules[__name__])
            elif j["type"] == "storan":   # 6 Dis 2026: kad Storan Studio (refresh / keputusan ✓ ✕ / Kosongkan Trash bila Mira tekan), 0 token
                import storan_kemas
                outp = storan_kemas.job(inp, sheet, cfg, sys.modules[__name__])
            elif j["type"] == "ed_still":   # satu gambar HD pegun untuk panel Adjust dalam Editor PWA (0 token, 4 Dis 2026)
                import edstill
                outp = edstill.run(inp, sheet, cfg, sys.modules[__name__])
            elif j["type"] == "ed_foot":   # footage dari folder lain untuk Editor PWA (0 token)
                import edfoot
                outp = edfoot.run(inp, sheet, cfg, sys.modules[__name__])
            elif j["type"] == "ed_send":
                outp = run_ed_send(inp, sheet, cfg)
            elif j["type"] in ("ft_scan", "ft_save", "ft_sens"):   # 1 Dis: tapis footage ikut bahagian (ftapis.py; ft_sens = Claude Sonnet low)
                import ftapis
                outp = getattr(ftapis, "job_" + j["type"])(inp, sheet, cfg, sys.modules[__name__])
            elif j["type"] in ("sb_hs", "sb_hook", "sb_redo", "sb_ok"):   # 29 Nov Fasa 4: storyboard Hard Sell dalam app Editor (sbhs.py; sb_ok 0 token)
                import sbhs
                outp = getattr(sbhs, "job_" + j["type"])(inp, sheet, cfg, sys.modules[__name__])
            elif j["type"] == "edit_now":
                cid = str(inp.get("cid") or "")   # 5 Dis: app cuba job_add semula bila internet putus; cid sama = satu sesi sahaja
                import newvid
                if (cid and cid in _edit_cids) or (not inp.get("round") and newvid.baru_buka(inp.get("stage"), inp.get("name"))):
                    outp = {"dup": 1}                 # sesi baru sahaja dibuka sendiri oleh Make New Video
                else:
                    if cid:
                        _edit_cids.append(cid)
                        del _edit_cids[:-50]
                    import footset            # 14 Dis: klip kamera projek ni masih disalin = sesi dibuka sendiri bila habis
                    outp = footset.tahan(inp, sheet, cfg, sys.modules[__name__]) or run_edit_now(inp, sheet, cfg)
            elif j["type"] == "fs_cmd":   # 14 Dis: folder FOOTAGE dari Studio: masuk projek / gabung / keluarkan klip / undo (footset.py, 0 token)
                import footset
                outp = footset.job(inp, sheet, sys.modules[__name__])
            elif j["type"] == "nv_go":   # 14 Dis: Make New Video (newvid.py): daftar projek, sesi mula sendiri lepas Mira siap Filter / Enhance
                import newvid
                outp = newvid.job_nv_go(inp, sheet, cfg, sys.modules[__name__])
            elif j["type"] == "yt_thumb":   # 5 Dis: YouTube thumbnail / frame baru / tulis semula tajuk (ytmeta.py; hanya act=text guna Sonnet)
                import ytmeta
                outp = ytmeta.job_yt_thumb(inp, sheet, cfg, sys.modules[__name__])
            elif j["type"] in ("pov_go", "pov_ok"):   # 7 Dis: tab POV (pov_go buka sesi Claude Opus M; pov_ok 0 token)
                import pov
                outp = getattr(pov, "job_" + j["type"])(inp, sheet, cfg, sys.modules[__name__])
            elif j["type"] == "story_go":   # 8 Dis: Stories harian (stories.py; buka sesi Claude Opus M)
                import stories
                outp = stories.job_story_go(inp, sheet, cfg, sys.modules[__name__])
            elif j["type"] == "story_auto":   # 12 Dis: Story 0 token dari footage projek (gambar kosong, Mira approve dalam Photo Editor)
                import stories
                outp = stories.job_story_auto(inp, sheet, cfg, sys.modules[__name__])
            elif j["type"] == "story_ov":   # 12 Dis: Story klip, tulisan + sticker dari Photo & Stories dicantum ke klip (ffmpeg, 0 token)
                import stories
                outp = stories.job_story_ov(inp, sheet, cfg, sys.modules[__name__])
            elif j["type"] in ("os_start", "os_go", "os_style"):   # 8 Dis: One Shoot dalam kad Edit (oneshoot.py; buka sesi Claude Opus M / H)
                import oneshoot
                outp = getattr(oneshoot, "job_" + j["type"])(inp, sheet, cfg, sys.modules[__name__])
            elif j["type"] == "gc_teach":   # 11 Dis: Gaya > Rujukan > Ajar gaya dari video (gcard.py; satu sesi Claude Opus M, hasil kad 'semak')
                import gcard
                outp = gcard.job_gc_teach(inp, sheet, cfg, sys.modules[__name__])
            elif j["type"] == "kit_go":   # 9 Dis: Kit Mira, Codex lukis bahan dari gambar contoh (kit.py, thread sendiri, 0 token Claude)
                import kit
                outp = kit.job_kit_go(inp, sheet, cfg, sys.modules[__name__])
            elif j["type"] in ("enh_go", "enh_skip", "enh_retry"):   # 9 Dis (ujian): Enhance CapCut sebelum storyboard, 01. HARD SELL (enhance.py, 0 token)
                import enhance
                outp = getattr(enhance, "job_" + j["type"])(inp, sheet, cfg, sys.modules[__name__])
            elif j["type"] == "yt_long":
                outp = run_yt_long(inp, sheet, cfg)
            elif j["type"] == "anim_go":   # 3 Dis: footage tak cukup, Mira pilih gaya animasi dalam app Editor (anim.py; buka sesi Claude Opus M)
                import anim
                outp = anim.job_anim_go(inp, sheet, cfg, sys.modules[__name__])
            elif j["type"] == "foot_in":   # UPLOAD FOOTAGE dari kad Shoot (0 token)
                import footin
                outp = footin.run(inp, sheet, sys.modules[__name__])
            elif j["type"] == "folder_peek":   # gambar grid footage folder edit (tab Edit, 0 token)
                import peek
                outp = peek.run(inp, sheet, sys.modules[__name__])
            elif j["type"] in ("air_wait", "air_ignore"):   # footage melalui AirDrop dari kad Shoot / Home (0 token)
                import airdrop
                outp = (airdrop.job_wait if j["type"] == "air_wait" else airdrop.job_ignore)(inp, sheet, sys.modules[__name__])
            elif j["type"] == "design":   # Studio > Design: carousel, single, cover reel, warna (0 token)
                import design
                outp = design.run(inp, sheet, cfg, sys.modules[__name__])
            elif j["type"] == "ed_cover":   # Studio > Editor > Cover: cover reel ikut Kit Gaya (0 token)
                import design
                outp = design.run_ed_cover(inp, sheet, cfg, sys.modules[__name__])
            elif j["type"] in ("ref_tag", "stk_save", "kit_fonts"):   # Rujukan: label Claude, sticker PNG, font kit Editor
                import design
                outp = getattr(design, "run_" + j["type"])(inp, sheet, cfg, sys.modules[__name__])
            elif j["type"] == "gset_make":  # Studio > Gaya > Jadikan Set: Claude baca satu screenshot, warna dari piksel
                import gset
                outp = gset.run_gset_make(inp, sheet, cfg, sys.modules[__name__])
            elif j["type"] == "tpl_req":    # 3 Dis 2026: "Minta jadi templat" dibuang dari Studio (Mira); job lama tak buka sesi Claude
                raise RuntimeError("Minta jadi templat dah dibuang (3 Dis 2026). Gaya teks baru: Studio > Gaya > Set > Jadikan Set.")
            elif j["type"] in ("ig_retry", "ig_manual", "ig_learn"):   # Trial Reels Auto: Cuba lagi / Post sendiri / laporan sekarang
                import igpost
                outp = getattr(igpost, "job_" + j["type"])(inp, sheet, cfg, sys.modules[__name__])
            elif j["type"] == "final_posted":   # To Publish > Settled: final ke PERTAMA, Drive dibuang (posted.py)
                import posted
                outp = posted.job_final_posted(inp, sheet, cfg, sys.modules[__name__])
            elif j["type"] == "final_undo":   # 13 Dis: Undo Settled = keluar dari giliran arkib malam
                import posted
                outp = posted.job_final_undo(inp, sheet, cfg, sys.modules[__name__])
            elif j["type"] in ("trial_hook", "trial_clear", "trial_skip", "trial_prod", "trial_sugg"):   # Trial Reels IG: ubah hook Trial B / buang fail trial (0 token)
                import trial
                outp = getattr(trial, "job_" + j["type"])(inp, sheet, cfg, sys.modules[__name__])
            elif j["type"] == "mkfolder":
                outp = run_mkfolder(inp, sheet)
            elif j["type"] == "jobparse":
                outp = run_jobparse(inp, sheet, cfg)
            elif j["type"] == "scan":
                outp = push_scan(sheet, force=True) or {}
            else:
                raise RuntimeError("jenis kerja tak dikenali")
            sheet.call("jdone", id=j["id"], output=outp)
            log.info("Kerja Studio %s siap (%s)", j["type"], j["id"])
        except Exception as e:
            log.exception("Kerja Studio gagal: %s", j.get("id"))
            try:
                sheet.call("jdone", id=j["id"], error=str(e)[:400])
            except Exception:
                pass
    if shown:
        _macq(sheet, "", [])
    return len(jobs)


MACQ_SLOW = ("os_start", "os_go", "os_style", "ft_scan", "ft_sens", "sb_hs", "sb_redo", "gaya_scan", "yt_long", "yt_thumb", "anim_go", "vo_take", "vo_save", "edit_now", "folder_peek")


def _macq(sheet, busy, left):
    cnt = {}
    for x in left:
        cnt[x["type"]] = cnt.get(x["type"], 0) + 1
    try:
        sheet.call("dset", path="sync/macq", data={"busy": busy, "left": len(left), "types": cnt, "at": int(time.time() * 1000)})
        return True
    except Exception as e:
        log.warning("sync/macq gagal: %s", str(e)[:80])
        return False


# ---------------------------------------------------------------- gelung utama
def heartbeat(sheet, stop):
    while not stop.wait(60):
        try:
            sheet.call("ping")
        except Exception as e:
            log.warning("ping gagal: %s", e)


def main():
    setup_log()
    if len(sys.argv) >= 3 and sys.argv[1] == "--test":
        cfg = load_cfg()
        log.info("Ujian: backend=%s model=%s", backend(cfg), cfg["ollama_model"])
        print(json.dumps(process({"link": sys.argv[2], "status": "Dalam giliran"}, cfg), ensure_ascii=False, indent=2))
        return
    log.info("Worker mula (backend %s, %s)", backend(load_cfg()), platform.machine())
    first, stop, hb = True, threading.Event(), None
    fast_until = 0.0   # 30 Nov 2026: lepas ada kerja Studio, semak setiap 5 s selama 3 minit (editor: buka folder footage, tukar halaman, ganti klip berturut-turut)
    while True:
        cfg = load_cfg()
        if not cfg["sheet_url"] or not cfg["key"]:
            log.info("Belum ada URL Apps Script dalam config.json. Jalankan sambung.command.")
            time.sleep(60)
            continue
        sheet = Sheet(cfg)
        if hb is None:
            hb = threading.Thread(target=heartbeat, args=(sheet, stop), daemon=True)
            hb.start()
        try:
            jobs = sheet.call("poll", reset=first).get("jobs", [])
            if first:
                try:
                    import pulih
                    pulih.mula(sheet, cfg, sys.modules[__name__])   # 13 Dis: kerja yang tergantung masa Mac mini restart disambung sekali / ditutup
                except Exception:
                    log.exception("pulih gagal")
            first = False
        except Exception as e:
            log.warning("Tak dapat capai Sheet: %s", e)
            time.sleep(cfg["poll_seconds"])
            continue
        for job in jobs:
            if not ollama_ready(cfg):
                log.info("Ollama belum sedia; tunggu")
            try:
                sheet.update(job, status="Sedang transkrip", ralat="")
                process(job, cfg, sheet)
            except Exception as e:
                log.exception("Gagal: %s", job.get("link"))
                try:
                    sheet.update(job, status="Gagal", ralat=str(e)[:500], tarikh_siap=now_iso())
                except Exception:
                    log.exception("Tak dapat tulis status Gagal")
        n = studio_jobs(sheet, cfg)
        try:
            import brlib
            brlib.quick(sheet)          # kiraan B-roll, library, ruang, hard disk (thread sendiri, tiada token)
        except Exception as e:
            log.warning("brlib gagal: %s", e)
        try:
            import ftapis
            ftapis.quick(sheet, sys.modules[__name__])   # 1 Dis: footage baru dalam folder 02. / 03. ditapis sendiri (0 token)
        except Exception as e:
            log.warning("ftapis gagal: %s", e)
        try:
            import pertama, gambar, malam
            if malam.ok():   # 6 Dis 2026: kerja latar PERTAMA 2-4 pagi sahaja (butang Studio tetap serta-merta)
                pertama.quick(sheet)                      # 3 Dis: peta PERTAMA sejam sekali (thread sendiri)
                gambar.quick(sheet, sys.modules[__name__])   # 3 Dis: grid gambar bulan lepas (1 hb), salin auto (7 hb)
        except Exception as e:
            log.warning("pertama/gambar gagal: %s", e)
        try:
            import rawfoot, malam
            if malam.ok():   # 6 Dis 2026: 2-4 pagi sahaja; butang raw_now / raw_back tetap serta-merta
                rawfoot.quick(sheet)        # raw footage projek published: salin ke PERTAMA, buang dari Mac lepas 30 hari (thread sendiri)
        except Exception as e:
            log.warning("rawfoot gagal: %s", e)
        try:
            import airdrop
            airdrop.quick(sheet, sys.modules[__name__])   # AirDrop dalam Downloads -> folder kad (thread sendiri)
        except Exception as e:
            log.warning("airdrop gagal: %s", e)
        try:
            import sesijaga
            sesijaga.quick(sheet, sys.modules[__name__])   # 19 Dis: sesi Claude tersangkut di skrin soalan -> mula semula sekali + notifikasi phone (0 token)
        except Exception as e:
            log.warning("sesijaga gagal: %s", e)
        try:
            import footset
            footset.quick(sheet, sys.modules[__name__])   # 14 Dis: folder FOOTAGE di Desktop + kamera -> folder projek (thread sendiri, 0 token)
        except Exception as e:
            log.warning("footset gagal: %s", e)
        try:
            import pov
            pov.quick(sheet, cfg, sys.modules[__name__])   # 7 Dis: satu klip POV seminggu dari idea yang Mira lulus (buka sesi Claude)
        except Exception as e:
            log.warning("pov gagal: %s", e)
        try:
            import stories
            stories.quick(sheet, cfg, sys.modules[__name__])   # 8 Dis: Stories harian: kemas fail set yang dah post; auto buat satu set sehari bila bank rendah (8-10 malam)
        except Exception as e:
            log.warning("stories gagal: %s", e)
        try:
            import kit
            kit.quick(sheet, cfg, sys.modules[__name__])   # 9 Dis: Kit Mira: simpan / buang ikut pilihan Mira (setiap 10 minit, 0 token)
        except Exception as e:
            log.warning("kit gagal: %s", e)
        try:
            import enhance
            enhance.quick(sheet, cfg, sys.modules[__name__])   # 9 Dis: tunggu CapCut ditutup / kesan fail export Mira (0 token)
        except Exception as e:
            log.warning("enhance gagal: %s", e)
        try:
            import newvid
            newvid.quick(sheet, cfg, sys.modules[__name__])   # 14 Dis: Make New Video: mula storyboard projek borang sahaja, lepas Filter / Enhance siap
        except Exception as e:
            log.warning("newvid gagal: %s", e)
        try:
            import trial
            trial.quick(sheet, sys.modules[__name__])   # Trial Reels IG: versi zoom + hook baru setiap final (thread sendiri, 0 token render)
        except Exception as e:
            log.warning("trial gagal: %s", e)
        try:
            import ytmeta
            ytmeta.quick(sheet, sys.modules[__name__], cfg)   # 5 Dis: YouTube frame + tajuk/description (Sonnet, satu setiap 10 min) + thumbnail
        except Exception as e:
            log.warning("ytmeta gagal: %s", e)
        try:
            import igpost
            igpost.quick(sheet, sys.modules[__name__])  # Trial Reels Auto (30 Nov): post trial ke IG, stats, soalan komen, laporan mingguan
        except Exception as e:
            log.warning("igpost gagal: %s", e)
        try:
            import iggrid
            iggrid.quick(sheet, sys.modules[__name__])
        except Exception as e:
            log.warning("iggrid gagal: %s", e)
        try:
            import claude_login
            claude_login.quick(sheet, sys.modules[__name__])   # semak login Claude setiap 3 jam, push kalau terlog keluar (0 token)
        except Exception as e:
            log.warning("claude_login gagal: %s", e)
        try:
            push_scan(sheet)
        except Exception as e:
            log.warning("scan gagal: %s", e)
        if n:
            fast_until = time.time() + 180
        if not jobs and not n:
            time.sleep(5 if time.time() < fast_until else cfg.get("studio_poll_seconds", 30))


if __name__ == "__main__":
    main()
