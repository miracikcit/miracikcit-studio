#!/usr/bin/env python3
"""Footage dari folder lain untuk Editor PWA Studio (Mira 2026-11-23). 0 token Claude, dijalankan oleh worker.py (job ed_foot).

mode "list": {vid, path}  -> senarai subfolder + video dalam <folder utama>/<path> (gambar kecil satu jalur, dimuat naik ke Drive,
             ditambah ke manifest edpwa/<vid> sebagai foot/<slug>.jpg). Status dalam doc edfoot/<vid>.
mode "brth":  {vid, base} -> jalur 12 gambar br/<id>.jpg untuk setiap klip B-roll bahagian tu (kad bergambar dalam editor), data.json broll dapat "th" dan "d".
             Juga TARIK klip B-roll dari video lain yang sama footage + transkrip (p1..p6 satu produk) yang belum ada di sini; data.json dapat "brSync": 1.
             mode "bradd" pula TOLAK klip baru ke video-video tu selepas siap, supaya ia dah ada dalam Klip sedia bila video seterusnya dibuka.
mode "bradd": {vid, base, file[, ss]} -> footage dipilih (paling panjang 30 s, bermula saat ss) jadi klip B-roll baru: fail penuh 1080x1920 dalam
             <folder projek>/br/ + entri project.json "broll" (render guna yang ni), salinan ringan 540x960 dalam page br/, jalur gambar, data.json.
mode "add":  {vid, base, files[]} -> setiap video dipotong (maks 15 s) dan DISAMBUNG di hujung proxy.mp4 bahagian tu (pStart klip lama
             tak berubah, jadi edit tersimpan kekal betul), strip.jpg dibina semula, klip baru masuk data.json bin, kemudian edpwa.py
             muat naik fail yang berubah. Editor muat semula dan klip baru keluar dalam ⇄ Tukar / Klip simpanan.
mode "scene": {vid, base, clip, at} atau {vid, base, file[, off]} -> gambar scene footage ASAL klip tu (p95, 7 Dis 2026), 24 gambar setiap halaman. Klip potongan (build/seg)
             dipadan ke raw melalui map.json sebelah klip: {"<laluan klip>": {"file", "a", "b"[, "sp", "blur", "multi"]}}. Tiada padanan = {"noraw": 1}.
             Scene dipilih = mode "add" + ss (saat) + len: tetingkap 15 s di sekitar saat tu disambung ke proxy.
             (p100: editor baru guna "cat"; "scene" kekal untuk app yang belum dimuat semula.)
mode "cat":   p100 (9 Dis 2026, Mira lulus lakaran https://claude.ai/artifact/8GLdibTxdNNVGQRgX3zYA3): gambar SEMUA footage projek dibuat sekali ke page/cat/
             (cat.json + helaian gambar), disimpan dalam phone, jadi Tukar footage terbuka terus tanpa Mac mini. Status: edcat/<vid>.
mode "add" + items [{k, file, ss, len}]: banyak klip sekali jalan (satu proxy, satu muat naik). Pulang got {k: id klip}. Status: edswap/<vid>.
mode "pick":  Suruh Claude (edpick.py). Status: edpick/<vid>.
Folder dibenarkan: dalam folder utama projek (cth 03. VLOG & RUMAH) sahaja.
"""
import hashlib, json, os, re, shutil, subprocess, sys, tempfile, threading, time

ROOT = os.path.expanduser("~/Desktop/WORK 2026/CLAUDE EDITS")
TPL = os.path.expanduser("~/.claude/assets/reel-page-template")
EXT = (".mp4", ".mov", ".m4v")
SKIPD = {"build", "editor", "page", "render", "renders", "draft", "__pycache__"}
MAXSEG = 15.0


def _main_of(d):
    rel = os.path.relpath(d, ROOT)
    if rel.startswith(".."):
        raise RuntimeError("Folder editor bukan dalam CLAUDE EDITS")
    return os.path.join(ROOT, rel.split(os.sep)[0])


def _inside(base, p):
    rb, rp = os.path.realpath(base), os.path.realpath(p)
    return rp == rb or rp.startswith(rb + os.sep)


_PUTS = {}
_DPATH = {}


def _put(sh, vid, **kw):
    """Status kerja dalam doc edfoot/<vid>. 1 Dis 2026: setiap panggilan ke Studio ~2.5 s, jadi status "proses" (peratus) dihantar di BELAKANG supaya kerja tak menunggu;
    status akhir (sedia / error) dihantar terus. Nombor giliran pastikan status lama tak menimpa yang baru."""
    path = kw.pop("_doc", None) or ("edfoot/" + vid)   # 1 Dis 2026: Semak Caption guna doc status sendiri (edcap/<vid>) supaya tak bertembung dengan kerja footage
    kw["at"] = int(time.time() * 1000)
    st = _PUTS.setdefault(path, {"seq": 0, "lock": threading.Lock()})
    st["seq"] += 1
    my = st["seq"]

    def send():
        with st["lock"]:
            if st["seq"] != my:
                return
            try:
                sh.call("dset", path=path, data=kw)
            except Exception:
                if kw.get("status") != "proses":
                    raise

    if kw.get("status") == "proses":
        threading.Thread(target=send, daemon=True).start()
    else:
        send()


def run(inp, sheet, cfg, W):
    vid = re.sub(r"[^a-z0-9-]", "", str(inp.get("vid") or ""))
    if (inp.get("mode") or "") == "wake":   # 1 Dis 2026: editor buka panel footage / B-roll = worker masuk mod semak laju (5 s) sebelum kerja sebenar tiba; tiada status ditulis
        return {"vid": vid, "mode": "wake"}
    doc = sheet.call("dget", path="edpwa/" + vid).get("doc") or {}
    if not doc.get("dir") or not os.path.isdir(doc["dir"]):
        raise RuntimeError("Folder editor tak dijumpai dalam Mac mini")
    mode = inp.get("mode") or "list"
    if mode == "capsemak":   # 1 Dis 2026: Semak Caption (Claude Sonnet low, ~2.5k token, hanya bila Mira tekan ✦); status dalam edcap/<vid>
        import capsemak
        return capsemak.start(inp, sheet, cfg, W, vid, doc, _put)
    inp["_doc"] = ({"cat": "edcat/", "pick": "edpick/"}.get(mode) or ("edswap/" if inp.get("items") else "edfoot/")) + vid   # p100: status sendiri, jalan serentak dengan kerja panel lain
    _put(sheet, vid, _doc=inp["_doc"], mode=mode, status="proses", path=str(inp.get("path") or ""), job=inp.get("job"))
    if mode == "pick":
        import edpick
        fn = edpick.run
    else:
        fn = {"list": _list, "hd": _hd, "scene": _scene, "brth": _brth, "bradd": _bradd, "cat": _cat}.get(mode, _add)
    t = threading.Thread(target=_safe, args=(fn, inp, sheet, cfg, W, vid, doc), daemon=True)
    t.start()
    return {"vid": vid, "mode": mode}


_PAGEL = {}


def _safe(fn, inp, sheet, cfg, W, vid, doc):
    try:
        if fn in (_add, _hd, _brth, _bradd, _cat):   # p100: kerja yang menulis folder page video yang sama jalan satu-satu (proxy / data.json tak boleh bertindih)
            with _PAGEL.setdefault(doc["dir"], threading.Lock()):
                fn(inp, sheet, cfg, W, vid, sheet.call("dget", path="edpwa/" + vid).get("doc") or doc)
        else:
            fn(inp, sheet, cfg, W, vid, doc)
    except Exception as e:
        W.log.warning("ed_foot gagal (%s): %s", vid, e)
        try:
            _put(sheet, vid, _doc=inp.get("_doc"), mode=inp.get("mode") or "list", status="error", msg=str(e)[:300], path=str(inp.get("path") or ""), job=inp.get("job"),
                 **({"usage": e.usage} if getattr(e, "usage", None) else {}))
        except Exception:
            pass


def _dur(W, p):
    ffprobe = W.find_tool("ffprobe") or "ffprobe"
    r = subprocess.run([ffprobe, "-v", "error", "-show_entries", "format=duration", "-of", "default=nw=1:nk=1", p], capture_output=True, text=True, timeout=60)
    try:
        return float(r.stdout.strip())
    except ValueError:
        return 0.0


def _src_root(doc):
    """30 Nov 2026: folder footage projek (project.json "src"), cth ~/Movies/B-ROLL LIBRARY. None kalau tak dijumpai.
    Dulu editor hanya boleh buka folder dalam folder utama (cth 03. VLOG & RUMAH), jadi footage projek VO (B-ROLL LIBRARY) tak boleh dicapai."""
    d = doc["dir"]
    for pj in [doc.get("project"), os.path.join(os.path.dirname(d), "project.json"), os.path.join(os.path.dirname(os.path.dirname(d)), "project.json")]:
        try:
            if pj and os.path.isfile(pj):
                src = json.load(open(pj)).get("src")
                if src:
                    r = os.path.realpath(os.path.join(os.path.dirname(pj), src))
                    if os.path.isdir(r):
                        return r
        except Exception:
            pass
    return None


