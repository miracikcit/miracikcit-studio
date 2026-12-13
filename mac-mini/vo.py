"""Tab VO (Studio): Mira rakam VO terus dari phone, Mac mini bersihkan tanpa token.

job vo_take: ambil rakaman (asset Drive), transkrip (whisper local), pecah ikut ayat, kumpul ayat yang diulang
             (3 Dis 2026: SEMUA ayat disimpan, ulangan / emm ditanda sahaja), tanda ayat yang Mira tekan "Ulang ayat tadi". Tulis ke vo/<id> status `semak`.
job vo_save: potong ayat yang Mira simpan, buang senyap hujung depan/belakang setiap ayat, sambung ikut gap
             (tiada / sikit / asli), bersihkan bunyi latar + seragam kekuatan. Simpan VO.wav dalam folder projek
             (subfolder VO/), rakaman asal di VO/raw. (29 Nov: folder 41 / 28 dah tiada; VO kekal dalam folder projek.)
"""
import base64, difflib, logging, os, re, shutil, subprocess, tempfile, time

log = logging.getLogger("worker")
HOME = os.path.dirname(os.path.abspath(__file__))
CACHE = os.path.join(HOME, "vo_cache")
BASE = os.path.expanduser("~/Desktop/WORK 2026/CLAUDE EDITS")
TUNGGU = os.path.expanduser("~/MiracikcitTranscribe/vo-tunggu")   # VO HS4 menunggu folder projek
FFMPEG = shutil.which("ffmpeg") or "/opt/homebrew/opt/ffmpeg-full/bin/ffmpeg"
FILLER = re.compile(r"^(e+m+|a+h*|u+h+m*|h+m+|e+r+|a+a+)[\s.,!?]*$", re.I)
GAPS = {"tiada": 0.0, "sikit": 0.12}


def _merge(sheet, vid, fields):
    path = "vo/" + vid
    cur = sheet.call("dget", path=path).get("doc") or {"created": int(time.time() * 1000)}
    cur.update(fields)
    cur["updated"] = int(time.time() * 1000)
    sheet.call("dset", path=path, data=cur)
    return cur


def _norm(t):
    return re.sub(r"[^\w\s]", "", (t or "").lower()).split()


def _same(a, b):
    """Ayat b ialah ulangan ayat a (Mira cakap semula)."""
    wa, wb = _norm(a), _norm(b)
    if not wa or not wb:
        return False
    if len(wa) >= 2 and wa[:2] == wb[:2]:
        return True
    return difflib.SequenceMatcher(None, " ".join(wa), " ".join(wb)).ratio() >= 0.6


def group_segments(segs, marks):
    out, grp = [], 0
    for i, (s, e, t) in enumerate(segs):
        if i and not _same(segs[i - 1][2], t):
            grp += 1
        elif i == 0:
            grp = 0
        out.append({"s": round(s, 2), "e": round(e, 2), "t": t, "g": grp, "keep": True, "why": ""})
    for i, x in enumerate(out):
        if i + 1 < len(out) and out[i + 1]["g"] == x["g"]:
            x["why"] = "ulang"   # 3 Dis 2026: VO tak dipotong (Mira 1 Dis); ulangan ditanda sahaja, Mira untick sendiri
        if FILLER.match(x["t"]):
            x["why"] = "emm"
    for m in marks or []:
        prev = [x for x in out if x["s"] < float(m)]
        if prev:
            prev[-1]["keep"], prev[-1]["why"] = False, "tanda"
    reps = {}
    for x in out:
        reps[x["g"]] = reps.get(x["g"], 0) + 1
    for x in out:
        x["n"] = reps[x["g"]]
    return out


def speech_regions(src, db=-38, minsil=0.2):
    r = subprocess.run([FFMPEG, "-hide_banner", "-i", src, "-af", "silencedetect=n=%ddB:d=%s" % (db, minsil), "-f", "null", "-"],
                       capture_output=True, text=True, timeout=300)
    st = [float(x) for x in re.findall(r"silence_start: ([\d.]+)", r.stderr)]
    en = [float(x) for x in re.findall(r"silence_end: ([\d.]+)", r.stderr)]
    dur = re.search(r"Duration: (\d+):(\d+):([\d.]+)", r.stderr)
    total = int(dur.group(1)) * 3600 + int(dur.group(2)) * 60 + float(dur.group(3)) if dur else 1e9
    regs, cur = [], 0.0
    for i, a in enumerate(st):
        if a > cur:
            regs.append((cur, a))
        cur = en[i] if i < len(en) else total
    if cur < total:
        regs.append((cur, total))
    return [(a, b) for a, b in regs if b - a > 0.05]


