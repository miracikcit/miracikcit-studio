#!/usr/bin/env python3
"""Cover reel AUTO selepas render final (Mira 12 Dis 2026, lakaran 8HpeSaju82G4zGFYU98G1P). 0 token Claude.

Dipanggil final_pwa.Final.run untuk setiap video yang berjaya (bukan POV):
  1. gambar: ★ Cover frame dari app Editor (doc edcov/<vid> {file, t}) kalau saat tu masih dalam video, selain itu ~18 frame
     1080x1920 dari FOOTAGE ASAL (bersih, tanpa caption) sepanjang timeline; cover_score() buang yang kabur / tiada muka /
     mata tertutup dan pilih yang terbaik + 3 ganti
  2. tajuk = ayat hook video (edits.hook, sticker e-hook*, tajuk templat t-*), tanpa Claude
  3. templat = Set Gaya video tu kalau ada, selain itu set bintang (doc sync/gscover, ditulis Studio), selain itu kit majalah
  4. doc design/cv-<nama final> {final, cv:1, photos:[4 calon di Drive]} -> enjin design sedia ada (design.run)
Hasil keluar pada kad video dalam Studio > Post (ready.js cvBlock); Change = pilih calon lain / tajuk / templat (job design biasa).
Langkah 1 jalan SEBELUM fail asal dipindah; langkah 4 dalam thread sendiri supaya final tak tertahan. Gagal = final tetap siap.

Uji tanpa Studio / Drive:  python3 edcover.py --test <project.json> <edits.json> --out <folder> [--title "..."]
"""
import json, os, re, shutil, subprocess, sys, tempfile, threading, time

HOME = os.path.dirname(os.path.abspath(__file__))
TPL = os.path.expanduser("~/.claude/assets/reel-page-template")
EXT = (".mp4", ".mov", ".m4v")
NCAND = 18

SCORE_PY = r'''
import sys, json, cv2, numpy as np
D = cv2.data.haarcascades
FC = cv2.CascadeClassifier(D + "haarcascade_frontalface_default.xml")
EC = cv2.CascadeClassifier(D + "haarcascade_eye.xml")
out = []
for p in sys.argv[1:]:
    im = cv2.imread(p)
    if im is None:
        out.append({"ok": 0}); continue
    h, w = im.shape[:2]
    k = 540.0 / w
    g = cv2.cvtColor(cv2.resize(im, (540, int(h * k))), cv2.COLOR_BGR2GRAY)
    H, W = g.shape
    sharp = float(cv2.Laplacian(g, cv2.CV_64F).var())
    faces = FC.detectMultiScale(g, 1.1, 6, minSize=(54, 54))
    best = None
    for (x, y, fw, fh) in faces:
        if best is None or fw * fh > best[2] * best[3]:
            best = (x, y, fw, fh)
    r = {"ok": 1, "sharp": sharp, "face": 0, "eyes": 0, "fsharp": 0.0, "size": 0.0, "cy": 0.5, "cx": 0.5, "lum": float(g.mean())}
    if best is not None:
        x, y, fw, fh = [int(v) for v in best]
        roi = g[y:y + fh, x:x + fw]
        eyes = EC.detectMultiScale(roi[: int(fh * 0.6)], 1.1, 5, minSize=(int(fw * 0.12), int(fw * 0.12)))
        r.update(face=1, eyes=min(2, len(eyes)), fsharp=float(cv2.Laplacian(roi, cv2.CV_64F).var()),
                 size=fw / float(W), cy=(y + fh / 2.0) / H, cx=(x + fw / 2.0) / W)
    out.append(r)
print(json.dumps(out))
'''


def is_pov(proj, title="", name=""):
    """POV tak dapat cover (Mira 12 Dis): folder projek mula "POV " (sama dengan gsType editor), atau nama video / fail mula "POV"."""
    m = re.search(r"CLAUDE EDITS/\d\d\.[^/]*/(.+)", str(proj or ""))
    if m and any(re.match(r"POV(\s|$)", seg, re.I) for seg in m.group(1).split("/")[:-1]):
        return True
    return any(re.match(r"\s*(edit\s+)?POV\b", str(x or ""), re.I) for x in (title, name))


