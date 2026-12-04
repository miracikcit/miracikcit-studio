"""4 Dis 2026: Desktop Mira disimpan ke iCloud (Optimize Mac Storage), jadi sesetengah fail 'dataless' (isi hanya di iCloud).
Proses launchd (worker) dapat EDEADLK (errno 11) bila baca fail macam tu. ensure_local() minta iCloud muat turun dulu
(`brctl download`) dan tunggu sampai isi ada dalam Mac. Dipakai oleh rawfoot.py, posted.py dan brlib.py sebelum salin ke PERTAMA."""
import os, stat, subprocess, time

DATALESS = 0x40000000   # SF_DATALESS


def is_dataless(p):
    try:
        return bool(os.stat(p).st_flags & DATALESS)
    except (OSError, AttributeError):
        return False


def ensure_local(p, timeout=900):
    """True bila isi fail ada dalam Mac. Tiada sambungan iCloud / tamat masa = False (pemanggil langkau fail ni dulu)."""
    if not is_dataless(p):
        return True
    try:
        subprocess.run(["/usr/bin/brctl", "download", p], capture_output=True, timeout=60)
    except Exception:
        pass
    end = time.time() + timeout
    while time.time() < end:
        if not is_dataless(p):
            return True
        time.sleep(3)
    return False
