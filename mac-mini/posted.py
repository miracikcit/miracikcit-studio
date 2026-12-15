"""Video dah post -> hard disk PERTAMA (2 Dis 2026, Mira; diubah 4 Dis 2026). Kod biasa, 0 token.

Final (00. SIAP POST): bila Mira tekan Settled dalam Studio > To Publish, app hantar job `final_posted` = masuk giliran sahaja.
  13 Dis 2026 (Mira): MALAM TU (kemas_malam.py 23:30 -> malam()) Studio disemak semula: masih Settled = salinan Drive dibuang
  dan fail Mac disalin ke PERTAMA; dah di-Undo = keluar dari giliran, semua kekal. Fail Mac disalin ke PERTAMA/WORK 2026/CLAUDE EDITS/<folder utama>/<projek>/FINAL/ (raw projek
  duduk dalam folder yang sama; tak dikenal = CLAUDE EDITS/00. SIAP POST/<produk>), isi disemak, baru fail Mac ke Trash.
  Projek fail final: finals_src.json {nama: "<folder utama>/<projek>"} (final_pwa.py tulis masa render), kalau tiada
  diteka dari nama fail lawan folder projek (proj_guess).
  PERTAMA tak disambung -> fail tunggu dalam `posted_state.json`, dipindah bila disambung.
  posted_archive.json = {nama fail: laluan PERTAMA} supaya trial.py masih jumpa sumber (Trial B2/B3/C).
Trial: lihat trial.sweep_posted (tanda Posted -> fail Mac ke Trash + Drive ke tong sampah).
"""
import difflib, filecmp, json, logging, os, re, shutil, threading, time
import icloud_local

log = logging.getLogger("transcribe")
HOME = os.path.dirname(os.path.abspath(__file__))
STATE = os.path.join(HOME, "posted_state.json")
ARCH = os.path.join(HOME, "posted_archive.json")
DISK = "/Volumes/PERTAMA"
DEST = os.path.join(DISK, "WORK 2026", "CLAUDE EDITS")   # 4 Dis: final dalam <utama>/<projek>/FINAL
ROOT = os.path.expanduser("~/Desktop/WORK 2026/CLAUDE EDITS")
SRC = os.path.join(ROOT, "00. SIAP POST")
SRCMAP = os.path.join(HOME, "finals_src.json")
WAIT_DAYS = 0       # 10 Dis 2026 (Mira): dah post = pindah PERTAMA malam tu juga (dulu 7 hari)
OTHER = "00. SIAP POST"     # projek tak dikenal: CLAUDE EDITS/00. SIAP POST/<produk>
HELPER = re.compile(r"^(videos|build|editor|page|render|renders|draft|tmp|br|cut)$|-(edit|build|draft)$", re.I)
MAINS = re.compile(r"^0[1-6]\. ")   # 6 Dis 2026: + 05. CREATIVE, 06. AI
_lock = threading.Lock()
_run = threading.Lock()


def _load(p):
    try:
        with open(p) as fh:
            return json.load(fh)
    except Exception:
        return {}


def _save(p, d):
    with open(p + ".tmp", "w") as fh:
        json.dump(d, fh)
    os.replace(p + ".tmp", p)


def _norm(t):
    return re.sub(r"[^a-z0-9]", "", str(t or "").lower())


def projects():
    """Semua "<folder utama>/<projek>" dalam CLAUDE EDITS 01-06 (bukan folder kerja Claude)."""
    out = []
    for m in sorted(os.listdir(ROOT)) if os.path.isdir(ROOT) else []:
        if not MAINS.match(m) or not os.path.isdir(os.path.join(ROOT, m)):
            continue
        for p in sorted(os.listdir(os.path.join(ROOT, m))):
            if not p.startswith(".") and not HELPER.search(p) and os.path.isdir(os.path.join(ROOT, m, p)):
                out.append(m + "/" + p)
    return out


def proj_guess(name, keys=None):
    """Teka projek dari nama fail final (cth PeriukLabuAI_2.mp4 -> 06. AI/AI Periuk Labu). Tiada padanan = None."""
    stem = re.sub(r"\.[a-z0-9]+$", "", os.path.basename(str(name)), flags=re.I)
    head = _norm(re.split(r"_", stem)[0])
    if len(head) < 3:
        return None
    best, score = None, 0.0
    for k in keys if keys is not None else projects():
        nm = k.split("/", 1)[1]
        words = [_norm(w) for w in re.split(r"[\s_\-]+", nm) if len(_norm(w)) >= 3]
        full = _norm(nm)
        if words and all(w in head for w in words):
            sc = 3.0
        elif words and (head == words[0] or (len(words[0]) >= 5 and head.startswith(words[0]))):
            sc = 2.5
        elif len(full) >= 4 and (full in head or head in full):
            sc = 2.2
        else:
            sc = max(difflib.SequenceMatcher(None, head, full).ratio(), difflib.SequenceMatcher(None, head[:len(full)], full).ratio())
            if sc < .86:      # Magibox~Magicbox .875 lulus; Air Fryer~HairDryer .82 ditolak
                continue
        if sc > score:
            best, score = k, sc
    return best


