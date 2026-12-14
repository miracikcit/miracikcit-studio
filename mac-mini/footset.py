#!/usr/bin/env python3
"""footset.py (14 Dis 2026, Mira lulus Lakaran 2 claude.ai/artifact/MxEbh7dTbjWMshhX5bBVxc + thumbnail setiap video). 0 token.

Peraturan Mira: satu projek = satu folder yang TERBUKA sampai EDIT NOW. iPhone dulu, kamera dulu, atau salah satu sahaja: semua masuk folder sama.
  ~/Desktop/FOOTAGE/<keyword>/   Mira letak sendiri, atau klip kamera yang disalin sendiri bila kabel dicucuk (folder `Kamera <tarikh>`)
  -> padan (1. nama folder 2. tulisan pada kotak dalam klip, bin/ocr) -> pindah ke CLAUDE EDITS/<folder utama>/<projek>
AirDrop dari kad Studio TAK disentuh (airdrop.py, terus ke folder projek). Modul ni hanya urus folder FOOTAGE + kamera + gambar kecil.

Tiada tekaan: lebih satu padanan / tiada padanan = tunggu Mira tekan (widget atau Studio). Projek dah tutup (sesi edit / One Shoot /
Make New Video dah mula): keyword yang Mira taip = folder `<projek> Batch N`; padanan dari tulisan kotak = tanya.

Widget (Maskot.app, web/footage.html) baca   UI/state.json + UI/th/*.jpg, tulis arahan UI/cmd/*.json
Studio baca doc sync/footset {cam, wait[], at} dan footset/<id projek> {key, n, files[], sprite}; arahan = job fs_cmd (sama bentuk dengan widget)
Arahan: {op:put,gid,stage,name} {op:name,gid,name} {op:join,gid,key} {op:out,key,f} {op:undo,id} {op:eject}
"""
import hashlib, json, logging, os, re, shutil, subprocess, threading, time
from collections import Counter

log = logging.getLogger("transcribe")
HOME = os.path.dirname(os.path.abspath(__file__))
FOOT = os.path.expanduser("~/Desktop/FOOTAGE")
ROOT = os.path.expanduser("~/Desktop/WORK 2026/CLAUDE EDITS")
UI = os.path.expanduser("~/Library/Application Support/Maskot/footage")
VOLS = "/Volumes"
CLIP = "PRIVATE/M4ROOT/CLIP"
STATE = os.path.join(HOME, "footset_state.json")
VIDEO, IMAGE, AUDIO = (".mp4", ".mov", ".m4v"), (".jpg", ".jpeg", ".heic", ".png"), (".m4a", ".mp3", ".wav", ".aac")
CAM_SINCE = 1797206400          # 14 Dis 2026 8:00 pagi: klip kamera sebelum ni dah diurus Mira sendiri, jangan salin semula
EVERY, STILL, GAP = 3, 15, 30 * 60
FREE = 15e9                     # jangan salin kalau ruang Mac tinggal bawah ni
UNDO = 7 * 86400
SHOW = 14 * 86400               # projek yang footagenya berubah dalam 14 hari ditunjuk
STAGES = ("01. HARD SELL", "05. CREATIVE")       # folder untuk projek BARU (peraturan tetap Mira)
STG = re.compile(r"^0[1-5]\. ")
BULAN = "Jan Feb Mac Apr Mei Jun Jul Ogos Sep Okt Nov Dis".split()
UMUM = set("""about also apply baby back battery best black blue body book bottle brand brown cable camera care caution charge charger china clean
 cleaner coffee color colour contains content contents cook cooking cotton cover creative cream crisp cuts daily dapur dash dashcam design digital
 dish door drawer dryer easy electric family fast faster feature features food free fresh from fryer full glass green guide hair hand handle hard
 heat high home hotel house instruction instructions inside italy japan keep kitchen large light made malaysia manual meal meals meat mini model
 more mother multi natural only open original oven pack pcs please plus power premium press product products pure quality quantity quick rated
 recipe roast rumah safe safety self sell serving set shop size sized small smart soft speed start steel stop storage storing store super switch
 temperature this time tour toxic trash type unit use user video vlog volt voltage warning warranty wash water white wireless with your batch
 containers container container model serial series number anak bila buat benda cuti hari kemas pasang tanam""".split())

_lock, _satu = threading.RLock(), threading.Lock()
_on = threading.Event()
_sz, _meta, _docs = {}, {}, {"t": 0, "u": 0, "d": {}}
_cam = {"busy": False}
_push = {"sig": {}, "wait": {}}
_ocr = {}
_had = {"n": 0}
_mula = {}                                               # key -> masa run_edit_now mula (worker.py)
_sig = {"ui": None}


# ---------- keadaan ----------
def _load():
    try:
        return json.load(open(STATE, encoding="utf-8"))
    except Exception:
        return {}


def _write(p, d):
    os.makedirs(os.path.dirname(p), exist_ok=True)
    tmp = p + ".tmp"
    with open(tmp, "w", encoding="utf-8") as fh:
        json.dump(d, fh, ensure_ascii=False)
    os.replace(tmp, p)


def _edit(fn):
    with _lock:
        st = _load()
        r = fn(st)
        _write(STATE, st)
        return r


def sid(key):
    return "ed-f-" + re.sub(r"[^a-z0-9]+", "", str(key).lower())[:40]


def nrm(s):
    return re.sub(r"[^a-z0-9]+", "", str(s or "").lower())


def asas(name):
    """Nama tanpa ` Batch N`."""
    m = re.match(r"^(.*?)\s+batch\s+(\d+)$", str(name).strip(), re.I)
    return (m.group(1), int(m.group(2))) if m else (str(name).strip(), 1)


# ---------- satu fail: maklumat + gambar kecil ----------
def _bin(n):
    for p in ("/opt/homebrew/opt/ffmpeg-full/bin/" + n, "/opt/homebrew/bin/" + n, shutil.which(n) or ""):
        if p and os.path.exists(p):
            return p
    return n


