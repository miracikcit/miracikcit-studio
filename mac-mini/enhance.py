#!/usr/bin/env python3
"""enhance.py (9 Dis 2026, UJIAN): Retouch CapCut SEBELUM storyboard, 01. HARD SELL sahaja. 0 token.
Salinan hidup: ~/MiracikcitTranscribe/enhance.py. worker.py panggil job_enh_go / job_enh_skip dan quick() setiap pusingan.

Aliran (doc enhance/<id>, id = sbIdOf kad): prep -> close (tunggu CapCut ditutup) -> export (Mira tekan Export) -> merge -> done | skip | error.
Semua masa dikira atas grid 30 fps FAIL ASAL: clean = frame ayat elok sahaja; merge letak semula frame ber-retouch pada nombor frame asal,
jadi nama, panjang dan masa transkrip kekal. Fail asal hanya dialih ke <kad>/RAW ASAL/ bila SEMUA fail baru lulus semakan.
JANGAN tutup CapCut dari sini. JANGAN tulis projek CapCut masa CapCut terbuka (ia timpa root_meta_info.json).
"""
import json, os, re, shutil, subprocess, threading, time, uuid

HOME = os.path.dirname(os.path.abspath(__file__))
TPL = os.path.expanduser("~/.claude/assets/reel-page-template")
CC = os.path.expanduser("~/Movies/CapCut")
CCP = os.path.join(CC, "User Data/Projects/com.lveditor.draft")
REF = "1209"                       # projek rujukan tetapan Retouch Mira: dibaca sahaja, JANGAN buang
RAW = "RAW ASAL"
TRASH = os.path.expanduser("~/.Trash")
FPS, PAD, HOLE = 30, 0.4, 1.5      # PAD = baki sebelum / selepas ayat; lubang < HOLE disambung (senyap 2.3 s ke atas sahaja dipotong), supaya klip yang merentas jeda tak berkelip
COL = {"segar": ("Terang Segar", {"br": 100, "ct": 20, "sa": 45, "bl": 40, "sh": 14, "t": 10}),
       "hangat": ("Cerah Hangat", {"br": 75, "ct": 12, "sa": 40, "bl": 30, "sh": 10, "t": 30}),
       "cerah": ("Cerah Bersih", {"br": 62, "ct": 14, "sa": 14, "bl": 30, "sh": 10, "t": -30}),
       "gelap": ("Klip Gelap", {"br": 200, "ct": 20, "sa": 45, "bl": 60, "sh": 14, "t": 10}),
       "asal": ("Original", {}),
       "mira": ("Warna CapCut Mira", {})}   # 9 Dis: warna yang Mira set dalam CapCut masa export lepas (cache/enhance-adjust/mira.json), disalin ke projek baru   # nilai sama dengan GRADE_PRESETS dalam editor.js
LIVE = ("prep", "close", "export", "merge")
BUSY, LOCK, SEEN = {}, threading.Lock(), {}
_docs = {"t": 0.0}
IDX = os.path.join(HOME, "enhance_state.json")   # {id: {w: dipantau, d: doc, dirty: belum sampai ke Sheet}} = punca sebenar keadaan


class Stop(Exception):
    pass


class BadExport(RuntimeError):
    """Fail export yang salah: Mira perlu export semula (Try again = tunggu export baru, bukan mula dari awal)."""


def now():
    return int(time.time() * 1000)


def _load():
    try:
        return json.load(open(IDX))
    except Exception:
        return {}


def _store(d):
    tmp = IDX + ".tmp"
    json.dump(d, open(tmp, "w"), ensure_ascii=False)
    os.replace(tmp, IDX)


def _idx(i=None, on=True):
    """Senarai projek yang masih dipantau. i + on = tambah / buang dari pantauan (doc kekal)."""
    with LOCK:
        d = _load()
        if i and i in d:
            d[i]["w"] = 1 if on else 0
            _store(d)
        return [k for k, x in d.items() if x.get("w")]


def _get(sheet, i):
    """Doc dari simpanan Mac mini: worker satu-satunya penulis enhance/<id>, jadi tak perlu tanya Sheet (9 Dis: 429 Too Many Requests)."""
    return dict((_load().get(i) or {}).get("d") or {})


def _push(sheet, i):
    """Hantar doc ke Sheet. Gagal = ditanda dirty, quick() cuba lagi; kerja video tak terjejas."""
    with LOCK:
        x = _load().get(i) or {}
    ok = True
    try:
        sheet.call("dset", path="enhance/" + i, data=x.get("d") or {})
    except Exception:
        ok = False
    with LOCK:
        d = _load()
        if i in d:
            same = d[i].get("d") == x.get("d")
            d[i]["dirty"] = 0 if ok and same else 1
            _store(d)
    return ok


def _set(sheet, i, doc, push=True):
    doc["updated"] = now()
    with LOCK:
        d = _load()
        d[i] = {"w": (d.get(i) or {}).get("w", 1), "d": doc, "dirty": 1}
        _store(d)
    if push:
        _push(sheet, i)
    return doc


def _merge(sheet, i, **kw):
    d = _get(sheet, i)
    if d.get("st") == "skip" and kw.get("st") != "prep" and "cc" not in kw:   # Mira dah tekan Skip: kerja latar tak boleh hidupkan semula
        raise Stop()
    d.update(kw)
    return _set(sheet, i, d)


class Prog:
    """Loader: tulis pct ke Sheet paling kerap setiap 20 s (satu panggilan). Skip disemak setiap frame ffmpeg, dari simpanan Mac mini."""
    def __init__(self, sheet, i):
        self.s, self.i, self.t, self.c, self.p = sheet, i, 0.0, 0.0, -1

    def __call__(self, pct, step, force=False):
        pct = int(max(1, min(99, pct)))
        t = time.time()
        if t - self.c > 2 or force:
            self.c = t
            if _get(self.s, self.i).get("st") == "skip":
                raise Stop()
        if t - self.t < (4 if force else 20) or pct == self.p:
            return
        self.t, self.p = t, pct
        _merge(self.s, self.i, pct=pct, step=step)


def _ask(sheet, path):
    """Baca doc Sheet yang penting untuk kerja: cuba beberapa kali bila Google sibuk."""
    for k in range(6):
        try:
            return sheet.call("dget", path=path).get("doc")
        except Exception:
            if k == 5:
                raise
            time.sleep(10 * (k + 1))