def hook_title(ed, pj=None):
    """Ayat hook video, tanpa diubah. Pulangkan (a, b, c): b = baris besar. Kosong = cover tanpa tulisan."""
    cl = lambda s: re.sub(r"\s+", " ", re.sub(r"<[^>]+>", " ", str(s or ""))).replace("*", "").replace("/", " ").strip()
    for s in sorted((x for x in (ed.get("stickers") or []) if isinstance(x, dict)), key=lambda x: float(x.get("t") or 0)):
        k = str(s.get("k") or "")
        if k.startswith("e-hook") and float(s.get("t") or 0) < 4:
            a, b, c = cl(s.get("a")), cl(s.get("text")), cl(s.get("b"))
            if b or a or c:
                return (a, b, c) if b else split3(" ".join(x for x in (a, c) if x))
    for h in (ed.get("hook"), (pj or {}).get("hook")):
        if isinstance(h, dict):
            h = h.get("text") or h.get("say")
        if cl(h):
            return split3(cl(h))
    for s in (ed.get("stickers") or []):
        if isinstance(s, dict) and str(s.get("k") or "").startswith("t-") and float(s.get("t") or 0) < 1.5 and cl(s.get("text")):
            return split3(cl(s.get("text")))
    return ("", "", "")


def split3(t):
    """Ayat yang sama, disusun tiga baris supaya baris besar tak jadi halus: kecil / BESAR (2-3 perkataan) / kecil."""
    w = t.split()
    if len(w) <= 3:
        return ("", t, "")
    if len(w) <= 5:
        return (" ".join(w[:-2]), " ".join(w[-2:]), "")
    i = max(1, round(len(w) * 0.35))
    j = min(len(w), i + (3 if sum(len(x) for x in w[i:i + 3]) <= 16 else 2))
    return (" ".join(w[:i]), " ".join(w[i:j]), " ".join(w[j:]))


def _root(proj):
    try:
        src = json.load(open(proj)).get("src")
        r = os.path.realpath(os.path.join(os.path.dirname(proj), src)) if src else None
        return r if r and os.path.isdir(r) else None
    except Exception:
        return None


def _find(f, roots):
    if os.path.isabs(f):
        return f if os.path.isfile(f) else None
    for r in roots:
        q = os.path.join(r, f) if r else None
        if q and os.path.isfile(q):
            return q
    return None


def _clips(ed, roots):
    out = []
    for c in ed.get("clips") or []:
        try:
            f, a, b = str(c.get("file") or ""), float(c.get("in")), float(c.get("out"))
        except Exception:
            continue
        if not f.lower().endswith(EXT) or b - a < 0.2:
            continue
        q = _find(f, roots)
        if q:
            out.append({"file": f, "path": os.path.realpath(q), "in": a, "out": b})
    return out


def _times(clips, n=NCAND):
    """n saat sekata sepanjang timeline -> (path, saat dalam footage asal), jauh sikit dari sambungan klip."""
    tot = sum(c["out"] - c["in"] for c in clips)
    out, seen = [], set()
    for k in range(n):
        t, acc = tot * (k + 0.5) / n, 0.0
        for c in clips:
            d = c["out"] - c["in"]
            if t <= acc + d:
                ts = c["in"] + min(max(t - acc, min(0.25, d / 2)), max(d - 0.25, d / 2))
                key = (c["path"], round(ts, 1))
                if key not in seen:
                    seen.add(key); out.append((c["path"], ts))
                break
            acc += d
    return out


_HLG = {}