def _src(name, tags=None):
    n, t = name.upper(), " ".join(str(v) for v in (tags or {}).values()).upper()
    if re.match(r"^C\d{4}(_\d+)?\.MP4$", n) or "XAVC" in t:
        return "Kamera"
    if "DJI" in n or "DJI" in t:
        return "DJI"
    if n.startswith("IMG_") or "APPLE" in t or "IPHONE" in t:
        return "iPhone"
    return "Lain"


def meta(p, had=False):
    """{dur, at, src, th, ok}. Disimpan ikut laluan + saiz + masa ubah. ok = 0: fail tak boleh dibuka (belum habis disalin / rosak)."""
    try:
        s = os.stat(p)
    except OSError:
        return None
    k = hashlib.sha1(("%s|%d|%d" % (os.path.basename(p), s.st_size, int(s.st_mtime))).encode()).hexdigest()[:16]
    if k in _meta:
        return _meta[k]
    if had:                                # projek lama: paling banyak 15 fail baru dibaca setiap pusingan, supaya FOOTAGE tak menunggu
        if _had["n"] <= 0:
            return {"dur": 0, "at": int(s.st_mtime), "src": _src(os.path.basename(p)), "th": "", "ok": 1, "img": int(p.lower().endswith(IMAGE)), "lagi": 1}
        _had["n"] -= 1
    img = p.lower().endswith(IMAGE)
    m = {"dur": 0, "at": int(s.st_mtime), "src": _src(os.path.basename(p)), "th": "", "ok": 1, "img": int(img)}
    if not img:
        try:
            r = subprocess.run([_bin("ffprobe"), "-v", "error", "-show_entries", "format=duration:format_tags", "-of", "json", p], capture_output=True, text=True, timeout=40)
            f = json.loads(r.stdout or "{}").get("format") or {}
            m["dur"] = round(float(f.get("duration") or 0), 1)
            m["src"] = _src(os.path.basename(p), f.get("tags"))
            t = ((f.get("tags") or {}).get("creation_time") or "")[:19]
            if t:
                import calendar
                m["at"] = calendar.timegm(time.strptime(t, "%Y-%m-%dT%H:%M:%S"))
        except Exception:
            pass
        if m["dur"] <= 0:
            return dict(m, ok=0)           # tak disimpan: cuba lagi pusingan depan
    th = os.path.join(UI, "th", k + ".jpg")
    if not os.path.exists(th):
        os.makedirs(os.path.dirname(th), exist_ok=True)
        tmp = th + ".tmp.jpg"
        cmd = ["/usr/bin/sips", "-s", "format", "jpeg", "-Z", "240", p, "--out", tmp] if img else \
              [_bin("ffmpeg"), "-y", "-v", "error", "-ss", str(round(min(m["dur"] * .35, 20), 1)), "-i", p, "-frames:v", "1", "-vf", "scale='if(gt(iw,ih),240,-2)':'if(gt(iw,ih),-2,240)'", "-q:v", "5", tmp]
        try:
            subprocess.run(cmd, capture_output=True, timeout=60)
            if os.path.getsize(tmp) > 0:
                os.replace(tmp, th)
        except Exception:
            pass
    m["th"] = k + ".jpg" if os.path.exists(th) else ""
    _meta[k] = m
    return m


def _files(folder, deep=False):
    out = []
    for d, sub, fs in os.walk(folder):
        sub[:] = [x for x in sub if not x.startswith(".")] if deep else []
        out += [os.path.join(d, f) for f in fs if not f.startswith(".") and f.lower().endswith(VIDEO + IMAGE + AUDIO)]
    return sorted(out)


def _still(p, now):
    """Fail dah habis disalin: saiz tak berubah antara dua semakan dan senyap STILL saat."""
    try:
        s = os.stat(p)
    except OSError:
        return False
    old = _sz.get(p)
    _sz[p] = s.st_size
    return old == s.st_size and s.st_size > 0 and now - max(s.st_ctime, 0) >= STILL


def rows(paths, had=False):
    """Senarai untuk dipapar: satu baris setiap video / gambar, ikut masa rakaman."""
    out = []
    for p in paths:
        if p.lower().endswith(AUDIO):
            continue
        m = meta(p, had)
        if m:
            out.append({"f": os.path.basename(p), "p": p, "th": m["th"], "dur": m["dur"], "src": m["src"], "at": m["at"], "img": m.get("img", 0), "ok": m["ok"], **({"lagi": 1} if m.get("lagi") else {})})
    return sorted(out, key=lambda r: (r["at"], r["f"]))


def kurang(rs):
    """Nombor kamera yang terlangkau antara klip pertama dan terakhir (mungkin belum masuk, mungkin Mira dah padam)."""
    n = sorted({int(m.group(1)) for r in rs for m in [re.match(r"^C(\d{4})", r["f"].upper())] if m and r["src"] == "Kamera"})
    if len(n) < 2 or n[-1] - n[0] > 60:
        return []
    return ["C%04d" % i for i in range(n[0], n[-1]) if i not in n][:12]


# ---------- kamera (kabel / pembaca kad) ----------
def _cards():
    out = []
    try:
        for v in os.listdir(VOLS):
            d = os.path.join(VOLS, v, CLIP)
            if not v.startswith(".") and not os.path.islink(os.path.join(VOLS, v)) and os.path.isdir(d):
                out.append((os.path.join(VOLS, v), d))
    except OSError:
        pass
    return out


def _cam_new(d, st):
    seen, out = set(st.get("cam") or []), []
    for f in sorted(os.listdir(d)):
        p = os.path.join(d, f)
        if f.startswith(".") or not f.lower().endswith(".mp4"):
            continue
        s = os.stat(p)
        if s.st_mtime >= CAM_SINCE and "%s|%d|%d" % (f, s.st_size, int(s.st_mtime)) not in seen and s.st_size > 0:
            out.append((p, f, s.st_size, s.st_mtime))
    return sorted(out, key=lambda x: x[3])