def snap_segments(raw, segs):
    """Whisper bagi sempadan ayat kasar. Snap ke kawasan bersuara sebenar (silencedetect) supaya tiada sisa ayat jiran."""
    try:
        regs = speech_regions(raw)
    except Exception:
        return segs
    out = []
    for s, e, t in segs:
        inside = [(a, b) for a, b in regs if s <= (a + b) / 2 <= e]
        out.append((inside[0][0], inside[-1][1], t) if inside else (s, e, t))
    return out


def job_vo_take(inp, sheet, cfg, worker):
    vid, asset = str(inp.get("id") or ""), str(inp.get("asset") or "")
    if not re.match(r"^[\w-]+$", vid) or not asset:
        raise RuntimeError("id atau rakaman tiada")
    _merge(sheet, vid, {"status": "proses", "err": ""})
    try:
        f = sheet.call("file_get", id=asset)
        d = os.path.join(CACHE, vid)
        shutil.rmtree(d, ignore_errors=True)
        os.makedirs(d)
        ext = os.path.splitext(f.get("name") or "")[1] or ".m4a"
        raw = os.path.join(d, "raw" + ext)
        with open(raw, "wb") as fh:
            fh.write(base64.b64decode(f["b64"]))
        with tempfile.TemporaryDirectory(prefix="miracikcit-vo-") as tmp:
            wav = worker.to_wav(raw, tmp)
            lang, segs = worker.transcribe(wav, cfg)
        if not segs:
            raise RuntimeError("Tiada suara dikesan dalam rakaman")
        segs = snap_segments(raw, segs)
        out = group_segments(segs, inp.get("marks"))
        _merge(sheet, vid, {"status": "semak", "take": {"asset": asset, "raw": os.path.basename(raw), "segs": out,
                                                         "dur": round(segs[-1][1], 1), "at": int(time.time() * 1000)}})
        return {"segs": len(out)}
    except Exception as e:
        _merge(sheet, vid, {"status": "error", "err": str(e)[:300]})
        raise


def _piece(raw, s, e, out, trim):
    af = ["atrim=start=%.3f:end=%.3f" % (max(0, s - 0.08), e + 0.15), "asetpts=PTS-STARTPTS"]
    if trim:
        sr = "silenceremove=start_periods=1:start_threshold=-40dB:start_silence=0.03"
        af += [sr, "areverse", sr, "areverse"]
    r = subprocess.run([FFMPEG, "-y", "-loglevel", "error", "-i", raw, "-af", ",".join(af), "-ac", "1", "-ar", "48000", out],
                       capture_output=True, text=True, timeout=300)
    if r.returncode:
        raise RuntimeError("Potong VO gagal: " + (r.stderr or "")[-200:])


def _dest_folder(doc):
    folder, sub = str(doc.get("folder") or ""), str(doc.get("sub") or "")
    if not folder or not sub or "/" in folder + sub or ".." in folder + sub:
        return None
    p = os.path.join(BASE, folder, sub)
    if os.path.isdir(p):
        return p
    if doc.get("kind") == "faceless":   # 7 Dis 2026: VO HS4 boleh dirakam SEBELUM footage masuk; simpan di sini, ambil_tunggu() pindahkan bila folder ada
        p = os.path.join(TUNGGU, folder, sub)
        os.makedirs(p, exist_ok=True)
        return p
    return None


