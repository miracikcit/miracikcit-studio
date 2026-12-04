#!/usr/bin/env python3
"""Hard disk PERTAMA dalam Studio (3 Dis 2026, Mira pilih B1 + B2 + B3 + B4). 0 token.

Koleksi Studio `pertama`:
  map              B3 peta: {mounted, used, total, scanned, rows[[laluan, aras, bait, fail, gambar, video, tahun awal, tahun akhir]]}
  dups / dups-<k>  B2 fail kembar: meta {status, pct, msg, groups, save, parts}; bahagian {part, groups[[gid, saiz, [laluan...], keep]]}
  plan-<jenis>     B1 (photos) / B4 (w23) pelan pindah: {status, pct, msg, groups[{id, name, dest, n, bytes, sprite, done}]}

Job: pt_scan, pt_dups, pt_trash {paths}, pt_plan {kind}, pt_move {kind, ids}, pt_undo {kind}.
Tiada fail dipadam: "buang" = pindah ke Trash PERTAMA (.Trashes/<uid>, boleh pulih dari Trash Finder).
Fail asal hanya dipindah bila Mira tekan dalam Studio. Satu salinan setiap kumpulan kembar sentiasa kekal."""
import ctypes, errno, hashlib, json, logging, os, re, shutil, subprocess, tempfile, threading, time

log = logging.getLogger("miracikcit")
HOME = os.path.dirname(os.path.abspath(__file__))
DISK = os.environ.get("PT_DISK", "/Volumes/PERTAMA")     # PT_DISK / PT_HOME hanya untuk ujian pada salinan
DATA = os.environ.get("PT_HOME", HOME)
IDX = os.path.join(DATA, "pertama_index.json")
DUPS = os.path.join(DATA, "pertama_dups.json")
MOVES = os.path.join(DATA, "pertama_moves.json")
PHOTO = {".jpg", ".jpeg", ".heic", ".png", ".dng", ".arw", ".gif", ".webp", ".tif", ".tiff"}
VIDEO = {".mov", ".mp4", ".m4v", ".avi", ".mts", ".3gp"}
SKIP = re.compile(r"^(\.|\$RECYCLE|System Volume Information$)")
LOCKED = ("MIRA/WORK ARCHIVE/WORK 2026/B-ROLL LIBRARY", "MIRA/WORK ARCHIVE/WORK 2026/KLIP TERBAIK", "WORK 2026")   # 4 Dis: WORK 2026 = arkib CLAUDE EDITS (rawfoot / posted)
BULAN = ["JAN", "FEB", "MAC", "APR", "MEI", "JUN", "JUL", "OGO", "SEP", "OKT", "NOV", "DIS"]
MONTH_EN = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"]
FFMPEG = shutil.which("ffmpeg") or "/opt/homebrew/bin/ffmpeg"
_lock = threading.Lock()
_running = set()
_st = {"scan": 0}


# ---------------------------------------------------------------- asas
def _rj(p, d):
    try:
        with open(p) as fh:
            return json.load(fh)
    except Exception:
        return d


def _wj(p, d):
    tmp = p + ".tmp"
    with open(tmp, "w") as fh:
        json.dump(d, fh, ensure_ascii=False)
    os.replace(tmp, p)


def _put(sheet, did, data):
    data = dict(data, updated=int(time.time() * 1000))
    if len(json.dumps(data, ensure_ascii=False)) > 48000:
        raise RuntimeError("doc %s terlalu besar" % did)
    sheet.call("dset", path="pertama/" + did, data=data)


def _merge(sheet, did, fields):
    cur = sheet.call("dget", path="pertama/" + did).get("doc") or {}
    cur.update(fields)
    _put(sheet, did, cur)
    return cur