def _cam_copy(vol, L):
    tot, done, t = sum(x[2] for x in L), 0, 0
    _cam.update(busy=True, n=len(L), i=0, pct=0, msg="", st="salin", vol=vol)
    try:
        if shutil.disk_usage(FOOT).free - tot < FREE:
            _cam.update(st="penuh", need=round((tot + FREE) / 1e9))
            return
        last, dest = None, None
        for k, (p, f, size, mt) in enumerate(L):
            start = mt - size / 6.6e6                      # anggaran masa mula rakam (XAVC ~6.6 MB sesaat)
            if last is None or start - last > GAP:         # sesi rakaman lain = folder lain
                x = time.localtime(start)
                dest = os.path.join(FOOT, "Kamera %d %s %02d.%02d" % (x.tm_mday, BULAN[x.tm_mon - 1], x.tm_hour, x.tm_min))
            last = mt
            os.makedirs(dest, exist_ok=True)
            out, tmp = os.path.join(dest, f), os.path.join(dest, "." + f + ".part")
            if not (os.path.exists(out) and os.path.getsize(out) == size and abs(os.path.getmtime(out) - mt) < 2):
                with open(p, "rb") as a, open(tmp, "wb") as b:
                    while True:
                        c = a.read(8 << 20)
                        if not c:
                            break
                        b.write(c)
                        done += len(c)
                        _cam.update(i=k, pct=int(done * 100 / max(1, tot)))
                if os.path.getsize(tmp) != size:
                    raise OSError("salinan tak lengkap: " + f)
                os.utime(tmp, (mt, mt))
                n = 2
                while os.path.lexists(out):
                    out = os.path.join(dest, "%s_%d.MP4" % (f[:-4], n))
                    n += 1
                os.replace(tmp, out)
            _edit(lambda st: st.__setitem__("cam", (st.get("cam") or [])[-4000:] + ["%s|%d|%d" % (f, size, int(mt))]))
        _cam.update(st="siap", pct=100, i=len(L))
        log.info("Footset: %d klip kamera disalin", len(L))
    except OSError as e:                                   # kabel tercabut: .part dibuang, sambung bila dicucuk semula
        _cam.update(st="putus", msg=str(e)[:120], t=time.time(), next=time.time() + 20)
        log.warning("Footset: salin kamera terputus (%s)", str(e)[:120])
        try:
            for q in os.listdir(dest or FOOT):
                if q.endswith(".part") and q.startswith("."):
                    os.remove(os.path.join(dest, q))
            if dest and not _files(dest):
                os.rmdir(dest)
        except OSError:
            pass
    finally:
        _cam["busy"] = False


def camera():
    if _cam["busy"]:
        return
    c = _cards()
    if not c:
        if _cam.get("st") and (_cam["st"] != "putus" or time.time() - _cam.get("t", 0) > 6 * 3600):
            _cam.clear()
            _cam["busy"] = False
        return
    vol, d = c[0]
    try:
        L = _cam_new(d, _load())
    except OSError:
        return
    if L and time.time() < _cam.get("next", 0):
        return
    if L and (_cam.get("st") != "penuh" or shutil.disk_usage(FOOT).free - sum(x[2] for x in L) >= FREE):
        _cam["busy"] = True
        threading.Thread(target=_cam_copy, args=(vol, L), daemon=True).start()
    elif not L:
        if _cam.get("st") != "siap":
            _cam.update(st="kosong")
        _cam["vol"] = vol


# ---------- projek ----------
def docs(sheet, force=False, gap=240):
    if force or time.time() - _docs["t"] > gap:
        try:
            r = sheet.call("pull", since=_docs["u"], skip=["edx/", "ftap/", "gaya/", "broll/", "brm/"])
            for x in r.get("docs") or []:
                _docs["u"] = max(_docs["u"], x.get("u") or 0)
                if re.match(r"^(editor|oneshoot|nvst|sb|items)/", x["p"]):
                    if x.get("d"):
                        _docs["d"][x["p"]] = x["d"]
                    else:
                        _docs["d"].pop(x["p"], None)
            _docs["t"] = time.time()
            _docs["ok"] = 1
        except Exception as e:
            _docs["t"] = time.time() - gap + 30
            log.warning("Footset: tak dapat baca Studio (%s)", str(e)[:80])
            if force:
                raise
    return _docs["d"]


def tutup(key):
    """'' = folder masih terbuka. Selain tu sebab dah tutup (Claude dah mula / video dah siap)."""
    D, i = _docs["d"], sid(key)
    if time.time() - _mula.get(key, 0) < 600:              # EDIT NOW baru ditekan, rekod Studio belum sampai
        return "edit"
    for p, e in D.items():
        if p.startswith("editor/") and (p == "editor/" + i or str(e.get("folder") or "").split("#")[0] == key):
            if e.get("sessionAt") or e.get("chat") or e.get("parts") or e.get("status") in ("Siap", "Dibuang", "Storyboard", "Draf"):
                return "siap" if e.get("status") in ("Siap", "Dibuang") else "edit"
    o = D.get("oneshoot/" + i) or {}
    if o.get("st") and not o.get("closed"):
        return "edit"
    if (D.get("nvst/" + i) or {}).get("st") in ("go", "open"):
        return "edit"
    s = D.get("sb/" + i) or {}
    if s.get("status") in ("proses", "sedia") and not s.get("hidden"):
        return "edit"
    return ""


def projek():
    """[{key, stage, name, names[]}] semua folder projek dalam 01-05."""
    title = {}
    for p, d in _docs["d"].items():
        if p.startswith("items/") and "/" in str(d.get("folder") or ""):
            title.setdefault(d["folder"], []).append(d.get("title") or "")
    out = []
    for s in sorted(os.listdir(ROOT)):
        if not STG.match(s) or not os.path.isdir(os.path.join(ROOT, s)):
            continue
        for n in sorted(os.listdir(os.path.join(ROOT, s))):
            if n.startswith(".") or n.upper().startswith("POV ") or n in ("videos", "tayar-edit") or not os.path.isdir(os.path.join(ROOT, s, n)):
                continue
            out.append({"key": s + "/" + n, "stage": s, "name": n, "names": [n] + title.get(s + "/" + n, [])})
    return out


def padan_nama(kw, P):
    """Projek yang namanya sepadan dengan keyword. Tepat dulu, kemudian keyword di dalam nama (atau sebaliknya)."""
    k = nrm(kw)
    if len(k) < 3:
        return []
    tepat = [p for p in P if any(nrm(n) == k for n in p["names"])]
    return tepat or [p for p in P if any(len(nrm(n)) >= 4 and (k in nrm(n) or nrm(n) in k) for n in p["names"])]


