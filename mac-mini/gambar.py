#!/usr/bin/env python3
"""Gambar iPhone ke PERTAMA (3 Dis 2026, Mira pilih A1 + A2). 0 token. Ganti Footage Sorter.

A1 keluarga: Photos dah kumpul muka (ZPERSON). Mira ketik muka mana keluarga dalam Studio (doc `pertama/gmset` {family[uuid]}).
   Gambar yang ada muka keluarga = tanda Keluarga sendiri.
A2 semak: setiap bulan grid gambar (sprite Drive, 100 sekeping). Mira ketik Keluarga / Kerja / Buang (doc `pertama/gmtag-<m>` {t{i: k|w|b|s}}).
   Salin: Keluarga -> PICTURES/PICS <y>/HARIAN <y>/<MM BLN>, Kerja -> MIRA/WORK ARCHIVE/WORK <y>/GAMBAR iPHONE/<MM BLN>,
   Buang -> album Photos "Buang (dari Studio)" (Mira padam sendiri dalam Photos). Tiada apa dipadam dari Photos oleh Mac.
   Hari ke-7 setiap bulan, bulan lepas disalin sendiri kalau Mira belum tekan Salin (tanda sedia ada sahaja).

Docs: people {faces[[uuid, bilangan, nama]], sprite}, gm-<YYYY-MM> {m, n, sprites[], items[[i, p|v, keluarga 0/1, hari]], copied{...}},
      gmindex {months[[m, n, copied]]}."""
import json, logging, os, re, shutil, sqlite3, subprocess, tempfile, threading, time

import pertama as PT

log = logging.getLogger("miracikcit")
HOME = os.path.dirname(os.path.abspath(__file__))
LIB = os.path.expanduser("~/Pictures/Photos Library.photoslibrary")
STATE = os.path.join(HOME, "gambar_state.json")
EPOCH = 978307200
CELL, COLS, PER = 150, 10, 100
ALBUM = "Buang (dari Studio)"
_st = {"tick": 0}


def _db():
    return sqlite3.connect("file:" + os.path.join(LIB, "database", "Photos.sqlite") + "?mode=ro", uri=True, timeout=20)


def _thumb_src(uuid):
    d = os.path.join(LIB, "resources", "derivatives")
    for p in (os.path.join(d, uuid[0], uuid + "_1_105_c.jpeg"), os.path.join(d, uuid[0], uuid + "_1_102_o.jpeg"),
              os.path.join(d, "masters", uuid[0], uuid + "_4_5005_c.jpeg")):
        if os.path.isfile(p):
            return p
    return None


def _merged(c):
    """person pk -> pk akhir (Photos gabung orang yang sama)."""
    m = dict(c.execute("select Z_PK, ZMERGETARGETPERSON from ZPERSON where ZMERGETARGETPERSON is not null").fetchall())
    def top(pk):
        seen = 0
        while pk in m and seen < 20:
            pk, seen = m[pk], seen + 1
        return pk
    return top


