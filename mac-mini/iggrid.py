"""Simpan gambar pratonton Grid IG selepas video final tersedia (0 token)."""

import json
import logging
import os
import subprocess
import tempfile
import threading
import time
from pathlib import Path

log = logging.getLogger(__name__)
_STATE = Path.home() / "MiracikcitTranscribe" / "iggrid_state.json"
_run = {"busy": False, "t": 0, "pending": True}


def _save(state):
    tmp = _STATE.with_suffix(".tmp")
    with tmp.open("w") as fh:
        json.dump(state, fh, ensure_ascii=False)
    tmp.replace(_STATE)


def _frame(src, jpg):
    probe = subprocess.run(
        ["ffprobe", "-v", "error", "-show_entries", "format=duration",
         "-of", "default=noprint_wrappers=1:nokey=1", str(src)],
        capture_output=True, text=True, check=True, timeout=25,
    )
    start = "1.5" if float(probe.stdout.strip()) >= 2 else "0"
    subprocess.run(
        ["ffmpeg", "-nostdin", "-y", "-v", "error", "-ss", start, "-i", str(src),
         "-frames:v", "1", "-vf",
         "scale=540:720:force_original_aspect_ratio=increase,crop=540:720",
         "-q:v", "4", str(jpg)],
        capture_output=True, text=True, check=True, timeout=90,
    )
    if not jpg.is_file() or not jpg.stat().st_size:
        raise RuntimeError("Gambar pratonton kosong")


def _batch(sheet, W):
    try:
        with _STATE.open() as fh:
            state = json.load(fh)
    except FileNotFoundError:
        state = {"files": {}, "dir": ""}
    files = state["files"]
    attempts = 0
    # Cuba fail lain dahulu jika lapan fail yang sama gagal pada pusingan sebelumnya.
    candidates = {}
    for root, dirs, names in os.walk(os.path.join(W.STUDIO_BASE, "00. SIAP POST")):
        dirs[:] = [d for d in dirs if d not in ("TRIAL REELS", "YOUTUBE")]   # final utama sahaja (trial / YT English = video sama)
        for name in names:
            if name.startswith("."):
                continue
            if Path(name).suffix.lower() not in {".mp4", ".mov"}:
                continue
            f = Path(root) / name
            try:
                size = f.stat().st_size
            except OSError:
                continue
            # nama sama tapi saiz lain = batch baru guna semula nama: buat gambar baru (yang terbaru menang)
            if name not in files or files[name].get("size") != size:
                candidates.setdefault(name, f)
    tried = _run.setdefault("tried", {})
    for name in sorted(candidates, key=lambda n: (tried.get(n, 0), n)):
        if attempts >= 8:
            break
        if time.monotonic() - tried.get(name, -1e9) < 3600:
            continue          # 6 Dis: yang gagal dicuba sejam sekali, bukan setiap 10 minit (831 baris ralat sehari)
        attempts += 1
        tried[name] = time.monotonic()
        src = candidates[name]
        try:
            size = src.stat().st_size
            import icloud_local       # fail final lama dipindah macOS ke iCloud ("Resource deadlock avoided"): tarik balik dulu
            if not icloud_local.ensure_local(str(src), timeout=180):
                raise RuntimeError("masih dalam iCloud, cuba lagi sejam")
            with tempfile.TemporaryDirectory(prefix="iggrid-") as folder:
                jpg = Path(folder) / (name + ".jpg")
                _frame(src, jpg)
                if not state["dir"]:
                    state["dir"] = sheet.call("dpath", base="studio", path=["IG GRID"], share=True)["id"]
                    _save(state)
                file_id = W.drive_upload(sheet, jpg, state["dir"])
            files[name] = {"id": file_id, "at": int(time.time() * 1000), "size": size}
            _save(state)
            _run["pending"] = True
            tried.pop(name, None)
        except Exception as e:
            log.warning("iggrid %s gagal: %s", name, getattr(e, "stderr", None) or e)

    if files and _run["pending"]:
        sheet.call("dset", path="iggrid/thumbs", data={
            "id": "thumbs", "at": int(time.time() * 1000),
            # doc Sheet dihad ~49k aksara: 400 terbaru sahaja (state tempatan simpan semua)
            "files": {name: {"id": f["id"], "at": f["at"]} for name, f in
                      sorted(files.items(), key=lambda x: x[1].get("at", 0))[-400:]},
        })
        _run["pending"] = False


def quick(sheet, W):
    now = time.monotonic()
    if _run["busy"] or (_run["t"] and now - _run["t"] < 600):
        return
    _run.update(busy=True, t=now)

    def run():
        try:
            _batch(sheet, W)
        except Exception as e:
            log.warning("iggrid gagal: %s", e)
        finally:
            _run["busy"] = False

    try:
        threading.Thread(target=run, name="iggrid", daemon=True).start()
    except Exception:
        _run["busy"] = False
        raise