def _roots(doc, rel):
    """(akar yang dibenarkan, laluan dalam akar, awalan item). Laluan "@src/..." = dalam folder footage projek; selain itu folder utama."""
    rel = str(rel or "").strip("/")
    if rel == "@src" or rel.startswith("@src/"):
        root = _src_root(doc)
        if not root:
            raise RuntimeError("Folder footage projek tak dijumpai")
        return root, rel[4:].strip("/"), "@src"
    return _main_of(doc["dir"]), rel, ""


def _clip_paths(doc, root, base):
    """Laluan sebenar setiap klip (clips + bin) bahagian ni. Fail relatif = relatif kepada folder footage projek."""
    out = []
    try:
        data = json.load(open(os.path.join(doc["dir"], base, "data.json") if base else os.path.join(doc["dir"], "data.json")))
        for c in (data.get("clips") or []) + (data.get("bin") or []):
            f = str(c.get("file") or "")
            if f:
                out.append(os.path.realpath(f if os.path.isabs(f) else os.path.join(root or "", f)))
    except Exception:
        pass
    return out


def _thumb(W, ffmpeg, p, d, per, dst):
    """Satu gambar 90x160, atau (per 3) tiga gambar awal / tengah / hujung sebaris 270x160 supaya shot senang dicam."""
    vf = "scale=90:160:force_original_aspect_ratio=increase,crop=90:160"
    if per == 3:
        ts = [max(0.0, min(d - 0.05, d * q)) for q in (0.12, 0.5, 0.88)]
        cmd = [ffmpeg, "-v", "error", "-y"]
        for t in ts:
            cmd += ["-ss", f"{t:.2f}", "-i", p]
        cmd += ["-filter_complex", ";".join(f"[{i}:v]{vf}[v{i}]" for i in range(3)) + ";[v0][v1][v2]hstack=inputs=3", "-frames:v", "1", "-q:v", "5", dst]
        subprocess.run(cmd, timeout=180)
        if not os.path.exists(dst):
            subprocess.run([ffmpeg, "-v", "error", "-y", "-f", "lavfi", "-i", "color=c=gray:s=270x160", "-frames:v", "1", dst], timeout=60)
        return
    subprocess.run([ffmpeg, "-v", "error", "-y", "-ss", str(min(1.0, d / 2)), "-i", p, "-frames:v", "1", "-vf", vf, "-q:v", "5", dst], timeout=120)
    if not os.path.exists(dst):
        subprocess.run([ffmpeg, "-v", "error", "-y", "-f", "lavfi", "-i", "color=c=gray:s=90x160", "-frames:v", "1", dst], timeout=60)


def _list(inp, sheet, cfg, W, vid, doc):
    root, rel, pre = _roots(doc, inp.get("path"))
    base = str(inp.get("base") or "").strip("/")
    used = set(_clip_paths(doc, _src_root(doc), base))
    if pre and not rel and inp.get("auto"):   # "Footage projek": terus ke subfolder yang paling banyak dipakai klip video ni
        cnt = {}
        for q in used:
            dd = os.path.dirname(q)
            if _inside(root, dd):
                cnt[dd] = cnt.get(dd, 0) + 1
        if cnt:
            best = os.path.relpath(max(cnt, key=cnt.get), root)
            rel = "" if best == "." else best
    here = os.path.join(root, rel) if rel else root
    if not _inside(root, here) or not os.path.isdir(here):
        raise RuntimeError("Folder tak dijumpai")
    full = "/".join(x for x in (pre, rel) if x)
    dirs, vids = [], []
    for n in sorted(os.listdir(here), key=str.lower):
        p = os.path.join(here, n)
        if n.startswith("."):
            continue
        if os.path.isdir(p) and n not in SKIPD:
            dirs.append(n)
        elif n.lower().endswith(EXT):
            vids.append(n)
    per = 3 if inp.get("tri") else 1
    total, page = len(vids), (24 if per == 3 else 40)
    off = max(0, min(int(inp.get("off") or 0), max(0, total - 1)))
    vids = vids[off:off + page]
    ffmpeg = W.find_tool("ffmpeg") or "ffmpeg"
    items, sheet_path = [], ""
    if vids:
        tmp = tempfile.mkdtemp(prefix="edfoot-")
        try:
            # gambar disimpan ikut (folder, fail, saiz, masa ubah): buka folder yang sama kali kedua tak perlu ffmpeg lagi
            import hashlib
            sig = hashlib.sha1(json.dumps([os.path.realpath(here), per, [(n, os.path.getsize(os.path.join(here, n)), int(os.path.getmtime(os.path.join(here, n)))) for n in vids]]).encode()).hexdigest()[:20]
            cdir = os.path.expanduser("~/MiracikcitTranscribe/cache/edfoot")
            cj, cs = os.path.join(cdir, sig + ".json"), os.path.join(cdir, sig + ".jpg")
            out = os.path.join(tmp, "sheet.jpg")
            cols = 6
            if os.path.isfile(cj) and os.path.isfile(cs):
                items = json.load(open(cj))
                shutil.copy(cs, out)
            else:
                from concurrent.futures import ThreadPoolExecutor   # 1 Dis 2026: 4 video serentak (dulu satu-satu)
                good = [(n, os.path.join(here, n)) for n in vids]
                with ThreadPoolExecutor(max_workers=4) as ex:
                    durs = list(ex.map(lambda a: _dur(W, a[1]), good))
                good = [(n, p, d) for (n, p), d in zip(good, durs) if d >= 0.4]
                k, last = 0, time.time()
                with ThreadPoolExecutor(max_workers=4) as ex:
                    for _ in ex.map(lambda a: _thumb(W, ffmpeg, a[1][1], a[1][2], per, os.path.join(tmp, "t%04d.jpg" % a[0])), enumerate(good, 1)):
                        k += 1
                        if time.time() - last > 4:   # peratus untuk editor
                            last = time.time()
                            _put(sheet, vid, mode="list", status="proses", path=full, pct=int(90 * k / len(good)))
                items = [{"n": n, "d": round(d, 1)} for n, p, d in good]
                if items:
                    tc = cols // per
                    rows = (len(items) + tc - 1) // tc
                    subprocess.run([ffmpeg, "-v", "error", "-y", "-framerate", "1", "-i", os.path.join(tmp, "t%04d.jpg"), "-vf", f"tile={tc}x{rows}", "-frames:v", "1", "-q:v", "5", out], timeout=180, check=True)
                    try:
                        os.makedirs(cdir, exist_ok=True)
                        shutil.copy(out, cs)
                        json.dump(items, open(cj, "w"), ensure_ascii=False)
                        old = sorted((os.path.join(cdir, f) for f in os.listdir(cdir)), key=os.path.getmtime)
                        for f in old[:-120]:   # simpan 60 folder terakhir sahaja
                            os.remove(f)
                    except Exception:
                        pass
            items = [dict({"f": "/".join(x for x in (pre, rel, it["n"]) if x), "name": it["n"], "d": it["d"]}, **({"used": 1} if os.path.realpath(os.path.join(here, it["n"])) in used else {})) for it in items]
            if items:
                slug = re.sub(r"[^a-z0-9]+", "-", full.lower()).strip("-")[:50] or "utama"
                sheet_path = f"foot/{slug}-{int(time.time())}.jpg"
                # 1 Dis 2026 (percepat): id folder Drive diingat sepanjang worker hidup, dan doc edpwa yang baru dibaca di run() diguna terus (dua panggilan ~2.5 s dijimat)
                try:
                    if vid not in _DPATH:
                        _DPATH[vid] = sheet.call("dpath", base="studio", path=["EDITOR PWA", vid])["id"]
                    fid = W.drive_upload(sheet, out, _DPATH[vid], sheet_path.replace("/", "__"))
                except Exception:   # folder dibuang / id lama: tanya semula sekali
                    _DPATH[vid] = sheet.call("dpath", base="studio", path=["EDITOR PWA", vid])["id"]
                    fid = W.drive_upload(sheet, out, _DPATH[vid], sheet_path.replace("/", "__"))
                cur = doc if doc.get("files") else (sheet.call("dget", path="edpwa/" + vid).get("doc") or doc)
                cur.setdefault("files", {})
                for key in [x for x in cur["files"] if x.startswith("foot/")]:   # satu jalur gambar sahaja dalam manifest
                    del cur["files"][key]
                cur["files"][sheet_path] = fid
                sheet.call("dset", path="edpwa/" + vid, data=cur)
        finally:
            shutil.rmtree(tmp, ignore_errors=True)
    _put(sheet, vid, mode="list", status="sedia", path=full, main=("Footage projek" if pre else os.path.basename(_main_of(doc["dir"]))), dirs=dirs, items=items, sheet=sheet_path, cols=6,
         per=per, total=total, off=off, page=page, src=bool(_src_root(doc)))


SCN = 24   # gambar scene setiap halaman


def _token(doc, p):
    """Laluan sebenar -> laluan yang difahami _roots ("@src/..." atau dalam folder utama). None = di luar folder dibenarkan."""
    p = os.path.realpath(p)
    src = _src_root(doc)
    if src and _inside(src, p):
        return "@src/" + os.path.relpath(p, src)
    try:
        m = os.path.realpath(_main_of(doc["dir"]))
    except RuntimeError:
        return None
    return os.path.relpath(p, m) if _inside(m, p) else None