def proj_of_project(proj):
    """Kunci projek dari laluan project.json: ikut medan `src` (footage), kalau tak ikut folder project.json."""
    root = os.path.realpath(ROOT)
    cands = []
    try:
        with open(proj) as fh:
            src = (json.load(fh) or {}).get("src")
        if src:
            cands.append(os.path.realpath(os.path.join(os.path.dirname(proj), src)))
    except Exception:
        pass
    cands.append(os.path.realpath(os.path.dirname(proj)))
    for c in cands:
        rel = os.path.relpath(c, root)
        bits = rel.split(os.sep)
        if rel.startswith("..") or len(bits) < 2 or not MAINS.match(bits[0]) or HELPER.search(bits[1]):
            continue
        return bits[0] + "/" + bits[1]
    return None


def remember_src(names, key):
    """final_pwa.py: ingat projek setiap final yang baru dirender."""
    if not key:
        return
    with _lock:
        m = _load(SRCMAP)
        for n in names:
            m[os.path.basename(str(n))] = key
        _save(SRCMAP, m)


def proj_of(name):
    return _load(SRCMAP).get(name) or proj_guess(name)


def dest_dir(name):
    """Projek dikenal = CLAUDE EDITS/<utama>/<projek>/FINAL; tak dikenal = CLAUDE EDITS/00. SIAP POST/<perkataan pertama> (cth Oraimo)."""
    key = proj_of(name)
    if key:
        return os.path.join(DEST, *key.split("/"), "FINAL")
    stem = re.sub(r"\.[A-Za-z0-9]+$", "", os.path.basename(str(name)))
    head = re.sub(r"[\s\-]*(\d+x\d+|\d+)$", "", stem.split("_")[0]).strip(" -.") or "Lain"
    return os.path.join(DEST, OTHER, head)


def archived():
    return _load(ARCH)


class _kunci:
    """posted_state.json ditulis worker DAN kemas_malam.py (proses lain): kunci thread + kunci fail."""
    def __enter__(self):
        import fcntl
        _lock.acquire()
        self.f = open(STATE + ".lock", "w")
        fcntl.flock(self.f, fcntl.LOCK_EX)

    def __exit__(self, *a):
        self.f.close()
        _lock.release()


def job_final_posted(inp, sheet, cfg, W):
    """Settled = masuk giliran sahaja. 13 Dis 2026: salinan Drive dan fail Mac disentuh WAKTU MALAM (malam()), selepas semak
    video tu masih Settled. Undo sebelum malam = tiada apa yang hilang. keys = {nama fail: id readymeta} dari Studio."""
    names = [os.path.basename(str(n or "")) for n in (inp.get("names") or [inp.get("name")])]
    keys = inp.get("keys") or {}
    if inp.get("key") and len(names) == 1:
        keys = {names[0]: inp["key"]}
    added = []
    with _kunci():
        st = _load(STATE)
        q = st.setdefault("queue", [])
        at = st.setdefault("at", {})
        km = st.setdefault("keys", {})
        for n in names:
            if n and n not in q and os.path.isfile(os.path.join(SRC, n)):
                q.append(n)
                added.append(n)
            if n and n in q:
                at.setdefault(n, int(time.time()))
                if keys.get(n):
                    km[n] = str(keys[n])
        _save(STATE, st)
    return {"queued": added, "disk": os.path.ismount(DISK)}


def _keluar(st, n):
    if n in (st.get("queue") or []):
        st["queue"].remove(n)
    (st.get("at") or {}).pop(n, None)
    (st.get("keys") or {}).pop(n, None)


def job_final_undo(inp, sheet, cfg, W):
    """Undo Settled: keluar dari giliran. Salinan Drive dah dibuang malam sebelumnya tapi fail Mac masih ada = upload semula."""
    n = os.path.basename(str(inp.get("name") or ""))
    with _kunci():
        st = _load(STATE)
        was = n in (st.get("queue") or [])
        _keluar(st, n)
        _save(STATE, st)
    back = []
    if n and os.path.isfile(os.path.join(SRC, n)):
        W.finals_edit(lambda d: back.append(d.pop(n)) if d.get(n) and not d[n].get("id") else None)
    return {"undo": was, "upload": bool(back)}