def padan_teks(words, nf, P):
    """Projek yang namanya tertulis pada kotak dalam klip. Perlu 2 perkataan nama, atau 1 perkataan khas yang kerap nampak."""
    L = []
    for p in P:
        t = {w for n in p["names"] for w in re.findall(r"[a-z0-9]{4,}", n.lower()) if w not in UMUM and not w.isdigit()}
        hit = {w for w in t if words.get(w, 0) >= 2}
        if hit and (len(hit) > 1 or words[next(iter(hit))] >= max(4, nf * .06)):
            L.append((hit, p))
    # projek yang padanannya cuma sebahagian projek lain (cth "ninja" dalam "ninja crispi") gugur; produk LAIN yang turut nampak = kekal, jadi Mira ditanya
    return [p for h, p in L if not any(h < h2 for h2, _ in L)]


def pilih(C, rec=0):
    """Dari padanan: (projek, 'masuk') satu yang terbuka | (projek, 'tutup') semua dah tutup | (senarai, 'tanya')."""
    buka = [p for p in C if not tutup(p["key"])]
    if len(buka) > 1:
        b = {nrm(asas(p["name"])[0]) for p in buka}
        nb = [asas(p["name"])[1] for p in buka]
        if len(b) == 1 and nb.count(max(nb)) == 1:         # nama sama, batch lain: yang terbaru
            buka = [max(buka, key=lambda p: asas(p["name"])[1])]
        elif rec:                                          # nama hampir sama: hari rakaman jadi pembantu
            h = [p for p in buka if any(abs(r["at"] - rec) < 12 * 3600 for r in rows(_files(os.path.join(ROOT, p["key"]))))]
            buka = h if len(h) == 1 else buka
    if len(buka) == 1:
        return buka[0], "masuk"
    if buka:
        return buka, "tanya"
    return (max(C, key=lambda p: asas(p["name"])[1]), "tutup") if C and len({nrm(asas(p["name"])[0]) for p in C}) == 1 else (C, "tanya" if C else "tiada")


def rumah(stage):
    """Folder utama untuk projek BARU: 02 / 03 / 04 = projek lama sahaja (peraturan tetap Mira), batch barunya masuk 05."""
    return stage if stage in STAGES else STAGES[1]


def batch_baru(p):
    b = asas(p["name"])[0]
    n = [asas(x["name"])[1] for x in projek() if nrm(asas(x["name"])[0]) == nrm(b)]
    D = [asas(str(e.get("name") or ""))[1] for q, e in _docs["d"].items() if q.startswith("editor/") and nrm(asas(str(e.get("name") or ""))[0]) == nrm(b)]
    return "%s Batch %d" % (b, max(n + D + [1]) + 1)


# ---------- baca tulisan pada kotak ----------
def baca(gid, rs):
    """Perkataan dalam klip (Apple Vision, dalam Mac). Pulang (Counter perkataan -> bilangan gambar, bilangan gambar, cadangan nama)."""
    tool = os.path.join(HOME, "bin", "ocr")
    tmp = os.path.join(HOME, "cache", "footset-ocr-" + hashlib.sha1(gid.encode()).hexdigest()[:8])   # satu folder setiap kumpulan: tulisan tak bercampur
    shutil.rmtree(tmp, ignore_errors=True)
    os.makedirs(tmp)
    C, H, nf = Counter(), {}, 0
    try:
        V = [r for r in rs if not r["img"]]
        tot = sum(r["dur"] for r in V) or 1
        for k, r in enumerate(V):
            step = max(min(3.0, tot / 20), tot / 90, .5)   # 20 hingga ~90 gambar satu kumpulan
            subprocess.run([_bin("ffmpeg"), "-y", "-v", "error", "-skip_frame", "nokey", "-i", r["p"], "-vf", "fps=1/%.2f" % min(step, max(1.0, r["dur"] / 2)), "-q:v", "3",
                            os.path.join(tmp, "%02d_%%03d.jpg" % k)], capture_output=True, timeout=900)
        L = sorted(os.listdir(tmp))[:130]
        for k, f in enumerate(L):
            _ocr[gid] = int(5 + 95 * k / max(1, len(L)))
            r = subprocess.run([tool, os.path.join(tmp, f)], capture_output=True, text=True, timeout=60)
            try:
                T = json.loads(r.stdout or "[]")
            except ValueError:
                T = []
            nf += 1
            w = {}
            for x in T:
                for t in re.findall(r"[A-Za-z][A-Za-z0-9]{3,}", x.get("t") or ""):
                    w[t.lower()] = max(w.get(t.lower(), 0), float(x.get("h") or 0))
            for t, h in w.items():
                C[t] += 1
                H.setdefault(t, []).append(h)
    finally:
        shutil.rmtree(tmp, ignore_errors=True)
    good = [(t, n) for t, n in C.most_common(60) if t not in UMUM and n >= max(3 if nf > 12 else 2, nf * .05)]
    top = good[0][1] if good else 0
    two = sorted([t for t, n in good if n >= top * .6][:2], key=lambda t: -max(H[t]))
    return C, nf, " ".join(t.capitalize() for t in two)


# ---------- pindah ----------
def _alih(p, dest):
    """Satu fail, di bawah kunci AirDrop supaya dua-dua tak pilih nama yang sama. Pulang nama baru ('' = salinan sama isi, ke Trash)."""
    import airdrop
    with airdrop._lock:
        n = airdrop._move([{"name": os.path.basename(p), "path": p, "size": os.path.getsize(p)}], dest)
    return n[0] if n else ""


def _guna(paths):
    """Ada program masih MENULIS fail ni (Finder / AirDrop tengah salin)?"""
    try:
        r = subprocess.run(["/usr/sbin/lsof", "-Fa", "--"] + list(paths), capture_output=True, text=True, timeout=20)
        return any(x in ("aw", "au") for x in r.stdout.split("\n"))
    except Exception:
        return False