def _parts(sheet, base, key, items, extra=None, budget=40000):
    """Pecah senarai besar kepada beberapa doc `<base>-<k>` (had 49k aksara satu doc). Buang bahagian lama yang lebih."""
    parts, cur, size = [], [], 0
    for it in items:
        s = len(json.dumps(it, ensure_ascii=False)) + 1
        if cur and size + s > budget:
            parts.append(cur)
            cur, size = [], 0
        cur.append(it)
        size += s
    if cur:
        parts.append(cur)
    old = (sheet.call("dget", path="pertama/" + base).get("doc") or {}).get("parts", 0)
    for k, p in enumerate(parts, 1):
        _put(sheet, "%s-%d" % (base, k), dict(extra or {}, part=k, **{key: p}))
    for k in range(len(parts) + 1, (old or 0) + 1):
        sheet.call("dset", path="pertama/%s-%d" % (base, k), data=None)
    return len(parts)


def _mounted():
    return os.path.ismount(DISK) or bool(os.environ.get("PT_DISK"))


def _start(name, fn, *a):
    with _lock:
        if name in _running:
            return {"started": False, "msg": "sedang berjalan"}
        _running.add(name)

    def run():
        try:
            fn(*a)
        except Exception as e:
            log.exception("pertama %s gagal", name)
            try:
                doc = {"scan": "map", "dups": "dups"}.get(name) or (name.replace("gmcopy-", "gm-") if name.startswith(("plan-", "gm")) else "map")
                _merge(a[0], doc, {"status": "error", "msg": str(e)[:200]})
            except Exception:
                pass
        finally:
            _running.discard(name)
    threading.Thread(target=run, daemon=True).start()
    return {"started": True}


def _need_disk():
    if not _mounted():
        raise RuntimeError("Sambung PERTAMA ke Mac mini dulu")


def _year(t):
    return int(time.strftime("%Y", time.localtime(t)))


# ---------------------------------------------------------------- B3 peta
def _scan(sheet):
    _need_disk()
    _merge(sheet, "map", {"status": "scan", "pct": 5, "msg": "Membaca PERTAMA"})
    files = []
    for root, dirs, fs in os.walk(DISK):
        dirs[:] = sorted(d for d in dirs if not SKIP.match(d))
        rel = os.path.relpath(root, DISK)
        for f in fs:
            if SKIP.match(f):
                continue
            try:
                st = os.stat(os.path.join(root, f))
            except OSError:
                continue
            files.append([("" if rel == "." else rel + "/") + f, st.st_size, int(st.st_mtime)])
    _wj(IDX, {"at": int(time.time()), "files": files})
    agg = {}
    for p, sz, mt in files:
        parts = p.split("/")[:-1]
        ext = os.path.splitext(p)[1].lower()
        y = _year(mt)
        for d in range(1, min(len(parts), 3) + 1):
            k = "/".join(parts[:d])
            a = agg.setdefault(k, [k, d, 0, 0, 0, 0, 9999, 0])
            a[2] += sz
            a[3] += 1
            a[4] += ext in PHOTO
            a[5] += ext in VIDEO
            a[6] = min(a[6], y)
            a[7] = max(a[7], y)
    rows = sorted(agg.values(), key=lambda r: r[0].lower())
    while len(json.dumps(rows)) > 40000:          # terlalu banyak folder: buang aras 3 yang paling kecil dulu
        small = min((r for r in rows if r[1] == 3), key=lambda r: r[2], default=None)
        if not small:
            break
        rows.remove(small)
    u = shutil.disk_usage(DISK)
    _put(sheet, "map", {"status": "siap", "pct": 100, "msg": "", "mounted": True, "used": u.used, "total": u.total,
                        "files": len(files), "scanned": int(time.time() * 1000), "rows": rows})
    _st["scan"] = time.time()


def quick(sheet):
    """Dari gelung worker: peta dikemas kini sejam sekali bila PERTAMA disambung."""
    if _mounted() and time.time() - _st["scan"] > 3600 and "scan" not in _running:
        _st["scan"] = time.time()
        _start("scan", _scan, sheet)


# ---------------------------------------------------------------- B2 fail kembar
def _hash(path, full):
    h = hashlib.sha256()
    with open(path, "rb") as fh:
        if full:
            for b in iter(lambda: fh.read(4 << 20), b""):
                h.update(b)
        else:
            h.update(fh.read(256 << 10))
            try:
                fh.seek(-(256 << 10), 2)
            except OSError:
                pass
            h.update(fh.read(256 << 10))
    return h.hexdigest()