# ---------------------------------------------------------------- A1 muka
def _people(sheet, worker):
    from PIL import Image, ImageOps
    c = _db()
    # muka paling jelas setiap orang (ZKEYFACE selalunya kosong untuk kumpulan yang belum dinamakan)
    rows = c.execute("""select p.ZPERSONUUID, p.ZFACECOUNT, coalesce(p.ZDISPLAYNAME, ''), f.ZCENTERX, f.ZCENTERY, f.ZSIZE, a.ZUUID
                        from ZPERSON p
                        join ZDETECTEDFACE f on f.Z_PK = coalesce(p.ZKEYFACE, (select g.Z_PK from ZDETECTEDFACE g
                             where g.ZPERSONFORFACE = p.Z_PK order by g.ZQUALITY * g.ZSIZE desc limit 1))
                        join ZASSET a on a.Z_PK = f.ZASSETFORFACE
                        where p.ZMERGETARGETPERSON is null and p.ZFACECOUNT >= 5 and a.ZTRASHEDSTATE = 0
                        order by p.ZFACECOUNT desc limit 24""").fetchall()
    cell, cols = 160, 6
    sheet_im = Image.new("RGB", (cell * cols, cell * max(1, (len(rows) + cols - 1) // cols)), (235, 228, 230))
    faces = []
    for i, (pu, n, name, cx, cy, sz, au) in enumerate(rows):
        faces.append([pu, n, name])
        src = _thumb_src(au)
        if not src:
            continue
        try:
            im = ImageOps.exif_transpose(Image.open(src)).convert("RGB")
            W, H = im.size
            s = max(40, sz * W * 2.2)
            x, y = cx * W, (1 - cy) * H              # Photos kira Y dari bawah
            box = (int(x - s / 2), int(y - s / 2), int(x + s / 2), int(y + s / 2))
            sheet_im.paste(ImageOps.fit(im.crop(box), (cell, cell)), ((i % cols) * cell, (i // cols) * cell))
        except Exception:
            log.exception("muka %s", pu)
    out = os.path.join(tempfile.gettempdir(), "gm_people.jpg")
    sheet_im.save(out, "JPEG", quality=80)
    fid = PT._drive_folder(sheet, "GAMBAR")
    try:
        sp = worker.drive_upload(sheet, out, fid, name="muka.jpg")
    finally:
        os.remove(out)
    PT._put(sheet, "people", {"faces": faces, "sprite": sp, "cols": cols})
    return {"faces": len(faces)}


def _family(sheet):
    d = sheet.call("dget", path="pertama/gmset").get("doc") or {}
    return set(d.get("family") or [])


# ---------------------------------------------------------------- A2 bulan
def _assets(m):
    """Semua gambar / video Photos dalam bulan m (YYYY-MM), ikut masa."""
    c = _db()
    top = _merged(c)
    y, mo = map(int, m.split("-"))
    t0 = time.mktime((y, mo, 1, 0, 0, 0, 0, 0, -1)) - EPOCH
    t1 = time.mktime((y + (mo == 12), mo % 12 + 1, 1, 0, 0, 0, 0, 0, -1)) - EPOCH
    rows = c.execute("""select a.Z_PK, a.ZUUID, a.ZKIND, a.ZDATECREATED, a.ZDIRECTORY, a.ZFILENAME, coalesce(x.ZORIGINALFILENAME, a.ZFILENAME)
                        from ZASSET a left join ZADDITIONALASSETATTRIBUTES x on x.ZASSET = a.Z_PK
                        where a.ZTRASHEDSTATE = 0 and a.ZHIDDEN = 0 and a.ZDATECREATED >= ? and a.ZDATECREATED < ?
                        order by a.ZDATECREATED""", (t0, t1)).fetchall()
    pk2person = {}
    for apk, ppk in c.execute("select ZASSETFORFACE, ZPERSONFORFACE from ZDETECTEDFACE where ZPERSONFORFACE is not null and coalesce(ZHIDDEN,0) = 0"):
        pk2person.setdefault(apk, set()).add(top(ppk))
    uu = dict(c.execute("select Z_PK, ZPERSONUUID from ZPERSON").fetchall())
    out = []
    for apk, u, kind, dc, d, f, orig in rows:
        out.append({"u": u, "v": kind == 1, "t": dc + EPOCH, "dir": d, "file": f, "name": orig,
                    "p": sorted(uu.get(x, "") for x in pk2person.get(apk, ()))})
    return out


def _month(sheet, m, worker):
    from PIL import Image, ImageOps
    did = "gm-" + m
    PT._merge(sheet, did, {"m": m, "status": "scan", "pct": 3, "msg": "Membaca Photos"})
    A = _assets(m)
    fam = _family(sheet)
    st = _rj_state()
    st.setdefault("months", {})[m] = {"u": [a["u"] for a in A], "at": int(time.time())}
    _wj_state(st)
    fid = PT._drive_folder(sheet, "GAMBAR", m)
    sprites = []
    for k in range(0, len(A), PER):
        chunk = A[k:k + PER]
        im = Image.new("RGB", (CELL * COLS, CELL * ((len(chunk) + COLS - 1) // COLS)), (235, 228, 230))
        for i, a in enumerate(chunk):
            src = _thumb_src(a["u"])
            if not src:
                continue
            try:
                t = ImageOps.fit(ImageOps.exif_transpose(Image.open(src)).convert("RGB"), (CELL, CELL))
                im.paste(t, ((i % COLS) * CELL, (i // COLS) * CELL))
            except Exception:
                pass
        out = os.path.join(tempfile.gettempdir(), "gm_%s_%d.jpg" % (m, k // PER))
        im.save(out, "JPEG", quality=70)
        try:
            sprites.append(worker.drive_upload(sheet, out, fid, name="%02d.jpg" % (k // PER + 1)))
        finally:
            os.remove(out)
        PT._merge(sheet, did, {"pct": 5 + int(min(len(A), k + PER) / max(1, len(A)) * 90), "msg": "Gambar kecil %d / %d" % (min(len(A), k + PER), len(A))})
    items = [[i, "v" if a["v"] else "p", 1 if fam & set(a["p"]) else 0, int(time.strftime("%d", time.localtime(a["t"]))), 1 if a["p"] else 0]
             for i, a in enumerate(A)]
    cur = sheet.call("dget", path="pertama/" + did).get("doc") or {}
    PT._put(sheet, did, {"m": m, "status": "siap", "pct": 100, "msg": "", "n": len(A), "sprites": sprites, "cols": COLS,
                         "items": items, "copied": cur.get("copied") or {}, "built": int(time.time() * 1000)})
    _index(sheet)


def _refresh_fam(sheet, m):
    """Mira ubah senarai keluarga: kemas kini tanda keluarga tanpa bina semula gambar kecil."""
    cur = sheet.call("dget", path="pertama/gm-" + m).get("doc")
    if not cur or not cur.get("items"):
        return
    fam = _family(sheet)
    A = _assets(m)
    byu = {a["u"]: a for a in A}
    uu = _rj_state().get("months", {}).get(m, {}).get("u", [])
    for it in cur["items"]:
        a = byu.get(uu[it[0]]) if it[0] < len(uu) else None
        it[2] = 1 if a and fam & set(a["p"]) else 0
    PT._put(sheet, "gm-" + m, cur)


def _index(sheet):
    st = _rj_state()
    rows = []
    for m in sorted(st.get("months", {}), reverse=True):
        d = st["months"][m]
        rows.append([m, len(d.get("u", [])), d.get("copied", 0)])
    PT._put(sheet, "gmindex", {"months": rows[:24]})


def _rj_state():
    return PT._rj(STATE, {})


def _wj_state(d):
    PT._wj(STATE, d)


# ---------------------------------------------------------------- salin
def _free(path):
    if not os.path.exists(path):
        return path
    b, e = os.path.splitext(path)
    n = 2
    while os.path.exists("%s (%d)%s" % (b, n, e)):
        n += 1
    return "%s (%d)%s" % (b, n, e)


def _osa(script):
    r = subprocess.run(["/usr/bin/osascript", "-e", script], capture_output=True, text=True, timeout=600)
    if r.returncode != 0:
        if "-1743" in r.stderr or "not allowed" in r.stderr.lower():
            raise RuntimeError("Mac mini perlu izin buka Photos: tekan OK / Allow pada skrin Mac mini, kemudian cuba lagi")
        raise RuntimeError("Photos: " + r.stderr.strip()[-200:])
    return r.stdout


def _export(uuids, tmp):
    """Fail asal yang hanya ada dalam iCloud: minta Photos muat turun dan export (asal, tanpa ubah)."""
    ids = ", ".join('media item id "%s/L0/001"' % u for u in uuids)
    _osa('tell application "Photos" to export {%s} to (POSIX file "%s" as alias) with using originals' % (ids, tmp))


def _copy1(src, dst):
    shutil.copyfile(src, dst + ".part")
    try:
        shutil.copystat(src, dst + ".part")
    except OSError:
        pass
    os.replace(dst + ".part", dst)


def _copy(sheet, m, auto=False):
    PT._need_disk()
    did = "gm-" + m
    cur = sheet.call("dget", path="pertama/" + did).get("doc") or {}
    tags = (sheet.call("dget", path="pertama/gmtag-" + m).get("doc") or {}).get("t") or {}
    st = _rj_state()
    ms = st.get("months", {}).get(m)
    if not ms or not cur.get("items"):
        raise RuntimeError("Bulan %s belum dibina" % m)
    A = {a["u"]: a for a in _assets(m)}
    done = set(ms.get("done", []))
    y, mo = m.split("-")
    sub = "%s %s" % (mo, PT.BULAN[int(mo) - 1])
    dest = {"k": "PICTURES/PICS %s/HARIAN %s/%s" % (y, y, sub), "w": "MIRA/WORK ARCHIVE/WORK %s/GAMBAR iPHONE/%s" % (y, sub)}
    todo, bin_ = [], []
    for it in cur["items"]:
        i = it[0]
        tag = tags.get(str(i)) or ("k" if it[2] else "")
        u = ms["u"][i] if i < len(ms["u"]) else None
        if not u or u in done or u not in A:
            continue
        if tag in dest:
            todo.append((u, tag))
        elif tag == "b":
            bin_.append(u)
    n, k = 0, 0
    tmp = tempfile.mkdtemp(prefix="gm_")
    try:
        for u, tag in todo:
            k += 1
            a = A[u]
            d = os.path.join(PT.DISK, dest[tag])
            os.makedirs(d, exist_ok=True)
            srcs = []
            orig = os.path.join(LIB, "originals", a["dir"] or "", a["file"] or "")
            if os.path.isfile(orig):
                srcs.append((orig, a["name"]))
                live = os.path.splitext(orig)[0] + "_3.mov"
                if os.path.isfile(live):
                    srcs.append((live, os.path.splitext(a["name"])[0] + ".MOV"))
            else:
                one = os.path.join(tmp, u)
                os.makedirs(one, exist_ok=True)
                _export([u], one)
                srcs = [(os.path.join(one, f), f) for f in os.listdir(one)]
            for s, name in srcs:
                _copy1(s, _free(os.path.join(d, name)))
            if srcs:
                done.add(u)
                n += 1
            if k % 20 == 0:
                ms["done"] = sorted(done)
                _wj_state(st)
                PT._merge(sheet, did, {"status": "copy", "pct": int(k / len(todo) * 100), "msg": "Menyalin %d / %d" % (k, len(todo))})
        if bin_:
            _osa('tell application "Photos"\nif not (exists album "%s") then make new album named "%s"\nadd {%s} to album "%s"\nend tell'
                 % (ALBUM, ALBUM, ", ".join('media item id "%s/L0/001"' % u for u in bin_), ALBUM))
    finally:
        shutil.rmtree(tmp, ignore_errors=True)
        ms["done"] = sorted(done)
        ms["copied"] = len(done)
        _wj_state(st)
    copied = {"n": len(done), "at": int(time.time() * 1000), "auto": auto, "bin": len(bin_)}
    PT._merge(sheet, did, {"status": "siap", "pct": 100, "msg": "", "copied": copied})
    _index(sheet)
    return {"copied": n, "bin": len(bin_)}


# ---------------------------------------------------------------- auto + job
def quick(sheet, worker):
    """Sejam sekali: 1 hb = bina grid bulan lepas; 7 hb = salin bulan lepas kalau Mira belum tekan Salin."""
    if time.time() - _st["tick"] < 3600:
        return
    _st["tick"] = time.time()
    lt = time.localtime()
    y, mo = (lt.tm_year, lt.tm_mon - 1) if lt.tm_mon > 1 else (lt.tm_year - 1, 12)
    m = "%04d-%02d" % (y, mo)
    st = _rj_state()
    ms = st.get("months", {}).get(m)
    if not ms:
        PT._start("gm-" + m, _month, sheet, m, worker)
    elif lt.tm_mday >= 7 and not ms.get("auto") and PT._mounted() and _family(sheet):
        ms["auto"] = int(time.time())
        _wj_state(st)
        PT._start("gmcopy-" + m, _copy, sheet, m, True)


def _ok_m(m):
    if not re.match(r"^20\d\d-(0[1-9]|1[0-2])$", str(m or "")):
        raise RuntimeError("bulan tak sah")
    return m


def job_gm_people(inp, sheet, cfg=None, worker=None):
    return _people(sheet, worker)


def job_gm_month(inp, sheet, cfg=None, worker=None):
    return PT._start("gm-" + _ok_m(inp.get("m")), _month, sheet, inp["m"], worker)


def job_gm_fam(inp, sheet, cfg=None, worker=None):
    """Lepas Mira ubah senarai keluarga: tanda keluarga semua bulan dikemas kini."""
    for m in _rj_state().get("months", {}):
        _refresh_fam(sheet, m)
    return {"ok": True}


def job_gm_copy(inp, sheet, cfg=None, worker=None):
    PT._need_disk()
    return PT._start("gmcopy-" + _ok_m(inp.get("m")), _copy, sheet, inp["m"], False)