def pindah(paths, key, W, sheet, why, base=""):
    """Alih fail ke folder projek (cakera sama = serta-merta). Direkod untuk Undo."""
    import airdrop
    stage, name = key.split("/", 1)
    dest, prod, names = os.path.join(ROOT, stage, name), stage[:3] in ("01.", "02."), []
    os.makedirs(dest, exist_ok=True)
    mid = "m%d" % int(time.time() * 1000)
    _edit(lambda st: st.__setitem__("moves", [m for m in st.get("moves") or [] if time.time() - m["t"] < UNDO][-60:] + [{"id": mid, "t": time.time(), "key": key, "files": [], "why": why, "base": base}]))
    for p in paths:                                        # direkod satu demi satu: terhenti di tengah pun Undo tahu yang mana dah masuk
        sub = airdrop.PHOTO_SUB if prod and p.lower().endswith(IMAGE) else ""
        n = _alih(p, os.path.join(dest, sub) if sub else dest)
        if n:
            names.append(sub + "/" + n if sub else n)
            _edit(lambda st: [m.__setitem__("files", list(names)) for m in st["moves"] if m["id"] == mid])
    log.info("Footset: %d fail masuk %s (%s)", len(names), key, why)
    segar(W, sheet)
    return names


def segar(W, sheet):
    try:
        W._scan_last["t"] = 0
        W.push_scan(sheet, force=True)
    except Exception:
        pass


def _buang_kosong(d):
    """Folder keyword yang dah kosong hilang dari FOOTAGE. Ada fail lain (nota dll) = kekal."""
    if os.path.realpath(os.path.dirname(d)) != os.path.realpath(FOOT) or not os.path.isdir(d):
        return
    for r, _, fs in os.walk(d, topdown=False):             # rmdir sahaja: folder yang baru dapat klip TAK boleh terbuang
        try:
            if fs == [".DS_Store"]:
                os.remove(os.path.join(r, ".DS_Store"))
            os.rmdir(r)
        except OSError:
            return


# ---------- kumpulan dalam FOOTAGE ----------
def kumpulan():
    """{gid: {name, dir, paths}}. Folder = satu kumpulan; fail terus dalam FOOTAGE = kumpulan ikut sesi rakaman."""
    G = {}
    try:
        L = sorted(os.listdir(FOOT))
    except OSError:
        return G
    for n in L:
        d = os.path.join(FOOT, n)
        if not n.startswith(".") and os.path.isdir(d):
            fs = _files(d, True)
            if fs:
                G["d:" + n] = {"name": n, "dir": d, "paths": fs, "auto": bool(re.match(r"^Kamera \d+ ", n))}
    loose, cur, end = [p for p in _files(FOOT)], None, 0
    for r in rows(loose):
        if cur is None or r["at"] - end > GAP:
            cur = "l:" + r["f"]
            G[cur] = {"name": "", "dir": "", "paths": [], "auto": True}
        G[cur]["paths"].append(r["p"])
        end = max(end, r["at"] + r["dur"])
    return G


def proses(sheet, W):
    """Satu pusingan: setiap kumpulan yang dah habis disalin dipadan; yang jelas dipindah, yang kabur tunggu Mira."""
    now, out, G = time.time(), [], kumpulan()
    for p in [p for p in _sz if not os.path.exists(p)]:
        _sz.pop(p, None)
    gs = (_load().get("groups") or {})
    for gid, g in G.items():
        s = dict(gs.get(gid) or {})
        rs = rows(g["paths"])
        row = {"gid": gid, "name": g["name"], "files": rs, "st": "salin", "opt": [], "sug": s.get("sug") or "", "gap": kurang(rs)}
        out.append(row)
        salin = _cam["busy"] and g["auto"] and g["dir"]
        if salin or not all([_still(p, now) for p in g["paths"]]) or not all(r["ok"] for r in rs):
            row["bad"] = [r["f"] for r in rs if not r["ok"]]
            continue
        sig = hashlib.sha1("|".join(sorted(os.path.basename(p) for p in g["paths"])).encode()).hexdigest()[:12]
        try:
            docs(sheet, gap=60)
        except Exception:
            pass
        if not _docs.get("ok"):                            # belum dapat baca Studio: jangan pindah buta
            row["st"] = "tunggu"
            continue
        P = projek()
        if g["auto"] or s.get("stay"):
            if s.get("stay"):                              # Mira dah keluarkan / Undo: jangan padan semula sendiri
                C, how = [], "stay"
            else:
                if s.get("sig") != sig:
                    row["st"] = "baca"
                    if gid not in _ocr:
                        _ocr[gid] = 1
                        threading.Thread(target=_baca_bg, args=(gid, sig, rs), daemon=True).start()
                    row["pct"] = _ocr.get(gid, 1)
                    continue
                C, how = padan_teks(s.get("words") or {}, s.get("nf") or 1, P), "teks"
        else:
            C, how = padan_nama(g["name"], P), "nama"
        R, v = pilih(C, rs[0]["at"] if rs else 0)
        if v in ("masuk", "tutup"):
            try:
                docs(sheet, force=True)                    # semak sekali lagi sebelum pindah: EDIT NOW mungkin baru ditekan
            except Exception:
                row["st"] = "tunggu"
                continue
            R, v = pilih(C, rs[0]["at"] if rs else 0)
        if v in ("masuk", "tutup") and _guna(g["paths"]):
            row["st"] = "salin"
            continue
        if v == "masuk" or (v == "tutup" and how == "nama" and tutup(R["key"]) == "edit"):   # projek dah siap = tanya (mungkin kerja lain)
            key = R["key"] if v == "masuk" else rumah(R["stage"]) + "/" + W._safe_name(batch_baru(R))
            pindah(g["paths"], key, W, sheet, how, g["name"])
            if g["dir"]:
                _buang_kosong(g["dir"])
            _edit(lambda st: (st.get("groups") or {}).pop(gid, None))
            out.pop()
            continue
        row["st"] = "pilih"
        if how == "stay":
            R, row["stay"] = [p for p in padan_nama(re.sub(r"^Keluar dari ", "", g["name"]), P)] if g["name"] else [], 1
        row["opt"] = [{"key": p["key"], "name": p["name"], "tutup": tutup(p["key"]), "batch": batch_baru(p) if tutup(p["key"]) else "", "to": rumah(p["stage"])} for p in (R if isinstance(R, list) else [R])][:4]
    _edit(lambda st: st.__setitem__("groups", {k: v for k, v in (st.get("groups") or {}).items() if k in G}))
    return out