def live(sheet, key):
    """Untuk sb_hs / edit_now: Enhance masih memegang footage kad ni?"""
    import sbhs
    return _get(sheet, sbhs._sbid(key)).get("st") in LIVE


def note(folder):
    """Ayat untuk sesi edit bila footage kad dah di-Enhance."""
    if not os.path.isdir(os.path.join(folder, RAW)):
        return ""
    return (" FOOTAGE DAH ENHANCE: klip dalam folder projek dah ada warna" " (dan retouch CapCut pada muka) dibakar. JANGAN letak preset warna lagi, "
            "dan JANGAN guna fail dalam subfolder \"" + RAW + "\" (fail asal, simpanan sahaja).")


# ---------------------------------------------------------------- ffmpeg
def _ff():
    d = "/opt/homebrew/opt/ffmpeg-full/bin/"
    return (d + "ffmpeg", d + "ffprobe") if os.path.exists(d + "ffmpeg") else ("ffmpeg", "ffprobe")


def _run(args, tick=None):
    """ffmpeg dengan kemajuan frame. tick(frame) boleh raise Stop (Skip): proses dihentikan."""
    p = subprocess.Popen([_ff()[0], "-v", "error", "-nostdin", "-y", "-progress", "pipe:1"] + args, stdout=subprocess.PIPE, stderr=subprocess.PIPE, text=True)
    err = []
    th = threading.Thread(target=lambda: err.extend(p.stderr.readlines()[-20:]), daemon=True)
    th.start()
    try:
        for ln in p.stdout:
            if tick and ln.startswith("frame="):
                tick(int(ln[6:].strip() or 0))
        p.wait()
    except BaseException:
        p.kill()
        p.wait()
        raise
    th.join(5)
    if p.returncode:
        raise RuntimeError("Video tak dapat diproses di Mac mini (" + "".join(err).strip()[:140] + ")")


def _frames(path):
    r = subprocess.run([_ff()[1], "-v", "error", "-select_streams", "v:0", "-count_packets", "-show_entries", "stream=nb_read_packets,width,height,avg_frame_rate",
                        "-of", "json", path], capture_output=True, text=True, timeout=900)
    s = (json.loads(r.stdout or "{}").get("streams") or [{}])[0]
    return int(s.get("nb_read_packets") or 0), s.get("width"), s.get("height"), s.get("avg_frame_rate")


def _vinfo(path):
    r = subprocess.run([_ff()[1], "-v", "error", "-select_streams", "v:0", "-show_entries", "stream=width,height,color_transfer:stream_side_data=rotation:format_tags=creation_time,com.apple.quicktime.creationdate",
                        "-of", "json", path], capture_output=True, text=True, timeout=60)
    j = json.loads(r.stdout or "{}")
    s = (j.get("streams") or [{}])[0]
    rot = next((abs(int(x["rotation"])) for x in s.get("side_data_list") or [] if "rotation" in x), 0)
    w, h = int(s.get("width") or 0), int(s.get("height") or 0)
    tg = (j.get("format") or {}).get("tags") or {}
    return {"w": h if rot in (90, 270) else w, "h": w if rot in (90, 270) else h, "trc": s.get("color_transfer") or "",
            "ct": tg.get("com.apple.quicktime.creationdate") or tg.get("creation_time") or ""}


def _grade(g):
    """Rantai warna SAMA dengan enjin render (render_draft.grade_filter), jadi rupa = preset dalam Editor."""
    if not g:
        return ""
    lut = os.path.join(HOME, "cache", "enhance-lut")     # render_draft buang jadual warnanya bila proses tamat: simpan di sini
    os.makedirs(lut, exist_ok=True)
    r = subprocess.run(["python3", "-c", "import sys,json,pathlib;sys.path.insert(0,sys.argv[1]);import render_draft as R;R.LUT_DIR=pathlib.Path(sys.argv[3]);"
                        "print('GF='+R.grade_filter(json.loads(sys.argv[2])))", TPL, json.dumps(g), lut],
                       capture_output=True, text=True, timeout=180, cwd=TPL)
    m = re.search(r"^GF=(.*)$", r.stdout, re.M)
    if not m:
        raise RuntimeError("Warna tak dapat dibina: " + r.stderr[-160:])
    return m.group(1)


TM = "zscale=t=linear:npl=203,format=gbrpf32le,zscale=p=bt709,tonemap=hable:desat=0,zscale=t=bt709:m=bt709:r=tv,format=yuv420p,"   # iPhone HLG, sama dengan render_draft
TAG = ["-pix_fmt", "yuv420p", "-color_primaries", "bt709", "-color_trc", "bt709", "-colorspace", "bt709", "-color_range", "tv"]


def _x264(crf):
    return ["-c:v", "libx264", "-preset", "veryfast", "-crf", str(crf), "-g", "30", "-bf", "2", "-video_track_timescale", "30000", "-movie_timescale", "30000"] + TAG


def _pre(v):
    """Selepas fps + select: saiz 1080x1920 dan tonemap HDR."""
    return (TM if v["trc"] == "arib-std-b67" else "") + ("" if (v["w"], v["h"]) == (1080, 1920) else "scale=1080:1920:flags=lanczos,") + "setsar=1,"


def _sel(rs):
    return "+".join("between(n,%d,%d)" % (a, b - 1) for a, b in rs) or "0"


# ---------------------------------------------------------------- julat ayat
def speech(words):
    """Perkataan sebenar sahaja. JANGAN guna sbhs._kind / _noise di sini: hook yang diulang 5 kali dikira "bunyi" dan take tu hilang (BOYA C4882).
    Dibuang: perkataan sama >= 5 kali berturut (rekaan whisper), dan fail yang satu perkataan menguasai. Ragu = simpan, semakan muka yang tapis."""
    tk = [re.sub(r"[^a-z0-9]", "", w["t"].lower()) for w in words]
    out, k = [], 0
    while k < len(words):
        e = k
        while e < len(words) and tk[e] == tk[k]:
            e += 1
        if e - k < 5 and tk[k]:
            out += words[k:e]
        k = e
    t2 = [re.sub(r"[^a-z0-9]", "", w["t"].lower()) for w in out]
    if len(t2) < 3 or (len(t2) >= 8 and max(t2.count(x) for x in set(t2)) / len(t2) > 0.45):
        return []
    return out


