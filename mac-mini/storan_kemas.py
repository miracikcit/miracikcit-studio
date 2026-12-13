#!/usr/bin/env python3
"""Storan Kemas (Fasa 1, 6 Dis 2026, Mira lulus "ikut semua cadangan").

Kemas storan Mac mini tanpa token. launchd (com.miracikcit.storankemas) panggil
setiap malam 1:30, 2:30, 3:30 pagi; skrip LANGKAU kalau larian sebenar lepas < 44 jam
(jadi kemas jalan setiap 2 malam).

Hanya benda yang boleh dibuat semula dipindah ke Trash:
cache app, gambar ujian $TMPDIR/uji-*, fail sementara alat Claude / worker,
log ~/.codex/sessions lebih 14 hari, backup skrip lama (.bak) dalam worker.
TIADA footage / video / raw / projek / fail Mira. Calon yang ada fail video /
audio di dalamnya DILANGKAU (dilapor sahaja).

Semua dipindah ke ~/.Trash/storan-kemas-<tarikh>/ (boleh pulih dari Trash).
Pilihan A (Mira lulus): folder storan-kemas-* yang skrip ni SENDIRI buat dipadam
KEKAL selepas 7 hari. Benda lain dalam Trash tak disentuh (skrip tak boleh pun
baca isi ~/.Trash; ia ingat nama foldernya sendiri dalam storan_state.json).

Guna:
  storan_kemas.py --senarai      tunjuk apa akan dibuang (tiada apa diubah)
  storan_kemas.py --jalan        jalan betul (ikut pintu 44 jam)
  storan_kemas.py --jalan --paksa  jalan walaupun < 44 jam
Ujian: --home <folder> --tmpdir <folder> --state <fail> --chrome-tutup
Laporan: storan_report.json.

Fasa 2 (6 Dis 2026): doc Studio sync/storan + widget Storan (app Widget Mira):
  --ringkas [--trash] [--push]   JSON untuk widget (--trash = saiz Trash melalui Finder)
  --putus <id> ok|x              keputusan Mira untuk benda besar (BESAR); ok trash = terus, ok pertama = malam
  --kosong-trash                 kosongkan Trash (KEKAL) HANYA bila Mira tekan butang
  --semak-pertama                semak kesihatan PERTAMA sekarang (biasa: 4:15 pagi, sebulan sekali)
launchd jalan 1:30, 2:30, 3:30 (9 Dis 2026; kemas ikut pintu 44 jam + keputusan menunggu setiap malam) dan 4:15 (semak PERTAMA).
Kerja Studio `storan` (worker.py -> job()): op refresh | putus | trash_empty.
"""
import argparse
import fcntl
import json
import os
import shutil
import subprocess
import sys
import time

HERE = os.path.dirname(os.path.abspath(__file__))
DAY = 86400
GATE_H = 20             # 10 Dis 2026 (Mira): cache dibuang SETIAP malam (dulu 44 jam = 2 malam)
PURGE_DAYS = 7          # pilihan A: padam kekal folder storan-kemas-* selepas 7 hari
IN_USE_H = 12           # apa-apa yang diubah dalam 12 jam = mungkin sedang guna, langkau
MEDIA_EXT = {".mp4", ".mov", ".m4v", ".mkv", ".avi", ".mts", ".m2ts", ".ts", ".webm", ".mxf", ".r3d", ".insv",
             ".insp", ".lrv", ".lrf", ".3gp", ".mpg", ".mpeg", ".wmv", ".flv", ".vob", ".hevc", ".h264", ".prproj",
             ".wav", ".m4a", ".mp3", ".aac", ".aif", ".aiff", ".flac", ".caf", ".ogg", ".opus",
             ".heic", ".heif", ".dng", ".raw", ".cr2", ".cr3", ".arw", ".nef", ".braw", ".drp", ".fcpxml"}

# Folder yang TAK BOLEH disentuh langsung, walau apa pun (relatif HOME).
PROTECT = ["Desktop", "Documents", "Movies", "Pictures", "Music", "Downloads",
           "Library/Application Support", "Library/Mobile Documents",
           "Library/CloudStorage", ".claude/projects", ".claude/assets",
           ".codex/generated_images", "MiracikcitTranscribe/ed_tests",
           "MiracikcitTranscribe/musetalk", ".cache/huggingface"]


def running(name):
    try:
        return subprocess.run(["/usr/bin/pgrep", "-x", name], capture_output=True).returncode == 0
    except Exception:
        return True     # tak pasti = anggap sedang jalan (selamat)


def mesej_akhir(f):
    """Masa mesej terakhir dalam log chat. 9 Dis 2026: tarikh fail sahaja menipu (app Claude tulis semula chat lama
    tanpa mesej baru), jadi kemas 8 dan 9 Dis tertangguh walaupun tiada chat bekerja."""
    import calendar, re
    with open(f, "rb") as h:
        h.seek(0, 2)
        h.seek(max(0, h.tell() - 400000))
        ts = re.findall(rb'"timestamp":"(\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d)', h.read())
    if not ts:
        return os.path.getmtime(f)      # tak pasti = anggap bekerja (selamat)
    return calendar.timegm(time.strptime(max(ts).decode(), "%Y-%m-%dT%H:%M:%S"))


