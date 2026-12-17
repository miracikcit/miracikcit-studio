#!/usr/bin/env python3
"""Hantar satu folder page editor (hasil make_page.py) ke Editor PWA Studio.

    python3 ~/MiracikcitTranscribe/edpwa.py "<folder page editor>" [--title "Nama"] [--local]

- Fail video (data.json, proxy.mp4, vo.mp3, poster, strip, photos/, br/, p1/...) dimuat naik ke Drive EDITOR PWA/<id>/.
- Fail kongsi (sfx/, music/, watermark.png, br/) dimuat naik sekali sahaja ke EDITOR PWA/_shared/ dan diguna semula (ikut hash).
- Fail yang tak berubah sejak hantar lepas tak dimuat naik semula.
- Tulis doc Studio edpwa/<id> {title, dir, files{laluan: id Drive}} dan cetak link editor.
--local: tak upload; hanya daftar folder untuk uji di localhost (devserver.py /edlocal).
"""
import hashlib, json, mimetypes, os, re, sys, time, urllib.request

HOME = os.path.dirname(os.path.abspath(__file__))
CFG = json.load(open(os.path.join(os.path.expanduser("~/MiracikcitTranscribe"), "config.json")))
STATE = os.path.expanduser("~/MiracikcitTranscribe/edpwa_state.json")
LOCALMAP = os.path.expanduser("~/MiracikcitTranscribe/edpwa_local.json")
APP_URL = "https://miracikcit.github.io/miracikcit-studio/editor/?v="
SHARED = ("sfx/", "music/", "watermark.png", "br/")   # 30 Nov 2026: klip B-roll dikongsi ikut kandungan, jadi video lain yang sama footage tak perlu muat naik semula
SKIP = re.compile(r"(^|/)(editor\.html|.*\.py|.*\.command|\.DS_Store|project\.json|__pycache__/.*)$")


def call(action, **kw):
    body = json.dumps(dict(kw, key=CFG["key"], action=action)).encode()
    req = urllib.request.Request(CFG["sheet_url"], data=body, headers={"Content-Type": "application/json"})
    with urllib.request.urlopen(req, timeout=120) as r:
        j = json.loads(r.read().decode())
    if not j.get("ok", True):
        raise RuntimeError(j.get("error") or action)
    return j


def upload(path, parent, name):
    size = os.path.getsize(path)
    mime = mimetypes.guess_type(path)[0] or "application/octet-stream"
    url = call("rstart", name=name, parent=parent, size=size, mime=mime)["url"]
    with open(path, "rb") as fh:
        req = urllib.request.Request(url, data=fh, method="PUT", headers={"Content-Length": str(size), "Content-Type": mime})
        with urllib.request.urlopen(req, timeout=1800) as r:
            return json.loads(r.read().decode())["id"]


def sha(path):
    h = hashlib.sha1()
    with open(path, "rb") as fh:
        for b in iter(lambda: fh.read(1 << 20), b""):
            h.update(b)
    return h.hexdigest()[:16]


def main_folders():
    root = os.path.expanduser("~/Desktop/WORK 2026/CLAUDE EDITS")
    try:
        return sorted((f for f in os.listdir(root) if re.match(r"\d+\.", f) and os.path.isdir(os.path.join(root, f))), key=lambda f: int(re.match(r"\d+", f).group()))
    except Exception:
        return []


def vid_of(d):
    """id pendek dari laluan: '<no folder utama>-<projek>[-<subfolder>]', cth 26-mm-mellow.
    29 Nov: folder dipindah / dinamakan semula = guna id lama yang dah berdaftar untuk folder ni (edpwa_local.json),
    supaya edit dan Drive projek tak terpisah."""
    try:
        rp = os.path.realpath(d)
        for k, v in json.load(open(LOCALMAP)).items():
            if v and os.path.realpath(v) == rp:
                return k
    except Exception:
        pass
    parts = os.path.abspath(d).split(os.sep)
    if "CLAUDE EDITS" in parts:
        parts = parts[parts.index("CLAUDE EDITS") + 1:]
    parts = [p for p in parts if p.lower() not in ("editor", "page", "build")]
    if parts:
        m = re.match(r"(\d+)", parts[0])
        parts = ([m.group(1)] if m else [parts[0]]) + parts[1:]
    return re.sub(r"[^a-z0-9]+", "-", "-".join(parts).lower()).strip("-")[:60] or "video"


def files_of(d):
    out = []
    for root, dirs, fs in os.walk(d):
        dirs[:] = [x for x in dirs if not x.startswith(".")]
        for f in fs:
            rel = os.path.relpath(os.path.join(root, f), d).replace(os.sep, "/")
            if not SKIP.search(rel):
                out.append(rel)
    return sorted(out)