def units(words):
    """Kumpulan perkataan (jeda < 0.35 s) yang bukan aaa / eee sahaja: unit yang Claude nilai dalam mod potong."""
    import sbhs
    grp = []
    for w in words:
        if grp and w["s"] - grp[-1][-1]["e"] < 0.35:
            grp[-1].append(w)
        else:
            grp.append([w])
    out = []
    for g in grp:
        tk = [t for w in g for t in re.findall(r"[a-z]+", w["t"].lower())]
        if tk and not all(t in sbhs.FILLER or re.fullmatch(r"(a{2,}|e{2,}|m{2,}|u{2,})h*", t) for t in tk):
            out.append({"s": g[0]["s"], "e": g[-1]["e"], "t": " ".join(w["t"] for w in g)})
    return out


def ranges(words, dur, n, drop=()):
    """Julat frame [a, b) ayat. Dibuang: senyap panjang, kumpulan aaa / eee sahaja, awal + hujung rakaman.
    drop = nombor unit yang Claude buang (mod potong 9 Dis: take tak jadi, take ulang, ayat separuh); unit dibuang memutuskan sambungan julat."""
    out, cut = [], True
    for k, g in enumerate(units(words)):
        if k in drop:
            cut = True
            continue
        a, b = max(0.0, g["s"] - PAD), min(dur, g["e"] + PAD)
        if out and not cut and a - out[-1][1] < HOLE:
            out[-1][1] = max(b, out[-1][1])
        else:
            if out and a < out[-1][1]:
                a = out[-1][1]                         # unit dibuang di tengah: jangan bertindih dengan julat sebelum
            if b > a:
                out.append([a, b])
        cut = False
    fr = [[int(a * FPS), min(n, int(b * FPS) + 1)] for a, b in out]
    return [r for r in fr if r[1] > r[0]]