def sibuk(H):
    """Mira 6 Dis 2026: sebelum kemas / padam, pastikan tiada kerja berjalan dan app yang failnya dikemas dah tutup.
    Pulang senarai sebab (kosong = boleh kemas). Ada sebab = cuba lagi 1:30 / 2:30 / 3:30 pagi (9 Dis 2026), kemudian malam esok."""
    L = []
    for pat, nama in (("render_draft.py", "render draf"), ("final_pwa", "render final"), ("hyperframes", "render HyperFrames"),
                      ("lipsync.py", "MuseTalk"), ("flowbot.py", "Flow"), ("aisb.py", "storyboard AI"), ("codex exec", "Codex"),
                      ("uji-studio.mjs|uji-editor.mjs|uji-home.mjs|uji-journal.mjs", "ujian app"), ("rawfoot.py|posted.py", "pindah ke PERTAMA")):
        try:
            if subprocess.run(["/usr/bin/pgrep", "-f", pat], capture_output=True).returncode == 0:
                L.append(nama)
        except Exception:
            L.append(nama)
    for exe, nama in (("ffmpeg", "ffmpeg (video sedang diproses)"), ("npm", "npm"), ("pip", "pip"), ("brew", "Homebrew"), ("swiftc", "bina app")):
        if running(exe):
            L.append(nama)
    try:        # worker.py tak tulis log bila melahu: log berubah dalam 5 minit lepas = ada kerja Studio (final, caption, Sheet) sedang jalan
        if time.time() - os.path.getmtime(os.path.join(H, "MiracikcitTranscribe/logs/worker.log")) < 300:
            L.append("worker Mac mini sedang bekerja")
    except OSError:
        pass
    try:        # sesi Claude Code yang sedang bekerja (log sesi berubah dalam 10 minit lepas)
        import glob
        now = time.time()
        if any(now - os.path.getmtime(f) < 1200 and now - mesej_akhir(f) < 1200
               for f in glob.glob(os.path.join(H, ".claude/projects/*/*.jsonl"))):
            L.append("sesi Claude sedang bekerja")
    except Exception:
        pass
    return L


def targets(H, T, chrome_closed, CT="/private/tmp/claude-%d" % os.getuid()):
    """(kumpulan, laluan induk, cara, umur hari, nota). cara:
    anak = setiap anak dalam folder induk yang lebih tua dari umur
    anak:<awalan,...> = anak yang namanya bermula dengan awalan sahaja
    fail:<akhiran,...> = fail (bukan folder) dengan akhiran, cari dalam pokok
    """
    L = []
    # 1. Fail sementara alat Claude / worker / ujian dalam $TMPDIR
    L.append(("Ujian & sementara", T, "anak:uji-,aibank-,ytf-,aisb-,aied-,iggrid-,tmp,.tmp,node-compile-cache", 2,
              "gambar ujian uji-*, folder sementara worker"))
    L.append(("Cache HyperFrames", os.path.join(T, "hyperframes-extract-cache-%d" % os.getuid()), "anak", 2,
              "gambar ekstrak render HyperFrames"))
    L.append(("Ujian & sementara", CT, "anak", 7,
              "fail sementara sesi Claude Code"))
    L.append(("Cache app", os.path.join(H, "Library/Caches/Google/Chrome-headless"), "anak:scoped_dir", 2,
              "Chrome ujian (headless)"))
    # 2. Cache app yang boleh dimuat turun / dibina semula
    L.append(("Cache app", os.path.join(H, "Library/Caches/pip"), "anak", 3, "cache pip"))
    L.append(("Cache app", os.path.join(H, "Library/Caches/Homebrew/downloads"), "anak", 7, "muat turun Homebrew"))
    L.append(("Cache app", os.path.join(H, "Library/Caches/Homebrew"), "anak:portable-ruby,Cask", 7, "muat turun Homebrew"))
    L.append(("Cache app", os.path.join(H, ".npm/_cacache"), "anak", 3, "cache npm"))
    # 10 Dis 2026 (Mira: "segala cache yang tak diperlukan perlu dibuang setiap malam"): cache Chrome / WhatsApp bila app
    # tu tertutup (Isnin 5:55 tutup_app.sh pun buang), sisa update Claude, runtime Codex. Umur 0 = semua isi.
    if chrome_closed:
        for prof in ("Default", "Profile 1", "Profile 2", "Profile 3"):
            for c in ("Cache", "Code Cache"):
                L.append(("Cache app", os.path.join(H, "Library/Caches/Google/Chrome", prof, c), "anak", 0, "cache Chrome"))
    if not running("WhatsApp"):
        L.append(("Cache app", os.path.join(H, "Library/Caches/net.whatsapp.WhatsApp"), "anak", 0, "cache WhatsApp"))
    L.append(("Cache app", os.path.join(H, "Library/Caches/com.anthropic.claudefordesktop.ShipIt"), "anak:update.", 1, "sisa update app Claude"))
    if not running("Codex") and not running("codex"):
        L.append(("Cache app", os.path.join(H, ".cache/codex-runtimes"), "anak", 3, "runtime Codex (muat turun semula bila perlu)"))
    if not running("Codex") and not running("codex"):
        L.append(("Cache app", os.path.join(H, "Library/Caches/Codex"), "anak", 3, "cache app Codex"))
    # 3. Log Codex lama
    L.append(("Log Codex", os.path.join(H, ".codex/sessions"), "fail:.jsonl", 14, "log sesi Codex > 14 hari"))
    # 4. Backup skrip lama dalam worker (backup patut dibuang lepas uji)
    L.append(("Backup lama", os.path.join(H, "MiracikcitTranscribe/backup"), "fail:.bak,.bak-*,.py.bak*", 14,
              "backup skrip worker > 14 hari"))
    return L


def _ls(d):
    try:
        return sorted(os.listdir(d))
    except OSError:
        return []


def scan(p, limit=400000):
    """(saiz bait, mtime terbaru, ada media?) tanpa ikut symlink."""
    try:
        st = os.lstat(p)
    except OSError:
        return 0, 0, False
    if not os.path.isdir(p) or os.path.islink(p):
        return st.st_size, st.st_mtime, os.path.splitext(p)[1].lower() in MEDIA_EXT
    size, newest, media, n = 0, st.st_mtime, False, 0
    for root, dirs, files in os.walk(p):
        for nm in dirs + files:
            fp = os.path.join(root, nm)
            try:
                s = os.lstat(fp)
            except OSError:
                continue
            n += 1
            newest = max(newest, s.st_mtime)
            if nm in files:
                size += s.st_size
                if os.path.splitext(nm)[1].lower() in MEDIA_EXT:
                    media = True
            if n > limit:
                return size, time.time(), media     # terlalu besar untuk diimbas = anggap baru
    return size, newest, media


def protected(H, p):
    rp = os.path.realpath(p)
    for x in PROTECT:
        b = os.path.realpath(os.path.join(H, x))
        if rp == b or rp.startswith(b + os.sep):
            return True
    if rp.startswith("/Volumes/"):
        return True
    return False


