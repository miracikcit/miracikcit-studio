#!/usr/bin/env python3
"""Footage › Best clips (18 Dis 2026, Pusingan 1 "Studio di Mac + Footage"). 0 token.

Mira (18 Dis): Best clips = markah `cantik` 3 yang Claude beri sendiri dalam ~/Movies/B-ROLL LIBRARY/desc.json
(Mira tak tanda bintang). Klip ber-`awas` atau yang Mira buang dalam Tapis tak masuk. Mira cuma tekan buang dalam Studio.
TUNJUK sahaja: fail asal tak dipindah / dipadam / dinamakan semula. Salinan yang dibuat:
  - gambar kecil 144x256 (cache footlib_cache/<id>.jpg) -> sprite JPEG 100 sekeping di Drive studio/FOOTAGE/BEST
  - pratonton 360x640 pendek (klip tanpa salinan Drive) -> Drive studio/FOOTAGE/BEST/PREVIEW
  - "Used in": nama projek yang guna klip tu (project.json dalam CLAUDE EDITS, padan ikut nama fail / potongan rawseg)

Docs (koleksi `footlib`): idx {n, sprites[], cols, per, built, skipped}, c-<k> {part, clips[[id, sprite_i, tempat, desc, kat, shot, len, prev, used[], src (nama rakaman asal: klip satu rakaman dikumpul)]]}.
Doc `footlib/rm` {ids[]} ditulis Studio bila Mira tekan "Not good · remove" (skrip tak sentuh).

  python3 footlib.py build        bina / kemaskini (klip yang dah ada cache tak dibuat semula)
  python3 footlib.py build --dry  kira sahaja, tiada upload
"""
import hashlib, json, os, re, subprocess, sys, tempfile, time, urllib.request, mimetypes

HOME = os.path.expanduser("~/MiracikcitTranscribe")
CFG = json.load(open(os.path.join(HOME, "config.json")))
CACHE = os.path.join(HOME, "footlib_cache")
STATE = os.path.join(HOME, "footlib_state.json")
EDITS = os.path.expanduser("~/Desktop/WORK 2026/CLAUDE EDITS")
FF = "/opt/homebrew/bin/ffmpeg" if os.path.exists("/opt/homebrew/bin/ffmpeg") else "ffmpeg"
W, H, COLS, PER = 144, 256, 10, 100
sys.path.insert(0, os.path.expanduser("~/.claude/assets/cut-tools"))
import kapsyen  # noqa: E402


def call(action, **kw):
    body = json.dumps(dict(kw, key=CFG["key"], action=action)).encode()
    req = urllib.request.Request(CFG["sheet_url"], data=body, headers={"Content-Type": "application/json"})
    with urllib.request.urlopen(req, timeout=120) as r:
        out = json.loads(r.read().decode())
    if not out.get("ok"):
        raise RuntimeError(str(out.get("error")))
    return out


def put(did, data):
    data = dict(data, updated=int(time.time() * 1000))
    if len(json.dumps(data, ensure_ascii=False)) > 48000:
        raise RuntimeError("doc %s terlalu besar" % did)
    call("dset", path="footlib/" + did, data=data)


def upload(path, parent, name):
    size = os.path.getsize(path)
    mime = mimetypes.guess_type(path)[0] or "application/octet-stream"
    url = call("rstart", name=name, parent=parent, size=size, mime=mime)["url"]
    with open(path, "rb") as fh:
        req = urllib.request.Request(url, data=fh, method="PUT", headers={"Content-Length": str(size), "Content-Type": mime})
        with urllib.request.urlopen(req, timeout=600) as r:
            return json.loads(r.read().decode())["id"]


def folder(*path):
    return call("dpath", base="studio", path=list(path), share=True)["id"]


def rj(p, d):
    try:
        return json.load(open(p))
    except Exception:
        return d


def wj(p, d):
    tmp = p + ".tmp"
    json.dump(d, open(tmp, "w"), ensure_ascii=False)
    os.replace(tmp, p)


def cid(k):
    return hashlib.sha1(k.encode()).hexdigest()[:10]


def sigs(c):
    """Nama fail yang mungkin muncul dalam project.json bila klip ni dipakai."""
    out = {os.path.basename(c.get("path") or c.get("fail") or "")}
    a = c.get("asal")
    if a:
        out.add("%s_%g.mp4" % (os.path.splitext(os.path.basename(a["rel"]))[0], float(a["a"])))
    return {s for s in out if s}


def used_map():
    """{nama fail: set(nama projek)} dari semua project.json dalam CLAUDE EDITS (Mac)."""
    m = {}
    for d, dirs, fs in os.walk(EDITS):
        dirs[:] = [x for x in dirs if not x.startswith(".") and x not in ("node_modules", "rawseg", "videos")]
        if "project.json" not in fs:
            continue
        try:
            pj = json.load(open(os.path.join(d, "project.json")))
        except Exception:
            continue
        rel = os.path.relpath(d, EDITS).split(os.sep)
        name = rel[1] if len(rel) > 1 else rel[0]          # folder projek (cth GENTING, Tjean Blender)
        name = re.sub(r"^\d{2}\.\s*", "", name)
        for cl in pj.get("clips") or []:
            f = os.path.basename(str(cl.get("file") or ""))
            if f:
                m.setdefault(f, set()).add(name)
    return m


def thumb(c, out):
    if not c.get("path") or not os.path.exists(c["path"]):
        return False
    t = float(c.get("in0") or 0) + max(0.0, float(c.get("len") or 0) / 2)
    vf = "scale=%d:%d:force_original_aspect_ratio=increase,crop=%d:%d" % (W, H, W, H)
    subprocess.run([FF, "-y", "-loglevel", "error", "-ss", "%.2f" % t, "-i", c["path"], "-frames:v", "1", "-vf", vf, "-q:v", "4", out],
                   timeout=90)
    return os.path.isfile(out) and os.path.getsize(out) > 500