def _penalty(p):
    u = p.upper()
    n = 0
    n += 50 if u.startswith("PHOTOS/") else 0
    n += 30 if "/FROM PICTURES/" in u or "/UNSENT/" in u or "/RANDOM/" in u else 0
    n += 20 if re.search(r"\(\d+\)\.\w+$| COPY\b|SALINAN", u) else 0
    n += 10 if "KABUR" in u or "CHECK ME" in u else 0
    return n, len(p)


def _dups(sheet):
    _need_disk()
    _merge(sheet, "dups", {"status": "scan", "pct": 2, "msg": "Membaca senarai fail"})
    _scan(sheet)
    files = _rj(IDX, {}).get("files", [])
    by = {}
    for p, sz, mt in files:
        if sz >= 100 << 10 and not p.startswith(".Trashes") and not any(p.startswith(L) for L in LOCKED):   # folder kunci tak disentuh
            by.setdefault(sz, []).append(p)
    cands = [ps for ps in by.values() if len(ps) > 1]
    total = sum(len(ps) for ps in cands) or 1
    done, groups = 0, []
    for ps in cands:
        part = {}
        for p in ps:
            done += 1
            try:
                part.setdefault(_hash(os.path.join(DISK, p), False), []).append(p)
            except OSError:
                pass
        for same in part.values():
            if len(same) < 2:
                continue
            full = {}
            for p in same:
                try:
                    full.setdefault(_hash(os.path.join(DISK, p), True), []).append(p)
                except OSError:
                    pass
            for hx, g in full.items():
                if len(g) > 1:
                    g.sort(key=_penalty)
                    groups.append({"h": hx, "size": os.path.getsize(os.path.join(DISK, g[0])), "files": g})
        if done % 50 < len(ps):
            _merge(sheet, "dups", {"pct": min(95, 5 + int(done / total * 90)), "msg": "Banding isi fail %d / %d" % (done, total)})
    groups.sort(key=lambda g: -g["size"] * (len(g["files"]) - 1))
    for i, g in enumerate(groups):
        g["id"] = i + 1
    _wj(DUPS, {"at": int(time.time()), "groups": groups})
    _publish_dups(sheet, groups)


def _publish_dups(sheet, groups):
    save = sum(g["size"] * (len(g["files"]) - 1) for g in groups)
    items = [[g["id"], g["size"], g["files"], 0] for g in groups]
    n = _parts(sheet, "dups", "groups", items)
    _merge(sheet, "dups", {"status": "siap", "pct": 100, "msg": "", "groups": len(groups), "save": save, "parts": n,
                           "files": sum(len(g["files"]) for g in groups), "scanned": int(time.time() * 1000)})


def _trash_dir():
    d = os.path.join(DISK, ".Trashes", str(os.getuid()))
    os.makedirs(d, exist_ok=True)
    return d


# 3 Dis: pindah secara atomik tanpa menimpa nama yang sudah wujud (macOS).
def _rename_free(src, dst):
    rename = ctypes.CDLL(None, use_errno=True).renamex_np
    if rename(os.fsencode(src), os.fsencode(dst), 0x4) == 0:  # RENAME_EXCL
        return
    err = ctypes.get_errno()
    if err in (errno.ENOTSUP, errno.EOPNOTSUPP, errno.EINVAL):
        # 3 Dis (diuji): exFAT (PERTAMA) tolak RENAME_EXCL ke nama kosong. Semak dulu, baru rename (kerja pindah satu thread).
        if os.path.lexists(dst):
            raise FileExistsError(errno.EEXIST, os.strerror(errno.EEXIST), dst)
        os.rename(src, dst)
        return
    raise OSError(err, os.strerror(err), dst)


def _to_trash(rel):
    src = os.path.join(DISK, rel)
    d = _trash_dir()
    dst = os.path.join(d, os.path.basename(rel))
    b, e = os.path.splitext(dst)
    stamp, n = time.strftime("%H.%M.%S"), 1
    while True:
        try:
            _rename_free(src, dst)
            return
        except FileExistsError:
            dst = "%s %s%s%s" % (b, stamp, " %d" % n if n > 1 else "", e)
            n += 1