def _match_suffix(name, pats):
    for s in pats:
        if s.endswith("*"):
            if s[:-1] in name:
                return True
        elif name.endswith(s):
            return True
    return False


def candidates(H, T, chrome_closed, now, CT):
    out, skipped = [], []
    for grp, base, mode, age, note in targets(H, T, chrome_closed, CT):
        if not os.path.isdir(base):
            continue
        items = []
        if mode == "anak" or mode.startswith("anak:"):
            pre = mode.split(":", 1)[1].split(",") if ":" in mode else None
            for nm in _ls(base):
                if pre and not (nm in pre or any(nm.startswith(x) for x in pre)):
                    continue
                items.append(os.path.join(base, nm))
        elif mode.startswith("fail:"):
            pats = mode.split(":", 1)[1].split(",")
            for root, dirs, files in os.walk(base):
                for nm in files:
                    if _match_suffix(nm, pats):
                        items.append(os.path.join(root, nm))
        for p in items:
            if protected(H, p):
                skipped.append({"path": p, "sebab": "folder dilindungi"})
                continue
            size, newest, media = scan(p)
            age_d = (now - newest) / DAY
            if media:
                skipped.append({"path": p, "bytes": size, "sebab": "ada fail video / audio"})
                continue
            if now - newest < IN_USE_H * 3600:
                if size > 50 << 20:
                    skipped.append({"path": p, "bytes": size, "sebab": "diguna dalam 12 jam"})
                continue
            if age_d < age:
                continue
            out.append({"kumpulan": grp, "path": p, "bytes": size, "umur_hari": round(age_d, 1), "nota": note})
    return out, skipped


def user_tmp():
    """Folder sementara pengguna (/var/folders/.../T); launchd tak semestinya beri $TMPDIR."""
    try:
        r = subprocess.run(["/usr/bin/getconf", "DARWIN_USER_TEMP_DIR"], capture_output=True, text=True, timeout=10)
        if r.returncode == 0 and r.stdout.strip().startswith("/var/folders/"):
            return r.stdout.strip()
    except Exception:
        pass
    t = os.environ.get("TMPDIR", "")
    return t if t.startswith("/var/folders/") else "/nonexistent-tmpdir"


def free_bytes(H):
    try:
        return shutil.disk_usage(H).free
    except OSError:
        return 0


def load(path, dflt):
    try:
        with open(path) as f:
            return json.load(f)
    except Exception:
        return dflt


def save(path, obj):
    tmp = path + ".tmp"
    with open(tmp, "w") as f:
        json.dump(obj, f, ensure_ascii=False, indent=1)
    os.replace(tmp, path)


def trash_name(H, T, p):
    """Nama dalam folder Trash: laluan dipendekkan supaya mudah dikenal & tak bertembung."""
    rp = p
    for pre, tag in ((T.rstrip("/"), "TMP"), ("/private/tmp", "tmp"), (H, "~")):
        if rp.startswith(pre + "/"):
            rp = tag + rp[len(pre):]
            break
    return rp.replace("/", "__").lstrip(".") or "item"


def purge_old(state, trash, now, dry, log):
    """Pilihan A: padam KEKAL folder storan-kemas-* milik skrip ni selepas 7 hari."""
    done = []
    keep = {}
    for name, ts in (state.get("trash_dirs") or {}).items():
        d = os.path.join(trash, name)
        if not name.startswith("storan-kemas-") or "/" in name:
            continue
        if not os.path.isdir(d):
            continue                    # Mira dah kosongkan Trash sendiri
        if now - ts < PURGE_DAYS * DAY:
            keep[name] = ts
            continue
        own = (state.get("trash_own") or {}).get(name)
        if own is None:                 # 13 Dis: tiada rekod isi = tak tahu mana milik skrip, mana yang Mira letak. Jangan padam; kekal dalam Trash
            log("folder lama tanpa rekod isi, tak dipadam: " + name)
            continue
        items = [os.path.join(d, n) for n in own if n and "/" not in n and n not in (".", "..")]
        size = sum(scan(x)[0] for x in items if os.path.lexists(x))
        if dry:
            keep[name] = ts
            done.append({"folder": name, "bytes": size, "akan": True})
            continue
        try:
            for x in items:
                if os.path.isdir(x) and not os.path.islink(x):
                    shutil.rmtree(x)
                elif os.path.lexists(x):
                    os.remove(x)
            try:
                os.rmdir(d)             # hanya kalau kosong: apa-apa yang Mira letak sendiri kekal
            except OSError:
                pass
            done.append({"folder": name, "bytes": size})
            log("padam kekal %s (%.1f GB)" % (name, size / 1e9))
            (state.get("trash_own") or {}).pop(name, None)
        except Exception as e:
            keep[name] = ts
            log("gagal padam %s: %s" % (name, e))
    state["trash_dirs"] = keep
    return done


# ------------------------------------------------------------------ Fasa 2 (6 Dis 2026)
# Laporan untuk widget Storan + kad Studio (doc sync/storan), senarai "perlu keputusan"
# (Mira tekan ✓ / ✕), Kosongkan Trash (HANYA bila Mira tekan), semakan PERTAMA sebulan sekali.

GB = 1 << 30
LOW = 25 * GB                       # merah bila kosong < 25 GB
DISK = os.environ.get("STORAN_DISK", "/Volumes/PERTAMA")   # STORAN_DISK hanya untuk ujian (imej exFAT)
TRASH_CACHE = os.path.join(HERE, "storan_trash.json")   # saiz Trash dari widget (Finder), dibaca Studio

# Benda besar yang perlu keputusan Mira. act: trash = ke Trash; pertama = salin ke PERTAMA (malam), sah, baru asal ke Trash.
BESAR = [
    # musetalk + huggingface (musenight.py) dan GENTING YOUTUBE KLIP: Mira guna (6 Dis 2026), JANGAN tawar buang / pindah.
    {"id": "chrome-cache", "t": "Cache Chrome", "paths": ["Library/Caches/Google/Chrome/*/Cache", "Library/Caches/Google/Chrome/*/Code Cache"],
     "act": "trash", "chrome": 1, "nota": "Chrome muat semula sendiri. Dibuang bila Chrome tertutup."},
    {"id": "codex-gambar", "t": "Gambar Codex", "paths": [".codex/generated_images"],
     "act": "pertama", "dest": "WORK 2026/CODEX GAMBAR", "nota": "Gambar yang ChatGPT / Codex buat. ✓ = simpan dalam PERTAMA malam nanti."},
    {"id": "codex-runtime", "t": "Runtime Codex", "paths": [".cache/codex-runtimes"],
     "act": "trash", "nota": "Codex muat turun semula bila perlu."},
]
BESAR_MIN = 300 << 20               # tunjuk hanya kalau >= 300 MB