def ambil_tunggu(doc, folder, sub):
    """VO HS4 yang dirakam sebelum folder projek wujud: pindah ke <folder>/<sub>/VO. Pulang medan doc yang berubah ({} = tiada apa)."""
    src, dst = os.path.join(TUNGGU, str(doc.get("folder") or "-"), str(doc.get("sub") or "-"), "VO"), os.path.join(BASE, folder, sub, "VO")
    out = {} if (doc.get("folder"), doc.get("sub")) == (folder, sub) else {"folder": folder, "sub": sub}
    if ".." in src or not os.path.isdir(src) or not os.path.isdir(os.path.dirname(dst)):
        return out
    for r, _, fs in os.walk(src):
        d = os.path.join(dst, os.path.relpath(r, src))
        os.makedirs(d, exist_ok=True)
        for f in fs:
            if not os.path.exists(os.path.join(d, f)):
                shutil.move(os.path.join(r, f), os.path.join(d, f))
    fix = lambda p: os.path.relpath(os.path.join(dst, os.path.relpath(p, src)), BASE) if str(p or "").startswith(src + os.sep) else p
    out["vos"] = [dict(v, file=fix(v.get("file"))) for v in doc.get("vos") or []]
    if not any(fs for _, _, fs in os.walk(src)):
        shutil.rmtree(os.path.dirname(src), ignore_errors=True)
    return out


def job_vo_save(inp, sheet, cfg, worker):
    vid = str(inp.get("id") or "")
    doc = sheet.call("dget", path="vo/" + vid).get("doc") or {}
    take = doc.get("take") or {}
    raw = os.path.join(CACHE, vid, str(take.get("raw") or ""))
    if not take or not os.path.isfile(raw):
        raise RuntimeError("Rakaman tiada dalam Mac mini. Rakam semula.")
    segs = take.get("segs") or []
    keep = set(int(i) for i in (inp.get("keep") or []))
    kept = [x for i, x in enumerate(segs) if i in keep]
    if not kept:
        raise RuntimeError("Tiada ayat dipilih")
    gap = str(inp.get("gap") or "tiada")
    _merge(sheet, vid, {"status": "simpan", "err": ""})
    try:
        with tempfile.TemporaryDirectory(prefix="miracikcit-vo-") as tmp:
            parts = []
            for n, x in enumerate(kept):
                pth = os.path.join(tmp, "p%03d.wav" % n)
                _piece(raw, float(x["s"]), float(x["e"]), pth, gap != "asli")
                parts.append(pth)
            g = GAPS.get(gap, 0.3)
            sil = os.path.join(tmp, "gap.wav")
            if g > 0:
                subprocess.run([FFMPEG, "-y", "-loglevel", "error", "-f", "lavfi", "-i", "anullsrc=r=48000:cl=mono",
                                "-t", str(g), sil], check=True, timeout=60)
            lst = os.path.join(tmp, "list.txt")
            with open(lst, "w") as fh:
                for i, pth in enumerate(parts):
                    if i and g > 0:
                        fh.write("file '%s'\n" % sil)
                    fh.write("file '%s'\n" % pth)
            joined = os.path.join(tmp, "joined.wav")
            subprocess.run([FFMPEG, "-y", "-loglevel", "error", "-f", "concat", "-safe", "0", "-i", lst, "-c", "copy", joined],
                           check=True, timeout=300)
            final = os.path.join(tmp, "VO.wav")
            r = subprocess.run([FFMPEG, "-y", "-loglevel", "error", "-i", joined, "-af",
                                "highpass=f=80,afftdn=nf=-25,loudnorm=I=-16:TP=-1.5:LRA=11", "-ar", "48000", "-ac", "1", final],
                               capture_output=True, text=True, timeout=300)
            if r.returncode:
                raise RuntimeError("Bersihkan VO gagal: " + (r.stderr or "")[-200:])
            proj = _dest_folder(doc)
            moved = ""
            if proj:
                vdir = os.path.join(proj, "VO")
                os.makedirs(os.path.join(vdir, "raw"), exist_ok=True)
                stamp = time.strftime("%Y%m%d-%H%M")
                outp = os.path.join(vdir, "VO-%s.wav" % stamp)
                shutil.copy(final, outp)
                shutil.copy(raw, os.path.join(vdir, "raw", "VO-%s-asal%s" % (stamp, os.path.splitext(raw)[1])))
            else:
                dl = os.path.expanduser("~/Downloads")
                outp = os.path.join(dl, "VO-%s-%s.wav" % (vid, time.strftime("%Y%m%d-%H%M")))
                shutil.copy(final, outp)
            dur = float(subprocess.run([os.path.join(os.path.dirname(FFMPEG), "ffprobe"), "-v", "error", "-show_entries", "format=duration",
                                        "-of", "csv=p=0", outp], capture_output=True, text=True).stdout.strip() or 0)
        shutil.rmtree(os.path.join(CACHE, vid), ignore_errors=True)
        try:
            sheet.call("file_delete", id=take.get("asset"))
        except Exception:
            pass
        rel = os.path.relpath(outp, BASE) if outp.startswith(BASE) else outp
        fields = {"status": "siap", "file": rel, "voDur": round(dur, 1), "done": int(time.time() * 1000)}
        if moved:
            fields["folder"] = moved
        _merge(sheet, vid, fields)
        try:
            worker._scan_last["t"] = 0
        except Exception:
            pass
        return {"file": rel, "dur": round(dur, 1), "moved": moved}
    except Exception as e:
        _merge(sheet, vid, {"status": "semak", "err": str(e)[:300]})
        raise