def job_pt_trash(inp, sheet, cfg=None, worker=None):
    """Buang fail kembar yang Mira tick. Setiap kumpulan mesti kekal sekurang-kurangnya satu fail yang masih ada."""
    _need_disk()
    want = set(inp.get("paths") or [])
    data = _rj(DUPS, {"groups": []})
    gone, kept = 0, 0
    for g in data["groups"]:
        pick = [p for p in g["files"] if p in want]
        if not pick:
            continue
        left = [p for p in g["files"] if p not in want and os.path.isfile(os.path.join(DISK, p))]
        if not left:                                  # Mira tick semua: simpan yang paling elok
            keep = sorted(pick, key=_penalty)[0]
            pick.remove(keep)
            left = [keep]
            kept += 1
        for p in pick:
            if any(p.startswith(L) for L in LOCKED):
                continue
            if os.path.isfile(os.path.join(DISK, p)) and os.path.getsize(os.path.join(DISK, p)) == g["size"]:
                _to_trash(p)
                gone += 1
        g["files"] = [p for p in g["files"] if os.path.isfile(os.path.join(DISK, p))]
    data["groups"] = [g for g in data["groups"] if len(g["files"]) > 1]
    _wj(DUPS, data)
    _publish_dups(sheet, data["groups"])
    return {"trashed": gone, "kept": kept}


# ---------------------------------------------------------------- B1 / B4 pelan pindah
def _plan_photos():
    """B1: PHOTOS (baki Footage Sorter) balik ke susunan Mira. PERSONAL -> PICTURES/PICS <y>/HARIAN <y>/<MM BLN>,
    WORK -> MIRA/WORK ARCHIVE/WORK <y>/GAMBAR iPHONE/<batch>. Satu kumpulan setiap tahun."""
    groups = {}
    for root, dirs, fs in os.walk(os.path.join(DISK, "PHOTOS")):
        dirs[:] = [d for d in dirs if not SKIP.match(d)]
        rel = os.path.relpath(root, os.path.join(DISK, "PHOTOS")).split("/")
        for f in fs:
            if SKIP.match(f):
                continue
            src = "PHOTOS/" + "/".join(rel + [f])
            kind = rel[0]
            y = rel[1] if len(rel) > 1 and re.match(r"^\d{4}$", rel[1]) else None
            mo = None
            if len(rel) > 2:
                m = re.match(r"^(\d\d) ", rel[2])
                mo = int(m.group(1)) if m else None
            if not y:
                y = str(_year(os.path.getmtime(os.path.join(DISK, src))))
            if kind == "PERSONAL":
                sub = "%02d %s" % (mo, BULAN[mo - 1]) if mo else "LAIN-LAIN"
                dest = "PICTURES/PICS %s/HARIAN %s/%s" % (y, y, sub)
                gid, name = "p" + y, "Gambar peribadi %s" % y
                gdest = "PICTURES/PICS %s/HARIAN %s" % (y, y)
            else:
                rest = rel[3:]
                sub = "%02d %s" % (mo, BULAN[mo - 1]) if mo else "LAIN-LAIN"
                dest = "/".join(["MIRA/WORK ARCHIVE/WORK %s/GAMBAR iPHONE" % y, sub] + rest)
                gid, name = "w" + y, "Gambar kerja %s" % y
                gdest = "MIRA/WORK ARCHIVE/WORK %s/GAMBAR iPHONE" % y
            g = groups.setdefault(gid, {"id": gid, "name": name, "dest": gdest, "files": []})
            g["files"].append([src, dest + "/" + f])
    return sorted(groups.values(), key=lambda g: (g["id"][0], g["id"][1:]), reverse=True)


def _plan_file(kind):
    return os.path.join(DATA, "pertama_plan_%s.json" % kind)