def semak(sheet):
    """Tanya Studio semula untuk setiap fail dalam giliran. Dah di-Undo = keluar. Pulang nama yang SAH masih Settled.
    Studio tak dapat dibaca = tak sah (tunggu malam lain), jadi tiada apa dibuang tanpa semakan."""
    with _kunci():
        st = _load(STATE)
        q, km = list(st.get("queue") or []), dict(st.get("keys") or {})
    ok, undo = [], []
    for n in q:
        if not km.get(n):
            ok.append(n)            # giliran lama (sebelum 13 Dis) tiada kunci: ikut Settled asal
            continue
        try:
            d = sheet.call("dget", path="readymeta/" + km[n]).get("doc") or {}
        except Exception as e:
            log.warning("Settled tak dapat disemak, tunggu: %s (%s)", n, str(e)[:80])
            continue
        (undo if d.get("settled") is False else ok).append(n)
    if undo:
        with _kunci():
            st = _load(STATE)
            for n in undo:
                _keluar(st, n)
            _save(STATE, st)
        log.info("Settled di-Undo, fail kekal: %s", ", ".join(undo))
    return ok


def malam(sheet, W):
    """kemas_malam.py 23:30: semak, buang salinan Drive yang masih Settled, kemudian ke PERTAMA bila disambung."""
    ok = semak(sheet)
    n = drop_drive(W, sheet, ok)
    run(sheet, ok)
    return n


def drop_drive(W, sheet, names):
    """Dah post: salinan Drive dibuang, walaupun PERTAMA belum disambung.
    Rekod finals.json kekal (id kosong) supaya finals_sync tak upload semula."""
    n = 0
    for fn in names:
        rec = W.load_finals().get(fn) or {}
        fid = rec.get("id")
        if rec.get("sv"):   # 15 Dis: salinan kecil Shopee ikut dibuang
            W._sv_drop(sheet, rec.get("sv"), fn)
            W.finals_edit(lambda d: (d.get(fn) or {}).pop("sv", None))
        if not fid:
            continue
        try:
            sheet.call("dtrash", id=fid)
        except Exception:
            log.warning("Drive tak dapat buang %s", fn)
            continue

        def mark(d):
            if (d.get(fn) or {}).get("id") == fid:
                d[fn].update(id="", posted=True)
        W.finals_edit(mark)
        n += 1
    if n:
        log.info("Video dah post dibuang dari Drive: %d", n)
    return n


def _siap(n, dst=None):
    """Satu fail habis: buang dari giliran (baca semula, jangan tulis salinan lama giliran)."""
    with _kunci():
        if dst:
            arch = _load(ARCH)
            arch[n] = dst
            _save(ARCH, arch)
        st = _load(STATE)
        _keluar(st, n)
        _save(STATE, st)


def run(sheet=None, ok=None):
    """Pindah yang menunggu bila PERTAMA ada (malam sahaja). Hanya yang SAH masih Settled (semak)."""
    if not os.path.ismount(DISK) or not (_load(STATE).get("queue")) or not _run.acquire(blocking=False):
        return
    try:
        if ok is None:
            if sheet is None:
                return
            ok = semak(sheet)
        at = _load(STATE).get("at") or {}
        now = time.time()
        for n in ok:
            src = os.path.join(SRC, n)
            if not os.path.isfile(src):
                _siap(n)
                continue
            if now - at.get(n, 0) < WAIT_DAYS * 86400:
                continue
            d = dest_dir(n)
            os.makedirs(d, exist_ok=True)
            dst = os.path.join(d, n)
            if os.path.exists(dst) and (os.path.getsize(dst) != os.path.getsize(src) or not filecmp.cmp(src, dst, shallow=False)):
                dst = os.path.join(d, time.strftime("%H%M%S_") + n)
            if not os.path.exists(dst):
                # 3 Dis: PERTAMA exFAT tolak flag macOS (chflags) dari copy2, jadi salin isi sahaja, tarikh kalau boleh
                if not icloud_local.ensure_local(src):
                    log.warning("Final masih dalam iCloud, cuba lagi nanti: %s", n)
                    continue
                shutil.copyfile(src, dst + ".part")
                try:
                    shutil.copystat(src, dst + ".part")
                except OSError:
                    pass
                os.replace(dst + ".part", dst)
            if os.path.getsize(dst) != os.path.getsize(src) or not filecmp.cmp(src, dst, shallow=False):
                log.warning("Salinan PERTAMA tak sama isi, fail asal kekal: %s", n)
                continue
            t = os.path.join(os.path.expanduser("~/.Trash"), n)
            if os.path.exists(t):
                t += time.strftime(" %H.%M.%S")
            shutil.move(src, t)
            _siap(n, dst)
            log.info("Video dah post dipindah ke PERTAMA: %s", n)
    except Exception:
        log.exception("Pindah video dah post ke PERTAMA gagal")
    finally:
        _run.release()