# ---------------------------------------------------------------- VO v3 (2026-11-23, Mira)
# Satu kad boleh ada banyak VO; setiap VO = satu video utama yang Claude edit. Ayat pertama VO = tajuk.
# Phone dah potong / sambung sendiri (record, stop, cut, delete) dan hantar satu WAV bila tekan FINAL.

def _slug(t):
    return re.sub(r"[^A-Za-z0-9]+", "-", t).strip("-")[:40] or "VO"


def nombor(doc, vos, inp, asset, proj):
    """13 Dis 2026: Mac mini yang beri nombor VO. Dua peranti merakam serentak = kedua-dua minta nombor sama; yang kedua dapat nombor seterusnya.
    re = 1 (Rakam semula) atau app lama (tiada `re`) = ganti nombor yang diminta."""
    for v in vos:
        if v.get("asset") == asset:
            return int(v["n"])            # kerja disambung selepas restart: nombor sama
    want = int(inp.get("n") or 0)
    if want and ("re" not in inp or inp.get("re")):
        return want
    used = {int(v.get("n") or 0) for v in vos}
    vdir = os.path.join(proj, "VO") if proj else ""
    for x in os.listdir(vdir) if vdir and os.path.isdir(vdir) else []:
        m = re.match(r"VO-(\d+)-", x)
        if m:
            used.add(int(m.group(1)))
    if want and want not in used:
        return want
    return max(used or {0}) + 1