def _raw_of(doc, clip, at):
    """Footage asal klip: (laluan raw, saat dalam raw, rekod map). Klip yang memang raw = dirinya sendiri. None = tak diketahui."""
    src = _src_root(doc)
    p = os.path.realpath(clip if os.path.isabs(clip) else os.path.join(src or "", clip))
    mj = os.path.join(os.path.dirname(p), "map.json")
    if os.path.isfile(mj):
        try:
            mp = json.load(open(mj))
        except ValueError:
            mp = {}
        for k, m in mp.items():
            if os.path.basename(k) == os.path.basename(p) and m.get("file"):
                q = os.path.realpath(m["file"] if os.path.isabs(m["file"]) else os.path.join(src or "", m["file"]))
                if os.path.isfile(q):
                    return q, float(m.get("a") or 0) + at * float(m.get("sp") or 1), m
    if "build" in os.path.relpath(p, src or "/").split(os.sep) or not os.path.isfile(p):   # potongan / animasi tanpa padanan
        return None
    return p, at, {}


CATC = 10   # petak sebaris dalam helaian gambar cat/
CATN = 100  # petak sehelai


def _cat_files(doc):
    """Footage yang patut muncul dalam Tukar footage + peta klip -> raw + nama kumpulan setiap fail.
    9 Dis 2026 (Mira: "perlukan semua footage dari folder besar", cth DDPAI batch 1 + Batch 2): folder projek sendiri dulu,
    folder perpustakaan yang dipakai video ni, kemudian SEMUA folder projek lain dalam folder utama yang sama (nama paling serupa dulu)."""
    src, clips = _src_root(doc), {}
    for d, dirs, fs in os.walk(doc["dir"]):
        dirs[:] = [x for x in dirs if re.fullmatch(r"p\d+", x)]
        if "data.json" in fs:
            try:
                data = json.load(open(os.path.join(d, "data.json")))
            except ValueError:
                continue
            for c in (data.get("clips") or []) + (data.get("bin") or []):
                if c.get("file"):
                    clips[str(c["file"])] = 1
    raw, dd = {}, {}
    for f in clips:
        h0 = _raw_of(doc, f, 0.0)
        if h0 and _token(doc, h0[0]) and os.path.isabs(f) and os.path.realpath(f) == h0[0]:   # dah raw (footage yang ditukar sebelum ni): editor padan sendiri ikut laluan, dan peta tak berubah setiap kali tukar
            dd.setdefault(os.path.dirname(h0[0]), 0)
        elif h0 and _token(doc, h0[0]):
            raw[f] = (h0[0], h0[1], float(h0[2].get("sp") or 1), 1 if h0[2].get("blur") else 0, 1 if h0[2].get("multi") else 0)
            dd[os.path.dirname(h0[0])] = dd.get(os.path.dirname(h0[0]), 0) + 1
    out = []
    skip = re.compile(r"^(videos|build|editor|page|renders?|draft|tmp|vo|final|tapis|sb|sheets|anim|gambar|cat)$|-(edit|build|draft)$|^kabur", re.I)

    def walk(top, g):
        for d, dirs, fs in os.walk(top):
            dirs[:] = sorted(x for x in dirs if not x.startswith(".") and not skip.search(x))
            out.extend((os.path.join(d, f), g) for f in sorted(fs, key=str.lower) if f.lower().endswith(EXT) and not f.startswith("."))
    own = None
    if src and _inside(ROOT, src):
        own = os.path.basename(src)
        walk(src, own)
    for d in sorted(dd, key=lambda x: -dd[x]):
        out.extend((os.path.join(d, f), os.path.basename(d)) for f in sorted(os.listdir(d), key=str.lower) if f.lower().endswith(EXT) and not f.startswith("."))
    try:
        main = os.path.realpath(_main_of(doc["dir"]))
    except RuntimeError:
        main = None
    if main and _inside(ROOT, main) and main != os.path.realpath(ROOT):
        w0 = (own or "").lower().split()

        def near(n):   # bilangan perkataan awal yang sama dengan nama projek sendiri
            k = 0
            for a, b in zip(w0, n.lower().split()):
                if a != b:
                    break
                k += 1
            return k
        sib = [x for x in os.listdir(main) if not x.startswith(".") and os.path.isdir(os.path.join(main, x)) and not skip.search(x)
               and not (src and _inside(os.path.join(main, x), src)) and not (src and _inside(src, os.path.join(main, x)))]
        for x in sorted(sib, key=lambda n: (-near(n), n.lower())):
            walk(os.path.join(main, x), x)
    seen, files, grp = set(), [], {}
    for p, g in out:
        r = os.path.realpath(p)
        if r not in seen and _token(doc, r):
            seen.add(r)
            files.append(r)
            grp[r] = g
    return files[:450], raw, grp


def _cat_step(d):
    return 1 if d <= 8 else 2 if d <= 60 else 4 if d <= 150 else 8 if d <= 400 else 15