def _expand(H, rel):
    import glob
    return sorted(glob.glob(os.path.join(H, rel)))


def besar_paths(H, b):
    out = []
    for rel in b["paths"]:
        out += [p for p in _expand(H, rel) if os.path.lexists(p)]
    return out


def lock_state(path, wait=15):
    """Kunci fail state (proses lain: widget, worker, launchd). Pulang objek kunci atau None."""
    f = open(path + ".lock", "w")
    t0 = time.time()
    while True:
        try:
            fcntl.flock(f, fcntl.LOCK_EX | fcntl.LOCK_NB)
            return f
        except OSError:
            if time.time() - t0 > wait:
                f.close()
                return None
            time.sleep(0.3)


def next_run(state, now):
    """Larian kemas seterusnya: 1:30 pagi pertama selepas pintu 44 jam."""
    due = state.get("last_run", 0) + GATE_H * 3600
    t = max(due, now)
    lt = time.localtime(t)
    cand = time.mktime((lt.tm_year, lt.tm_mon, lt.tm_mday, 1, 30, 0, 0, 0, -1))
    while cand < t - 60:
        cand += DAY
    return cand


def mk_trash_dir(trash, name):
    """Folder Trash BARU (tak guna semula folder sedia ada: semakan Codex 6 Dis)."""
    os.makedirs(trash, exist_ok=True)
    base, k = name, 1
    while True:
        d = os.path.join(trash, name)
        try:
            os.mkdir(d)
            return name, d
        except FileExistsError:
            k += 1
            name = "%s-%d" % (base, k)


def to_trash(H, state, paths, tag):
    """Pindah laluan ke ~/.Trash/storan-kemas-<masa>-<tag>/ (diingat untuk padam kekal 7 hari)."""
    trash = os.path.join(H, ".Trash")
    name, d = mk_trash_dir(trash, "storan-kemas-%s-%s" % (time.strftime("%Y-%m-%d-%H%M"), tag))
    state.setdefault("trash_dirs", {})[name] = time.time()
    own = state.setdefault("trash_own", {}).setdefault(name, [])
    tot = 0
    for p in paths:
        sz = scan(p, limit=2000000)[0]
        dst = os.path.join(d, os.path.basename(p.rstrip("/")) or "item")
        k = 1
        while os.path.lexists(dst):
            dst = "%s-%d" % (os.path.join(d, os.path.basename(p)), k)
            k += 1
        os.rename(p, dst)
        own.append(os.path.basename(dst))
        tot += sz
    state.setdefault("trash_sz", {})[name] = tot
    return name, tot


def _hash_copy(src, dst, chunk=8 << 20):
    import hashlib
    h = hashlib.sha1()
    with open(src, "rb") as fi, open(dst, "wb") as fo:
        while True:
            b = fi.read(chunk)
            if not b:
                break
            h.update(b)
            fo.write(b)
        fo.flush()
        os.fsync(fo.fileno())
    try:
        st = os.stat(src)
        os.utime(dst, (st.st_atime, st.st_mtime))
    except OSError:
        pass                         # exFAT: tarikh kalau boleh (pelajaran posted.py)
    return h.hexdigest()


def _hash_file(p, chunk=8 << 20):
    import hashlib
    h = hashlib.sha1()
    with open(p, "rb") as f:
        try:
            fcntl.fcntl(f.fileno(), 48, 1)     # F_NOCACHE: baca dari cakera, bukan cache
        except OSError:
            pass
        while True:
            b = f.read(chunk)
            if not b:
                break
            h.update(b)
    return h.hexdigest()


def copy_verify(src, dst):
    """Salin fail / folder src ke dst (belum wujud) dalam PERTAMA, sah setiap fail (sha1 baca semula).
    Salin ke dst + '.separuh' dulu, rename bila semua sah (exFAT: rename biasa, tanpa RENAME_EXCL).
    Gagal = salinan separuh dibuang, asal tak disentuh. Pulang bilangan bait."""
    if os.path.lexists(dst):
        raise RuntimeError("sudah ada di PERTAMA: " + dst)
    part = "%s.separuh-%d-%d" % (dst, os.getpid(), int(time.time()))
    if os.path.lexists(part):
        raise RuntimeError("nama sementara dah wujud di PERTAMA: " + part)
    need = scan(src, limit=5000000)[0]
    free = shutil.disk_usage(os.path.dirname(dst) if os.path.isdir(os.path.dirname(dst)) else DISK).free
    du_ = shutil.disk_usage(DISK)
    margin = 2 * GB if du_.total > 50 * GB else (10 << 20)   # imej ujian kecil
    if need + margin > free:
        raise RuntimeError("PERTAMA tak cukup ruang (%.1f GB perlu, %.1f GB kosong)" % (need / 1e9, free / 1e9))
    os.makedirs(os.path.dirname(dst), exist_ok=True)
    total = 0
    try:
        if os.path.isfile(src):
            items = [(src, part)]
        else:
            items = []
            for root, dirs, files in os.walk(src):
                rel = os.path.relpath(root, src)
                tdir = os.path.join(part, rel) if rel != "." else part
                os.makedirs(tdir, exist_ok=True)
                for n in dirs + files:
                    if os.path.islink(os.path.join(root, n)):
                        raise RuntimeError("ada pautan (symlink), tak dipindah: " + os.path.join(rel, n))
                for n in files:
                    items.append((os.path.join(root, n), os.path.join(tdir, n)))
        seen, hs = set(), []
        for a, b in items:
            k = b.lower()
            if k in seen:
                raise RuntimeError("dua nama fail sama (huruf besar / kecil): " + os.path.basename(a))
            seen.add(k)
            h1 = _hash_copy(a, b)
            if _hash_file(b) != h1 or os.path.getsize(b) != os.path.getsize(a):
                raise RuntimeError("salinan tak sama: " + os.path.basename(a))
            hs.append((a, b, h1))
            total += os.path.getsize(a)
        for a, b, h1 in hs:            # sah semula SEMUA selepas siap (tiada yang ditimpa kemudian)
            if not os.path.isfile(b) or _hash_file(b) != h1:
                raise RuntimeError("salinan berubah selepas disalin: " + os.path.basename(a))
        os.rename(part, dst)
    except Exception:
        try:
            shutil.rmtree(part) if os.path.isdir(part) else os.remove(part)
        except OSError:
            pass
        raise
    return total