def _grab(ffmpeg, src, t, out):
    """Satu frame 1080x1920, rantaian sama dengan edstill / render final (tone-map HDR iPhone)."""
    if src not in _HLG:
        try:
            r = subprocess.run(["ffprobe", "-v", "error", "-select_streams", "v:0", "-show_entries", "stream=color_transfer", "-of", "default=nw=1:nk=1", src],
                               capture_output=True, text=True, timeout=30)
            _HLG[src] = "arib-std-b67" in (r.stdout or "")
        except Exception:
            _HLG[src] = False
    tm = ""
    if _HLG[src]:
        if TPL not in sys.path:
            sys.path.insert(0, TPL)
        try:
            import make_page as M
            tm = M.TM
        except Exception:
            tm = ""
    vf = f"{tm}scale=1080:1920:force_original_aspect_ratio=increase:flags=lanczos,crop=1080:1920,setsar=1,scale=in_color_matrix=bt709:in_range=tv:out_color_matrix=bt601:out_range=pc,format=yuvj420p"
    r = subprocess.run([ffmpeg, "-v", "error", "-y", "-ss", f"{max(0.0, t):.3f}", "-i", src, "-an", "-frames:v", "1", "-vf", vf, "-q:v", "2", out],
                       capture_output=True, text=True, timeout=180)
    return r.returncode == 0 and os.path.isfile(out) and os.path.getsize(out) > 2000


def _ffmpeg(W=None):
    full = "/opt/homebrew/opt/ffmpeg-full/bin/ffmpeg"
    return full if os.path.exists(full) else ((W.find_tool("ffmpeg") if W else None) or "ffmpeg")