def _thumb(src, out):
    ext = os.path.splitext(src)[1].lower()
    if ext in VIDEO:
        subprocess.run([FFMPEG, "-y", "-loglevel", "error", "-ss", "1", "-i", src, "-frames:v", "1",
                        "-vf", "scale=160:160:force_original_aspect_ratio=increase,crop=160:160", out], timeout=60)
    else:
        subprocess.run(["/usr/bin/sips", "-s", "format", "jpeg", "-Z", "240", src, "--out", out],
                       capture_output=True, timeout=60)
    return os.path.isfile(out)


def _sprite(paths, out, cell=160, cols=8):
    """Gambar kecil disusun jadi satu JPEG (satu upload Drive untuk banyak gambar)."""
    from PIL import Image, ImageOps
    n = len(paths)
    rows = max(1, (n + cols - 1) // cols)
    sheet = Image.new("RGB", (cell * cols, cell * rows), (235, 228, 230))
    tmp = tempfile.mkdtemp()
    try:
        for i, p in enumerate(paths):
            t = os.path.join(tmp, "%d.jpg" % i)
            try:
                if _thumb(p, t):
                    im = ImageOps.fit(ImageOps.exif_transpose(Image.open(t)).convert("RGB"), (cell, cell))
                    sheet.paste(im, ((i % cols) * cell, (i // cols) * cell))
            except Exception:
                pass
        sheet.save(out, "JPEG", quality=72)
    finally:
        shutil.rmtree(tmp, ignore_errors=True)
    return out


def _drive_folder(sheet, *path):
    return sheet.call("dpath", base="studio", path=["PERTAMA"] + list(path), share=True)["id"]


def _make_plan(sheet, kind, worker):
    _need_disk()
    did = "plan-" + kind
    _merge(sheet, did, {"status": "scan", "pct": 5, "msg": "Menyusun pelan"})
    if kind == "photos":
        groups = _plan_photos()
    else:
        p = _rj(_plan_file(kind), {}).get("groups")
        if not p:
            raise RuntimeError("Pelan %s belum ada" % kind)
        groups = p
    fid = _drive_folder(sheet, kind)
    for i, g in enumerate(groups):
        g.setdefault("done", 0)
        g["bytes"] = sum(os.path.getsize(os.path.join(DISK, s)) for s, d in g["files"] if os.path.isfile(os.path.join(DISK, s)))
        if not g.get("sprite"):
            pick = [os.path.join(DISK, s) for s, d in g["files"]]
            pick = [pick[int(k * len(pick) / 8)] for k in range(min(8, len(pick)))]
            out = os.path.join(tempfile.gettempdir(), "pt_%s_%s.jpg" % (kind, g["id"]))
            try:
                g["sprite"] = worker.drive_upload(sheet, _sprite(pick, out), fid, name="%s.jpg" % g["id"])
            except Exception:
                log.exception("sprite %s", g["id"])
            finally:
                if os.path.exists(out):
                    os.remove(out)
        _merge(sheet, did, {"pct": 10 + int((i + 1) / len(groups) * 85), "msg": "Gambar contoh %d / %d" % (i + 1, len(groups))})
    _wj(_plan_file(kind), {"at": int(time.time()), "groups": groups})
    _publish_plan(sheet, kind, groups)


def _publish_plan(sheet, kind, groups):
    view = [{"id": g["id"], "name": g["name"], "dest": g["dest"], "n": len(g["files"]), "bytes": g.get("bytes", 0),
             "sprite": g.get("sprite", ""), "done": g.get("done", 0), "note": g.get("note", "")} for g in groups]
    if len(json.dumps(view)) > 44000:
        for v in view:
            v["note"] = v["note"][:60]
    _merge(sheet, "plan-" + kind, {"status": "siap", "pct": 100, "msg": "", "groups": view})


def _move_groups(sheet, kind, ids):
    _need_disk()
    data = _rj(_plan_file(kind), {"groups": []})
    log_ = _rj(MOVES, {})
    moved, skipped = 0, 0
    todo = [g for g in data["groups"] if g["id"] in ids and not g.get("done")]
    total = sum(len(g["files"]) for g in todo) or 1
    k = 0
    for g in todo:
        rec = []
        for src, dst in g["files"]:
            k += 1
            s, d = os.path.join(DISK, src), os.path.join(DISK, dst)
            if any(src.startswith(L) for L in LOCKED) or not os.path.isfile(s):
                skipped += 1
                continue
            if os.path.isfile(d) and os.path.getsize(d) == os.path.getsize(s) and _hash(d, True) == _hash(s, True):
                _to_trash(src)                     # salinan sama dah ada di tempat baru
                rec.append([src, None])
                moved += 1
                continue
            os.makedirs(os.path.dirname(d), exist_ok=True)
            # 3 Dis: cuba nama bernombor sampai dapat nama kosong.
            b, e = os.path.splitext(d)
            n = 1
            while True:
                try:
                    _rename_free(s, d)
                    break
                except FileExistsError:
                    d = "%s (dari %s%s)%s" % (b, kind, " %d" % n if n > 1 else "", e)
                    n += 1
            rec.append([src, os.path.relpath(d, DISK)])
            moved += 1
            if k % 40 == 0:
                _merge(sheet, "plan-" + kind, {"status": "move", "pct": int(k / total * 100), "msg": "Memindah %d / %d" % (k, total)})
        g["done"] = int(time.time() * 1000)
        log_.setdefault(kind, {})[g["id"]] = rec
    _wj(MOVES, log_)
    _wj(_plan_file(kind), data)
    if kind == "photos":
        _prune(os.path.join(DISK, "PHOTOS"))
    _publish_plan(sheet, kind, data["groups"])
    _st["scan"] = 0
    return moved, skipped


def _prune(top):
    """Buang folder kosong (dan fail ._ macOS) selepas pindah. Folder yang masih ada fail tak disentuh."""
    for root, dirs, fs in os.walk(top, topdown=False):
        for f in fs:
            if f.startswith("._") or f == ".DS_Store":
                try:
                    os.remove(os.path.join(root, f))
                except OSError:
                    pass
        try:
            os.rmdir(root)
        except OSError:
            pass


def _undo(sheet, kind, ids):
    _need_disk()
    log_ = _rj(MOVES, {})
    data = _rj(_plan_file(kind), {"groups": []})
    back = 0
    for gid in ids:
        for src, dst in reversed(log_.get(kind, {}).get(gid, [])):
            if dst and os.path.isfile(os.path.join(DISK, dst)) and not os.path.exists(os.path.join(DISK, src)):
                os.makedirs(os.path.dirname(os.path.join(DISK, src)), exist_ok=True)
                os.rename(os.path.join(DISK, dst), os.path.join(DISK, src))
                back += 1
        log_.get(kind, {}).pop(gid, None)
        for g in data["groups"]:
            if g["id"] == gid:
                g["done"] = 0
    _wj(MOVES, log_)
    _wj(_plan_file(kind), data)
    _publish_plan(sheet, kind, data["groups"])
    return back


# ---------------------------------------------------------------- job dari Studio
def job_pt_scan(inp, sheet, cfg=None, worker=None):
    _need_disk()
    return _start("scan", _scan, sheet)


def job_pt_dups(inp, sheet, cfg=None, worker=None):
    _need_disk()
    return _start("dups", _dups, sheet)


def job_pt_plan(inp, sheet, cfg=None, worker=None):
    kind = str(inp.get("kind") or "")
    if kind not in ("photos", "w23"):
        raise RuntimeError("jenis pelan tak sah")
    _need_disk()
    return _start("plan-" + kind, _make_plan, sheet, kind, worker)


def job_pt_move(inp, sheet, cfg=None, worker=None):
    kind, ids = str(inp.get("kind") or ""), list(inp.get("ids") or [])
    if kind not in ("photos", "w23") or not ids:
        raise RuntimeError("pilih kumpulan dulu")
    _need_disk()
    return _start("plan-" + kind, _move_groups, sheet, kind, ids)


def job_pt_undo(inp, sheet, cfg=None, worker=None):
    kind, ids = str(inp.get("kind") or ""), list(inp.get("ids") or [])
    if kind not in ("photos", "w23") or not ids:
        raise RuntimeError("pilih kumpulan dulu")
    return {"back": _undo(sheet, kind, ids)}
