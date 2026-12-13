#!/usr/bin/env python3
"""Job foot_in (2026-11-23, Mira): butang UPLOAD FOOTAGE pada kad Shoot.
Phone upload video ke Drive (ustart/uchunk, sekeping 8 MB); Mac mini muat turun ke folder pilihan dalam CLAUDE EDITS
(<folder edit>/<projek>, folder projek dibuat kalau belum ada), buang salinan Drive, pautkan folder ke kad (items/<id>.folder).
Status dalam doc footin/<item>: proses / sedia / error dengan bilangan fail. 0 token."""
import base64, os, re, tempfile, threading, time


_finish = threading.Lock()


def _put(sheet, item, **kw):
    kw["at"] = int(time.time() * 1000)
    sheet.call("dset", path="footin/" + item, data=kw)


def run(inp, sheet, W):
    """Jalan dalam thread (muat turun video besar tak sekat kerja lain)."""
    item = re.sub(r"[^\w-]", "", str(inp.get("item") or ""))
    _put(sheet, item, status="proses", done=0, n=len(inp.get("files") or []))
    threading.Thread(target=_run, args=(inp, sheet, W), daemon=True).start()
    return {"started": True}


def _run(inp, sheet, W):
    item = re.sub(r"[^\w-]", "", str(inp.get("item") or ""))
    stage, name = "", ""
    done, files, bad = [], [], []
    try:
        # 3 Dis: lapor ralat walaupun persediaan folder atau senarai fail gagal.
        stage, name = str(inp.get("stage") or ""), W._safe_name(inp.get("name"))
        main, _ = W._edit_main(stage)
        dest = os.path.join(main, name)
        files = [f for f in (inp.get("files") or []) if f.get("id")]
        if not files:
            raise RuntimeError("Tiada fail")
        os.makedirs(dest, exist_ok=True)
        _put(sheet, item, status="proses", done=0, n=len(files), folder=stage + "/" + name)
        for k, f in enumerate(files, 1):
            fn = re.sub(r'[\\/:*?"<>|]+', "_", os.path.basename(str(f.get("name") or "video.mov")))
            dd = dest
            if os.path.basename(main)[:3] in ("01.", "02.") and fn.lower().endswith((".jpg", ".jpeg", ".heic", ".png")):
                dd = os.path.join(dest, "GAMBAR")   # 29 Nov: gambar posting produk ke GAMBAR/
                os.makedirs(dd, exist_ok=True)
            out = None
            for cuba in (1, 2):                         # 14 Dis: satu klip gagal = cuba sekali lagi, kemudian terus ke klip lain
              try:
                start, total = 0, None
                tmp = None
                try:
                    # 3 Dis: setiap muat turun ada fail .part sendiri.
                    with tempfile.NamedTemporaryFile(dir=dd, prefix=".footin-", suffix=".part", delete=False) as fh:
                        tmp = fh.name
                        while total is None or start < total:
                            r = sheet.call("dchunk", id=f["id"], start=start, len=15000000)
                            total = r["total"]
                            b = base64.b64decode(r["b64"])
                            if not b:
                                break
                            fh.write(b)
                            start += len(b)
                    if start < (total or 1):
                        raise RuntimeError("Muat turun tak lengkap: " + fn)
                    # 3 Dis: pilih nama kosong tepat sebelum simpan; satu thread pada satu masa.
                    with _finish:
                        out = os.path.join(dd, fn)
                        base, ext = os.path.splitext(fn)
                        n = 2
                        while os.path.lexists(out):
                            out = os.path.join(dd, "%s_%d%s" % (base, n, ext))
                            n += 1
                        os.replace(tmp, out)
                        tmp = None
                finally:
                    if tmp:
                        os.unlink(tmp)
                break
              except Exception:
                out = None
                W.log.exception("foot_in: %s", fn)
            if not out:
                bad.append(fn)
                continue
            try:
                sheet.call("dtrash", id=f["id"])
            except Exception:
                pass
            done.append(os.path.basename(out))
            _put(sheet, item, status="proses", done=len(done), n=len(files), folder=stage + "/" + name)
        if item:
            W._set_item(sheet, item, folder=stage + "/" + name)
        if bad:
            W._scan_last["t"] = 0
            W.push_scan(sheet, force=True)
            raise RuntimeError("%d klip tak masuk, hantar semula: %s" % (len(bad), ", ".join(bad[:4])))
        _put(sheet, item, status="sedia", done=len(done), n=len(files), folder=stage + "/" + name, files=done)
        if os.path.basename(main)[:3] in ("01.", "02.") and any(str(n).lower().endswith((".jpg", ".jpeg", ".heic", ".png")) for n in done):
            try:   # 29 Nov: gambar G1-G5 -> draf posting gambar auto
                import phauto
                phauto.start(sheet, W, item)
            except Exception:
                pass
        W._scan_last["t"] = 0
        W.push_scan(sheet, force=True)
        return {"folder": stage + "/" + name, "files": done}
    except Exception as e:
        _put(sheet, item, status="error", msg=str(e)[:200], done=len(done), n=len(files), folder=stage + "/" + name)
        W.log.exception("foot_in gagal")