def edit_doc(vid, base=""):
    """Doc edit (edx) satu video / bahagian, keping _c dicantum. None kalau tiada."""
    p = "edx/%s~edits~%s" % (vid, base or "current")
    ed = call("dget", path=p).get("doc")
    if ed and ed.get("_c"):
        ed = json.loads("".join((call("dget", path="%s~c%d" % (p, i)).get("doc") or {}).get("s", "") for i in range(int(ed["_c"]))))
    return ed


def basi(ed, d):
    """17 Dis 2026 (p116): True = doc ni autosave lama dari hantaran sebelum ni, bukan edit Mira dan bukan tulisan Director.
    Syarat MESTI sama dengan applyDoc dalam editor.js: kalau Editor tak pakai doc tu, draf pun tak."""
    import datetime
    try:
        dj = json.load(open(os.path.join(d, "data.json")))
        bd = dj.get("build") or ""
    except Exception:
        return False
    if not ed or not bd or ed.get("build") == bd or ed.get("mine"):
        return False
    if not ed.get("build") and [c.get("file") for c in ed.get("clips") or []] == [c.get("file") for c in dj.get("clips") or []]:
        return False   # doc lama sebelum ada build: klip sama = masih dipakai (p107)
    key = lambda L: [(c.get("file"), int(float(c.get("in") or 0) * 10 + .5), int(float(c.get("out") or 0) * 10 + .5)) for c in L or []]
    try:
        at = datetime.datetime.fromisoformat(str(ed.get("at") or "").replace("Z", "+00:00")).timestamp() * 1000
    except ValueError:
        at = 0
    up = float(ed.get("updated") or 0)
    return not (up > at and (up >= float(bd) * 1000 or key(ed.get("clips")) == key(dj.get("clips"))))


BADAN = ("e-orbit", "e-pcutout", "e-fesc")


def perlu_cut(d, vid):
    """17 Dis 2026 (p116): bahagian yang ada "Belakang saya" / effect badan / dolly tapi fail pratonton cut/ tiada, atau lebih lama dari proxy.mp4.
    Tanpa fail ni Editor tunjuk tulisan DI DEPAN muka, padahal draf betul."""
    try:
        parts = [(p.get("base") or "").strip("/") for p in json.load(open(os.path.join(d, "parts.json")))["parts"]]
    except Exception:
        parts = [""]
    out = []
    for i, b in enumerate(parts):
        px, cj = os.path.join(d, b, "proxy.mp4"), os.path.join(d, b, "cut", "cut.json")
        if not os.path.isfile(px) or (os.path.isfile(cj) and os.path.getmtime(cj) >= os.path.getmtime(px)):
            continue
        docs = []
        try:
            docs.append(json.load(open(os.path.join(d, b, "data.json"))))
        except Exception:
            pass
        try:
            docs.append(edit_doc(vid, "p%d" % (i + 1) if parts != [""] else "") or {})
        except Exception:
            pass
        if any(x.get("bh") or x.get("k") in BADAN for q in docs for x in q.get("stickers") or []) or any(z.get("k") == "dolly" for q in docs for z in q.get("zooms") or []):
            out.append(b)
    return out


