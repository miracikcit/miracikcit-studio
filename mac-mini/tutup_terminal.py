#!/usr/bin/env python3
"""Tutup Terminal sesi edit yang dah final (5 Dis 2026, Mira: "kalau tidak aku memang lupa").

Dijalankan launchd setiap 10 minit (com.miracikcit.tutupterminal). Untuk setiap tetingkap Terminal yang jalan sesi
Claude dari edit-now/:
  - EDIT NOW (tracker editor/ed-f-...): tutup bila status tracker = Siap (semua video ada final).
  - FINAL dari Editor PWA (edsend-<vid>): tutup bila edpwa/<vid> finStatus = siap.
dan log sesi tu tak berubah 15 minit (Claude dah habis cakap). Sesi lain (draf, tangguh) tak disentuh.
Sesi Claude boleh disambung semula dari app Claude (sejarah tak hilang).
"""
import json, os, re, subprocess, sys, time

HOME = os.path.dirname(os.path.abspath(__file__))
IDLE = 15 * 60
LOG = os.path.join(HOME, "tutup_terminal.log")


def sh(*a, **k):
    return subprocess.run(a, capture_output=True, text=True, timeout=60, **k).stdout


def studio_get(path):
    try:
        return json.loads(sh(sys.executable, os.path.join(HOME, "studio.py"), "get", path) or "null") or {}
    except Exception:
        return {}


def windows():
    out = sh("osascript", "-e", 'tell application "Terminal" to get tty of selected tab of every window')
    return [t.strip() for t in out.split(",") if t.strip().startswith("/dev/")]


def done(cmd):
    m = re.search(r"tracker Studio: (editor/ed-f-[a-z0-9]+)", cmd)
    if m:
        return (studio_get(m.group(1)).get("status") or "").lower() == "siap"
    m = re.search(r"rekod Studio: (pov/pov-[a-z0-9-]+)", cmd)   # 7 Dis: klip POV, final dah sampai ke Mira
    if m:
        return studio_get(m.group(1)).get("st") in ("semak", "siap")
    m = re.search(r"edit-now/edsend-([^ ]+?)\.log", cmd)
    if m:
        return (studio_get("edpwa/" + m.group(1)).get("finStatus") or "").lower() == "siap"
    return False


def tutup_selesai():
    """19 Dis 2026 (Mira: "semua project yang dah selesai render, delete terminal"): tetingkap yang proses dalamnya
    dah tamat (Terminal tulis [Process completed], tak sibuk) terus ditutup. Tiada apa jalan di dalamnya, jadi selamat."""
    n = 0
    out = sh("osascript", "-e", 'tell application "Terminal"\nset r to ""\nrepeat with w in windows\ntry\nset t to selected tab of w\n'
             'set c to history of t\nset k to count of c\nif k > 300 then set c to text (k-300) thru k of c\n'
             'if (not busy of t) and (c contains "[Process completed]") then set r to r & (id of w) & ","\nend try\nend repeat\nreturn r\nend tell')
    for wid in [x.strip() for x in out.split(",") if x.strip().isdigit()]:
        subprocess.run(["osascript", "-e", f'tell application "Terminal" to close (first window whose id is {wid}) saving no'], capture_output=True)
        n += 1
    if n:
        with open(LOG, "a") as fh:
            fh.write(time.strftime("%Y-%m-%d %H:%M ") + f"tutup {n} tetingkap Process completed\n")


def main():
    tutup_selesai()
    ws = windows()
    open(os.path.join(HOME, "tutup_terminal.last"), "w").write(time.strftime("%Y-%m-%d %H:%M ") + f"{len(ws)} tetingkap Terminal disemak\n")
    for tty in ws:
        t = tty.replace("/dev/", "")
        ps = sh("ps", "-ww", "-t", t, "-o", "pid=,command=")
        line = next((l for l in ps.splitlines() if "/usr/bin/script -q" in l and "/edit-now/" in l), None)
        if not line:
            continue
        logf = re.search(r"-q (\S+?\.log)", line)
        if not logf:
            continue
        if os.path.exists(logf.group(1)) and time.time() - os.path.getmtime(logf.group(1)) < IDLE:
            continue   # Claude masih bercakap / baru habis
        if not done(line):
            continue
        for l in ps.splitlines():
            pid = l.split()[0]
            if "login -pf" not in l:
                subprocess.run(["kill", "-TERM", pid])
        time.sleep(2)
        subprocess.run(["osascript", "-e", f'tell application "Terminal" to close (every window whose tty of selected tab is "{tty}")'],
                       capture_output=True)
        with open(LOG, "a") as fh:
            fh.write(time.strftime("%Y-%m-%d %H:%M ") + "tutup " + os.path.basename(logf.group(1)) + "\n")


if __name__ == "__main__":
    main()