def besar_list(H, state, fresh=False):
    """Senarai keputusan dengan saiz (cache 6 jam dalam state['besar_sz'])."""
    cache = state.setdefault("besar_sz", {})
    putus = state.setdefault("putus", {})
    out = []
    for b in BESAR:
        c = cache.get(b["id"])
        if fresh or not c or time.time() - c.get("at", 0) > 6 * 3600:
            ps = besar_paths(H, b)
            c = {"at": time.time(), "bytes": sum(scan(p, limit=2000000)[0] for p in ps)}
            cache[b["id"]] = c
        d = putus.get(b["id"]) or {}
        st = d.get("st") or ""
        if st == "siap" and c["bytes"] < BESAR_MIN:
            continue
        if d.get("k") == "x" and c["bytes"] < d.get("bytes", 0) * 1.5:
            continue                   # Mira kata simpan; tanya lagi hanya bila saiz naik 50%
        if c["bytes"] < BESAR_MIN and st not in ("tunggu", "ralat"):
            continue
        out.append({"id": b["id"], "t": b["t"], "bytes": c["bytes"], "act": b["act"], "nota": b["nota"],
                    "st": st if d.get("k") == "ok" else "", "msg": d.get("msg", "")})
    return out


def putus_apply(H, state, bid, k, night=False):
    """Rekod keputusan Mira; laksana yang boleh dibuat sekarang. Pulang mesej ringkas."""
    b = next((x for x in BESAR if x["id"] == bid), None)
    if not b:
        raise RuntimeError("item tak dikenal: %s" % bid)
    d = state.setdefault("putus", {}).setdefault(bid, {})
    if k == "x":
        d.update(k="x", at=time.time(), bytes=state.get("besar_sz", {}).get(bid, {}).get("bytes", 0), st="", msg="")
        return "Disimpan. Tak ditanya lagi."
    if d.get("k") != "ok" or d.get("st") == "siap":
        d.update(okb=state.get("besar_sz", {}).get(bid, {}).get("bytes"))   # saiz masa Mira tekan ✓
    d.update(k="ok", at=d.get("at") or time.time())
    if b["act"] == "trash":
        if b.get("chrome") and running("Google Chrome"):
            d.update(st="tunggu", msg="Tutup Chrome; dibuang malam nanti atau bila tekan ✓ lagi.")
            return d["msg"]
        ps = besar_paths(H, b)
        if not ps:
            d.update(st="siap", msg="Tiada apa nak dibuang.")
            return d["msg"]
        name, tot = to_trash(H, state, ps, bid)
        d.update(st="siap", msg="%.1f GB ke Trash" % (tot / 1e9), done=time.time())
        state.setdefault("besar_sz", {}).pop(bid, None)
        return d["msg"]
    # pertama: hanya waktu malam (cakera tidur siang), PERTAMA mesti disambung
    if not night or not (2 <= int(os.environ.get("STORAN_JAM", time.localtime().tm_hour)) < 6):   # STORAN_JAM = ujian sahaja
        d.update(st="tunggu", msg="Dipindah ke PERTAMA malam nanti (2 pagi).")
        return d["msg"]
    if not os.path.ismount(DISK):
        d.update(st="tunggu", msg="Tunggu PERTAMA disambung.")
        return d["msg"]
    ps = besar_paths(H, b)
    if not ps:
        d.update(st="siap", msg="Tiada apa nak dipindah.")
        return d["msg"]
    now_b = sum(scan(p, limit=5000000)[0] for p in ps)
    if d.get("okb") and now_b > d["okb"] * 1.1 + (50 << 20):
        d.update(k="", st="", msg="", okb=None)
        state.setdefault("besar_sz", {}).pop(bid, None)
        return "Saiz bertambah sejak ✓ (%.1f GB), tanya Mira semula" % (now_b / 1e9)
    done = 0
    for p in ps:
        dst = os.path.join(DISK, b["dest"]) if len(ps) == 1 else os.path.join(DISK, b["dest"], os.path.basename(p))
        if os.path.lexists(dst):
            dst = dst + time.strftime("-%Y%m%d")
        done += copy_verify(p, dst)
    name, tot = to_trash(H, state, ps, bid)
    d.update(st="siap", msg="%.1f GB dipindah ke PERTAMA" % (done / 1e9), done=time.time())
    state.setdefault("besar_sz", {}).pop(bid, None)
    return d["msg"]


def putus_night(H, state, log):
    """Malam: laksana keputusan ✓ yang menunggu (pindah PERTAMA, cache Chrome bila Chrome tertutup)."""
    for bid, d in list((state.get("putus") or {}).items()):
        if d.get("k") == "ok" and d.get("st") in ("tunggu", "ralat"):
            try:
                log("keputusan %s: %s" % (bid, putus_apply(H, state, bid, "ok", night=True)))
            except Exception as e:
                d.update(st="ralat", msg=str(e)[:200])
                log("keputusan %s gagal: %s" % (bid, e))