def main():
    a = sys.argv[1:]
    if not a:
        sys.exit(__doc__)
    d = os.path.abspath(a[0])
    if not os.path.isfile(os.path.join(d, "data.json")) and not os.path.isfile(os.path.join(d, "parts.json")):
        sys.exit("Folder ni bukan page editor (tiada data.json / parts.json): " + d)
    title = a[a.index("--title") + 1] if "--title" in a else ""
    vid = vid_of(d)
    rels = files_of(d)
    lm = json.load(open(LOCALMAP)) if os.path.exists(LOCALMAP) else {}
    lm[vid] = d
    json.dump(lm, open(LOCALMAP, "w"), ensure_ascii=False, indent=1)
    if "--local" in a:
        print(f"Didaftar untuk uji localhost: {vid} ({len(rels)} fail)\nhttp://localhost:8790/editor/?v={vid}")
        return
    st = json.load(open(STATE)) if os.path.exists(STATE) else {"shared": {}, "videos": {}}
    vs = st["videos"].setdefault(vid, {})
    # 1 Dis 2026 (percepat): id folder Drive diingat (dulu ditanya setiap kali, ~2.5 s), dan fail dimuat naik 3 serentak. Folder yang dah dibuang = tanya semula sekali.
    import threading
    from concurrent.futures import ThreadPoolExecutor
    dirs, lock = st.setdefault("dirs", {}), threading.Lock()

    def folder(key, fresh=False):
        with lock:
            if fresh or key not in dirs:
                dirs[key] = call("dpath", base="studio", path=["EDITOR PWA", key])["id"]
            return dirs[key]

    def put(p, key, name):
        try:
            return upload(p, folder(key), name)
        except Exception:
            return upload(p, folder(key, True), name)

    files, jobs, t0 = {}, [], time.time()
    for rel in rels:
        p = os.path.join(d, rel)
        h = sha(p)
        if rel.startswith(SHARED):
            if h in st["shared"]:
                files[rel] = st["shared"][h]
            elif not any(j[0] == "s" and j[2] == h for j in jobs):
                jobs.append(("s", rel, h, p))
        elif (vs.get(rel) or [None])[0] == h:
            files[rel] = vs[rel][1]
        else:
            jobs.append(("v", rel, h, p))

    def one(j):
        kind, rel, h, p = j
        fid = put(p, "_shared", h + os.path.splitext(rel)[1]) if kind == "s" else put(p, vid, rel.replace("/", "__"))
        with lock:
            if kind == "s":
                st["shared"][h] = fid
            else:
                vs[rel] = [h, fid]
            json.dump(st, open(STATE, "w"), indent=1)
        return fid

    up = len(jobs)
    if jobs:
        if "v" in {j[0] for j in jobs}:
            folder(vid)
        with ThreadPoolExecutor(max_workers=3) as ex:
            list(ex.map(one, jobs))
    else:
        json.dump(st, open(STATE, "w"), indent=1)
    for rel in rels:   # fail kongsi yang sama kandungan (cth dua laluan satu cincang) dan yang baru dimuat naik
        if rel not in files:
            files[rel] = st["shared"][sha(os.path.join(d, rel))] if rel.startswith(SHARED) else vs[rel][1]
    now = int(time.time() * 1000)
    cur = call("dget", path="edpwa/" + vid).get("doc") or {"created": now}
    if not title:   # tajuk sedia ada dikekalkan (dulu ditimpa dengan tajuk data.json setiap kali)
        title = cur.get("title") or ""
    if not title:
        try:
            title = json.load(open(os.path.join(d, "data.json"))).get("title") or ""
        except Exception:
            title = ""
    title = title or (os.path.basename(os.path.dirname(d)) if os.path.basename(d) == "editor" else os.path.basename(d))
    proj = a[a.index("--project") + 1] if "--project" in a else ""
    if not proj:   # project.json dalam folder page (Edit sendiri) atau folder induk
        for c in (os.path.join(d, "project.json"), os.path.join(os.path.dirname(d), "project.json")):
            if os.path.isfile(c):
                proj = c; break
    cur.update({"title": title, "dir": d, "files": files, "updated": now, "n": len(files), "status": "sedia"})
    cur["folders"] = main_folders()   # p23: dropdown "Transfer" fail asal dalam tab Siap
    if proj:
        cur["project"] = os.path.abspath(proj)
    cur.pop("msg", None)
    s = json.dumps(cur)
    if len(s) > 48000:
        sys.exit("Senarai fail terlalu panjang untuk satu doc (%d aksara)" % len(s))
    # 13 Dis: gabung medan yang fail ni ubah sahaja; tanda final / cover / tajuk yang ditulis phone masa upload berjalan kekal
    mine = ("created", "title", "dir", "files", "updated", "n", "status", "folders", "project")
    call("dmerge", path="edpwa/" + vid, patch={k: cur[k] for k in mine if k in cur}, **{"del": ["msg"]})
    print(f"Editor PWA sedia: {title}\n{len(files)} fail ({up} dimuat naik, {time.time() - t0:.0f} s)\n{APP_URL}{vid}")
    # 17 Dis 2026 (p116): sediakan pratonton "Belakang saya" di belakang (±45 s seminit video, 0 token), supaya dah siap bila Mira buka. Tak melambatkan hantaran.
    try:
        bases = perlu_cut(d, vid) if os.environ.get("EDPWA_CUT") != "0" else []
        if bases:
            import subprocess
            py = os.path.expanduser("~/MiracikcitTranscribe")
            lg = open(os.path.join(py, "logs/edpwa.log"), "a")
            subprocess.Popen([sys.executable, os.path.join(HOME, "edcut.py"), vid] + bases, stdout=lg, stderr=lg, start_new_session=True)
            print("Belakang kepala: pratonton sedang disediakan (%d bahagian)" % len(bases))
    except Exception as e:
        print("Belakang kepala tak dapat dimulakan:", e)


if __name__ == "__main__":
    main()
