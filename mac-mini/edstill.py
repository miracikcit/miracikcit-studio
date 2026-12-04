#!/usr/bin/env python3
"""Gambar HD pegun untuk Editor PWA (Mira 4 Dis 2026). 0 token Claude, dijalankan oleh worker.py (job ed_still).

Mira: "bina frame HD untuk apply preset ni sahaja. Single frame tak perlu bergerak... Aku takut nanti editor semakin lag".
Jadi: SATU gambar 1080x1920 dari footage asal pada saat yang sedang dijeda, hanya bila dia tekan butang HD dalam panel Adjust.
{vid, base, file, t, key} -> ffmpeg ambil satu frame (rantaian sama dengan render final: tone-map HDR, muat 9:16) -> JPEG -> Drive
(folder EDITOR PWA/still, gambar lama video ni dibuang) -> doc edstill/<vid> {status, pct, key, id}. Editor ambil gambar tu sendiri.
Tiada video, tiada proksi baru, tiada apa-apa yang jalan masa edit biasa.
"""
import json, os, re, shutil, subprocess, sys, tempfile, threading, time

TPL = os.path.expanduser("~/.claude/assets/reel-page-template")
BUSY = set()
PEND = {}                 # vid -> permintaan terbaru yang tiba masa kerja lain untuk video tu masih jalan
LOCK = threading.Lock()   # jaga BUSY / PEND dan fail STATE
EXT = (".mp4", ".mov", ".m4v")
STATE = os.path.expanduser("~/MiracikcitTranscribe/edstill_state.json")   # {"pid": folder Drive, "ids": {vid: gambar terakhir}}; setiap panggilan Apps Script ~2 s, jadi yang boleh diingat disimpan di sini


def _state():
    try:
        with open(STATE) as fh:
            d = json.load(fh)
        return d if isinstance(d, dict) else {}
    except Exception:
        return {}


def _save(d):
    tmp = STATE + ".tmp"
    with open(tmp, "w") as fh:
        json.dump(d, fh)
    os.replace(tmp, STATE)


def _put(sh, vid, **kw):
    kw["at"] = int(time.time() * 1000)
    sh.call("dset", path="edstill/" + vid, data=kw)


def run(inp, sheet, cfg, W):
    import edfoot
    vid = re.sub(r"[^a-z0-9-]", "", str(inp.get("vid") or ""))
    key = re.sub(r"[^A-Za-z0-9_.|-]", "", str(inp.get("key") or ""))[:80]
    # sambungan Sheet SENDIRI: sambungan worker dikongsi satu kunci dengan kerja lain (Trial Reels, footage...), dan satu panggilan lambat
    # di sana (sampai 60 s) dulu menahan gambar HD. Diukur 4 Dis: 21 s -> ~10 s.
    sheet = W.Sheet(cfg)
    doc = sheet.call("dget", path="edpwa/" + vid).get("doc") or {}
    if not vid or not doc.get("dir") or not os.path.isdir(doc["dir"]):
        raise RuntimeError("Folder editor tak dijumpai dalam Mac mini")
    try:
        base = re.sub(r"[^A-Za-z0-9_/-]", "", str(inp.get("base") or "")).strip("/")
        pdir = os.path.join(doc["dir"], base) if base else doc["dir"]
        dj = os.path.join(pdir, "data.json")
        if ".." in base or not edfoot._inside(doc["dir"], pdir) or not os.path.isfile(dj):
            raise RuntimeError("data.json bahagian ni tak dijumpai")
        data = json.load(open(dj))
        f = str(inp.get("file") or "")
        t = float(inp.get("t"))
        if not (t == t and 0 <= t < 86400):
            raise RuntimeError("Masa frame tak sah")
        # hanya fail yang memang ada dalam video ni (data.json), dan saat yang berada dalam tetingkap fail tu
        wins = [c for c in (data.get("clips") or []) + (data.get("bin") or []) if str(c.get("file")) == f]
        if not f or not wins or not f.lower().endswith(EXT):
            raise RuntimeError("Klip ni tiada footage asal")
        if not any(float(c.get("srcMin", 0)) - 0.2 <= t <= float(c.get("srcMax", 1e9)) + 0.2 for c in wins):
            raise RuntimeError("Masa frame di luar klip")
        root = edfoot._src_root(doc)
        q = f if os.path.isabs(f) else os.path.join(root or "", f)
        if not os.path.isfile(q):
            raise RuntimeError("Footage asal tiada dalam Mac mini: " + os.path.basename(f))
    except RuntimeError as e:
        _put(sheet, vid, status="error", msg=str(e)[:300], key=key)
        raise
    except Exception as e:
        _put(sheet, vid, status="error", msg="Permintaan gambar HD tak lengkap", key=key)
        raise RuntimeError("ed_still: " + str(e)[:200])
    args = (os.path.realpath(q), t, key)
    with LOCK:   # satu gambar pada satu masa untuk setiap video; permintaan yang tiba masa tu DISIMPAN (yang terbaru menang) dan dibuat sebaik yang lama siap
        if vid in BUSY:
            PEND[vid] = args
            return {"vid": vid, "queued": True}
        BUSY.add(vid)
    threading.Thread(target=_loop, args=(sheet, cfg, W, vid, args), daemon=True).start()
    return {"vid": vid}