def cover_score(py, paths):
    r = subprocess.run([py, "-c", SCORE_PY] + paths, capture_output=True, text=True, timeout=300)
    if r.returncode != 0:
        raise RuntimeError("Semak gambar gagal: " + (r.stderr or "")[-200:])
    rows = json.loads(r.stdout.strip().splitlines()[-1])
    sh = sorted(x["sharp"] for x in rows if x.get("ok")) or [1.0]
    med = sh[len(sh) // 2] or 1.0
    for x in rows:
        if not x.get("ok"):
            x["score"] = -9; continue
        rel = x["sharp"] / med
        s = min(rel, 1.6) * 1.2
        if rel < 0.45:
            s -= 3                                    # kabur berbanding frame lain video ni
        if x["lum"] < 38 or x["lum"] > 228:
            s -= 1.5                                  # terlalu gelap / terang
        if x["face"]:
            s += 3 + x["eyes"] * 1.2                  # dua mata nampak = mata terbuka, muka tak terlindung
            s += min(x["size"], 0.45) * 4             # muka besar sikit lebih jelas di grid
            s += 1.0 if 0.18 <= x["cy"] <= 0.62 else -1.0   # muka dalam kawasan tengah 4:5, ada ruang tajuk di bawah
            s += 0.5 if 0.25 <= x["cx"] <= 0.75 else 0
        x["score"] = round(s, 3)
    return rows


def pick(py, ff, clips, pin, tmp, say=print):
    """-> [{path, name, star}] paling banyak 4: gambar bintang dulu, kemudian ganti terbaik."""
    cand = []
    for k, (src, ts) in enumerate(_times(clips)):
        o = os.path.join(tmp, "f%02d.jpg" % k)
        if _grab(ff, src, ts, o):
            cand.append({"path": o, "src": src, "t": ts})
    if not cand and not pin:
        raise RuntimeError("Tak dapat ambil gambar dari footage asal")
    rows = cover_score(py, [c["path"] for c in cand]) if cand else []
    for c, r in zip(cand, rows):
        c.update(score=r["score"], face=r.get("face", 0), eyes=r.get("eyes", 0))
    cand.sort(key=lambda c: -c["score"])
    out = []
    if pin:
        o = os.path.join(tmp, "pin.jpg")
        if _grab(ff, pin["path"], pin["t"], o):
            out.append({"path": o, "src": pin["path"], "t": pin["t"], "score": 99, "pin": 1})
        else:
            say("Cover: gambar ★ tak dapat diambil, guna pilihan Mac mini")
    for c in cand:
        if len(out) >= 4:
            break
        if all(not (c["src"] == o["src"] and abs(c["t"] - o["t"]) < 1.5) for o in out):
            out.append(c)
    for i, c in enumerate(out):
        c["star"] = i == 0
        c["name"] = "cover_%d%s.jpg" % (i + 1, "_star" if c.get("pin") else "")
    say("Cover: %d calon, pilih %s (skor %s)" % (len(cand), "★ Mira" if out and out[0].get("pin") else os.path.basename(out[0]["path"]), out[0]["score"]))
    return out


def _pin(doc, clips):
    """★ Cover frame hanya dipakai kalau saat tu masih dalam klip video ni (footage tak ditukar / dipotong selepas tu)."""
    try:
        f, t = str(doc.get("file") or ""), float(doc.get("t"))
    except Exception:
        return None
    for c in clips:
        if c["file"] == f and c["in"] - 0.3 <= t <= c["out"] + 0.3:
            return {"path": c["path"], "t": t}
    return None


def gset_for(sheet, ed, proj=""):
    """Set Gaya untuk cover, ikut turutan: set video ni (edits.style) -> set lalai jenis video (settings/main.gcDef -> gcard.s,
    sama dengan sbhs.gs_default) -> set bintang -> Halus + Tebal. Senarai def set ditulis Studio ke sync/gscover. None = kit majalah."""
    try:
        g = sheet.call("dget", path="sync/gscover").get("doc") or {}
    except Exception:
        g = {}
    sets = g.get("sets") or {}
    if not sets:
        return None
    st = ed.get("style") or {}
    want = [re.sub(r"^gs-", "", str(v or "")) for v in (st.get("gs"), st.get("pal"), st.get("font"))]
    try:
        sm = sheet.call("dget", path="settings/main").get("doc") or {}
        m = re.search(r"CLAUDE EDITS/(\d\d)\.[^/]*(?:/([^/]+))?", str(proj or ""))
        typ = ("hs" if m.group(1) == "01" else "ai" if m.group(1) == "06" else "pov" if (m.group(2) or "").startswith("POV ") else "cr") if m else ""
        cid = str((sm.get("gcDef") or {}).get(typ) or "") if typ else ""
        card = (sheet.call("dget", path="gcard/" + cid).get("doc") or {}) if re.fullmatch(r"[A-Za-z0-9_-]{2,90}", cid) else {}
        cs = str(card.get("s") or "").strip() if card.get("status") == "aktif" else ""
        want += [cs if cs not in ("", "*") else "", str(sm.get("gsStar") or "")]
    except Exception:
        pass
    want += [str(g.get("star") or ""), "halus"]
    for sid in want:
        if sid and sid in sets:
            return dict(sets[sid], id=sid)
    return None


def job_opts(title3, gs):
    a, b, c = title3
    if gs and gs.get("def"):
        title = " / ".join(x for x in (a, b, c) if x)
        kit = "set"
    else:
        title = " ".join(x for x in (a, ("*%s*" % b) if b and (a or c) else b, c) if x)
        kit = "majalah"
    doc = {"format": "cover", "kit": kit, "title": title, "subtitle": "", "texts": "", "slides": 1, "aspect": "9:16", "enhance": "natural", "strength": 100}
    if kit == "set":
        doc.update(gsetName=gs.get("n") or "", gsetId=gs.get("id") or "")
    job = {"mode": "carousel", "format": "cover", "kit": kit, "title": title, "subtitle": "", "texts": [""], "slides": 1, "aspect": "9:16",
           "enhance": "natural", "strength": 1.0, "vibe": "rawak", "cutout": "rawak", "decor": 1, "order": False}
    if kit == "set":
        job["gset"] = gs["def"]
    return doc, job


def doc_id(name):
    return "cv-" + (re.sub(r"[^a-z0-9]+", "-", os.path.splitext(str(name))[0].lower()).strip("-")[:70] or "video")


def auto(sheet, cfg, W, p, name, say=print):
    """Dipanggil final_pwa selepas caption, SEBELUM fail asal dipindah. Pulangkan thread enjin (atau None kalau dilangkau)."""
    if is_pov(p.get("project"), p.get("title"), name):
        say("Cover: POV, dilangkau")
        return None
    import design
    ed = p["edits"]
    pj = {}
    try:
        pj = json.load(open(p["project"]))
    except Exception:
        pass
    edoc = sheet.call("dget", path="edpwa/" + p["vid"]).get("doc") or {}
    roots = [_root(p["project"]), edoc.get("dir"), os.path.dirname(p["project"])]
    clips = _clips(ed, roots)
    if not clips:
        raise RuntimeError("Tiada footage asal untuk cover")
    pin = _pin(sheet.call("dget", path="edcov/" + p["vid"]).get("doc") or {}, clips)
    os.makedirs(COVER, exist_ok=True)
    tmp = tempfile.mkdtemp(prefix="edcover-", dir=COVER)
    try:
        shots = pick(design._python(cfg), _ffmpeg(W), clips, pin, tmp, say)
        gs = gset_for(sheet, ed, p.get("project"))
        dopts, jopts = job_opts(hook_title(ed, pj), gs)
    except Exception:
        shutil.rmtree(tmp, ignore_errors=True)
        raise
    cid = doc_id(name)
    seed = int(time.time()) % 1000000000
    now = int(time.time() * 1000)
    plain = re.sub(r"\s*/\s*", " ", dopts["title"]).replace("*", "")
    base = {"id": cid, "title": "Cover: " + (plain or os.path.splitext(name)[0])[:70], "photos": [], "opts": dopts, "seed": seed, "lock": [],
            "status": "queued", "pct": 0, "msg": "Mac mini buat cover", "err": "", "asked": now, "created": now, "updated": now,
            "final": name, "cv": 1, "vid": p["vid"], "pin": 1 if shots and shots[0].get("pin") else 0}
    try:   # video yang sama di-render semula: cover lama diganti, gambar lamanya dibuang dari Drive selepas yang baru siap
        prev = sheet.call("dget", path="design/" + cid).get("doc") or {}
    except Exception:
        prev = {}
    sheet.call("dset", path="design/" + cid, data=base)

    # 13 Dis: kerja disimpan atas cakera sampai siap, supaya restart Mac mini di tengah jalan boleh sambung (sambung())
    json.dump({"cid": cid, "name": name, "base": base, "prev": prev, "shots": shots, "jopts": jopts, "n": 0}, open(os.path.join(tmp, "kerja.json"), "w"), ensure_ascii=False, default=float)
    th = threading.Thread(target=_kerja, args=(cfg, W, tmp), daemon=True)
    th.start()
    return th


COVER = os.path.join(HOME, "cache", "cover")


def _kerja(cfg, W, tmp):
    """Muat naik gambar calon dan buat cover (thread sendiri)."""
    import design
    try:
        k = json.load(open(os.path.join(tmp, "kerja.json")))
        cid, name, base, prev, shots, jopts = (k[x] for x in ("cid", "name", "base", "prev", "shots", "jopts"))
    except Exception:
        shutil.rmtree(tmp, ignore_errors=True)
        return
    try:
        sh = W.Sheet(cfg)   # sambungan sendiri: sambungan final masih dipakai untuk Sheet / Studio
        folder = sh.call("dpath", base="studio", path=["DESIGN", "COVER FRAMES"], share=True)["id"]
        photos = []
        for s in shots:
            fid = W.drive_upload(sh, s["path"], folder, name="%s_%s" % (cid[3:40], s["name"]))
            photos.append({"id": fid + "~i", "name": s["name"], "star": bool(s["star"]), "path": s["path"]})   # ~i = gambar Drive (studioFileUrl)
        cur = sh.call("dget", path="design/" + cid).get("doc") or base
        cur["photos"] = [{"id": x["id"], "name": x["name"], "star": x["star"]} for x in photos]
        sh.call("dset", path="design/" + cid, data=cur)
        design.run({"id": cid, "title": base["title"], "photos": photos, "opts": jopts, "seed": base["seed"]}, sh, cfg, W)
        W.log.info("Cover auto siap: %s", name)
        stale = [x.get("id") for x in prev.get("photos") or []]
        for o in [prev.get("out") or {}] + (prev.get("old") or []):
            stale += (o.get("slides") or []) + [o.get("preview"), o.get("thumb")]
        for fid in dict.fromkeys(str(x).split("~")[0] for x in stale if x):
            try:
                sh.call("dtrash", id=fid)
            except Exception:
                pass
    except Exception as e:
        W.log.warning("Cover auto gagal (%s): %s", name, e)
        try:
            sh2 = W.Sheet(cfg)
            cur = sh2.call("dget", path="design/" + cid).get("doc") or base
            if cur.get("status") != "done":
                cur.update(status="error", err=("Cover tak dapat dibuat: " + str(e))[:200], msg="")
                sh2.call("dset", path="design/" + cid, data=cur)
        except Exception:
            pass
    finally:
        shutil.rmtree(tmp, ignore_errors=True)


def sambung(cfg, W):
    """Masa worker mula: cover yang terputus dibuat semula SEKALI. Pulang senarai id design yang disambung."""
    ids = []
    for x in sorted(os.listdir(COVER)) if os.path.isdir(COVER) else []:
        d = os.path.join(COVER, x)
        try:
            k = json.load(open(os.path.join(d, "kerja.json")))
            if k.get("n") or not all(os.path.isfile(s["path"]) for s in k["shots"]):
                raise ValueError("dah dicuba / gambar tiada")
            k["n"] = 1
            json.dump(k, open(os.path.join(d, "kerja.json"), "w"), ensure_ascii=False)
            ids.append((k["cid"], d))
        except Exception:
            shutil.rmtree(d, ignore_errors=True)

    def semua():
        for _, d in ids:
            _kerja(cfg, W, d)
    if ids:
        threading.Thread(target=semua, daemon=True).start()
    return [c for c, _ in ids]


def _test(argv):
    """Tanpa Studio / Drive: pilih gambar + jalankan enjin terus, hasil dalam --out."""
    import argparse
    ap = argparse.ArgumentParser()
    ap.add_argument("project"); ap.add_argument("edits"); ap.add_argument("--out", required=True)
    ap.add_argument("--title"); ap.add_argument("--pin"); ap.add_argument("--gset")
    a = ap.parse_args(argv)
    ed, pj = json.load(open(a.edits)), json.load(open(a.project))
    os.makedirs(a.out, exist_ok=True)
    py = os.path.join(HOME, "carousel_env", "bin", "python")
    clips = _clips(ed, [_root(a.project), os.path.dirname(a.project)])
    print("klip:", len(clips), "| POV:", is_pov(a.project, pj.get("title")))
    pin = _pin(json.loads(a.pin), clips) if a.pin else None
    shots = pick(py, _ffmpeg(), clips, pin, a.out)
    for s in shots:
        print("  ", s["name"], "skor", s["score"], "muka", s.get("face"), "mata", s.get("eyes"), "t=%.2f" % s["t"], os.path.basename(s["src"]))
    t3 = split3(a.title) if a.title else hook_title(ed, pj)
    gs = {"n": "uji", "id": "uji", "def": json.loads(a.gset)} if a.gset else None
    dopts, jopts = job_opts(t3, gs)
    print("tajuk:", repr(dopts["title"]), "| kit:", dopts["kit"])
    out = os.path.join(a.out, "out")
    jp = os.path.join(a.out, "job.json")
    json.dump({"photos": [{"path": s["path"], "name": s["name"], "star": s["star"]} for s in shots], "out": out,
               "cache": os.path.join(a.out, "cache"), "opts": jopts, "seed": 7, "avoid": [], "lock": [], "recipe": {}}, open(jp, "w"))
    r = subprocess.run([py, os.path.join(HOME, "carousel_engine.py"), "--job", jp], capture_output=True, text=True, cwd=a.out)
    print("enjin:", r.returncode, (r.stderr or "").strip().splitlines()[-2:])
    rp = os.path.join(out, "result.json")
    if os.path.exists(rp):
        print("cover:", json.load(open(rp)).get("slides"))


if __name__ == "__main__":
    if len(sys.argv) > 1 and sys.argv[1] == "--test":
        _test(sys.argv[2:])
    else:
        print(__doc__)