def faces(path, rs):
    """Fail tangan / produk sahaja = []. Diputuskan ikut FAIL, bukan julat: bila Mira berdiri jauh, muka kecil tak dikesan (BOYA C4884 saat 125-153)
    walaupun fail sama jelas bermuka. Sekurang-kurangnya 1 daripada 5 julat bermuka = semua julat kekal."""
    import cv2, mediapipe as mp
    from mediapipe.tasks import python as mpt
    from mediapipe.tasks.python import vision
    m = os.path.join(TPL, "models/face_landmarker.task")
    det = vision.FaceLandmarker.create_from_options(vision.FaceLandmarkerOptions(base_options=mpt.BaseOptions(model_asset_path=m), num_faces=1,
                                                                                 min_face_detection_confidence=0.4))
    keep = []
    try:
        for a, b in rs:
            n = max(3, min(12, (b - a) // FPS))
            for k in range(n):
                t = (a + (b - a) * (k + 0.5) / n) / FPS
                r = subprocess.run([_ff()[0], "-v", "error", "-nostdin", "-ss", "%.3f" % t, "-i", path, "-frames:v", "1", "-vf", "scale=540:-2", "-f", "image2pipe", "-c:v", "bmp", "-"],
                                   capture_output=True, timeout=60)
                if not r.stdout:
                    continue
                import numpy as np
                im = cv2.imdecode(np.frombuffer(r.stdout, np.uint8), cv2.IMREAD_COLOR)
                if im is not None and det.detect(mp.Image(image_format=mp.ImageFormat.SRGB, data=cv2.cvtColor(im, cv2.COLOR_BGR2RGB))).face_landmarks:
                    keep.append([a, b])
                    break
    finally:
        det.close()
    return rs if len(keep) * 5 >= len(rs) and keep else []


TAKE_PROMPT = """Kau editor video Hard Sell untuk Mira (@miracikcit). Di bawah ialah transkrip rakaman Mira bercakap depan kamera tentang produk "{name}", dipecah ikut unit (fail#nombor [masa] ayat).
Mira selalu ulang ayat bila tersalah: take awal tak jadi, take seterusnya yang elok. Tugas: pilih unit yang DIBUANG supaya video yang tinggal bersih.
Buang:
- take yang tak jadi atau tersekat, bila Mira ulang ayat / idea yang sama selepasnya (simpan take elok yang TERAKHIR sahaja)
- ayat separuh / terputus / mula semula
- cakap dengan orang lain, arahan kepada diri sendiri ("okay ulang", "jap"), bunyi bukan ayat
Simpan semua isi yang berbeza walaupun pendek. Ragu-ragu = SIMPAN. Jangan buang semua take sesuatu ayat.
Jawab JSON sahaja: {{"drop": ["C1234#3", ...], "notes": ["satu ayat pendek BM tentang apa dibuang", ...]}}

{units}"""


def pick_takes(W, cfg, name, talk):
    """Mod potong (9 Dis, Mira): Claude pilih unit yang dibuang. Gagal = semua unit kekal (aliran tetap jalan, Mira dimaklumkan)."""
    import sbhs
    txt = "\n".join("%s#%d [%.1f-%.1f] %s" % (os.path.splitext(x["f"])[0], k, u["s"], u["e"], u["t"]) for x in talk for k, u in enumerate(x["u"]))
    j, use = sbhs._claude(W, cfg, TAKE_PROMPT.format(name=name, units=txt), effort="medium", timeout=900)
    out = {}
    for t in j.get("drop") or []:
        m = re.fullmatch(r"\s*([^#\s]+)#(\d+)\s*", str(t))
        if m:
            out.setdefault(m.group(1), set()).add(int(m.group(2)))
    return out, [str(x)[:160] for x in (j.get("notes") or [])][:6], use


# ---------------------------------------------------------------- CapCut
def capcut_open():
    return subprocess.run(["/usr/bin/pgrep", "-x", "CapCut"], capture_output=True).returncode == 0


def _root(fn):
    r = os.path.join(CCP, "root_meta_info.json")
    d = json.load(open(r))
    fn(d)
    tmp = r + ".enh"
    json.dump(d, open(tmp, "w"), ensure_ascii=False, separators=(",", ":"))
    os.replace(tmp, r)


MIRA = os.path.join(HOME, "cache", "enhance-adjust", "mira.json")
CMATS = ("hsl", "color_curves", "primary_color_wheels", "log_color_wheels", "filters")


def _seg(d):
    return next((s for t in d.get("tracks") or [] if t.get("type") == "video" for s in t.get("segments") or []), None)


def colour_grab(name):
    """Simpan warna yang Mira set dalam projek CapCut ni (bukan Retouch: efek 'figure' / makeup kekal dari 1209). Dipanggil bila export dikesan."""
    p = os.path.join(CCP, name, "draft_info.json")
    if not os.path.isfile(p):
        return False
    d = json.load(open(p))
    sg, m = _seg(d), d.get("materials") or {}
    if not sg:
        return False
    refs = set(sg.get("extra_material_refs") or [])
    out = {"effects": [x for x in m.get("effects") or [] if x.get("id") in refs and x.get("type") not in ("figure", "makeup_root")],
           "mats": {k: [x for x in m.get(k) or [] if x.get("id") in refs] for k in CMATS}, "from": name, "at": int(time.time())}
    os.makedirs(os.path.dirname(MIRA), exist_ok=True)
    json.dump(out, open(MIRA, "w"), ensure_ascii=False)
    return True


def _colour_put(d, c):
    """Tambah warna Mira ke satu draft_info: salinan efek dengan id baru, dipaut pada setiap klip video."""
    m = d.setdefault("materials", {})
    new = []
    for x in c.get("effects") or []:
        y = dict(x, id=str(uuid.uuid4()).upper())
        m.setdefault("effects", []).append(y)
        new.append(y["id"])
    for k, L in (c.get("mats") or {}).items():
        for x in L:
            y = dict(x, id=str(uuid.uuid4()).upper())
            m.setdefault(k, []).append(y)
            new.append(y["id"])
    for t in d.get("tracks") or []:
        if t.get("type") == "video":
            for sg in t.get("segments") or []:
                sg["extra_material_refs"] = list(sg.get("extra_material_refs") or []) + new


def cc_make(vid, name, frames, col=""):
    """Projek CapCut baru = salinan 1209 (Retouch Mira) dengan satu klip. CapCut MESTI tertutup."""
    if not os.path.isfile(os.path.join(CCP, REF, "draft_info.json")):
        raise RuntimeError("Projek rujukan CapCut 1209 tak dijumpai")
    cc_drop(name)
    dst, us, nid = os.path.join(CCP, name), int(frames * 1000000 / FPS), str(uuid.uuid4()).upper()
    old = {v["path"] for v in json.load(open(os.path.join(CCP, REF, "draft_info.json")))["materials"]["videos"]}
    shutil.copytree(os.path.join(CCP, REF), dst, ignore=shutil.ignore_patterns("*.bak", ".locked", "figure_algorithm", "*.tmp", "draft_cover.jpg"))
    try:
        for root, _, fs in os.walk(dst):
            if "draft_info.json" not in fs:
                continue
            p = os.path.join(root, "draft_info.json")
            d = json.load(open(p))
            for v in d["materials"]["videos"]:
                v.update(path=vid, duration=us, width=1080, height=1920, material_name=os.path.basename(vid), has_audio=True)
                for k in ("media_path", "local_id"):
                    if v.get(k) in old:
                        v[k] = vid
            d["duration"] = us
            if col == "mira" and os.path.isfile(MIRA):
                _colour_put(d, json.load(open(MIRA)))
            for t in d["tracks"]:
                for s in t["segments"]:
                    s["source_timerange"] = {"start": 0, "duration": us}
                    s["target_timerange"] = {"start": 0, "duration": us}
                    if s.get("clip"):
                        s["clip"]["scale"], s["clip"]["transform"] = {"x": 1.0, "y": 1.0}, {"x": 0.0, "y": 0.0}
            json.dump(d, open(p, "w"), ensure_ascii=False, separators=(",", ":"))
        m = os.path.join(dst, "draft_meta_info.json")
        md = json.load(open(m))
        md.update(draft_id=nid, draft_name=name, draft_fold_path=dst, tm_duration=us)
        for g in md.get("draft_materials", []):
            for x in g.get("value", []):
                if x.get("file_Path") in old:
                    x.update(file_Path=vid, duration=us, width=1080, height=1920, extra_info=os.path.basename(vid))
        json.dump(md, open(m, "w"), ensure_ascii=False, separators=(",", ":"))

        def add(rd):
            ref = next(x for x in rd["all_draft_store"] if x["draft_name"] == REF)
            e = json.loads(json.dumps(ref).replace(os.path.join(CCP, REF), dst))
            t = int(time.time() * 1e6)
            e.update(draft_id=nid, draft_name=name, tm_duration=us, tm_draft_create=t, tm_draft_modified=t, draft_cover="")
            rd["all_draft_store"].insert(0, e)
            if isinstance(rd.get("draft_ids"), int):
                rd["draft_ids"] += 1
        _root(add)
    except Exception:
        shutil.rmtree(dst, ignore_errors=True)
        raise


def _trash(p, tag=""):
    if p and os.path.exists(p):
        b = os.path.basename(p.rstrip("/"))
        shutil.move(p, os.path.join(TRASH, "%s%s %s" % (tag, time.strftime("%H.%M.%S"), b)))


def cc_drop(name):
    """Buang projek ENHANCE kita sahaja dari CapCut (ke Trash). CapCut MESTI tertutup."""
    if not str(name or "").startswith("ENHANCE ") or capcut_open():
        return False
    _trash(os.path.join(CCP, name), "CapCut ")

    def rm(rd):
        n = len(rd["all_draft_store"])
        rd["all_draft_store"] = [x for x in rd["all_draft_store"] if x["draft_name"] != name]
        if isinstance(rd.get("draft_ids"), int):
            rd["draft_ids"] -= n - len(rd["all_draft_store"])
    if os.path.exists(os.path.join(CCP, "root_meta_info.json")):
        _root(rm)
    return True


def exports(name, after):
    out = []
    for f in os.listdir(CC) if os.path.isdir(CC) else []:
        p = os.path.join(CC, f)
        if re.fullmatch(re.escape(name) + r"( ?\(\d+\)|[-_ ]\d+)?\.(mov|mp4)", f, re.I) and os.path.isfile(p) and os.path.getmtime(p) * 1000 > after:
            out.append(p)
    return sorted(out, key=os.path.getmtime)


def lag_ok(a, b, n):
    """Pergerakan antara frame dalam video bersih dan export mesti selari (lag 0) di sepanjang video: kesan frame hilang / terganjak."""
    import numpy as np

    def mot(p):
        pr = subprocess.run([_ff()[0], "-v", "error", "-nostdin", "-i", p, "-an", "-vf", "scale=36:64:flags=area,format=gray", "-fps_mode", "passthrough", "-f", "rawvideo", "-"], capture_output=True, timeout=3600)
        f = np.frombuffer(pr.stdout, np.uint8)
        f = f[:len(f) // 2304 * 2304].reshape(-1, 2304).astype(np.int16)
        return np.abs(np.diff(f, axis=0)).mean(1)
    x, y = mot(a), mot(b)
    m = min(len(x), len(y))
    bad = []
    step = 600
    for s in range(0, max(1, m - 60), step):
        u = x[s:min(m, s + step)]
        c = []
        for g in (-3, -2, -1, 0, 1, 2, 3):
            i0, i1 = max(0, s + g), min(m, s + g + len(u))
            v = y[i0:i1]
            w = u[i0 - s - g:i0 - s - g + len(v)]
            c.append(float(np.corrcoef(w, v)[0, 1]) if len(v) > 30 and w.std() > 0 and v.std() > 0 else 0.0)
        if max(c) > c[3] + 0.02:
            bad.append((round(s / FPS), [round(z, 2) for z in c]))
    return bad


# ---------------------------------------------------------------- 1. sedia
def _ctx(inp, sheet, W):
    import sbhs
    key, stage, name, folder, i = sbhs._load_ctx(inp, sheet, W)
    if not stage.startswith("01. "):
        raise RuntimeError("Enhance untuk 01. HARD SELL sahaja")
    return key, stage, name, folder, i


def _wd(folder):
    return os.path.join(folder, "build", "enhance")


def _spawn(i, fn, sheet, cfg, W):
    with LOCK:
        if BUSY.get(i):
            return False
        BUSY[i] = 1

    def go():
        try:
            fn(i, sheet, cfg, W)
        except Stop:
            W.log.info("Enhance dihentikan (Skip): %s", i)
            _clean(_folder(sheet, i, W))
        except Exception as e:
            W.log.exception("Enhance gagal: %s", i)
            try:
                _merge(sheet, i, st="error", at="export" if isinstance(e, BadExport) else _get(sheet, i).get("st"), msg=str(e)[:240], step="")
            except Exception:
                pass
        finally:
            with LOCK:
                BUSY.pop(i, None)
    threading.Thread(target=go, daemon=True).start()
    return True


def _folder(sheet, i, W):
    d = _get(sheet, i)
    return os.path.join(W.STUDIO_BASE, d["key"])


def _clean(folder):
    """Fail kerja ke Trash (video bersih, keping, hasil separuh)."""
    _trash(_wd(folder), "Enhance ")


def _nama_cc(i, name):
    """13 Dis: nama projek CapCut unik. Dua projek yang namanya jadi sama selepas dipotong dulu kongsi satu nama, jadi draf pertama terbuang."""
    base = "ENHANCE " + re.sub(r"[^\w .&+-]", "", name)[:50].strip()
    used = {(x.get("d") or {}).get("proj") for k, x in _load().items() if k != i and isinstance(x, dict)}
    out, n = base, 1
    while out in used:
        n += 1
        out = "%s %d" % (base, n)
    return out


def job_enh_go(inp, sheet, cfg, W):
    import sbhs
    key, stage, name, folder, i = _ctx(inp, sheet, W)
    cur = _get(sheet, i)
    if BUSY.get(i) or (cur.get("st") in ("close", "export", "merge") and not inp.get("redo")):
        return {"id": i, "busy": 1}
    if sbhs.BUSY.get(i):
        raise RuntimeError("Storyboard auto sedang jalan. Tunggu siap dulu")
    col = str(inp.get("col") or cur.get("col") or "asal")
    if col not in COL:
        raise RuntimeError("Warna tak dikenali")
    t = now()
    d = {"id": i, "key": key, "stage": stage, "name": name, "product": str(inp.get("product") or cur.get("product") or ""), "col": col, "colName": COL[col][0],
         "proj": cur.get("proj") if cur.get("key") == key and cur.get("proj") else _nama_cc(i, name), "cut": 0 if inp.get("cut") == 0 else 1, "st": "prep", "pct": 1, "step": "Starting", "msg": "", "t0": t, "created": cur.get("created") or t, "updated": t}
    _set(sheet, i, d)
    _idx(i)
    _spawn(i, _prep, sheet, cfg, W)
    return {"id": i}


def _prep(i, sheet, cfg, W):
    import sbhs
    d = _get(sheet, i)
    folder, P = os.path.join(W.STUDIO_BASE, d["key"]), Prog(sheet, i)
    wd = _wd(folder)
    raw = os.path.join(folder, RAW)
    have = set(os.listdir(raw)) if os.path.isdir(raw) else set()
    vids = [f for f in sbhs._videos(folder) if "/" not in f and f not in have]   # dah di-Enhance = langkau, warna tak bertindih
    if not vids:
        raise RuntimeError("Tiada video baru terus dalam folder projek")
    _clean(folder)
    os.makedirs(os.path.join(wd, "seg"), exist_ok=True)
    prod = _ask(sheet, "products/" + d["product"]) if d.get("product") else None
    try:
        hint = sbhs._tx_prompt(prod)
    except Exception:
        hint = ""
    L, total = [], 0.0
    info = {f: sbhs._probe(W, os.path.join(folder, f)) for f in vids}
    total = sum(x["dur"] for x in info.values()) or 1.0
    free = shutil.disk_usage(folder).free
    if free < total * 9e6 + 6e9:                       # video bersih + export + fail baru, serentak
        raise RuntimeError("Ruang Mac tak cukup: perlu lebih kurang %d GB kosong, ada %d GB" % ((total * 9e6 + 6e9) / 1e9 + 1, free / 1e9))
    done = 0.0
    for k, f in enumerate(vids):                       # 2-40 %: dengar
        P(2 + 38 * done / total, "Listening to clip %d of %d" % (k + 1, len(vids)), True)
        p = os.path.join(folder, f)
        words = sbhs._tx(W, cfg, p, info[f], os.path.join(folder, "sb", "tx"), hint)
        v = _vinfo(p)
        n = int(info[f]["dur"] * FPS + 0.5)
        x = {"f": f, "dur": info[f]["dur"], "v": v, "a": info[f]["a"], "r": [], "why": ""}
        if abs(v["w"] / max(1, v["h"]) - 9 / 16) > 0.01:
            x["why"] = "shape"                         # bukan 9:16: fail dibiar langsung, saiz tak diubah
        else:
            sw = speech(words)
            rs = ranges(sw, info[f]["dur"], n)
            x["r"] = faces(p, rs) if rs else []
            x["why"] = "" if x["r"] else "hands" if rs else "quiet"
            if x["r"] and d.get("cut"):
                x["u"], x["sw"], x["n0"] = units(sw), sw, n
        L.append(x)
        done += info[f]["dur"]
    talk = [x for x in L if x["r"]]
    if not talk:
        raise RuntimeError("Tiada klip Mira bercakap depan kamera dalam folder ni")
    notes, cutUse = [], {}
    if d.get("cut"):                                   # mod potong: Claude buang take tak jadi + ayat separuh SEBELUM CapCut
        P(40, "Removing bad takes (Claude)", True)
        try:
            drop, notes, cutUse = pick_takes(W, cfg, d["name"], talk)
        except Exception as e:
            W.log.warning("Enhance %s pilih take gagal: %s", i, e)
            drop, notes = {}, ["Claude tak dapat pilih take (%s): semua ayat masuk, buang take salah masa storyboard" % str(e)[:60]]
        for x in talk:
            x["cut"] = 1
            x["drop"] = sorted(drop.get(os.path.splitext(x["f"])[0], ()))
            x["r"] = ranges(x.pop("sw"), x["dur"], x.pop("n0"), set(x["drop"]))
            x["why"] = "" if x["r"] else "retake"      # semua unit dibuang (selalunya demo / B-roll tanpa ayat): fail asal kekal, tak ke CapCut
            x.pop("u", None)
        talk = [x for x in talk if x["r"]]
        if not talk:
            raise RuntimeError("Semua take dibuang. Semak footage atau tekan Skip retouch")
    gf = _grade(COL[d["col"]][1])
    want = sum(b - a for x in talk for a, b in x["r"])
    did = 0
    for k, x in enumerate(talk):                       # 40-95 %: video bersih
        out = os.path.join(wd, "seg", "%02d.mp4" % k)
        vf = "fps=%d:start_time=0,select='%s'," % (FPS, _sel(x["r"])) + _pre(x["v"]) + gf + "settb=1/%d,setpts=N" % FPS   # JANGAN N/30/TB: pembundaran beri dua frame masa yang sama
        _run(["-i", os.path.join(folder, x["f"]), "-map", "0:v:0", "-an", "-vf", vf, "-fps_mode", "passthrough"] + _x264(16) + [out],
             lambda n: P(40 + 55 * (did + n) / want, "Building clean video"))
        x["n"] = _frames(out)[0]
        exp = sum(b - a for a, b in x["r"])
        if x["n"] != exp:
            a, b = x["r"][-1]
            if 0 < exp - x["n"] <= 3 and b - (exp - x["n"]) > a:   # hujung fail: beberapa frame kurang dari anggaran panjang
                x["r"][-1][1] = b - (exp - x["n"])
            else:
                raise RuntimeError("Bilangan frame %s tak sama (%d / %d)" % (x["f"], x["n"], exp))
        x["k"] = did
        did += x["n"]
    P(95, "Joining clean video", True)
    clean = os.path.join(wd, d["proj"] + ".mp4")
    _join(folder, wd, talk, did, clean)
    n, _, _, fr = _frames(clean)
    if n != did or fr != "30/1":
        raise RuntimeError("Video bersih tak lengkap (%d / %d frame, %s fps)" % (n, did, fr))
    _trash(os.path.join(wd, "seg"), "Enhance ")
    json.dump({"files": L, "frames": did, "clean": clean, "gf": gf}, open(os.path.join(wd, "state.json"), "w"), ensure_ascii=False)
    _merge(sheet, i, st="close", pct=97, step="Waiting for CapCut to close", sec=round(did / FPS), frames=did, rawSec=round(total), n=len(vids), nTalk=len(talk),
           skip=[[x["f"], x["why"]] for x in L if x["why"]], prepMs=now() - d["t0"], notes=notes, cutUse=cutUse, mb=round(os.path.getsize(clean) / 1e6))
    _project(i, sheet, W)


def _join(folder, wd, talk, frames, out):
    """Sambung keping video (salin terus) + audio dipotong tepat 1600 sampel setiap frame, supaya bunyi dan gambar tak lari."""
    import numpy as np, wave
    lst = os.path.join(wd, "seg", "list.txt")
    open(lst, "w").write("".join("file '%02d.mp4'\n" % k for k in range(len(talk))))
    wav = os.path.join(wd, "seg", "a.wav")
    w = wave.open(wav, "wb")
    w.setnchannels(1); w.setsampwidth(2); w.setframerate(48000)
    sp = 48000 // FPS
    for x in talk:
        r = subprocess.run([_ff()[0], "-v", "error", "-nostdin", "-i", os.path.join(folder, x["f"]), "-map", "0:%d" % x["a"], "-ac", "1", "-ar", "48000", "-f", "s16le", "-"], capture_output=True, timeout=900)
        a = np.frombuffer(r.stdout, np.int16)
        for s, e in x["r"]:
            c = a[s * sp:e * sp]
            w.writeframes(np.pad(c, (0, (e - s) * sp - len(c))).tobytes())
    w.close()
    _run(["-f", "concat", "-safe", "0", "-i", lst, "-i", wav, "-map", "0:v", "-map", "1:a", "-c:v", "copy", "-video_track_timescale", "30000", "-movie_timescale", "30000", "-c:a", "aac", "-b:a", "192k", "-movflags", "+faststart", out])


def _project(i, sheet, W):
    """CapCut tertutup = cipta projek dan tanda Ready to export. Terbuka = kekal 'close', quick() cuba lagi."""
    if capcut_open():
        return False
    d = _get(sheet, i)
    st = json.load(open(os.path.join(_wd(os.path.join(W.STUDIO_BASE, d["key"])), "state.json")))
    cc_make(st["clean"], d["proj"], st["frames"], d.get("col") or "")
    _merge(sheet, i, st="export", pct=100, step="", readyAt=now(), cc=1)
    return True


# ---------------------------------------------------------------- 2. cantum
def _story_bahan(folder, sheet, cfg, W):
    """12 Dis 2026 (Mira): sebaik Enhance siap, Mac mini pilih gambar Story hard sell KOSONG dari footage (0 token). Mira approve dalam Photo Editor."""
    def run():
        try:
            import stories
            stories.job_story_auto({"key": os.path.relpath(folder, stories.ROOT)}, sheet, cfg, W)
        except Exception as e:
            W.log.warning("Story selepas Enhance tak jadi: %s", str(e)[:160])
    import threading
    threading.Thread(target=run, daemon=True).start()


def _merge_run(i, sheet, cfg, W):
    d = _merge(sheet, i, st="merge", pct=1, step="Checking your export", mergeAt=now())
    folder, P = os.path.join(W.STUDIO_BASE, d["key"]), Prog(sheet, i)
    wd = _wd(folder)
    S = json.load(open(os.path.join(wd, "state.json")))
    out = os.path.join(wd, "out")
    sw = os.path.join(wd, "swap.ok")
    if not os.path.exists(sw):                         # swap.ok = semua fail dah lulus, tinggal tukar tempat (selamat disambung)
        src = d.get("export") or ""
        if not os.path.isfile(src):
            raise BadExport("Fail export dah tiada. Export sekali lagi dari CapCut")
        n, w, h, fr = _frames(src)
        if (w, h) != (1080, 1920):
            raise BadExport("Export %sx%s, sepatutnya 1080x1920. Export semula dengan resolution 1080p" % (w, h))
        if fr not in ("30/1", "30000/1000"):
            raise BadExport("Export bukan 30 fps. Export semula dengan frame rate 30fps")
        if n != S["frames"]:
            raise BadExport("Panjang export tak sama (%d frame, sepatutnya %d). Jangan potong apa-apa dalam CapCut, export semula" % (n, S["frames"]))
        bad = lag_ok(S["clean"], src, n)
        if bad:
            W.log.warning("Enhance %s lag: %s", i, bad[:6])
            raise BadExport("Gambar export terganjak dari video asal (sekitar saat %d). Export semula" % bad[0][0])
        _trash(out, "Enhance ")
        os.makedirs(out)
        L = [x for x in S["files"] if x["why"] not in ("shape", "retake")]
        tot, did = sum(x["dur"] for x in L) * FPS, 0
        for k, x in enumerate(L):                      # 10-95 %
            _one(folder, out, x, src, S["gf"], S["clean"], lambda f: P(10 + 85 * (did + f) / tot, "Putting retouch back, clip %d of %d" % (k + 1, len(L))))
            did += x["dur"] * FPS
        open(sw, "w").write("ok")
    P(96, "Replacing footage", True)                   # semakan Skip terakhir sebelum fail asal disentuh
    raw = os.path.join(folder, RAW)
    os.makedirs(raw, exist_ok=True)
    for x in S["files"]:
        a, b, c = os.path.join(folder, x["f"]), os.path.join(raw, x["f"]), os.path.join(out, x["f"])
        if not os.path.exists(c):
            continue                                   # dah ditukar (sambung selepas restart) atau fail tak diproses
        if not os.path.exists(b):
            os.rename(a, b)
        st = os.stat(b)
        os.rename(c, a)
        os.utime(a, (st.st_atime, st.st_mtime))
        if x.get("cut"):
            _txcut(folder, x, a)
        else:
            _txkey(folder, x["f"], a)
    _trash(d.get("export"), "Enhance ")
    _clean(folder)
    _merge(sheet, i, st="done", pct=100, step="", msg="", doneAt=now(), mergeMs=now() - d["mergeAt"])
    W.log.info("Enhance siap: %s", i)
    _story_bahan(folder, sheet, cfg, W)
    _tidy(i, sheet)


def _one(folder, out, x, src, gf, clean, tick):
    """Satu fail asal -> fail baru nama + panjang sama. Frame dalam x['r'] dari export, selebihnya asal + warna. Audio asal.
    Mod potong: fail baru = bahagian export fail ni SAHAJA (take elok), audio dari video bersih (audio asal yang dah dipotong tepat ikut frame)."""
    p, dst = os.path.join(folder, x["f"]), os.path.join(out, x["f"])
    if x.get("cut"):
        t0 = max(0.0, (x["k"] - 0.5) / FPS)
        meta = ["-metadata", "creation_time=" + x["v"]["ct"]] if x["v"]["ct"] else []
        _run(["-ss", "%.5f" % t0, "-i", src, "-ss", "%.5f" % t0, "-i", clean, "-filter_complex",
              "[0:v:0]settb=1/%d,setpts=N,trim=end_frame=%d,setsar=1,format=yuv420p[v];[1:a:0]asetpts=N/SR/TB,atrim=end=%.5f[a]" % (FPS, x["n"], x["n"] / FPS),
              "-map", "[v]", "-map", "[a]", "-c:a", "aac", "-b:a", "320k", "-r", str(FPS), "-fps_mode", "cfr"] + _x264(17) + meta + ["-movflags", "+faststart", dst], tick)
        n = _frames(dst)[0]
        if abs(n - x["n"]) > 2:
            raise RuntimeError("%s: panjang baru tak sama (%d / %d frame)" % (x["f"], n, x["n"]))
        return
    base = "[0:v:0]fps=%d:start_time=0," % FPS
    a_in = ["-i", p]
    if x["r"]:
        loc, ex = 0, []
        for a, b in x["r"]:
            if a != loc:
                ex.append("between(N,%d,%d)*%d" % (loc, loc + b - a - 1, a - loc))
            loc += b - a
        fc = (base + "select='not(%s)'," % _sel(x["r"]) + _pre(x["v"]) + gf + "format=yuv420p,settb=1/%d[b];" % FPS +
              "[1:v:0]settb=1/%d,setpts=N,trim=end_frame=%d,setpts='N+%s',setsar=1,format=yuv420p[r];[b][r]interleave=nb_inputs=2,settb=1/%d,setpts=N[v]" % (FPS, loc, "+".join(ex) or "0", FPS))
        a_in += ["-ss", "%.5f" % max(0.0, (x["k"] - 0.5) / FPS), "-i", src]
    else:
        fc = base + _pre(x["v"]) + gf + "format=yuv420p[v]"
    au = ["-map", "0:%d" % x["a"], "-c:a", "aac", "-b:a", "320k"] if x["a"] is not None else []
    meta = ["-metadata", "creation_time=" + x["v"]["ct"]] if x["v"]["ct"] else []
    _run(a_in + ["-filter_complex", fc, "-map", "[v]"] + au + ["-r", str(FPS), "-fps_mode", "cfr"] + _x264(17) + meta + ["-movflags", "+faststart", dst], tick)
    n = _frames(dst)[0]
    if abs(n - x["dur"] * FPS) > 3:
        raise RuntimeError("%s: panjang baru tak sama (%d / %d frame)" % (x["f"], n, round(x["dur"] * FPS)))


def _txkey(folder, f, new):
    """Audio sama, jadi transkrip sama: tukar kunci cache supaya Storyboard auto tak dengar semula."""
    cf = os.path.join(folder, "sb", "tx", f + ".json")
    try:
        c = json.load(open(cf))
        st = os.stat(new)
        c["key"] = "%d-%d" % (st.st_size, int(st.st_mtime))
        json.dump(c, open(cf, "w"), ensure_ascii=False)
    except Exception:
        pass


def _txcut(folder, x, new):
    """Mod potong: masa perkataan dipindah ke fail yang dah dipotong, supaya Storyboard auto tak dengar semula."""
    cf = os.path.join(folder, "sb", "tx", x["f"] + ".json")
    try:
        c = json.load(open(cf))
        ws, cum = [], 0.0
        for a, b in x["r"]:
            s0, s1 = a / FPS, b / FPS
            ws += [dict(w, s=round(w["s"] - s0 + cum, 3), e=round(min(w["e"], s1) - s0 + cum, 3)) for w in c["words"] if w["s"] >= s0 - 0.05 and w["s"] < s1]
            cum += s1 - s0
        st = os.stat(new)
        json.dump({"key": "%d-%d" % (st.st_size, int(st.st_mtime)), "words": ws}, open(cf, "w"), ensure_ascii=False)
    except Exception:
        try:
            os.remove(cf)                              # transkrip lama salah masa: biar Storyboard auto dengar semula
        except Exception:
            pass


# ---------------------------------------------------------------- 3. Skip + pantau
def job_enh_retry(inp, sheet, cfg, W):
    """Try again dari langkah yang gagal: export salah = tunggu export baru; cantum = cantum semula; selain tu mula dari awal."""
    key, stage, name, folder, i = _ctx(inp, sheet, W)
    d = _get(sheet, i)
    at = d.get("at")
    if d.get("st") != "error" or BUSY.get(i):
        return {"id": i, "busy": 1}
    if at in ("export", "merge", "close") and os.path.exists(os.path.join(_wd(folder), "state.json")):
        if at == "export":
            _merge(sheet, i, st="export", msg="", pct=100, readyAt=now(), export="")
        else:
            _merge(sheet, i, st=at, msg="", pct=1 if at == "merge" else 97, step="Trying again")
        _idx(i)
        return {"id": i}
    return job_enh_go(dict(inp, redo=1), sheet, cfg, W)


def job_enh_skip(inp, sheet, cfg, W):
    """Skip retouch: footage asal kekal tak disentuh. Semasa langkah tukar fail (beberapa saat) Skip ditolak."""
    key, stage, name, folder, i = _ctx(inp, sheet, W)
    if os.path.exists(os.path.join(_wd(folder), "swap.ok")):
        raise RuntimeError("Retouch dah hampir siap, tunggu sekejap")
    d = _get(sheet, i)
    d.update({"id": i, "key": key, "stage": stage, "name": name, "st": "skip", "pct": 0, "step": "", "msg": ""})
    d.setdefault("created", now())
    _set(sheet, i, d)
    if not BUSY.get(i):
        _clean(folder)
    if d.get("cc"):
        _idx(i)
        _tidy(i, sheet)
    else:
        _idx(i, False)
    return {"id": i}


def _tidy(i, sheet):
    """Selepas done / skip: projek CapCut dibuang bila CapCut tertutup, kemudian berhenti pantau."""
    d = _get(sheet, i)
    if d.get("cc"):
        if not cc_drop(d.get("proj")):
            return
        _merge(sheet, i, cc=0)
    _idx(i, False)


CCLOCK = threading.Lock()


def _closed(sheet, W):
    """CapCut tertutup: masukkan SEMUA projek yang menunggu dan buang projek yang dah siap. Satu kunci dengan quick()."""
    with CCLOCK:
        for i, x in _load().items():
            if BUSY.get(i) or not x.get("w"):
                continue
            st = (x.get("d") or {}).get("st")
            try:
                if st == "close":
                    _project(i, sheet, W)
                elif st in ("done", "skip"):
                    _tidy(i, sheet)
            except Exception as e:
                W.log.exception("Enhance projek CapCut gagal")
                _merge(sheet, i, st="error", at="close", msg=str(e)[:240])


def _watch(sheet, W):
    """9 Dis (Mira tutup CapCut sekejap, 15 s pusingan worker terlepas): semak setiap 2 s selagi ada projek menunggu CapCut ditutup."""
    while True:
        time.sleep(2)
        try:
            wait = [i for i, x in _load().items() if x.get("w") and ((x.get("d") or {}).get("st") == "close" or
                                                                        ((x.get("d") or {}).get("st") in ("done", "skip") and (x.get("d") or {}).get("cc")))]
            if wait and not capcut_open():
                _closed(sheet, W)
        except Exception:
            pass


def quick(sheet, cfg, W):
    """Setiap pusingan worker. Keadaan dibaca dari simpanan Mac mini: menunggu Mira = tiada panggilan Sheet."""
    if not _docs.get("watch"):
        _docs["watch"] = 1
        threading.Thread(target=_watch, args=(sheet, W), daemon=True).start()
    if time.time() - _docs["t"] < 15:
        return
    _docs["t"] = time.time()
    for i in [k for k, x in _load().items() if x.get("dirty") and not BUSY.get(k)]:
        _push(sheet, i)                                # Sheet gagal tadi: cuba hantar semula
    for i in _idx():
        if BUSY.get(i):
            continue
        d = _get(sheet, i)
        st = d.get("st")
        if st in ("done", "skip"):
            with CCLOCK:
                _tidy(i, sheet)
        elif st == "prep":                             # worker restart di tengah kerja
            _spawn(i, _prep, sheet, cfg, W)
        elif st == "merge":
            _spawn(i, _merge_run, sheet, cfg, W)
        elif st == "close":
            if not capcut_open():
                _closed(sheet, W)
        elif st == "export":
            ex = exports(d["proj"], d.get("readyAt") or 0)
            if not ex:
                continue
            p = ex[-1]
            sig = (p, os.path.getsize(p), os.path.getmtime(p))
            if SEEN.get(i) == sig and time.time() - sig[2] > 20 and _frames(p)[0]:   # saiz tak berubah 2 semakan + boleh dibaca = CapCut habis tulis
                SEEN.pop(i, None)
                try:
                    colour_grab(d["proj"])             # warna Mira kali ni = warna projek seterusnya (pilihan "Warna CapCut Mira")
                except Exception as e:
                    W.log.warning("Enhance warna Mira tak dapat disimpan: %s", e)
                _merge(sheet, i, export=p, expAt=now())
                _spawn(i, _merge_run, sheet, cfg, W)
            else:
                SEEN[i] = sig
        elif not st or st == "error":
            if not d.get("cc"):
                _idx(i, False)