def trash_finder():
    """Saiz Trash melalui Finder (Terminal / launchd tak boleh baca ~/.Trash). Hanya dari app Widget Mira."""
    scr = ('set out to ""\ntell application "Finder" to set L to every item of trash\n'
           'repeat with i in L\nset out to out & (POSIX path of (i as alias)) & linefeed\nend repeat\nreturn out')
    r = subprocess.run(["/usr/bin/osascript", "-e", scr], capture_output=True, text=True, timeout=30)
    if r.returncode != 0:
        raise RuntimeError(r.stderr.strip()[:200] or "Finder tak jawab")
    tot, n = 0, 0
    for line in r.stdout.splitlines():
        p = line.strip().rstrip("/")
        if not p:
            continue
        n += 1
        tot += scan(p, limit=2000000)[0]
    info = {"bytes": tot, "n": n, "at": time.time()}
    save(TRASH_CACHE, info)
    return info


def trash_empty():
    """Kosongkan Trash (KEKAL). Dipanggil HANYA bila Mira tekan butang (widget / Studio)."""
    before = load(TRASH_CACHE, {}).get("bytes")
    # Finder kosongkan Trash SEMUA disk yang dicucuk. PERTAMA dibenarkan (butang sebut); disk lain (cth KEDUA) = tolak.
    lain = [v for v in sorted(os.listdir("/Volumes")) if v not in (os.path.basename(DISK), "Recovery")
            and not os.path.islink(os.path.join("/Volumes", v)) and os.path.ismount(os.path.join("/Volumes", v))]
    if lain:
        raise RuntimeError("Disk %s sedang dicucuk; Trash dia akan ikut dipadam. Eject dulu, atau kosongkan dari Finder sendiri." % ", ".join(lain))
    r = subprocess.run(["/usr/bin/osascript", "-e", 'tell application "Finder" to empty trash'],
                       capture_output=True, text=True, timeout=600)
    if r.returncode != 0:
        err = r.stderr.strip()
        if "-1743" in err or "Not authorized" in err:
            raise RuntimeError("Mac tak benarkan kawal Finder. Kosongkan dari widget Storan di Mac.")
        raise RuntimeError(err[:200] or "Finder gagal kosongkan Trash")
    save(TRASH_CACHE, {"bytes": 0, "n": 0, "at": time.time(), "emptied": time.time(), "freed": before})
    return before