def _baca_bg(gid, sig, rs):
    try:
        with _satu:                                        # satu kumpulan pada satu masa
            C, nf, sug = baca(gid, rs)
        _edit(lambda st: st.setdefault("groups", {}).__setitem__(gid, {"sig": sig, "nf": nf, "sug": sug, "words": dict(C.most_common(150))}))
        log.info("Footset: baca tulisan %s: %s", gid, sug or "tiada")
    except Exception:
        log.exception("Footset: baca tulisan gagal")
        _edit(lambda st: st.setdefault("groups", {}).__setitem__(gid, {"sig": sig, "nf": 1, "sug": "", "words": {}}))
    finally:
        _ocr.pop(gid, None)


def senarai():
    """Projek yang footagenya baru berubah, dengan SEMUA video (gambar kecil) supaya Mira nampak yang salah atau kurang."""
    now, out, mv, L = time.time(), [], _load().get("moves") or [], []
    _had["n"] = 15
    for p in projek():
        d = os.path.join(ROOT, p["key"])
        fs = [f for f in _files(d) if not f.lower().endswith(AUDIO)]
        vid = [f for f in fs if f.lower().endswith(VIDEO)]
        try:
            last = max([os.stat(f).st_ctime for f in vid] or [0])
        except OSError:
            continue
        if not vid or now - last > SHOW:
            continue
        L.append((last, p, fs))
    for last, p, fs in sorted(L, key=lambda x: -x[0])[:10]:
        d, rs = os.path.join(ROOT, p["key"]), rows(fs, True)
        tt = tutup(p["key"])
        raw = os.path.join(d, "RAW ASAL")
        done = set(os.listdir(raw)) if os.path.isdir(raw) else set()
        m = [x for x in mv if x["key"] == p["key"] and now - x["t"] < UNDO]
        out.append({"key": p["key"], "name": p["name"], "stage": p["stage"], "tutup": tt, "last": int(last), "files": rs, "n": dict(Counter(r["src"] for r in rs if not r["img"])),
                    "dur": round(sum(r["dur"] for r in rs)), "gap": kurang(rs), "enh": len([r for r in rs if not r["img"] and r["f"] not in done]) if done else 0,
                    "undo": m[-1]["id"] if m and not tt else "", **({"lagi": 1} if any(r.get("lagi") for r in rs) else {})})
    return out


# ---------- arahan Mira ----------
def cmd(c, sheet, W):
    op = c.get("op")
    if op == "eject":
        v = _cam.get("vol") or ""
        if v and not _cam["busy"] and os.path.dirname(v) == VOLS:
            subprocess.run(["/usr/sbin/diskutil", "eject", v], capture_output=True, timeout=60)
        return {"ok": 1}
    if op == "undo":
        m = next((x for x in _load().get("moves") or [] if x["id"] == c.get("id")), None)
        if not m:
            raise RuntimeError("Rekod Undo dah tiada")
        docs(sheet, force=True)
        if tutup(m["key"]):
            raise RuntimeError("Claude dah mula edit projek ni")
        return _keluar(m["key"], m["files"], m.get("base") or m["key"].split("/", 1)[1], W, sheet, m["id"])
    if op == "out":
        key, f = str(c.get("key") or ""), os.path.basename(str(c.get("f") or ""))
        if not any(p["key"] == key for p in projek()) or not os.path.isfile(os.path.join(ROOT, key, f)):
            raise RuntimeError("Klip dah tiada dalam projek ni")
        docs(sheet, force=True)
        if tutup(key):
            raise RuntimeError("Claude dah mula edit projek ni")
        return _keluar(key, [f], "Keluar dari " + key.split("/", 1)[1], W, sheet)
    g = kumpulan().get(str(c.get("gid") or ""))
    if not g:
        raise RuntimeError("Footage ni dah tiada dalam FOOTAGE")
    if not all(r["ok"] for r in rows(g["paths"])) or (_cam["busy"] and g["auto"] and g["dir"]) or any(time.time() - os.stat(p).st_ctime < STILL for p in g["paths"]) or _guna(g["paths"]):
        raise RuntimeError("Klip belum habis disalin")
    if op == "name":
        n = W._safe_name(c.get("name"))
        d = os.path.join(FOOT, n)
        if os.path.exists(d) and os.path.realpath(d) != os.path.realpath(g["dir"] or "/x"):
            for p in g["paths"]:
                _alih(p, d)
            if g["dir"]:
                _buang_kosong(g["dir"])
        elif g["dir"]:
            os.rename(g["dir"], d)
        else:
            os.makedirs(d)
            for p in g["paths"]:
                _alih(p, d)
        _edit(lambda st: [(st.get("groups") or {}).pop(k, None) for k in (c["gid"], "d:" + n)])
        return {"name": n}
    if op == "join":
        key = str(c.get("key") or "")
        if not any(p["key"] == key for p in projek()):
            raise RuntimeError("Projek tak dijumpai")
        docs(sheet, force=True)
        if tutup(key) and not c.get("ok"):
            raise RuntimeError("Claude dah mula edit projek ni. Pilih semula")
    elif op == "put":
        if c.get("stage") not in STAGES:
            raise RuntimeError("Projek baru masuk 01. HARD SELL atau 05. CREATIVE sahaja")
        main, _ = W._edit_main(c["stage"])
        key = os.path.basename(main) + "/" + W._safe_name(c.get("name") or _load().get("groups", {}).get(c["gid"], {}).get("sug") or g["name"])
        docs(sheet, force=True)
        if os.path.isdir(os.path.join(ROOT, key)) and tutup(key):
            raise RuntimeError("Dah ada projek nama ni yang sedang diedit. Tukar nama dulu")
    else:
        raise RuntimeError("Arahan tak dikenali")
    pindah(g["paths"], key, W, sheet, "mira", g["name"])
    if g["dir"]:
        _buang_kosong(g["dir"])
    if op == "put" and c.get("cat") == "soft":             # dari widget; Studio buat kadnya sendiri (footset.js JB_DONE)
        _soft(sheet, key)
    return {"key": key}