def preview(c, out):
    a, n = float(c.get("in0") or 0), min(10.0, float(c.get("len") or 6) or 6)
    vf = "scale=360:640:force_original_aspect_ratio=increase,crop=360:640"
    subprocess.run([FF, "-y", "-loglevel", "error", "-ss", "%.2f" % a, "-t", "%.2f" % n, "-i", c["path"], "-vf", vf,
                    "-c:v", "libx264", "-preset", "veryfast", "-crf", "30", "-pix_fmt", "yuv420p", "-an", "-movflags", "+faststart", out],
                   timeout=180)
    return os.path.isfile(out) and os.path.getsize(out) > 2000


def build(dry=False):
    os.makedirs(CACHE, exist_ok=True)
    st = rj(STATE, {"prev": {}})
    desc = kapsyen.load_desc()
    by = {c["kunci"]: c for c in kapsyen.clips()}
    used = used_map()
    pick, skipped = [], {"awas": 0, "tiada": 0}
    for k, v in desc.items():
        if int(v.get("cantik") or 0) != 3:
            continue
        c = by.get(k)
        if not c:
            skipped["tiada"] += 1
            continue
        if kapsyen.awas(c, v):
            skipped["awas"] += 1
            continue
        i = cid(k)
        tp = os.path.join(CACHE, i + ".jpg")
        if not os.path.exists(tp):
            c = kapsyen.buka(c)
            if dry or not thumb(c, tp):
                skipped["tiada"] += 0 if dry else 1
                if not dry:
                    continue
        pick.append((i, k, c, v))
    print("Best clips: %d (awas %d, fail tiada %d)" % (len(pick), skipped["awas"], skipped["tiada"]))
    if dry:
        return
    # pratonton: guna salinan Drive klip Final kalau ada, kalau tiada potong 360x640 sekali sahaja
    pf = None
    for n, (i, k, c, v) in enumerate(pick):
        if c.get("drive") or st["prev"].get(i):
            continue
        c2 = kapsyen.buka(c)
        if not c2.get("path") or not os.path.exists(c2["path"]):
            continue
        pf = pf or folder("FOOTAGE", "BEST", "PREVIEW")
        out = os.path.join(tempfile.gettempdir(), "fl_%s.mp4" % i)
        try:
            if preview(c2, out):
                st["prev"][i] = upload(out, pf, i + ".mp4")
                wj(STATE, st)
                print("  pratonton %d/%d" % (n + 1, len(pick)))
        finally:
            if os.path.exists(out):
                os.remove(out)
    # sprite: susun ikut tempat, kemudian nombor klip
    from PIL import Image
    pick.sort(key=lambda r: (r[2].get("tempat") or "", r[2].get("nn") or 0))
    sig = hashlib.sha1("|".join(r[0] for r in pick).encode()).hexdigest()[:12]
    sprites = st.get("sprites") if st.get("sig") == sig else None
    if not sprites:
        sf, sprites = folder("FOOTAGE", "BEST"), []
        for s in range(0, len(pick), PER):
            chunk = pick[s:s + PER]
            im = Image.new("RGB", (W * COLS, H * ((len(chunk) + COLS - 1) // COLS)), (228, 214, 203))
            for j, r in enumerate(chunk):
                try:
                    im.paste(Image.open(os.path.join(CACHE, r[0] + ".jpg")).convert("RGB").resize((W, H)), ((j % COLS) * W, (j // COLS) * H))
                except Exception:
                    pass
            out = os.path.join(tempfile.gettempdir(), "fl_sprite_%d.jpg" % (s // PER))
            im.save(out, "JPEG", quality=74)
            try:
                sprites.append(upload(out, sf, "best_%s_%02d.jpg" % (time.strftime("%Y%m%d"), s // PER + 1)))
            finally:
                os.remove(out)
        st.update(sig=sig, sprites=sprites)
        wj(STATE, st)
    rows = []
    for n, (i, k, c, v) in enumerate(pick):
        u = sorted({p for s in sigs(c) for p in used.get(s, ())})
        rows.append([i, n, c.get("tempat") or v.get("tempat") or "", v.get("desc") or "", v.get("kat") or "", v.get("shot") or "",
                     round(float(c.get("len") or 0), 1), c.get("drive") or st["prev"].get(i) or "", u,
                     os.path.splitext(os.path.basename(c.get("raw") or (c.get("asal") or {}).get("rel") or c.get("fail") or ""))[0]])
    parts, cur, size = [], [], 0
    for r in rows:
        s = len(json.dumps(r, ensure_ascii=False)) + 1
        if cur and size + s > 40000:
            parts.append(cur)
            cur, size = [], 0
        cur.append(r)
        size += s
    if cur:
        parts.append(cur)
    old = (call("dget", path="footlib/idx").get("doc") or {}).get("parts", 0)
    for k2, p in enumerate(parts, 1):
        put("c-%d" % k2, {"part": k2, "clips": p})
    for k2 in range(len(parts) + 1, (old or 0) + 1):
        call("dset", path="footlib/c-%d" % k2, data=None)
    put("idx", {"n": len(rows), "parts": len(parts), "sprites": sprites, "cols": COLS, "per": PER, "cell": [W, H],
                "built": int(time.time() * 1000), "skipped": skipped})
    print("Siap: %d klip, %d sprite, %d bahagian" % (len(rows), len(sprites), len(parts)))


if __name__ == "__main__":
    if sys.argv[1:2] == ["build"]:
        build(dry="--dry" in sys.argv)
    else:
        print(__doc__)