def pertama_check(state, log, force=False):
    """Sebulan sekali (4:15 pagi): uji tulis + baca balik 64 MB, baca sampel fail sedia ada, ukur kelajuan.
    Peranti PERTAMA hanya boleh dibaca root, jadi tiada fsck. Amaran awal = ralat I/O, data lain, kelajuan jatuh."""
    import hashlib, random
    pc = state.setdefault("pertama", {})
    if not force and time.time() - pc.get("at", 0) < 30 * DAY:
        return pc
    if not os.path.ismount(DISK):
        pc.update(on=False, seen_off=time.time())
        return pc
    res = {"at": time.time(), "on": True, "ok": True, "msg": "", "free": shutil.disk_usage(DISK).free}
    probs = []
    # 1. baca sampel fail sedia ada dulu (bangunkan cakera + kelajuan baca sebenar, tanpa cache)
    idx = load(os.path.join(HERE, "pertama_index.json"), {}).get("files") or []
    vids = [x[0] for x in idx if isinstance(x, list) and len(x) >= 2 and x[1] > (32 << 20)
            and os.path.splitext(x[0])[1].lower() in MEDIA_EXT]
    random.shuffle(vids)
    nread, bad, rb, rt = 0, [], 0, 0.0
    for rel in vids[:12]:
        p = os.path.join(DISK, rel)
        if not os.path.isfile(p):
            continue
        try:
            t0 = time.time()
            with open(p, "rb") as f:
                try:
                    fcntl.fcntl(f.fileno(), 48, 1)
                except OSError:
                    pass
                rb += len(f.read(16 << 20))
            rt += time.time() - t0
            nread += 1
        except OSError as e:
            bad.append("%s (%s)" % (os.path.basename(rel), e.strerror or e))
    res["sampel"] = nread
    if nread > 1:
        res["r"] = round(rb / 1048576 / max(.01, rt), 1)
    if bad:
        probs.append("fail tak boleh dibaca: " + ", ".join(bad[:3]))
    # 2. uji tulis 64 MB tanpa cache, baca balik dari cakera, banding
    tf = os.path.join(DISK, ".storan-uji-%d-%d.bin" % (os.getpid(), int(time.time())))
    if os.path.lexists(tf):
        tf = None
    try:
        if tf is None:
            raise OSError("nama fail uji bertembung")
        data = os.urandom(64 << 20)
        h = hashlib.sha1(data).hexdigest()
        t0 = time.time()
        with open(tf, "xb") as f:
            try:
                fcntl.fcntl(f.fileno(), 48, 1)
            except OSError:
                pass
            f.write(data)
            f.flush()
            os.fsync(f.fileno())
        res["w"] = round(64 / max(.01, time.time() - t0), 1)
        if _hash_file(tf) != h:
            probs.append("data uji dibaca balik tak sama")
    except OSError as e:
        probs.append("uji tulis / baca gagal: %s" % e)
    finally:
        try:
            if tf:
                os.remove(tf)
        except OSError:
            pass
    hist = pc.get("hist") or []
    base = sorted(x.get("w", 0) for x in hist if x.get("w"))
    if base and res.get("w") and res["w"] < base[len(base) // 2] * 0.4:
        probs.append("tulis jadi perlahan (%.0f MB/s, biasa %.0f)" % (res["w"], base[len(base) // 2]))
    if res["free"] < 100 * GB:
        probs.append("tinggal %.0f GB kosong" % (res["free"] / 1e9))
    res["ok"] = not probs
    res["msg"] = "; ".join(probs) if probs else "Sihat: tulis %.0f MB/s, baca %.0f MB/s, %d fail sampel dibaca" % (
        res.get("w", 0), res.get("r", 0), nread)
    pc.update(res)
    pc["hist"] = (hist + [{"at": res["at"], "w": res.get("w"), "r": res.get("r"), "ok": res["ok"]}])[-12:]
    log("semak PERTAMA: " + res["msg"])
    return pc


def ringkas(H, state, fresh=False):
    """Doc ringkas untuk widget Storan dan kad Studio (sync/storan)."""
    now = time.time()
    try:
        du = shutil.disk_usage(H)
        free, total = du.free, du.total
    except OSError:
        free = total = 0
    rep = load(os.path.join(HERE, "storan_report.json"), {})
    tc = load(TRASH_CACHE, {})
    kemas = sum(v for k, v in (state.get("trash_sz") or {}).items() if k in (state.get("trash_dirs") or {}))
    pc = state.get("pertama") or {}
    return {
        "at": now, "free": free, "total": total, "low": bool(total and free < LOW),
        "malam": {"masa": rep.get("masa"), "n": len(rep.get("item") or []), "bytes": rep.get("jumlah_ke_trash", 0),
                  "padam": sum(x.get("bytes", 0) for x in rep.get("padam_kekal") or []), "gagal": len(rep.get("gagal") or [])},
        "next": next_run(state, now),
        "trash": {"bytes": tc.get("bytes"), "at": tc.get("at"), "kemas": kemas,
                  "purge": min((v + PURGE_DAYS * DAY for v in (state.get("trash_dirs") or {}).values()), default=None)},
        "besar": besar_list(H, state, fresh),
        "pertama": {"on": os.path.ismount(DISK), "check": {k: pc.get(k) for k in ("at", "ok", "msg", "w", "r") if k in pc}},
    }


def push(doc, sheet=None):
    """Tulis doc sync/storan ke Studio (Sheet STUDIO_DATA)."""
    if sheet is not None:
        sheet.call("dset", path="sync/storan", data=doc)
        return
    import urllib.request
    cfg = json.load(open(os.path.join(HERE, "config.json")))
    body = json.dumps({"key": cfg["key"], "action": "dset", "path": "sync/storan", "data": doc}).encode()
    req = urllib.request.Request(cfg["sheet_url"], data=body, headers={"Content-Type": "application/json"})
    with urllib.request.urlopen(req, timeout=60) as r:
        out = json.loads(r.read().decode())
    if not out.get("ok"):
        raise RuntimeError(str(out.get("error")))


def job(inp, sheet, cfg=None, W=None):
    """Kerja Studio `storan` (worker.py): op refresh | putus {id, k} | trash_empty."""
    H = os.path.expanduser("~")
    sp = os.path.join(HERE, "storan_state.json")
    op = inp.get("op") or "refresh"
    msg = ""
    if op == "trash_empty":
        freed = trash_empty()
        msg = "Trash dikosongkan" + (" (%.1f GB)" % (freed / 1e9) if freed else "")
    lk = lock_state(sp, wait=30)
    if lk is None:
        raise RuntimeError("Mac mini sedang kemas storan. Cuba lagi sekejap.")
    try:
        state = load(sp, {})
        if op == "putus":
            msg = putus_apply(H, state, str(inp.get("id") or ""), "x" if inp.get("k") == "x" else "ok")
        doc = ringkas(H, state, fresh=(op != "putus"))
        save(sp, state)
    finally:
        lk.close()
    push(doc, sheet)
    return {"ok": True, "msg": msg}


def main():
    ap = argparse.ArgumentParser()
    g = ap.add_mutually_exclusive_group(required=True)
    g.add_argument("--senarai", action="store_true")
    g.add_argument("--jalan", action="store_true")
    g.add_argument("--ringkas", action="store_true", help="JSON untuk widget (tambah --trash untuk saiz Trash)")
    g.add_argument("--putus", nargs=2, metavar=("ID", "ok|x"))
    g.add_argument("--kosong-trash", action="store_true")
    g.add_argument("--semak-pertama", action="store_true")
    ap.add_argument("--paksa", action="store_true")
    ap.add_argument("--trash", action="store_true")
    ap.add_argument("--push", action="store_true")
    ap.add_argument("--home", default=os.path.expanduser("~"))
    ap.add_argument("--tmpdir", default=None)
    ap.add_argument("--state", default=os.path.join(HERE, "storan_state.json"))
    ap.add_argument("--report", default=os.path.join(HERE, "storan_report.json"))
    ap.add_argument("--claudetmp", default="/private/tmp/claude-%d" % os.getuid())
    ap.add_argument("--chrome-tutup", action="store_true", help="ujian: anggap Chrome tertutup")
    ap.add_argument("--json", action="store_true")
    a = ap.parse_args()

    H = os.path.abspath(a.home)
    T = os.path.realpath(os.path.abspath(a.tmpdir or user_tmp()))
    trash = os.path.join(H, ".Trash")
    now = time.time()
    real = H == os.path.expanduser("~")
    logf = os.path.join(HERE, "logs", "storan_kemas.log") if real else None

    def log(msg):
        line = time.strftime("%Y-%m-%d %H:%M:%S ") + msg
        if logf:
            os.makedirs(os.path.dirname(logf), exist_ok=True)
            with open(logf, "a") as f:
                f.write(line + "\n")
        if not (a.json or a.ringkas or a.putus or a.kosong_trash):
            print(line)

    def out(obj):
        print(json.dumps(obj, ensure_ascii=True))

    # ---- arahan pendek dari widget (app Widget Mira) ----
    if a.ringkas or a.putus or a.kosong_trash:
        res = {"ok": True}
        try:
            if a.kosong_trash:
                freed = trash_empty()
                res["msg"] = "Trash dikosongkan" + (" (%.1f GB)" % (freed / 1e9) if freed else "")
                log("Trash dikosongkan oleh Mira (%s)" % ("%.1f GB" % (freed / 1e9) if freed else "?"))
            if a.trash:
                try:
                    trash_finder()
                except Exception as e:
                    res["trash_err"] = str(e)[:200]
            lk = lock_state(a.state, wait=20)
            if lk is None:
                raise RuntimeError("Sedang kemas storan, cuba lagi sekejap")
            try:
                state = load(a.state, {})
                if a.putus:
                    res["msg"] = putus_apply(H, state, a.putus[0], "x" if a.putus[1] == "x" else "ok")
                    log("keputusan %s %s: %s" % (a.putus[0], a.putus[1], res["msg"]))
                res["doc"] = ringkas(H, state)
                save(a.state, state)
            finally:
                lk.close()
            if real and (a.push or a.putus or a.kosong_trash):
                try:
                    push(res["doc"])
                except Exception as e:
                    res["push_err"] = str(e)[:200]
        except Exception as e:
            res = {"ok": False, "error": str(e)[:300]}
        out(res)
        return 0

    lk = lock_state(a.state, wait=0 if not a.senarai else 5)
    if lk is None:
        print("larian lain sedang jalan, keluar")
        return 0
    state = load(a.state, {})

    # ---- 4:15 pagi / --semak-pertama: kesihatan PERTAMA sebulan sekali ----
    if a.semak_pertama or (a.jalan and 4 <= time.localtime(now).tm_hour < 6):
        pertama_check(state, log, force=a.semak_pertama)
        save(a.state, state)
        lk.close()
        if real:
            try:
                push(ringkas(H, state))
            except Exception as e:
                log("push gagal: %s" % e)
        return 0

    gate_ok = not (a.jalan and not a.paksa and now - state.get("last_run", 0) < GATE_H * 3600)
    if a.jalan and not gate_ok:
        log("langkau kemas: larian lepas %.1f jam lalu (< %d jam)" % ((now - state.get("last_run", 0)) / 3600, GATE_H))

    if gate_ok and a.jalan and real and not a.paksa:
        sib = sibuk(H)
        if sib:
            log("tangguh kemas ke cubaan seterusnya (1:30, 2:30, 3:30 pagi), masih ada kerja / app jalan: " + ", ".join(sib))
            state["tangguh"] = {"at": now, "sebab": sib[:6]}
            save(a.state, state)
            gate_ok = False
        else:
            state.pop("tangguh", None)

    dry = a.senarai
    chrome_closed = a.chrome_tutup or not running("Google Chrome")
    moved, failed, purged, cands, skipped = [], [], [], [], []
    free0 = free_bytes(H)
    tdir_name = "storan-kemas-" + time.strftime("%Y-%m-%d-%H%M", time.localtime(now))
    if gate_ok:
        cands, skipped = candidates(H, T, chrome_closed, now, a.claudetmp)
        tdir = os.path.join(trash, tdir_name)
        if not dry and cands:
            tdir_name, tdir = mk_trash_dir(trash, tdir_name)
            state.setdefault("trash_dirs", {})[tdir_name] = now
            own = state.setdefault("trash_own", {}).setdefault(tdir_name, [])
            save(a.state, state)        # ingat folder dulu, supaya tak tertinggal kalau skrip mati separuh
            for c in cands:
                dst = os.path.join(tdir, trash_name(H, T, c["path"]))
                k = 1
                while os.path.lexists(dst):
                    dst = "%s-%d" % (dst, k)
                    k += 1
                try:
                    os.rename(c["path"], dst)
                    moved.append(c)
                    own.append(os.path.basename(dst))
                except OSError as e:
                    failed.append(dict(c, ralat=str(e)))
            state.setdefault("trash_sz", {})[tdir_name] = sum(c["bytes"] for c in moved)
            # buang folder kosong yang tinggal dalam ~/.codex/sessions
            for root, dirs, files in os.walk(os.path.join(H, ".codex/sessions"), topdown=False):
                if root != os.path.join(H, ".codex/sessions") and not dirs and not files:
                    try:
                        os.rmdir(root)
                    except OSError:
                        pass
        purged = purge_old(state, trash, now, dry, log)
        for n in list((state.get("trash_sz") or {})):
            if n not in (state.get("trash_dirs") or {}):
                state["trash_sz"].pop(n, None)

    tot = sum(c["bytes"] for c in (cands if dry else moved))
    groups = {}
    for c in (cands if dry else moved):
        g_ = groups.setdefault(c["kumpulan"], {"bytes": 0, "n": 0})
        g_["bytes"] += c["bytes"]
        g_["n"] += 1
    if gate_ok and not dry:
        rep = {
            "masa": time.strftime("%Y-%m-%d %H:%M", time.localtime(now)), "mod": "jalan",
            "kosong_sebelum": free0, "kosong_selepas": free_bytes(H),
            "jumlah_ke_trash": tot, "kumpulan": groups,
            "folder_trash": tdir_name if moved else None,
            "padam_kekal": purged, "chrome_tutup": chrome_closed,
            "item": [{k: c[k] for k in ("kumpulan", "path", "bytes", "umur_hari")} for c in moved],
            "gagal": failed, "dilangkau": skipped,
        }
        state["last_run"] = now
        save(a.report, rep)
        log("siap: %d item %.2f GB ke Trash/%s, %d gagal, %d padam kekal" %
            (len(moved), tot / 1e9, tdir_name if moved else "-", len(failed), len(purged)))

    if a.jalan and not (real and not a.paksa and sibuk(H)):   # kerja masih jalan = pindah ke PERTAMA pun tunggu malam esok
        putus_night(H, state, log)   # setiap malam (bukan ikut pintu 44 jam)
    save(a.state, state)
    lk.close()
    if a.jalan and real:
        try:
            lk2 = lock_state(a.state, wait=10)
            state = load(a.state, {})
            doc = ringkas(H, state, fresh=True)
            save(a.state, state)
            if lk2:
                lk2.close()
            push(doc)
        except Exception as e:
            log("push gagal: %s" % e)

    if dry:
        print("\nAKAN DIPINDAH KE TRASH (%d item, %.2f GB):" % (len(cands), tot / 1e9))
        for k, v in sorted(groups.items(), key=lambda x: -x[1]["bytes"]):
            print("  %-20s %3d item  %7.2f GB" % (k, v["n"], v["bytes"] / 1e9))
        print("\nItem terbesar:")
        for c in sorted(cands, key=lambda x: -x["bytes"])[:25]:
            print("  %8.1f MB  %5.1f hari  %s" % (c["bytes"] / 1e6, c["umur_hari"], c["path"]))
        if skipped:
            print("\nDILANGKAU:")
            for s in skipped:
                print("  %8.1f MB  %s  (%s)" % (s.get("bytes", 0) / 1e6, s["path"], s["sebab"]))
        if purged:
            print("\nAKAN DIPADAM KEKAL (pilihan A):", ", ".join(p["folder"] for p in purged))
        print("\nChrome:", "tertutup, cache Chrome masuk senarai" if chrome_closed else "sedang jalan, cache Chrome dilangkau")
    return 0


if __name__ == "__main__":
    sys.exit(main())