def job_vo_final(inp, sheet, cfg, worker):
    vid, asset = str(inp.get("id") or ""), str(inp.get("asset") or "")
    if not re.match(r"^[\w-]+$", vid) or not asset:
        raise RuntimeError("id atau rakaman tiada")
    doc = sheet.call("dget", path="vo/" + vid).get("doc") or {}
    vos = list(doc.get("vos") or [])
    n = nombor(doc, vos, inp, asset, _dest_folder(doc))
    vos = [v for v in vos if v.get("n") != n and v.get("asset") != asset] + [{"n": n, "asset": asset, "status": "proses", "at": int(time.time() * 1000)}]
    _merge(sheet, vid, {"vos": sorted(vos, key=lambda v: v["n"]), "vnew": {k: v for k, v in (doc.get("vnew") or {}).items() if k != asset}, "err": ""})
    try:
        f = sheet.call("file_get", id=asset)
        with tempfile.TemporaryDirectory(prefix="miracikcit-vo-") as tmp:
            raw = os.path.join(tmp, "raw" + (os.path.splitext(f.get("name") or "")[1] or ".wav"))
            with open(raw, "wb") as fh:
                fh.write(base64.b64decode(f["b64"]))
            final = os.path.join(tmp, "VO.wav")
            r = subprocess.run([FFMPEG, "-y", "-loglevel", "error", "-i", raw, "-af",
                                "highpass=f=80,afftdn=nf=-25,loudnorm=I=-16:TP=-1.5:LRA=11", "-ar", "48000", "-ac", "1", final],
                               capture_output=True, text=True, timeout=300)
            if r.returncode:
                raise RuntimeError("Bersihkan VO gagal: " + (r.stderr or "")[-200:])
            title, full = "", ""
            try:
                wav = worker.to_wav(final, tmp)
                _, segs = worker.transcribe(wav, cfg)
                full = " ".join(str(s[2]).strip() for s in segs) if segs else ""   # 29 Nov: teks penuh untuk shot list B-roll
                txt = " ".join(str(s[2]).strip() for s in segs[:3]) if segs else ""
                title = re.split(r"(?<=[.?!])\s", txt.strip())[0][:90] if txt else ""
            except Exception as e:
                log.info("Tajuk VO tak dapat (%s)", e)
            proj = _dest_folder(doc)
            moved = ""
            vdir = os.path.join(proj, "VO") if proj else os.path.expanduser("~/Downloads")
            os.makedirs(vdir, exist_ok=True)
            for old in [x for x in os.listdir(vdir) if re.match(r"VO-%02d-" % n, x)]:
                worker.trash_local(os.path.join(vdir, old))
            outp = os.path.join(vdir, "VO-%02d-%s.wav" % (n, _slug(title)))
            shutil.copy(final, outp)
            dur = float(subprocess.run([os.path.join(os.path.dirname(FFMPEG), "ffprobe"), "-v", "error", "-show_entries", "format=duration",
                                        "-of", "csv=p=0", outp], capture_output=True, text=True).stdout.strip() or 0)
        rel = os.path.relpath(outp, BASE) if outp.startswith(BASE) else outp
        doc = sheet.call("dget", path="vo/" + vid).get("doc") or doc
        vos = [v for v in (doc.get("vos") or []) if v.get("n") != n] + [{"n": n, "asset": asset, "status": "siap", "file": rel, "dur": round(dur, 1), "title": title, "text": full, "at": int(time.time() * 1000)}]
        fields = {"vos": sorted(vos, key=lambda v: v["n"]), "status": "siap", "done": int(time.time() * 1000)}
        if moved:
            fields["folder"] = moved
        _merge(sheet, vid, fields)
        worker._scan_last["t"] = 0
        if doc.get("kind") == "faceless" and doc.get("folder") and doc.get("sub"):   # 30 Nov Fasa C: HS4 faceless terus masuk storyboard
            try:
                import threading, sbhs
                threading.Thread(target=sbhs.vo_attach, args=(sheet, worker, cfg, "%s/%s" % (doc["folder"], doc["sub"])), daemon=True).start()
            except Exception:
                log.exception("Storyboard faceless VO tak dapat dimulakan")
            return {"n": n, "file": rel, "title": title, "dur": round(dur, 1), "moved": moved}
        try:
            import voshots
            voshots.start(sheet, worker, vid, " ".join(str(v.get("text") or "") for v in fields["vos"]), cfg)
        except Exception:
            log.exception("Shot list B-roll VO tak dapat dimulakan")
        return {"n": n, "file": rel, "title": title, "dur": round(dur, 1), "moved": moved}
    except Exception as e:
        doc = sheet.call("dget", path="vo/" + vid).get("doc") or {}
        vos = [dict(v, status="error", err=str(e)[:200]) if v.get("n") == n else v for v in (doc.get("vos") or [])]
        _merge(sheet, vid, {"vos": vos, "err": str(e)[:300]})
        raise


def job_vo_del(inp, sheet, cfg, worker):
    """Buang satu VO dari kad: fail WAV ke Trash (boleh pulih), rakaman Drive dibuang."""
    vid, n = str(inp.get("id") or ""), int(inp.get("n") or 0)
    doc = sheet.call("dget", path="vo/" + vid).get("doc") or {}
    keep, gone = [], None
    for v in doc.get("vos") or []:
        (keep.append(v) if v.get("n") != n else None)
        if v.get("n") == n:
            gone = v
    if gone:
        p = os.path.join(BASE, gone["file"]) if gone.get("file") and not os.path.isabs(gone["file"]) else gone.get("file")
        if p and os.path.isfile(p):
            worker.trash_local(p)
        try:
            sheet.call("file_delete", id=gone.get("asset"))
        except Exception:
            pass
    _merge(sheet, vid, {"vos": keep, "status": "siap" if keep else "perlu"})
    return {"left": len(keep)}