def _soft(sheet, key):
    """14 Dis (Mira): Soft sell = folder 05. CREATIVE + kad projek berlabel soft."""
    now = int(time.time() * 1000)
    old = next(((p, d) for p, d in _docs["d"].items() if p.startswith("items/") and d.get("folder") == key), None)
    if old:
        sheet.call("dmerge", path=old[0], patch={"cat": "soft", "updated": now})
        return
    i = "cfs%d" % now
    sheet.call("dset", path="items/" + i, data={"id": i, "title": key.split("/", 1)[1], "kind": "creative", "cat": "soft", "stage": "toedit", "folder": key,
                                               "created": now, "updated": now, "stageAt": {"toedit": now}, "src": {"type": "text", "text": ""}})


def _keluar(key, names, folder, W, sheet, mid=None):
    """Klip balik ke FOOTAGE/<folder>, ditanda supaya tak dipadan semula sendiri."""
    src = [os.path.join(ROOT, key, n) for n in names]
    src = [p for p in src if os.path.isfile(p)]
    if not src:
        raise RuntimeError("Klip dah tiada dalam projek ni")
    n = W._safe_name(folder)
    def tanda(st):
        st.setdefault("groups", {})["d:" + n] = {"stay": 1}
    _edit(tanda)                                            # tanda DULU: kalau tidak, pusingan seterusnya padankan semula
    for p in src:
        _alih(p, os.path.join(FOOT, n))
    _edit(lambda st: st.__setitem__("moves", [m for m in st.get("moves") or [] if m["id"] != mid]))
    segar(W, sheet)
    log.info("Footset: %d klip dikeluarkan dari %s", len(src), key)
    return {"n": len(src)}


# ---------- EDIT NOW masa klip masih disalin ----------
def sibuk(key):
    """Peratus salinan kalau klip kamera yang sedang masuk mungkin untuk projek ni (hari rakaman sama). 0 = terus sahaja."""
    if not _cam["busy"]:
        return 0
    try:
        day = {time.strftime("%j", time.localtime(r["at"])) for r in rows(_files(os.path.join(ROOT, key)))}
        new = {time.strftime("%j", time.localtime(x[3])) for v, d in _cards() for x in _cam_new(d, _load())}
        return max(1, _cam.get("pct") or 0) if (day & new or not day) else 0
    except OSError:
        return 0


def tahan(inp, sheet, cfg, W):
    """Pulang {wait: %} dan buka sesi sendiri bila klip dah masuk; None = tak perlu tunggu."""
    key = "%s/%s" % (os.path.basename(W._edit_main(inp.get("stage"))[0]), W._safe_name(inp.get("name")))
    pct = sibuk(key)
    if not pct or inp.get("round"):
        return None

    _edit(lambda st: st.__setitem__("edit", [x for x in st.get("edit") or [] if x.get("cid") != inp.get("cid")] + [dict(inp)]))
    _tunggu(inp, sheet, cfg, W, key)
    return {"wait": pct}


def _tunggu(inp, sheet, cfg, W, key):
    """Disimpan dalam STATE dulu: worker restart di tengah jalan = quick() sambung, EDIT NOW Mira tak hilang."""
    def tunggu():
        t = time.time()
        time.sleep(4 * EVERY)                              # selepas restart: beri masa kamera dikesan semula
        kerja = lambda: _cam["busy"] or _ocr or any(r["st"] in ("salin", "baca") and r["gid"].startswith("d:Kamera") for r in _push.get("rows") or [])
        diam = 0
        while time.time() - t < 3 * 3600 and diam < 3:     # tiga kali berturut tiada kerja = betul-betul habis
            diam = 0 if kerja() else diam + 1
            time.sleep(max(2 * EVERY, STILL / 2))
        sebab = ("salinan kamera terputus" if _cam.get("st") == "putus" else "Mac hampir penuh, klip kamera belum disalin" if _cam.get("st") == "penuh" else "klip masih disalin" if diam < 3 else
                 "ada klip kamera yang belum dipilih projeknya" if any(r["st"] == "pilih" and r["gid"].startswith("d:Kamera") and not r.get("stay") for r in _push.get("rows") or []) else "")
        if sebab:                                          # jangan mula edit dengan footage tak cukup; tekan sekali lagi = terus buka
            log.info("Footset: EDIT NOW %s ditahan (%s)", key, sebab)
            _edit(lambda st: st.__setitem__("edit", [x for x in st.get("edit") or [] if x.get("cid") != inp.get("cid")]))
            _push["err"] = ("EDIT NOW %s belum jalan: %s. Semak, kemudian tekan EDIT NOW semula." % (inp.get("name"), sebab), time.time() + 3600)
            try:
                W.push_send(sheet, "EDIT NOW belum jalan", "%s: %s. Semak, kemudian tekan EDIT NOW semula." % (inp.get("name"), sebab))
            except Exception:
                pass
            return
        try:
            W.run_edit_now(inp, sheet, cfg)
            log.info("Footset: klip habis masuk, sesi %s dibuka", key)
        except Exception as e:
            log.exception("Footset: EDIT NOW tertunda gagal")
            try:
                W.push_send(sheet, "EDIT NOW tak jadi", "%s: %s" % (inp.get("name"), str(e)[:120]))
            except Exception:
                pass
        finally:
            _edit(lambda st: st.__setitem__("edit", [x for x in st.get("edit") or [] if x.get("cid") != inp.get("cid")]))
    threading.Thread(target=tunggu, daemon=True).start()


# ---------- papar ----------
def _ui(rowsw, rowsp, err=""):
    cam = {k: _cam.get(k) for k in ("st", "n", "i", "pct", "need") if _cam.get(k) is not None}
    d = {"cam": cam, "wait": rowsw, "proj": rowsp, "free": round(shutil.disk_usage(FOOT).free / 1e9), "err": err}
    s = json.dumps(d, sort_keys=True, ensure_ascii=False)
    if s != _sig["ui"]:
        _write(os.path.join(UI, "state.json"), dict(d, at=int(time.time() * 1000)))
        _sig["ui"] = s
    return d