def _loop(sheet, cfg, W, vid, args):
    while args:
        with LOCK:
            stale = vid in PEND   # dah ada permintaan lebih baru: yang ni tak dipakai editor lagi
        if not stale:
            try:
                _go(sheet, cfg, W, vid, *args)
            except Exception as e:
                W.log.warning("ed_still (%s): %s", vid, e)
        with LOCK:
            args = PEND.pop(vid, None)
            if not args:
                BUSY.discard(vid)


def _hlg(src):
    """Sama dengan make_page.is_hlg, tapi dengan had masa supaya ffprobe yang tersekat tak mengunci video ni."""
    r = subprocess.run(["ffprobe", "-v", "error", "-select_streams", "v:0", "-show_entries", "stream=color_transfer", "-of", "default=nw=1:nk=1", src],
                       capture_output=True, text=True, timeout=30)
    return "arib-std-b67" in (r.stdout or "")


def _early(cfg, W, vid, key):
    try:
        _put(W.Sheet(cfg), vid, status="proses", pct=15, key=key)
    except Exception:
        pass


def _go(sheet, cfg, W, vid, src, t, key):
    tmp = tempfile.mkdtemp(prefix="edstill-")
    # "Mac mini dah mula" ditulis serentak dengan kerja (sambungan sendiri, ~2 s), bukan sebelum kerja: jimat 2 s menunggu
    early = threading.Thread(target=_early, args=(cfg, W, vid, key), daemon=True)
    early.start()
    try:
        if TPL not in sys.path:
            sys.path.insert(0, TPL)
        import make_page as M
        full = "/opt/homebrew/opt/ffmpeg-full/bin/ffmpeg"   # ada zscale untuk tonemap video HDR iPhone (sama dengan make_page / render)
        ffmpeg = full if os.path.exists(full) else (W.find_tool("ffmpeg") or "ffmpeg")
        tm = M.TM if _hlg(src) else ""
        out = os.path.join(tmp, "still.jpg")
        # susunan sama dengan render FINAL (build_aroll): tone-map pada saiz penuh dulu, kemudian muat 1080x1920
        vf = f"{tm}scale=1080:1920:force_original_aspect_ratio=increase:flags=lanczos,crop=1080:1920,setsar=1,scale=in_color_matrix=bt709:in_range=tv:out_color_matrix=bt601:out_range=pc,format=yuvj420p"   # JPEG = julat penuh bt601; ditetapkan terang supaya warna sama dengan video (beza diukur 1-2 / 255)
        r = subprocess.run([ffmpeg, "-v", "error", "-y", "-ss", f"{max(0.0, t):.3f}", "-i", src, "-an", "-frames:v", "1", "-vf", vf, "-q:v", "2", out],
                           capture_output=True, text=True, timeout=180)
        if r.returncode != 0 or not os.path.isfile(out) or os.path.getsize(out) < 2000:
            raise RuntimeError("Frame tak dapat diambil: " + (r.stderr or "")[-160:])
        with LOCK:
            st = _state()
        name = "%s-%d.jpg" % (vid[:40], int(time.time()) % 1000000)
        fid = None
        if st.get("pid"):
            try:
                fid = W.drive_upload(sheet, out, st["pid"], name=name)
            except Exception:   # folder dibuang / ditukar: cari semula sekali
                fid = None
        if not fid:
            st["pid"] = sheet.call("dpath", base="studio", path=["EDITOR PWA", "still"], share=True)["id"]
            fid = W.drive_upload(sheet, out, st["pid"], name=name)
        early.join(75)   # jangan biar status awal tiba selepas "sedia" (panggilan Apps Script tamat sendiri pada 60 s)
        _put(sheet, vid, status="sedia", pct=100, key=key, id=fid, w=1080, h=1920)
        old = None
        try:
            with LOCK:   # baca semula: video lain mungkin dah simpan sementara ni
                st2 = _state()
                st2["pid"] = st.get("pid") or st2.get("pid")
                old = (st2.get("ids") or {}).get(vid)
                st2.setdefault("ids", {})[vid] = fid
                _save(st2)
        except Exception as e:   # gambar dah sampai; rekod setempat gagal bukan sebab untuk tulis "error"
            W.log.warning("ed_still: rekod setempat tak disimpan: %s", e)
        if old and old != fid:   # Drive simpan satu gambar HD sahaja untuk setiap video
            try:
                sheet.call("dtrash", id=old)
            except Exception:
                pass
        W.log.info("ed_still siap: %s %.2fs %s", vid, t, os.path.basename(src))
    except Exception as e:
        W.log.warning("ed_still gagal (%s): %s", vid, e)
        early.join(75)
        try:
            _put(sheet, vid, status="error", msg=str(e)[:300], key=key)
        except Exception:
            pass
    finally:
        shutil.rmtree(tmp, ignore_errors=True)
