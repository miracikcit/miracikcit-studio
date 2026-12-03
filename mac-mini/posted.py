"""Video dah post -> hard disk PERTAMA (2 Dis 2026, Mira). Kod biasa, 0 token.

Final (00. SIAP POST): bila Mira tekan Settled dalam Studio > To Publish, app hantar job `final_posted`.
  Fail disalin ke PERTAMA/MIRA/VIDEO DAH POST/<YYYY-MM>/, saiz disemak, baru fail Mac ke Trash.
  Bila fail hilang dari 00. SIAP POST, worker.finals_sync buang salinan Drive sendiri.
  PERTAMA tak disambung -> fail tunggu dalam senarai `posted_state.json`, dipindah bila disambung.
  posted_archive.json = {nama fail: laluan PERTAMA} supaya trial.py masih jumpa sumber (Trial B2/B3/C).
Trial: lihat trial.sweep_posted (tanda Posted -> fail Mac ke Trash + Drive ke tong sampah).
"""
import json, logging, os, shutil, threading, time

log = logging.getLogger("transcribe")
HOME = os.path.dirname(os.path.abspath(__file__))
STATE = os.path.join(HOME, "posted_state.json")
ARCH = os.path.join(HOME, "posted_archive.json")
DISK = "/Volumes/PERTAMA"
DEST = os.path.join(DISK, "MIRA", "VIDEO DAH POST")
SRC = os.path.expanduser("~/Desktop/WORK 2026/CLAUDE EDITS/00. SIAP POST")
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


def archived():
    return _load(ARCH)


def job_final_posted(inp, sheet, cfg, W):
    names = inp.get("names") or [inp.get("name")]
    added = []
    with _lock:
        st = _load(STATE)
        q = st.setdefault("queue", [])
        for n in names:
            n = os.path.basename(str(n or ""))
            if n and n not in q and os.path.isfile(os.path.join(SRC, n)):
                q.append(n)
                added.append(n)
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
        for n in list(q):
            src = os.path.join(SRC, n)
            if not os.path.isfile(src):
                q.remove(n)
                continue
            d = os.path.join(DEST, time.strftime("%Y-%m"))
            os.makedirs(d, exist_ok=True)
            dst = os.path.join(d, n)
            if os.path.exists(dst) and os.path.getsize(dst) != os.path.getsize(src):
                dst = os.path.join(d, time.strftime("%H%M%S_") + n)
            if not os.path.exists(dst):
                # 3 Dis: PERTAMA exFAT tolak flag macOS (chflags) dari copy2, jadi salin isi sahaja, tarikh kalau boleh
                shutil.copyfile(src, dst + ".part")
                try:
                    shutil.copystat(src, dst + ".part")
                except OSError:
                    pass
                os.replace(dst + ".part", dst)
            if os.path.getsize(dst) != os.path.getsize(src):
                log.warning("Salinan PERTAMA saiz lain, fail asal kekal: %s", n)
                continue
            t = os.path.join(os.path.expanduser("~/.Trash"), n)
            if os.path.exists(t):
                t += time.strftime(" %H.%M.%S")
            shutil.move(src, t)
            arch[n] = dst
            q.remove(n)
            _save(ARCH, arch)
            _save(STATE, st)
            log.info("Video dah post dipindah ke PERTAMA: %s", n)
        _save(STATE, st)
    except Exception:
        log.exception("Pindah video dah post ke PERTAMA gagal")
    finally:
        _lock.release()