def _sprite(W, sheet, i, rs):
    from PIL import Image, ImageOps
    n, cols, w, h = len(rs), 8, 120, 160
    im = Image.new("RGB", (cols * w, ((n + cols - 1) // cols) * h), (228, 214, 203))
    for k, r in enumerate(rs):
        try:
            im.paste(ImageOps.fit(Image.open(os.path.join(UI, "th", r["th"])).convert("RGB"), (w, h)), ((k % cols) * w, (k // cols) * h))
        except Exception:
            pass
    p = os.path.join(HOME, "cache", "footset-%s.jpg" % i)
    im.save(p, quality=74)
    try:
        pid = sheet.call("dpath", base="studio", path=["EDITOR PWA", "fs-" + i], share=True)["id"]
        return {"id": W.drive_upload(sheet, p, pid, "sprite-%d.jpg" % (int(time.time()) % 100000)), "cols": cols, "rows": (n + cols - 1) // cols}
    finally:
        os.remove(p)


def _kecil(rs):
    return [{"f": r["f"], "dur": r["dur"], "src": r["src"], "img": r["img"]} for r in rs[:240]]   # 240 klip satu projek: jauh melebihi projek terbesar Mira


def studio(sheet, W, d):
    """Doc Studio ditulis bila berubah sahaja. Gambar kecil = satu sprite setiap projek (Drive), dibuat semula bila senarai klip berubah."""
    sp = _load().get("sprites") or {}
    now = time.time()
    def gambar(i, rs):
        sig = hashlib.sha1("|".join(r["f"] + r["th"] for r in rs).encode()).hexdigest()[:12]
        old = sp.get(i) or {}
        if old.get("sig") != sig:
            new = dict(_sprite(W, sheet, i, rs), sig=sig)
            sp[i] = new
            _edit(lambda st: st.setdefault("sprites", {}).__setitem__(i, new))
            if old.get("id"):
                try:
                    sheet.call("dtrash", id=old["id"])
                except Exception:
                    pass
        return {k: sp[i][k] for k in ("id", "cols", "rows")}
    L = []
    for p in d["proj"]:
        x = {k: p[k] for k in ("key", "name", "tutup", "n", "dur", "gap", "enh", "undo")}
        L.append(("footset/" + sid(p["key"]), x, p["files"], sid(p["key"])))
    W2 = []
    for g in d["wait"]:
        if g["st"] == "pilih":
            W2.append((g, "w-" + hashlib.sha1(g["gid"].encode()).hexdigest()[:10]))
    for path, x, rs, i in L:
        if any(r.get("lagi") or not r["ok"] for r in rs):
            continue
        s = json.dumps([x, [r["f"] for r in rs]], sort_keys=True)
        if _push["sig"].get(path) == s:
            continue
        if _push["wait"].get(path, (None, 0))[0] != s:     # tunggu senyap 10 s: AirDrop masih masuk = jangan tulis setiap klip
            _push["wait"][path] = (s, now)
            continue
        if now - _push["wait"][path][1] < 10:
            continue
        sheet.call("dset", path=path, data=dict(x, files=_kecil(rs), sprite=gambar(i, rs), at=int(now * 1000)))
        _push["sig"][path] = s
    c = d["cam"]
    cam = {"st": c.get("st"), "n": c.get("n"), "pct": (c.get("pct") or 0) // 10 * 10} if c.get("st") in ("salin", "penuh", "putus") else {}
    s = json.dumps([cam, [[g["gid"], g["name"], g["sug"], g["opt"], [r["f"] for r in g["files"]]] for g, _ in W2]], sort_keys=True)
    if _push["sig"].get("sync") != s:
        sheet.call("dset", path="sync/footset", data={"cam": cam, "at": int(now * 1000), "wait": [
            {"gid": g["gid"], "name": g["name"], "sug": g["sug"], "opt": g["opt"], "gap": g["gap"], "files": _kecil(g["files"]), "sprite": gambar(i, g["files"])} for g, i in W2]})
        _push["sig"]["sync"] = s


def tick(sheet, W):
    err = ""
    cd = os.path.join(UI, "cmd")
    os.makedirs(cd, exist_ok=True)
    os.makedirs(FOOT, exist_ok=True)
    for f in sorted(os.listdir(cd)):
        if not f.endswith(".json"):
            continue
        p = os.path.join(cd, f)
        try:
            c = json.load(open(p, encoding="utf-8"))
            os.remove(p)
            with _lock:
                cmd(c, sheet, W)
            _push["err"] = ("", 0)
        except Exception as e:
            log.warning("Footset: arahan gagal (%s)", str(e)[:120])
            _push["err"] = (str(e)[:140], time.time())
            if os.path.exists(p):
                os.remove(p)
    e, t = _push.get("err") or ("", 0)
    err = e if time.time() - t < 20 else ""
    camera()
    for g in kumpulan().values():                          # baca klip dan buat gambar kecil DI LUAR kunci, supaya butang Mira tak menunggu
        rows(g["paths"])
    with _lock:
        w = proses(sheet, W)
        _push["rows"] = w
        docs(sheet)
        d = _ui(w, senarai(), err)
    return d


def job(inp, sheet, W):
    """Job Studio fs_cmd: arahan yang sama dengan widget, ralat terus balik ke phone."""
    with _lock:
        r = cmd(inp, sheet, W)
    _docs["t"] = 0
    return r


def quick(sheet, W):
    """Dipanggil dari gelung utama worker: mulakan thread sekali sahaja."""
    if _on.is_set():
        return
    _on.set()
    for x in _load().get("edit") or []:
        _tunggu(x, sheet, W.load_cfg(), W, "%s/%s" % (x.get("stage"), x.get("name")))

    baru = {"d": None}

    def hantar():                                          # thread sendiri: upload gambar ke Drive ~20 s satu projek, widget dan butang Mira tak boleh menunggu
        while True:
            time.sleep(EVERY)
            d = baru["d"]
            if d is None:
                continue
            try:
                studio(sheet, W, d)
            except Exception as e:
                log.warning("Footset: Studio belum dikemas kini (%s)", str(e)[:100])
                time.sleep(20)

    def loop():
        while True:
            try:
                baru["d"] = tick(sheet, W)
            except Exception:
                log.exception("Footset tick gagal")
                time.sleep(20)
            time.sleep(EVERY)
    threading.Thread(target=loop, daemon=True).start()
    threading.Thread(target=hantar, daemon=True).start()
