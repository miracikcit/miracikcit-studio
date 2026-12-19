"""Penjaga sesi Claude (19 Dis 2026, Mira: "kenapa tak ada notification, kenapa tak boleh sambung sendiri").

Punca asal: sesi One Shoot Ninja Crispi tersangkut ~24 jam pada skrin soalan "Claude in Chrome extension
detected" (perlu tekan Enter) dan tiada siapa tahu. Dua lapis:
  1. worker.py / pov.py / stories.py lancar claude dengan --no-chrome (soalan tu tak keluar lagi).
  2. Modul ni, setiap 2 minit (0 token): semak setiap sesi Terminal `script -q edit-now/<x>.log claude ...`.
     a) Tersangkut di skrin soalan SEBELUM mula kerja (log kecil + ada skrin pilihan, diam > 3 min)
        -> tutup, mula semula SEKALI dengan --no-chrome + notifikasi phone. Kali kedua = notifikasi sahaja.
     b) Tengah kerja tapi berhenti pada soalan / kebenaran (diam > 10 min) -> notifikasi phone sekali
        (konteks sesi tak hilang; Mira jawab dari app Claude).
Rekod dalam sesijaga.json supaya satu sesi tak dimaklum / dimula semula berulang kali.
"""
import json, os, re, signal, subprocess, threading, time

HOME = os.path.dirname(os.path.abspath(__file__))
EDIR = os.path.join(HOME, "edit-now")
STATE = os.path.join(HOME, "sesijaga.json")
EVERY = 120
_last = [0.0]
_lock = threading.Lock()

# skrin yang menunggu tekan kekunci (huruf kecil, selepas buang kod warna terminal)
PROMPT = ("keep browser tools off", "enter to confirm", "esc to cancel", "do you want to proceed",
          "do you trust the files", "press enter to continue", "yes, i accept")
SMALL = 20000          # log bawah saiz ni = sesi belum mula kerja sebenar
ANSI = re.compile(r"\x1b\[[0-9;?<>=]*[ -/]*[@-~]|\x1b\][^\x07]*(\x07|\x1b\\)|\x1b[()][0-9A-Za-z]|\x1b[=>]")


def _tail(path, n=4000):
    try:
        with open(path, "rb") as f:
            f.seek(max(0, os.path.getsize(path) - n))
            t = f.read().decode("utf-8", "ignore")
        return ANSI.sub(" ", t).lower()
    except OSError:
        return ""


def _load():
    try:
        return json.load(open(STATE))
    except Exception:
        return {}


def _save(d):
    try:
        json.dump(d, open(STATE, "w"), ensure_ascii=False, indent=1)
    except OSError:
        pass


def _sessions():
    """[(pid script, [pid anak], fail log)] untuk sesi yang dilancar Studio."""
    out = subprocess.run(["/bin/ps", "-axo", "pid=,ppid=,command="], capture_output=True, text=True, timeout=20).stdout
    rows = []
    for ln in out.splitlines():
        m = re.match(r"\s*(\d+)\s+(\d+)\s+(.*)", ln)
        if m:
            rows.append((int(m.group(1)), int(m.group(2)), m.group(3)))
    res = []
    for pid, _pp, cmd in rows:
        if cmd.startswith("/usr/bin/script -q " + EDIR + "/") and "claude" in cmd:
            logf = cmd[len("/usr/bin/script -q "):].split(" ", 1)[0]
            res.append((pid, [p for p, pp, _c in rows if pp == pid], logf))
    return res


def _title(cmdf):
    try:
        m = re.search(r" -n '([^']*)'", open(cmdf, encoding="utf-8").read())
        return m.group(1) if m else os.path.basename(cmdf)
    except OSError:
        return os.path.basename(cmdf)


def _restart(pid, kids, cmdf):
    for p in kids + [pid]:
        try:
            os.kill(p, signal.SIGTERM)
        except OSError:
            pass
    time.sleep(3)
    try:
        s = open(cmdf, encoding="utf-8").read()
        if "--no-chrome" not in s:
            open(cmdf, "w", encoding="utf-8").write(s.replace(" --remote-control ", " --no-chrome --remote-control ", 1))
    except OSError:
        return False
    r = subprocess.run(["/usr/bin/open", "-a", "Terminal", cmdf], capture_output=True, text=True, timeout=30)
    return r.returncode == 0


def check(sheet, W, now=None):
    now = now or time.time()
    st = _load()
    for pid, kids, logf in _sessions():
        try:
            size, mt = os.path.getsize(logf), os.path.getmtime(logf)
        except OSError:
            continue
        cmdf = logf[:-4] + ".command"
        try:
            run_id = "%s@%d" % (os.path.basename(cmdf), int(os.path.getmtime(cmdf)))
        except OSError:
            continue
        idle = now - mt
        tail = _tail(logf)
        waiting = any(p in tail for p in PROMPT)
        title = _title(cmdf)
        base = os.path.basename(cmdf)
        if waiting and size < SMALL and idle > 180:
            if now - st.get("r:" + base, 0) > 3600 and run_id not in st:
                ok = _restart(pid, kids, cmdf)
                st["r:" + base] = now
                st[run_id] = "mula semula"
                W.log.warning("Sesi tersangkut di skrin soalan, mula semula: %s (%s)", title, "ok" if ok else "gagal")
                W.push_send(sheet, "Claude tersangkut, Mac mini mula semula",
                            "%s: berhenti di skrin soalan sebelum mula kerja. Dah dibuka semula sendiri." % title)
            elif st.get(run_id) != "maklum":
                st[run_id] = "maklum"
                W.log.warning("Sesi tersangkut lagi, perlu Mira: %s", title)
                W.push_send(sheet, "Claude tersangkut, perlu Mira",
                            "%s: masih berhenti di skrin soalan selepas dibuka semula. Buka sesi ni dalam app Claude." % title)
        elif waiting and idle > 600 and st.get(run_id) != "maklum":
            st[run_id] = "maklum"
            W.log.warning("Sesi tunggu jawapan: %s", title)
            W.push_send(sheet, "Claude tunggu jawapan Mira",
                        "%s: berhenti pada soalan / kebenaran. Buka sesi ni dalam app Claude untuk sambung." % title)
    # buang rekod lama (> 14 hari tak relevan: kunci run_id berubah bila .command baru ditulis)
    if len(st) > 300:
        st = dict(list(st.items())[-200:])
    _save(st)


def quick(sheet, W):
    if time.time() - _last[0] < EVERY or not _lock.acquire(blocking=False):
        return
    _last[0] = time.time()

    def go():
        try:
            check(sheet, W)
        except Exception:
            W.log.exception("sesijaga gagal")
        finally:
            _lock.release()
    threading.Thread(target=go, daemon=True).start()