def _cat(inp, sheet, cfg, W, vid, doc):
    sys.path.insert(0, TPL)
    import make_page as M
    from concurrent.futures import ThreadPoolExecutor
    put = lambda **kw: _put(sheet, vid, _doc=inp.get("_doc") or "edcat/" + vid, mode="cat", job=inp.get("job"), **kw)
    files, raw, grp = _cat_files(doc)
    if not files:
        raise RuntimeError("Footage projek ni tiada dalam Mac mini (mungkin dah dipindah ke hard disk PERTAMA)")
    cd = os.path.join(doc["dir"], "cat")
    sig = hashlib.sha1(json.dumps([4, [(p, os.path.getsize(p), int(os.path.getmtime(p))) for p in files], sorted((k, v[0], v[1]) for k, v in raw.items())]).encode()).hexdigest()[:10]
    try:
        old = json.load(open(os.path.join(cd, "cat.json")))
    except Exception:
        old = {}
    up = lambda: subprocess.run([sys.executable, os.path.join(os.path.dirname(os.path.abspath(__file__)), "edpwa.py"), doc["dir"]] + (["--project", doc["project"]] if doc.get("project") else []),
                                capture_output=True, text=True, timeout=3600)
    if old.get("sig") == sig and all(os.path.isfile(os.path.join(cd, x)) for x in old.get("sh", []) + [old.get("cov", "-")]):
        if "cat/cat.json" not in (doc.get("files") or {}) and not inp.get("local"):
            r = up()
            if r.returncode:
                raise RuntimeError("upload: " + (r.stderr or r.stdout)[-200:])
        return put(status="sedia", sig=sig, same=1)
    full = "/opt/homebrew/opt/ffmpeg-full/bin/ffmpeg"
    ffmpeg = full if os.path.exists(full) else (W.find_tool("ffmpeg") or "ffmpeg")
    with ThreadPoolExecutor(max_workers=4) as ex:
        durs = list(ex.map(lambda p: _dur(W, p), files))
    vids, jobs = [], []
    for p, d in zip(files, durs):
        if d < 0.4:
            continue
        st = _cat_step(d)
        n = max(1, int(-(-(d - 0.2) // st)))
        tm = M.TM if M.is_hlg(Path(p)) else ""
        vids.append({"f": _token(doc, p), "abs": p, "n": os.path.splitext(os.path.basename(p))[0][-18:], "d": round(d, 2), "i": len(jobs), "st": st, "k": n, "g": grp.get(p, "")})
        jobs += [(p, min(i * st + 0.1, d - 0.1), tm) for i in range(n)]
        if len(jobs) > 4000:
            break
    tmp = tempfile.mkdtemp(prefix="edcat-")
    try:
        def one(a):
            k, (p, t, tm) = a
            dst = os.path.join(tmp, "t%05d.jpg" % k)
            subprocess.run([ffmpeg, "-v", "error", "-y", "-ss", f"{t:.2f}", "-i", p, "-frames:v", "1", "-vf",
                            f"scale=135:240:force_original_aspect_ratio=increase,crop=135:240,{tm}setsar=1,format=yuvj420p", "-q:v", "4", dst], timeout=120)
            if not os.path.exists(dst):
                subprocess.run([ffmpeg, "-v", "error", "-y", "-f", "lavfi", "-i", "color=c=gray:s=135x240", "-frames:v", "1", dst], timeout=60)
        last = time.time()
        with ThreadPoolExecutor(max_workers=5) as ex:
            for k, _ in enumerate(ex.map(one, enumerate(jobs)), 1):
                if time.time() - last > 4:
                    last = time.time()
                    put(status="proses", pct=int(75 * k / len(jobs)))

        def tile(idx, name, w, h):
            ld = tempfile.mkdtemp(dir=tmp)
            for j, i in enumerate(idx, 1):
                os.symlink(os.path.join(tmp, "t%05d.jpg" % i), os.path.join(ld, "%04d.jpg" % j))
            subprocess.run([ffmpeg, "-v", "error", "-y", "-framerate", "1", "-i", os.path.join(ld, "%04d.jpg"), "-vf", f"scale={w}:{h},tile={CATC}x{-(-len(idx) // CATC)}",
                            "-frames:v", "1", "-q:v", "5", os.path.join(tmp, name)], timeout=300, check=True)
            return name
        sh = [tile(range(a, min(len(jobs), a + CATN)), f"{sig}-{a // CATN}.jpg", 135, 240) for a in range(0, len(jobs), CATN)]
        cov = tile([v["i"] + v["k"] // 2 for v in vids], f"{sig}-c.jpg", 90, 160)
        ix = {v["abs"]: j for j, v in enumerate(vids)}
        data = {"v": 1, "sig": sig, "cols": CATC, "per": CATN, "n": len(jobs), "sh": sh, "cov": cov, "vids": vids,
                "raw": {f: [ix[r[0]], round(r[1], 3), r[2], r[3], r[4]] for f, r in raw.items() if r[0] in ix}}
        os.makedirs(cd, exist_ok=True)
        for x in sh + [cov]:
            shutil.move(os.path.join(tmp, x), os.path.join(cd, x))
        json.dump(data, open(os.path.join(cd, "cat.json"), "w"), ensure_ascii=False, separators=(",", ":"))
        for x in os.listdir(cd):   # helaian versi lama
            if x != "cat.json" and x not in sh + [cov]:
                os.remove(os.path.join(cd, x))
    finally:
        shutil.rmtree(tmp, ignore_errors=True)
    put(status="proses", pct=80)
    if not inp.get("local"):
        r = up()
        if r.returncode:
            raise RuntimeError("upload: " + (r.stderr or r.stdout)[-200:])
    put(status="sedia", sig=sig, n=len(vids))


def _scene(inp, sheet, cfg, W, vid, doc):
    sys.path.insert(0, TPL)
    import make_page as M
    from concurrent.futures import ThreadPoolExecutor
    cur, m = None, {}
    if inp.get("file"):
        root, relf, _pre = _roots(doc, inp["file"])
        p = os.path.realpath(os.path.join(root, relf))
        if not relf or not _inside(root, p) or not os.path.isfile(p) or not p.lower().endswith(EXT):
            raise RuntimeError("Video tak dijumpai")
        if inp.get("at") is not None:
            cur = float(inp["at"])
    else:
        hit = _raw_of(doc, str(inp.get("clip") or ""), float(inp.get("at") or 0))
        if not hit or not _token(doc, hit[0]):
            return _put(sheet, vid, mode="scene", status="sedia", noraw=1)
        p, cur, m = hit
    d = _dur(W, p)
    if d < 0.4:
        raise RuntimeError("Video tak dapat dibaca")
    step = 1 if d <= 24 else 2 if d <= 48 else 3 if d <= 72 else 5   # paling jarang 5 s, supaya tetingkap 15 s sentiasa liputi ruang antara dua gambar
    n = max(1, int(-(-(d - 0.2) // step)))
    off = int(inp["off"]) if inp.get("off") is not None else int((cur or 0) / step) // SCN * SCN
    off = max(0, min(off, (n - 1) // SCN * SCN))
    ts = [i * step for i in range(off, min(n, off + SCN))]
    full = "/opt/homebrew/opt/ffmpeg-full/bin/ffmpeg"
    ffmpeg = full if os.path.exists(full) else (W.find_tool("ffmpeg") or "ffmpeg")
    tm = M.TM if M.is_hlg(Path(p)) else ""
    tmp = tempfile.mkdtemp(prefix="edscene-")
    try:
        def one(a):
            dst = os.path.join(tmp, "t%04d.jpg" % a[0])
            subprocess.run([ffmpeg, "-v", "error", "-y", "-ss", f"{min(a[1] + 0.1, d - 0.1):.2f}", "-i", p, "-frames:v", "1", "-vf",
                            f"scale=135:240:force_original_aspect_ratio=increase,crop=135:240,{tm}setsar=1,format=yuvj420p", "-q:v", "4", dst], timeout=120)
            if not os.path.exists(dst):
                subprocess.run([ffmpeg, "-v", "error", "-y", "-f", "lavfi", "-i", "color=c=gray:s=135x240", "-frames:v", "1", dst], timeout=60)
        last = time.time()
        with ThreadPoolExecutor(max_workers=4) as ex:
            for k, _ in enumerate(ex.map(one, enumerate(ts, 1)), 1):
                if time.time() - last > 3:
                    last = time.time()
                    _put(sheet, vid, mode="scene", status="proses", pct=int(80 * k / len(ts)))
        out = os.path.join(tmp, "sheet.jpg")
        subprocess.run([ffmpeg, "-v", "error", "-y", "-framerate", "1", "-i", os.path.join(tmp, "t%04d.jpg"), "-vf", f"tile=4x{-(-len(ts) // 4)}", "-frames:v", "1", "-q:v", "4", out], timeout=180, check=True)
        key = f"foot/scene-{int(time.time())}.jpg"
        if vid not in _DPATH:
            _DPATH[vid] = _again(lambda: sheet.call("dpath", base="studio", path=["EDITOR PWA", vid])["id"])

        def up():
            try:
                return W.drive_upload(sheet, out, _DPATH[vid], key.replace("/", "__"))
            except Exception:   # folder dibuang / id lama: tanya semula
                _DPATH[vid] = sheet.call("dpath", base="studio", path=["EDITOR PWA", vid])["id"]
                raise
        fid = _again(up)
        now = _again(lambda: sheet.call("dget", path="edpwa/" + vid)).get("doc") or doc
        old = _foot_clear(now)
        now.setdefault("files", {})[key] = fid
        _again(lambda: sheet.call("dset", path="edpwa/" + vid, data=now))
    finally:
        shutil.rmtree(tmp, ignore_errors=True)
    _put(sheet, vid, mode="scene", status="sedia", file=_token(doc, p), abs=p, name=os.path.splitext(os.path.basename(p))[0][-14:], d=round(d, 2), step=step, n=n, off=off, page=SCN,
         ts=ts, cur=None if cur is None else round(cur, 2), sheet=key, blur=1 if m.get("blur") else 0, multi=1 if m.get("multi") else 0)
    _foot_trash(sheet, old)   # selepas editor diberitahu, supaya Mira tak menunggu


def _again(fn, n=3):
    """Google kadang-kadang tak jawab (tamat masa): cuba semula sebelum beritahu gagal."""
    for i in range(n):
        try:
            return fn()
        except Exception:
            if i == n - 1:
                raise
            time.sleep(1.5)


def _foot_clear(doc):
    """Keluarkan gambar sementara (foot/) dari manifest. Pulang id Drive yang dikeluarkan."""
    f = doc.get("files") or {}
    return [f.pop(k) for k in [x for x in f if x.startswith("foot/")]]


def _foot_trash(sheet, ids):
    for i in ids:
        try:
            sheet.call("dtrash", id=str(i).split("~")[0])
        except Exception:
            pass


def _add(inp, sheet, cfg, W, vid, doc):
    sys.path.insert(0, TPL)
    import make_page as M
    base = str(inp.get("base") or "").strip("/")
    pdir = os.path.join(doc["dir"], base) if base else doc["dir"]
    if not _inside(doc["dir"], pdir) or not os.path.isfile(os.path.join(pdir, "data.json")):
        raise RuntimeError("data.json bahagian ni tak dijumpai")
    items = [x for x in (inp.get("items") or []) if x.get("file")][:12]   # p100: {k, file, ss, len}
    files = [str(x["file"]) for x in items] or [str(f) for f in (inp.get("files") or [])][:12]
    put = lambda **kw: _put(sheet, vid, _doc=inp.get("_doc"), mode="add", job=inp.get("job"), **kw)
    got = {}
    srcs = []
    for f in files:
        root, relf, _pre = _roots(doc, f)   # "@src/..." = folder footage projek (30 Nov)
        p = os.path.join(root, relf)
        if not _inside(root, p) or not os.path.isfile(p):
            if items:   # p100: satu fail hilang tak gagalkan klip lain; klip tu tiada dalam got
                srcs.append("")
                continue
            raise RuntimeError("Fail tak dijumpai: " + f)
        srcs.append(os.path.realpath(p))
    put(status="proses", pct=5)
    if not any(srcs):
        raise RuntimeError("Footage tak dijumpai dalam Mac mini" if items else "Tiada video dipilih")
    full = "/opt/homebrew/opt/ffmpeg-full/bin/ffmpeg"   # ada zscale untuk tonemap video HDR iPhone (sama dengan make_page)
    ffmpeg = full if os.path.exists(full) else (W.find_tool("ffmpeg") or "ffmpeg")
    proxy = os.path.join(pdir, "proxy.mp4")
    data = json.load(open(os.path.join(pdir, "data.json")))
    t0 = _vdur(W, proxy)
    pw, ph = _vsize(W, proxy) or (M.W, M.H)   # 30 Nov: ikut saiz proxy sedia ada (projek lama 240x426, baru 360x640); saiz berbeza buat concat gagal
    tmp, tukar = tempfile.mkdtemp(prefix="edfoot-"), False
    try:
        args, fc = [ffmpeg, "-v", "error", "-y", "-i", proxy], []
        fc.append(f"[0:v]trim=duration={t0:.3f},setpts=PTS-STARTPTS,fps=24,format=yuv420p[v0]")
        fc.append(f"[0:a]aresample=48000,apad,atrim=duration={t0:.3f},asetpts=PTS-STARTPTS[a0]")
        new, t = [], t0
        for i, p in enumerate(srcs, 1):
            if not p:
                continue
            dur, a = M.duration(Path(p)), 0.0
            it = items[i - 1] if items else inp
            ln, ss = max(0.3, min(60.0, float(it.get("len") or 6.0))), it.get("ss")
            if ss is not None:   # p95: scene dipilih = tetingkap di sekitar saat tu (bukan 15 s pertama)
                want = max(MAXSEG, ln + 4)
                a = round(max(0.0, min(float(ss) - 4, dur - want)), 3)
                d = min(want, dur - a)
            else:
                d = min(MAXSEG, dur)
            if d < 0.4:
                continue
            args += ["-ss", f"{a:.3f}", "-t", f"{d:.3f}", "-i", p]
            k = len(new) + 1
            tm = M.TM if M.is_hlg(Path(p)) else ""
            fc.append(f"[{k}:v]scale={pw}:{ph}:force_original_aspect_ratio=increase,crop={pw}:{ph},{tm}fps=24,setsar=1,trim=duration={d:.3f},setpts=PTS-STARTPTS,format=yuv420p[v{k}]")
            if M.has_audio(Path(p)):
                fc.append(f"[{k}:a]aresample=48000,apad,atrim=duration={d:.3f},asetpts=PTS-STARTPTS[a{k}]")
            else:
                fc.append(f"anullsrc=r=48000:cl=mono,atrim=duration={d:.3f}[a{k}]")
            stem = os.path.splitext(os.path.basename(p))[0]
            folder = os.path.basename(os.path.dirname(p))
            n0 = len([c for c in data.get("bin", []) if str(c.get("id", "")).startswith("f")])
            new.append({"id": f"f{n0 + len(new) + 1}t{int(time.time()) % 100000}", "name": f"{folder[:12]} · {stem[-12:]}", "file": p, "srcMin": a, "srcMax": round(a + d, 3),
                        "pStart": round(t, 3), "in": 0, "out": round(min(d, 6.0), 3), "muted": False})
            if items:
                got[str(it.get("k"))] = new[-1]["id"]
            if ss is not None:
                i0 = round(max(a, min(float(ss), a + d - ln)), 3)
                new[-1].update({"name": stem[-12:], "in": i0, "out": round(min(a + d, i0 + ln), 3)})
            t += d
        if not new:
            raise RuntimeError("Video dipilih tak dapat dibaca")
        n = len(new) + 1
        fc.append("".join(f"[v{i}][a{i}]" for i in range(n)) + f"concat=n={n}:v=1:a=1[v][a]")
        outp = os.path.join(tmp, "proxy.mp4")
        args += ["-filter_complex", ";".join(fc), "-map", "[v]", "-map", "[a]", "-c:v", "libx264", "-preset", "veryfast", "-profile:v", "baseline", "-crf", "30",
                 "-g", "12", "-c:a", "aac", "-b:a", "48k", "-ac", "1", "-movflags", "+faststart", outp]
        put(status="proses", pct=15)
        r = subprocess.run(args, capture_output=True, text=True, timeout=3600)
        if r.returncode != 0 or not os.path.isfile(outp):
            raise RuntimeError("proxy: " + (r.stderr or "")[-200:])
        put(status="proses", pct=65)
        strip_n = int(M.duration(Path(outp))) + 1
        strip = os.path.join(tmp, "strip.jpg")
        subprocess.run([ffmpeg, "-v", "error", "-y", "-i", outp, "-vf", f"fps=4,scale=48:85,tile=40x{-(-strip_n * 4 // 40)}", "-frames:v", "1", "-q:v", "6", strip], check=True, timeout=600)
        shutil.copy(proxy, os.path.join(tmp, "proxy.old.mp4"))   # salinan keselamatan sampai semua siap
        for f in ("strip.jpg", "data.json"):
            if os.path.isfile(os.path.join(pdir, f)):
                shutil.copy(os.path.join(pdir, f), os.path.join(tmp, "old." + f))
        tukar = True
        shutil.move(outp, proxy)
        shutil.move(strip, os.path.join(pdir, "strip.jpg"))
        data["bin"] = (data.get("bin") or []) + new
        data["stripN"] = strip_n; data["stripFps"] = 4; data["stripCols"] = 40   # 25 Nov: jalur gambar 4 sesaat dalam grid, sama dengan make_page.py
        json.dump(data, open(os.path.join(pdir, "data.json"), "w"), ensure_ascii=False)
        put(status="proses", pct=80)
        r = subprocess.CompletedProcess([], 0) if inp.get("local") else subprocess.run([sys.executable, os.path.join(os.path.dirname(os.path.abspath(__file__)), "edpwa.py"), doc["dir"]] + (["--project", doc["project"]] if doc.get("project") else []),
                           capture_output=True, text=True, timeout=3600)
        if r.returncode != 0:
            raise RuntimeError("upload: " + (r.stderr or r.stdout)[-200:])
    except Exception:
        if tukar:                  # 13 Dis: upload gagal = pulangkan fail asal, supaya Cuba lagi tak tambah klip yang sama dua kali
            for a, b in (("proxy.old.mp4", "proxy.mp4"), ("old.strip.jpg", "strip.jpg"), ("old.data.json", "data.json")):
                if os.path.isfile(os.path.join(tmp, a)):
                    shutil.copy(os.path.join(tmp, a), os.path.join(pdir, b))
        raise
    finally:
        shutil.rmtree(tmp, ignore_errors=True)
    if inp.get("ss") is not None:   # p95: gambar scene dah tak perlu
        _foot_trash(sheet, _foot_clear(dict(doc, files=dict(doc.get("files") or {}))))
    put(status="sedia", added=[c["name"] for c in new], ids=[c["id"] for c in new], got=got)


# ---- B-roll dalam editor (30 Nov 2026, Mira lulus lakaran https://claude.ai/artifact/Ks5QSYNj9zpyawGEW6k9pL) ----
BRMAX = 30.0   # paling panjang footage yang disediakan untuk satu klip B-roll (saat); bahagian yang dipakai dipilih dalam editor (sticker "vs")
BRTH = 12      # bilangan gambar dalam jalur br/<id>.jpg (54x96 setiap satu)


def _br_paths(doc, base):
    pdir = os.path.join(doc["dir"], base) if base else doc["dir"]
    if not _inside(doc["dir"], pdir) or not os.path.isfile(os.path.join(pdir, "data.json")):
        raise RuntimeError("data.json bahagian ni tak dijumpai")
    brd = os.path.join(pdir, "br")
    if base and not os.path.isdir(brd) and os.path.isdir(os.path.join(doc["dir"], "br")):
        brd = os.path.join(doc["dir"], "br")   # folder br dikongsi semua bahagian
    return pdir, brd


# ---- klip B-roll dikongsi antara video yang sama footage (30 Nov 2026, Mira: "yang mana video pakai broll yang sama ... dah ada option broll yang aku guna di video sebelum ni siap-siap") ----
# Data sebenar Joybos p1..p6: klip yang sama ada id BERBEZA dalam setiap bahagian (cut1 di p1 = "Angkat mop tinggi", cut1 di p3 = "Air menitis"), dan klip baru "IMG_3709"
# dibuat dua kali (p2 dan p3). Jadi padanan ikut KANDUNGAN (cincang fail), atau nama yang sama; bukan ikut id.
LOCALMAP = os.path.expanduser("~/MiracikcitTranscribe/edpwa_local.json")
_BRLOCK = threading.Lock()


def _sha(p):
    h = hashlib.sha1()
    with open(p, "rb") as fh:
        for b in iter(lambda: fh.read(1 << 20), b""):
            h.update(b)
    return h.hexdigest()[:12]


def _words_sig(dj):
    try:
        W = json.load(open(dj)).get("words") or []
    except Exception:
        return ""
    return hashlib.sha1(json.dumps([[w.get("t"), w.get("s"), w.get("e")] for w in W]).encode()).hexdigest()[:12] if W else ""


def _zone(d):
    """Projek sebenar (dalam CLAUDE EDITS) hanya berkongsi sesama sendiri; projek ujian hanya dengan projek dalam folder ujian yang sama."""
    rd = os.path.realpath(d)
    return "root" if _inside(ROOT, rd) else os.path.dirname(os.path.dirname(rd))


def _pj_of(d, doc=None):
    for q in ((doc or {}).get("project"), os.path.join(os.path.dirname(d), "project.json"), os.path.join(os.path.dirname(os.path.dirname(d)), "project.json")):
        if q and os.path.isfile(q):
            return q
    return None


def _br_sibs(doc, pdir):
    """Video lain yang kongsi footage DAN transkrip dengan video ni: [{"vid", "dir", "project"}]. Projek berbilang bahagian (base) belum disokong."""
    if os.path.realpath(pdir) != os.path.realpath(doc["dir"]):
        return []
    src, sig = _src_root(doc), _words_sig(os.path.join(pdir, "data.json"))
    if not src or not sig:
        return []
    try:
        lm = json.load(open(LOCALMAP))
    except Exception:
        return []
    me, zone, out, seen = os.path.realpath(pdir), _zone(pdir), [], set()
    for vid, d in lm.items():
        try:
            if not d or not os.path.isfile(os.path.join(d, "data.json")):
                continue
            rd = os.path.realpath(d)
            if rd == me or rd in seen or _zone(rd) != zone:
                continue
            dd = {"vid": vid, "dir": d, "project": _pj_of(d)}
            if not dd["project"] or _src_root(dd) != src or _words_sig(os.path.join(d, "data.json")) != sig:
                continue
            seen.add(rd)
            out.append(dd)
        except Exception:
            continue
    return out


def _br_load(dd):
    """Keadaan B-roll satu video: klip bernama (ada dalam data.json broll DAN failnya wujud), dengan cincang kandungan dan fail penuh untuk render."""
    d = dd["dir"]
    brd, pj = os.path.join(d, "br"), dd.get("project")
    dtxt = open(os.path.join(d, "data.json")).read()
    data = json.loads(dtxt)
    ptxt = open(pj).read() if pj else ""
    P = json.loads(ptxt) if ptxt else {}
    hi = {b.get("id"): os.path.join(os.path.dirname(pj), b["file"]) for b in (P.get("broll") or []) if b.get("file")} if pj else {}
    clips = []
    for b in data.get("broll") or []:
        lo = os.path.join(brd, str(b.get("id")) + ".mp4")
        if os.path.isfile(lo):
            clips.append({"id": b["id"], "n": b.get("n") or b["id"], "d": b.get("d"), "th": b.get("th"), "lo": lo, "jpg": lo[:-4] + ".jpg",
                          "hi": hi.get(b["id"]) if hi.get(b["id"]) and os.path.isfile(hi.get(b["id"])) else lo, "h": _sha(lo)})
    ids = {str(b.get("id")) for b in (data.get("broll") or [])} | {str(b.get("id")) for b in (P.get("broll") or [])}
    if os.path.isdir(brd):
        ids |= {os.path.splitext(f)[0] for f in os.listdir(brd)}
    return {"vid": dd.get("vid") or "", "dir": d, "brd": brd, "pj": pj, "data": data, "dtxt": dtxt, "P": P, "ptxt": ptxt, "clips": clips, "ids": ids, "dirty": False}


def _br_same(a, b):
    return a["h"] == b["h"] or str(a["n"]).strip().lower() == str(b["n"]).strip().lower()


def _link(src, dst):
    """Pautan keras (tiada ruang cakera tambahan, setiap projek tetap berdiri sendiri); cakera berbeza = salin."""
    if os.path.exists(dst):
        os.remove(dst)
    try:
        os.link(src, dst)
    except OSError:
        shutil.copy2(src, dst)


def _br_import(c, T):
    """Masukkan klip c (dari video lain) ke dalam video T: fail pratonton + jalur gambar + fail penuh untuk render + entri data.json / project.json."""
    nid = c["id"] if str(c["id"]) not in T["ids"] else "x" + c["h"][:7]
    while nid in T["ids"]:
        nid += "a"
    os.makedirs(T["brd"], exist_ok=True)
    _link(c["lo"], os.path.join(T["brd"], nid + ".mp4"))
    e = {"id": nid, "n": c["n"]}
    if os.path.isfile(c["jpg"]) and c.get("th") and c.get("d"):
        _link(c["jpg"], os.path.join(T["brd"], nid + ".jpg"))
        e["d"], e["th"] = c["d"], c["th"]
    T["data"].setdefault("broll", []).append(e)
    if T["pj"]:
        pbr = os.path.join(os.path.dirname(T["pj"]), "br")
        os.makedirs(pbr, exist_ok=True)
        _link(c["hi"], os.path.join(pbr, nid + ".mp4"))
        T["P"].setdefault("broll", []).append({"id": nid, "n": c["n"], "file": f"br/{nid}.mp4"})
    T["ids"].add(nid)
    T["clips"].append(dict(c, id=nid, lo=os.path.join(T["brd"], nid + ".mp4"), jpg=os.path.join(T["brd"], nid + ".jpg")))
    T["dirty"] = True
    return nid


def _br_save(T):
    """Tulis data.json / project.json video T (salinan project.json asal disimpan dulu, 20 terakhir)."""
    if T["pj"] and json.dumps(T["P"], sort_keys=True) != json.dumps(json.loads(T["ptxt"]), sort_keys=True):
        bdir = os.path.expanduser("~/MiracikcitTranscribe/backup/project-br")
        os.makedirs(bdir, exist_ok=True)
        open(os.path.join(bdir, f"{T['vid'] or 'v'}-{int(time.time() * 1000)}.json"), "w").write(T["ptxt"])
        for f in sorted((os.path.join(bdir, f) for f in os.listdir(bdir)), key=os.path.getmtime)[:-20]:
            os.remove(f)
        m = re.search(r"\n( +)\S", T["ptxt"])
        json.dump(T["P"], open(T["pj"], "w"), ensure_ascii=False, indent=(len(m.group(1)) if m else None))
    json.dump(T["data"], open(os.path.join(T["dir"], "data.json"), "w"), ensure_ascii=False)


def _br_pull(W, doc, pdir, vid=""):
    """Tarik ke video ni klip B-roll yang ada dalam video lain (sama footage + transkrip) tapi belum ada di sini. Pulangkan bilangan yang masuk."""
    sibs = _br_sibs(doc, pdir)
    if not sibs:
        return 0
    me = _br_load({"vid": vid, "dir": pdir, "project": _pj_of(pdir, doc)})
    n = 0
    for dd in sibs:
        try:
            for c in _br_load(dd)["clips"]:
                if not any(_br_same(c, m) for m in me["clips"]):
                    _br_import(c, me)
                    n += 1
        except Exception as e:
            W.log.warning("br tarik dari %s gagal: %s", dd.get("vid"), e)
    if me["dirty"]:
        _br_save(me)
    return n


def _br_push(W, doc, pdir, bid):
    """Tolak klip bid (baru dibuat di video ni) ke video lain yang sama footage + transkrip, dan muat naik setiap satu. Pulangkan id video yang dikemas kini."""
    sibs = _br_sibs(doc, pdir)
    if not sibs:
        return []
    me = _br_load({"vid": "", "dir": pdir, "project": _pj_of(pdir, doc)})
    c = next((x for x in me["clips"] if x["id"] == bid), None)
    done = []
    if not c:
        return done
    for dd in sibs:
        try:
            T = _br_load(dd)
            if any(_br_same(c, m) for m in T["clips"]):
                continue
            _br_import(c, T)
            _br_save(T)
            _br_upload({"dir": T["dir"], "project": T["pj"]})
            done.append(dd["vid"])
        except Exception as e:
            W.log.warning("br tolak ke %s gagal: %s", dd.get("vid"), e)
    return done


def _br_strip(W, ffmpeg, src, dst):
    """Jalur BRTH gambar sama jarak sepanjang klip. Pulangkan panjang klip (0 = tak dapat dibaca)."""
    d = _dur(W, src)
    if d < 0.2:
        return 0.0
    subprocess.run([ffmpeg, "-v", "error", "-y", "-i", src, "-vf", f"fps={(BRTH + 0.5) / d:.5f},scale=54:96:force_original_aspect_ratio=increase,crop=54:96,tile={BRTH}x1",
                    "-frames:v", "1", "-q:v", "6", dst], timeout=300)
    return d if os.path.isfile(dst) else 0.0


def _br_thumbs(W, ffmpeg, data, brd):
    """Lengkapkan "th" + "d" setiap entri broll; pulangkan bilangan jalur yang baru dibuat."""
    made = 0
    for b in data.get("broll") or []:
        src, dst = os.path.join(brd, b["id"] + ".mp4"), os.path.join(brd, b["id"] + ".jpg")
        if not os.path.isfile(src):
            continue
        if b.get("th") and b.get("d") and os.path.isfile(dst):
            continue
        d = _br_strip(W, ffmpeg, src, dst)
        if d:
            b["th"], b["d"] = BRTH, round(d, 2)
            made += 1
    return made


def _br_upload(doc):
    """Muat naik fail yang berubah. Apps Script kadang-kadang tamat masa sekali: cuba sampai 3 kali (fail yang dah naik tak dihantar semula)."""
    err = ""
    for n in range(3):
        r = subprocess.run([sys.executable, os.path.join(os.path.dirname(os.path.abspath(__file__)), "edpwa.py"), doc["dir"]] + (["--project", doc["project"]] if doc.get("project") else []),
                           capture_output=True, text=True, timeout=3600)
        if r.returncode == 0:
            return
        err = (r.stderr or r.stdout).strip().splitlines()[-1][-160:] if (r.stderr or r.stdout).strip() else "gagal"
        time.sleep(6)
    raise RuntimeError("Muat naik ke Drive gagal (" + err + ")")


def _brth(inp, sheet, cfg, W, vid, doc):
    base = str(inp.get("base") or "").strip("/")
    pdir, brd = _br_paths(doc, base)
    ffmpeg = W.find_tool("ffmpeg") or "ffmpeg"
    dj = os.path.join(pdir, "data.json")
    data = json.load(open(dj))
    _put(sheet, vid, mode="brth", status="proses", pct=10)
    with _BRLOCK:
        got = 0
        if not base:
            try:
                got = _br_pull(W, doc, pdir, vid)   # klip dari video lain yang sama footage
            except Exception as e:
                W.log.warning("br tarik gagal (%s): %s", vid, e)
            data = json.load(open(dj))
        _put(sheet, vid, mode="brth", status="proses", pct=35)
        made = _br_thumbs(W, ffmpeg, data, brd)
        first = not data.get("brSync")
        data["brSync"] = 1
        if got or made or first:
            json.dump(data, open(dj, "w"), ensure_ascii=False)
            _put(sheet, vid, mode="brth", status="proses", pct=60)
            _br_upload(doc)
    _put(sheet, vid, mode="brth", status="sedia", broll=data.get("broll") or [], sync=1, got=got)


def _bradd(inp, sheet, cfg, W, vid, doc):
    sys.path.insert(0, TPL)
    import make_page as M
    base = str(inp.get("base") or "").strip("/")
    pdir, brd = _br_paths(doc, base)
    root, relf, _pre = _roots(doc, inp.get("file"))
    src = os.path.realpath(os.path.join(root, relf))
    if not relf or not _inside(root, src) or not os.path.isfile(src) or not src.lower().endswith(EXT):
        raise RuntimeError("Video tak dijumpai")
    pj = doc.get("project")
    if not pj or not os.path.isfile(pj):
        for q in (os.path.join(os.path.dirname(doc["dir"]), "project.json"), os.path.join(os.path.dirname(os.path.dirname(doc["dir"])), "project.json")):
            if os.path.isfile(q):
                pj = q
                break
    if not pj or not os.path.isfile(pj):
        raise RuntimeError("project.json projek ni tak dijumpai, jadi B-roll baru tak boleh masuk render")
    full = "/opt/homebrew/opt/ffmpeg-full/bin/ffmpeg"   # ada zscale untuk tonemap video HDR iPhone (sama dengan make_page)
    ffmpeg = full if os.path.exists(full) else (W.find_tool("ffmpeg") or "ffmpeg")
    dsrc = M.duration(Path(src))
    if dsrc < 0.4:
        raise RuntimeError("Video tak dapat dibaca")
    ss = max(0.0, min(float(inp.get("ss") or 0), max(0.0, dsrc - 0.5)))
    seg = min(BRMAX, dsrc - ss)
    dj = os.path.join(pdir, "data.json")
    data = json.load(open(dj))
    ptxt = open(pj).read()
    P = json.loads(ptxt)
    have = {b.get("id") for b in (data.get("broll") or [])} | {b.get("id") for b in (P.get("broll") or [])}
    k = int(time.time()) % 1000000
    while f"b{k}" in have or os.path.exists(os.path.join(brd, f"b{k}.mp4")):
        k += 1
    bid = f"b{k}"
    pbr = os.path.join(os.path.dirname(pj), "br")
    os.makedirs(pbr, exist_ok=True)
    os.makedirs(brd, exist_ok=True)
    _put(sheet, vid, mode="bradd", status="proses", pct=8)
    # 1 Dis 2026 (Mira: percepat): klip PRATONTON 540x960 dibuat terus dari footage dan dimuat naik dulu, lalu editor diberitahu "sedia". Fail penuh 1080x1920 untuk render
    # dibuat SELEPAS itu di belakang; sementara menunggu, salinan pratonton berdiri sebagai fail render (entri project.json bertanda "q": "lo"), jadi render tak pernah tergantung.
    tmp = tempfile.mkdtemp(prefix="edbr-")
    tm = M.TM if M.is_hlg(Path(src)) else ""
    hi_dst = os.path.join(pbr, bid + ".mp4")
    try:
        lo, th = os.path.join(tmp, "lo.mp4"), os.path.join(tmp, "th.jpg")
        r = subprocess.run([ffmpeg, "-v", "error", "-y", "-ss", f"{ss:.3f}", "-t", f"{seg:.3f}", "-i", src, "-an",
                            "-vf", f"scale=540:960:force_original_aspect_ratio=increase,crop=540:960,{tm}fps=30,setsar=1,format=yuv420p",
                            "-c:v", "libx264", "-preset", "veryfast", "-profile:v", "main", "-crf", "27", "-g", "15", "-movflags", "+faststart", lo], capture_output=True, text=True, timeout=1800)
        if r.returncode != 0 or not os.path.isfile(lo):
            raise RuntimeError("potong: " + (r.stderr or "")[-200:])
        _put(sheet, vid, mode="bradd", status="proses", pct=45)
        d = _br_strip(W, ffmpeg, lo, th)
        if not d:
            raise RuntimeError("Jalur gambar tak dapat dibuat")
        stem = os.path.splitext(os.path.basename(src))[0]
        name = (str(inp.get("n") or "").strip() or stem)[-22:]
        # project.json: salinan keselamatan dulu (20 terakhir), kemudian tambah entri broll (render salin fail ni ke assets/br)
        bdir = os.path.expanduser("~/MiracikcitTranscribe/backup/project-br")
        os.makedirs(bdir, exist_ok=True)
        open(os.path.join(bdir, f"{vid}-{int(time.time())}.json"), "w").write(ptxt)
        for f in sorted((os.path.join(bdir, f) for f in os.listdir(bdir)), key=os.path.getmtime)[:-20]:
            os.remove(f)
        shutil.move(lo, os.path.join(brd, bid + ".mp4"))
        shutil.move(th, os.path.join(brd, bid + ".jpg"))
        shutil.copy2(os.path.join(brd, bid + ".mp4"), hi_dst)   # berdiri sementara sampai fail penuh siap
        P.setdefault("broll", []).append({"id": bid, "n": name, "file": f"br/{bid}.mp4", "src": src, "ss": round(ss, 3), "q": "lo"})
        m = re.search(r"\n( +)\S", ptxt)
        pind = len(m.group(1)) if m else None
        json.dump(P, open(pj, "w"), ensure_ascii=False, indent=pind)
        data.setdefault("broll", []).append({"id": bid, "n": name, "d": round(d, 2), "th": BRTH})
        _br_thumbs(W, ffmpeg, data, brd)   # klip lama yang belum ada jalur gambar dapat sekali
        json.dump(data, open(dj, "w"), ensure_ascii=False)
        _put(sheet, vid, mode="bradd", status="proses", pct=60)
        try:
            _br_upload(doc)
        except Exception:   # muat naik gagal: undur semua supaya cubaan seterusnya tak tinggalkan klip berganda
            for f in (hi_dst, os.path.join(brd, bid + ".mp4"), os.path.join(brd, bid + ".jpg")):
                try:
                    os.remove(f)
                except OSError:
                    pass
            open(pj, "w").write(ptxt)
            data["broll"] = [b for b in data.get("broll") or [] if b.get("id") != bid]
            json.dump(data, open(dj, "w"), ensure_ascii=False)
            raise
        note = f"Video ni {dsrc:.0f} s; {BRMAX:.0f} s pertama yang disediakan" if dsrc - ss > BRMAX + 0.5 else ""
        _put(sheet, vid, mode="bradd", status="sedia", id=bid, vs=0, broll=data.get("broll") or [], note=note)
        # di belakang: fail penuh untuk render
        hi = os.path.join(tmp, "hi.mp4")
        r = subprocess.run([ffmpeg, "-v", "error", "-y", "-ss", f"{ss:.3f}", "-t", f"{seg:.3f}", "-i", src, "-an",
                            "-vf", f"scale=1080:1920:force_original_aspect_ratio=increase,crop=1080:1920,{tm}fps=30,setsar=1,format=yuv420p",
                            "-c:v", "libx264", "-preset", "medium", "-crf", "22", "-movflags", "+faststart", hi], capture_output=True, text=True, timeout=3600)
        if r.returncode == 0 and os.path.isfile(hi):
            os.replace(hi, hi_dst)
            with _BRLOCK:
                P2 = json.load(open(pj))
                for e in P2.get("broll") or []:
                    if e.get("id") == bid:
                        e.pop("q", None)
                json.dump(P2, open(pj, "w"), ensure_ascii=False, indent=pind)
        else:
            W.log.warning("br %s (%s): fail penuh gagal, render guna salinan pratonton: %s", bid, vid, (r.stderr or "")[-160:])
    finally:
        shutil.rmtree(tmp, ignore_errors=True)
    if not base:   # editor dah boleh terus; di belakang, klip baru ditolak ke video lain yang sama footage supaya ia dah ada bila video tu dibuka
        try:
            with _BRLOCK:
                sent = _br_push(W, doc, pdir, bid)
            if sent:
                W.log.info("br %s (%s) dikongsi ke %s", bid, vid, ", ".join(sent))
        except Exception as e:
            W.log.warning("br tolak gagal (%s): %s", vid, e)


def _hd(inp, sheet, cfg, W, vid, doc):
    """30 Nov 2026 (Mira lulus): pratonton tajam untuk projek LAMA. Bina semula proxy.mp4 pada saiz make_page sekarang (360x640) dari footage asal,
    tetingkap demi tetingkap ikut data.json, jadi pStart setiap klip tak berubah dan semua edit kekal betul. Audio disalin dari proxy lama.
    Proxy lama DIKEKALKAN (dan kerja gagal dengan mesej) kalau: footage asal hilang, susunan tetingkap tak sepadan, panjang berbeza, atau gambar baru tak sepadan dengan yang lama (SSIM)."""
    sys.path.insert(0, TPL)
    import make_page as M
    base = str(inp.get("base") or "").strip("/")
    pdir = os.path.join(doc["dir"], base) if base else doc["dir"]
    proxy = os.path.join(pdir, "proxy.mp4")
    if not _inside(doc["dir"], pdir) or not os.path.isfile(os.path.join(pdir, "data.json")) or not os.path.isfile(proxy):
        raise RuntimeError("data.json / proxy bahagian ni tak dijumpai")
    size = _vsize(W, proxy)
    if not size:
        raise RuntimeError("Proxy tak dapat dibaca")
    if size[0] >= M.W:
        _put(sheet, vid, mode="hd", status="sedia", same=1, msg="Pratonton video ni dah tajam")
        return
    data = json.load(open(os.path.join(pdir, "data.json")))
    root = _src_root(doc)
    wins = {}
    for c in (data.get("clips") or []) + (data.get("bin") or []):
        try:
            k = (round(float(c["pStart"]), 3), round(float(c["srcMin"]), 3), round(float(c["srcMax"]), 3), str(c["file"]))
        except Exception:
            raise RuntimeError("data.json: klip tak lengkap")
        if k[0] in wins and wins[k[0]] != k:
            raise RuntimeError("Susunan proxy tak dikenali (dua tetingkap pada %.2f s)" % k[0])
        wins[k[0]] = k
    wl = [wins[k] for k in sorted(wins)]
    t = 0.0
    for ps, a, b, f in wl:
        if abs(ps - t) > 0.06 or b - a < 0.05:
            raise RuntimeError("Susunan proxy tak dikenali (%.2f lwn %.2f s)" % (ps, t))
        t = ps + (b - a)
    old_d = _vdur(W, proxy)
    if abs(old_d - t) > 0.3:
        raise RuntimeError("Panjang proxy tak sepadan dengan data (%.1f lwn %.1f s)" % (old_d, t))
    paths = []
    for ps, a, b, f in wl:
        q = f if os.path.isabs(f) else os.path.join(root or "", f)
        if not os.path.isfile(q):
            raise RuntimeError("Footage asal tiada dalam Mac mini: " + os.path.basename(f))
        paths.append(os.path.realpath(q))
    full = "/opt/homebrew/opt/ffmpeg-full/bin/ffmpeg"
    ffmpeg = full if os.path.exists(full) else (W.find_tool("ffmpeg") or "ffmpeg")
    _put(sheet, vid, mode="hd", status="proses", pct=8)
    tmp = tempfile.mkdtemp(prefix="edhd-")
    try:
        args, fc, hlg = [ffmpeg, "-v", "error", "-y"], [], {}
        for i, ((ps, a, b, f), q) in enumerate(zip(wl, paths)):
            args += ["-ss", str(a), "-t", str(b - a), "-i", q]
            if q not in hlg:
                hlg[q] = M.is_hlg(Path(q))
            tm = M.TM if hlg[q] else ""
            fc.append(f"[{i}:v]scale={M.W}:{M.H}:force_original_aspect_ratio=increase,crop={M.W}:{M.H},{tm}fps=24,setsar=1,trim=duration={b - a:.3f},setpts=PTS-STARTPTS,format=yuv420p[v{i}]")
        n = len(wl)
        fc.append("".join(f"[v{i}]" for i in range(n)) + f"concat=n={n}:v=1:a=0[v]")
        outp = os.path.join(tmp, "proxy.mp4")
        args += ["-i", proxy, "-filter_complex", ";".join(fc), "-map", "[v]", "-map", f"{n}:a?", "-c:v", "libx264", "-preset", "veryfast", "-profile:v", "baseline", "-crf", "30",
                 "-g", "12", "-c:a", "copy", "-movflags", "+faststart", "-progress", "pipe:1", "-nostats", outp]
        # 3 Dis: alirkan stderr ke fail dan hentikan FFmpeg selepas 30 minit.
        with tempfile.TemporaryFile(dir=tmp) as errors, subprocess.Popen(
                args, stdout=subprocess.PIPE, stderr=errors, text=True) as pr:
            timed_out = threading.Event()

            def stop_ffmpeg():
                if pr.poll() is None:
                    timed_out.set()
                    pr.kill()

            timer = threading.Timer(1800, stop_ffmpeg)
            timer.start()
            try:
                last = time.time()
                for line in pr.stdout:   # peratus untuk editor (8 hingga 70)
                    if line.startswith("out_time_ms=") and time.time() - last > 6:
                        try:
                            done = int(line.split("=")[1]) / 1e6
                            last = time.time()
                            _put(sheet, vid, mode="hd", status="proses", pct=int(8 + 62 * max(0.0, min(1.0, done / max(1.0, t)))))
                        except Exception:
                            pass
                rc = pr.wait()
            finally:
                timer.cancel()
            if timed_out.is_set():
                raise RuntimeError("Pratonton HD melebihi 30 minit. Proxy lama dikekalkan")
            if rc != 0 or not os.path.isfile(outp):
                errors.seek(max(0, errors.seek(0, os.SEEK_END) - 200))
                raise RuntimeError("proxy: " + errors.read().decode(errors="replace"))
        new_d, new_s = _vdur(W, outp), _vsize(W, outp)
        if not new_s or new_s[0] != M.W or abs(new_d - old_d) > 0.09:
            raise RuntimeError("Proxy baru tak sepadan (%.2f lwn %.2f s)" % (new_d, old_d))
        _put(sheet, vid, mode="hd", status="proses", pct=74)
        # Semakan jajaran: gambar baru dibanding dengan yang lama (a) tepat, (b) lama dianjak 0.25 s, (c) baru dianjak 0.25 s.
        # Kalau tetingkap teranjak, versi yang dianjak akan padan LEBIH baik daripada yang tepat. (Nilai mutlak sahaja tak cukup: footage bercakap hampir pegun, anjakan 1 s pun masih ~0.77.)
        def ssim(sa, sb):
            r = subprocess.run([ffmpeg, "-v", "info"] + (["-ss", str(sa)] if sa else []) + ["-i", outp] + (["-ss", str(sb)] if sb else []) + ["-i", proxy,
                                "-lavfi", f"[0:v]fps=4,scale={size[0]}:{size[1]}[a];[1:v]fps=4[b];[a][b]ssim", "-t", str(max(2.0, old_d - 1.0)), "-f", "null", "-"], capture_output=True, text=True, timeout=1800)
            mm = re.findall(r"All:([0-9.]+)", r.stderr or "")
            return float(mm[-1]) if mm else 0.0
        ssim, s_old, s_new = ssim(0, 0), ssim(0, 0.25), ssim(0.25, 0)
        if ssim < 0.6 or ssim < max(s_old, s_new) - 0.002:
            raise RuntimeError("Gambar proxy baru tak sejajar dengan yang lama (%.3f, anjak %.3f / %.3f). Proxy lama dikekalkan" % (ssim, s_old, s_new))
        bdir = os.path.expanduser("~/MiracikcitTranscribe/backup/proxy-hd")
        os.makedirs(bdir, exist_ok=True)
        shutil.copy(proxy, os.path.join(bdir, "%s-%d.mp4" % (vid[-40:].lstrip("-"), int(time.time()))))
        for old in sorted((os.path.join(bdir, x) for x in os.listdir(bdir)), key=os.path.getmtime)[:-20]:
            os.remove(old)
        shutil.move(outp, proxy)
        try:   # poster ikut proxy baru (sama cara dengan make_page)
            c0 = (data.get("clips") or [{}])[0]
            subprocess.run([ffmpeg, "-v", "error", "-y", "-ss", str(float(c0.get("pStart", 0)) + float(c0.get("in", 0)) - float(c0.get("srcMin", 0)) + 0.3), "-i", proxy, "-frames:v", "1", "-q:v", "4", os.path.join(pdir, "poster.jpg")], timeout=120)
        except Exception:
            pass
        _put(sheet, vid, mode="hd", status="proses", pct=82)
        r = subprocess.run([sys.executable, os.path.join(os.path.dirname(os.path.abspath(__file__)), "edpwa.py"), doc["dir"]] + (["--project", doc["project"]] if doc.get("project") else []),
                           capture_output=True, text=True, timeout=3600)
        if r.returncode != 0:
            raise RuntimeError("upload: " + (r.stderr or r.stdout)[-200:])
    finally:
        shutil.rmtree(tmp, ignore_errors=True)
    _put(sheet, vid, mode="hd", status="sedia", size=[M.W, M.H], ssim=round(ssim, 3), windows=len(wl))


def _vsize(W, p):
    ffprobe = W.find_tool("ffprobe") or "ffprobe"
    r = subprocess.run([ffprobe, "-v", "error", "-select_streams", "v:0", "-show_entries", "stream=width,height", "-of", "csv=p=0:s=x", p], capture_output=True, text=True, timeout=60)
    try:
        w, h = (int(x) for x in r.stdout.strip().split("x")[:2])
        return (w, h) if w > 0 and h > 0 else None
    except ValueError:
        return None


def _vdur(W, p):
    ffprobe = W.find_tool("ffprobe") or "ffprobe"
    r = subprocess.run([ffprobe, "-v", "error", "-select_streams", "v:0", "-show_entries", "stream=duration", "-of", "default=nw=1:nk=1", p], capture_output=True, text=True, timeout=60)
    try:
        return float(r.stdout.strip())
    except ValueError:
        return _dur(W, p)


from pathlib import Path  # noqa: E402  (make_page fungsi terima Path)
