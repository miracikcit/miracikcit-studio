"""Video dah post -> hard disk PERTAMA (2 Dis 2026, Mira; diubah 4 Dis 2026). Kod biasa, 0 token.

Final (00. SIAP POST): bila Mira tekan Settled dalam Studio > To Publish, app hantar job `final_posted`.
  Salinan Drive dibuang TERUS (drop_drive). Fail Mac tunggu WAIT_DAYS (7) hari dari Settled (Mira 4 Dis: "dah publish
  lebih seminggu"), kemudian disalin ke PERTAMA/WORK 2026/CLAUDE EDITS/<folder utama>/<projek>/FINAL/ (raw projek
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
WAIT_DAYS = 7
OTHER = "00. SIAP POST"     # projek tak dikenal: CLAUDE EDITS/00. SIAP POST/<produk>
HELPER = re.compile(r"^(videos|build|editor|page|render|renders|draft|tmp|br|cut)$|-(edit|build|draft)$", re.I)
MAINS = re.compile(r"^0[1-6]\. ")   # 6 Dis 2026: + 05. CREATIVE, 06. AI
_lock = threading.Lock()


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


def job_final_posted(inp, sheet, cfg, W):
    names = inp.get("names") or [inp.get("name")]
    added = []
    with _lock:
        st = _load(STATE)
        q = st.setdefault("queue", [])
        at = st.setdefault("at", {})
        for n in names:
            n = os.path.basename(str(n or ""))
            if n and n not in q and os.path.isfile(os.path.join(SRC, n)):
                q.append(n)
                added.append(n)
            if n and n in q and n not in at:
                at[n] = int(time.time())
        _save(STATE, st)
    drop_drive(W, sheet, [os.path.basename(str(n or "")) for n in names])
    threading.Thread(target=run, daemon=True).start()
    return {"queued": added, "disk": os.path.ismount(DISK)}


def drop_drive(W, sheet, names):
    """Settled = dah post: salinan Drive dibuang terus, walaupun PERTAMA belum disambung.
    Rekod finals.json kekal (id kosong) supaya finals_sync tak upload semula."""
    fin = W.load_finals()
    n = 0
    for fn in names:
        rec = fin.get(fn)
        if rec and rec.get("id"):
            try:
                sheet.call("dtrash", id=rec["id"])
            except Exception:
                log.warning("Drive tak dapat buang %s", fn)
                continue
            rec["id"] = ""
            rec["posted"] = True
            n += 1
    if n:
        W.save_finals(fin)
        log.info("Video dah post dibuang dari Drive: %d", n)
    return n


def run():
    """Pindah semua yang menunggu bila PERTAMA ada. Dipanggil dari job dan dari gelung worker."""
    if not os.path.ismount(DISK) or not _lock.acquire(blocking=False):
        return
    try:
        st = _load(STATE)
        q = st.get("queue") or []
        if not q:
            return
        arch = _load(ARCH)
        at = st.setdefault("at", {})
        now = time.time()
        for n in list(q):
            src = os.path.join(SRC, n)
            if not os.path.isfile(src):
                q.remove(n)
                at.pop(n, None)
                continue
            if now - at.setdefault(n, int(now)) < WAIT_DAYS * 86400:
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
            arch[n] = dst
            q.remove(n)
            at.pop(n, None)
            _save(ARCH, arch)
            _save(STATE, st)
            log.info("Video dah post dipindah ke PERTAMA: %s", n)
        _save(STATE, st)
    except Exception:
        log.exception("Pindah video dah post ke PERTAMA gagal")
    finally:
        _lock.release()
