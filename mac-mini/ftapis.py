"""ftapis.py (1 Dis 2026, Mira lulus lakaran claude.ai/artifact/SbNiZu6AqQYS9oCtGZFLkx): tapis footage IKUT BAHAGIAN untuk folder VO (02. / 03.) dan 05. CREATIVE (7 Dis 2026).

Ganti aliran "swipe klip pendek" untuk projek BARU. Footage panjang kekal panjang; setiap footage dipecah jadi bahagian
(elok / ragu), Mira buang bahagian yang tak patut dalam app Editor (tab Footage), dan yang lulus dipakai untuk dua gaya:
  laju   = footage dicepatkan (Claude tentukan kelajuan ikut panjang ayat VO)
  potong = klip 2-3 s dari bahagian berbintang (pick)

Data:
  ftap/<id>   (worker SAHAJA) {v, key, stage, name, status proses|sedia|error, pct, step, msg, t0, updated,
               files[{f, dur, c0, new, segs[[a, b, "g"|"w", sebab, pick]]}], sprite{id, w, h, cols, rows, n}, sens{status, pct, at, n, usage, msg}, flag{"<f>|<a>": sebab}}
  ftsel/<id>  (app SAHAJA) {dec{"<f>|<a>": "x" buang | "g" simpan}, gaya "laju"|"potong", at}
  <kad>/tapis/           cache alat cut-tools/tapis.py (json setiap footage, gambar bahagian, sprite.jpg, index.json)
  <kad>/tapis.json       EKSPORT untuk sesi edit: {gaya, files{f: {dur, ok[[a,b]], picks[[a,b]], ragu[[a,b,sebab]], buang[[a,b]]}}}
Kerja: ft_scan {key} (0 token), ft_save {id} (0 token, tulis tapis.json), ft_sens {id} (Claude Sonnet low tengok gambar bahagian).
Auto: quick() setiap ~60 s. Projek 02. / 03. / 05. yang ada footage BARU (mtime selepas modul dipasang) ditapis sendiri; footage tambahan
kemudian = hanya fail baru diproses (cache ikut saiz + mtime). Projek lama: Mira tekan Tapis footage.
"""
import json
import os
import re
import subprocess
import threading
import time

HOME = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.expanduser("~/Desktop/WORK 2026/CLAUDE EDITS")
TOOL = os.path.expanduser("~/.claude/assets/cut-tools/tapis.py")
VENV = os.path.expanduser("~/.claude/venv-edit/bin/python")
STATE = os.path.join(HOME, "ftapis_state.json")
VO_STAGE = re.compile(r"^0[235]\. ")   # 7 Dis 2026 (Mira): + 05. CREATIVE
VEXT = (".mov", ".mp4", ".m4v")
LOCK = threading.Lock()
BUSY, ST = {}, {"at": 0}


def _now():
    return int(time.time() * 1000)


def sid(key):
    return "ed-f-" + re.sub(r"[^a-z0-9]+", "", str(key).lower())[:40]


def _state():
    try:
        return json.load(open(STATE))
    except Exception:
        s = {"since": time.time(), "sig": {}}
        _save_state(s)
        return s


def _save_state(s):
    tmp = STATE + ".tmp"
    json.dump(s, open(tmp, "w"))
    os.replace(tmp, STATE)


def vids(folder):
    """Video terus dalam folder kad (bukan subfolder kerja). Fail AirDrop DJI tanpa sambungan (..._MP4_60167) dikira juga."""
    out = []
    try:
        names = sorted(os.listdir(folder))
    except Exception:
        return out
    for f in names:
        p = os.path.join(folder, f)
        if f.startswith(".") or not os.path.isfile(p):
            continue
        low = f.lower()
        if low.endswith(VEXT) or re.search(r"_(mp4|mov)_\d+$", low):
            stem, ext = os.path.splitext(f)
            if stem.endswith(" 2") and os.path.exists(os.path.join(folder, stem[:-2] + ext)):
                continue
            out.append(f)
    return out


def _sig(folder):
    return [[f, os.path.getsize(os.path.join(folder, f)), int(os.path.getmtime(os.path.join(folder, f)))] for f in vids(folder)]


def _merge(sheet, i, **kw):
    with LOCK:
        d = sheet.call("dget", path="ftap/" + i).get("doc") or {}
        d.update(kw)
        d["updated"] = _now()
        sheet.call("dset", path="ftap/" + i, data=d)
        return d


def _sel(sheet, i):
    try:
        return sheet.call("dget", path="ftsel/" + i).get("doc") or {}
    except Exception:
        return {}


def approved(doc, sel):
    """19 Dis 2026 petang (Mira "Bina semua", lakaran KN9KXunPqvzxm5zaooaZos): Creative + Soft Sell, draf / One Shoot mula HANYA selepas Mira tekan
    Lulus · Start dalam app Editor (ftsel.ok) SELEPAS tapisan terakhir bermula (t0). Ganti keputusan pagi 19 Dis "Filter tak tunggu Lulus"."""
    ok = (sel or {}).get("ok") or 0
    return (doc or {}).get("status") == "sedia" and ok > 0 and ok >= ((doc or {}).get("t0") or 0)


def _minus(rs, cuts):
    """Julat rs [[a,b],...] tolak julat cuts (lorek / scene dibuang)."""
    out = []
    for a, b in rs:
        segs = [[a, b]]
        for c, e in cuts:
            nxt = []
            for x, y in segs:
                if e <= x or c >= y:
                    nxt.append([x, y])
                    continue
                if c > x:
                    nxt.append([x, c])
                if e < y:
                    nxt.append([e, y])
            segs = nxt
        out += [s for s in segs if s[1] - s[0] >= 0.5]
    return out


def export(sheet, key, doc=None, sel=None):
    """Tulis <kad>/tapis.json: julat yang BOLEH dipakai sesi edit. Ragu yang Mira belum putuskan TAK masuk `ok`."""
    i = sid(key)
    doc = doc or sheet.call("dget", path="ftap/" + i).get("doc") or {}
    sel = sel if sel is not None else _sel(sheet, i)
    dec, flag = sel.get("dec") or {}, doc.get("flag") or {}
    cut = sel.get("cut") or {}          # 19 Dis: {fail: [[a,b],...]} lorek dalam rakaman (idea 3) + scene dibuang dalam Tukar Klip (idea 4)
    files = {}
    for f in doc.get("files") or []:
        ok, picks, ragu, buang = [], [], [], []
        for a, b, st, why, pk in [tuple(x[:5]) for x in f.get("segs") or []]:
            k = "%s|%s" % (f["f"], ("%g" % a))
            d = dec.get(k)
            why = flag.get(k) or why
            if d == "x":
                buang.append([a, b])
            elif d == "g" or (st == "g" and not flag.get(k)):
                if ok and abs(ok[-1][1] - a) < 0.01:
                    ok[-1][1] = b
                else:
                    ok.append([a, b])
                if pk:
                    picks.append([a, b])
            else:
                ragu.append([a, b, why])
        cf = [[float(c[0]), float(c[1])] for c in cut.get(f["f"]) or [] if len(c) >= 2 and c[1] > c[0]]
        if cf:
            ok, picks = _minus(ok, cf), _minus(picks, cf)
            buang += cf
        files[f["f"]] = {"dur": f.get("dur"), "ok": ok, "picks": picks, "ragu": ragu, "buang": buang}
    out = {"v": 1, "key": key, "gaya": sel.get("gaya") or "laju", "at": _now(), "lulus": int(approved(doc, sel)),
           "cara": "Guna julat `ok` SAHAJA (saat dalam footage asal). gaya laju: footage panjang dicepatkan, kelajuan ikut panjang ayat VO (2x-8x). "
                   "gaya potong: klip 2-3 s dari `picks`. JANGAN guna `ragu` atau `buang`.",
           "files": files}
    folder = os.path.join(ROOT, key)
    if os.path.isdir(folder):
        json.dump(out, open(os.path.join(folder, "tapis.json"), "w"), ensure_ascii=False, indent=1)
    return out


def _run(sheet, W, key):
    i, folder = sid(key), os.path.join(ROOT, key)
    log = W.log
    try:
        vs = vids(folder)
        if not vs:
            raise RuntimeError("Tiada video dalam folder " + key)
        cache = os.path.join(folder, "tapis")
        os.makedirs(cache, exist_ok=True)
        _merge(sheet, i, v=1, key=key, stage=key.split("/")[0], name=key.split("/", 1)[1], status="proses", pct=2, step="Mula tapis %d footage" % len(vs), msg="", t0=_now())
        env = dict(os.environ, PATH="/opt/homebrew/opt/ffmpeg-full/bin:/opt/homebrew/bin:/usr/local/bin:" + os.environ.get("PATH", ""))
        pr = subprocess.Popen([VENV, TOOL, cache] + [os.path.join(folder, f) for f in vs], stdout=subprocess.PIPE, stderr=subprocess.PIPE, text=True, env=env)
        last = 0
        for line in pr.stdout:
            m = re.match(r"PCT (\d+) (.*)", line.strip())
            if m and time.time() - last > 4:
                last = time.time()
                _merge(sheet, i, pct=max(2, min(88, int(int(m.group(1)) * 0.88))), step=m.group(2)[:80])
        pr.wait()
        if pr.returncode:
            raise RuntimeError("tapis.py gagal: " + (pr.stderr.read() or "")[-240:])
        idx = json.load(open(os.path.join(cache, "index.json")))
        _merge(sheet, i, pct=90, step="Muat naik gambar bahagian")
        old = sheet.call("dget", path="ftap/" + i).get("doc") or {}
        sp = dict(idx["sprite"])
        try:
            pid = sheet.call("dpath", base="studio", path=["EDITOR PWA", "ft-" + i], share=True)["id"]
            sp["id"] = W.drive_upload(sheet, os.path.join(cache, "sprite.jpg"), pid, "sprite-%d.jpg" % (int(time.time()) % 100000))
            oid = (old.get("sprite") or {}).get("id")
            if oid and oid != sp["id"]:
                try:
                    sheet.call("dtrash", id=oid)
                except Exception:
                    pass
        except Exception as e:
            log.warning("ftapis %s: sprite tak dimuat naik: %s", i, e)
        had = {f["f"] for f in old.get("files") or []}
        files = [dict(f, new=int(bool(had) and f["f"] not in had)) for f in idx["files"]]
        d = _merge(sheet, i, status="sedia", pct=100, step="", files=files, sprite=sp, nNew=sum(f["new"] for f in files))
        export(sheet, key, d)
        log.info("Tapis footage siap: %s (%d footage, %d bahagian)", key, len(files), sp.get("n", 0))
        try:
            W.push_send(sheet, "Footage dah ditapis", "%s: %d footage. Semak dalam app Editor." % (key.split("/", 1)[1], len(files)))
        except Exception:
            pass
        try:                                   # 19 Dis petang (Mira): One Shoot menunggu mula HANYA kalau Mira dah Lulus · Start selepas tapisan ni
            if approved(d, _sel(sheet, i)):
                import oneshoot
                oneshoot.kick_wait(sheet, W, key)
        except Exception as e:
            log.warning("ftapis %s: One Shoot menunggu tak dapat dimulakan: %s", i, e)
    except Exception as e:
        log.exception("ftapis gagal: %s", key)
        try:
            _merge(sheet, i, status="error", msg=str(e)[:240])
        except Exception:
            pass
    finally:
        with LOCK:
            BUSY.pop(key, None)


def start(sheet, W, key):
    with LOCK:
        if BUSY.get(key):
            return False
        BUSY[key] = time.time()
    threading.Thread(target=_run, args=(sheet, W, key), daemon=True).start()
    return True


def quick(sheet, W):
    """Dipanggil setiap pusingan worker; kerja sebenar paling kerap setiap 60 s. Hanya projek dengan footage baru selepas modul dipasang."""
    if time.time() - ST["at"] < 60:
        return
    ST["at"] = time.time()
    s = _state()
    ch = False
    try:
        stages = [d for d in sorted(os.listdir(ROOT)) if VO_STAGE.match(d) and os.path.isdir(os.path.join(ROOT, d))]
    except Exception:
        return
    for st in stages:
        for name in sorted(os.listdir(os.path.join(ROOT, st))):
            folder = os.path.join(ROOT, st, name)
            if name.startswith((".", "POV ")) or not os.path.isdir(folder):   # POV = klip pilihan, bukan raw
                continue
            key = st + "/" + name
            sg = _sig(folder)
            if not sg or sg == s["sig"].get(key):
                continue
            newest = max(x[2] for x in sg)
            if time.time() - newest < 90:          # AirDrop masih menyalin
                continue
            known = key in s["sig"]
            s["sig"][key] = sg
            ch = True
            if (known or newest >= s["since"]) and not BUSY.get(key):   # projek lama tanpa footage baru: tunggu Mira tekan Tapis footage
                start(sheet, W, key)
    if ch:
        _save_state(s)


def job_ft_scan(inp, sheet, cfg, W):
    key = str(inp.get("key") or "")
    if not key or ".." in key or not os.path.isdir(os.path.join(ROOT, key)):
        raise RuntimeError("Folder tak dijumpai: " + key)
    s = _state()
    s["sig"][key] = _sig(os.path.join(ROOT, key))
    _save_state(s)
    if not start(sheet, W, key):
        return {"id": sid(key), "busy": True}
    _merge(sheet, sid(key), v=1, key=key, stage=key.split("/")[0], name=key.split("/", 1)[1], status="proses", pct=1, step="Menunggu Mac mini", msg="", t0=_now())
    return {"id": sid(key)}


def job_ft_save(inp, sheet, cfg, W):
    i = re.sub(r"[^A-Za-z0-9_-]", "", str(inp.get("id") or ""))
    d = sheet.call("dget", path="ftap/" + i).get("doc") or {}
    if not d.get("key"):
        raise RuntimeError("Tapisan tak dijumpai")
    sel = _sel(sheet, i)
    out = export(sheet, d["key"], d, sel)
    if approved(d, sel):                    # 19 Dis petang: Lulus · Start = One Shoot yang menunggu terus mula (app pun hantar os_start; kick_wait abai kalau dah mula)
        try:
            import oneshoot
            oneshoot.kick_wait(sheet, W, d["key"])
        except Exception as e:
            W.log.warning("ft_save %s: One Shoot tak dapat dimulakan: %s", i, e)
    return {"id": i, "ok": sum(len(f["ok"]) for f in out["files"].values())}


SENS_PROMPT = """Baca gambar-gambar ini dengan tool Read: {sheets}
Setiap gambar ialah grid frame kecil dari footage peribadi seorang content creator Malaysia (dia sendiri minta semakan ini sebelum footage dipakai dalam video awam). Setiap petak ada NOMBOR di penjuru kiri atas.
Senaraikan petak yang TAK PATUT masuk video awam:
- "badan": nampak bahagian badan yang tak sopan / terdedah (pakaian tersingkap, tidak bertudung bagi yang biasanya bertudung, sudut kamera tak sesuai).
- "sensitif": maklumat peribadi boleh dibaca atau dicam: alamat, nombor rumah, plat kereta, dokumen, skrin telefon / komputer, kad, muka orang luar yang jelas.
Kalau ragu, MASUKKAN (pemilik akan putuskan sendiri). Jangan senaraikan petak yang biasa.
Jawab JSON SAHAJA: {{"flag": [{{"n": <nombor petak>, "k": "badan" | "sensitif", "why": "<3-6 perkataan Bahasa Melayu>"}}]}}"""


def _sens_run(sheet, cfg, W, i, d):
    import shutil
    import tempfile
    import sbhs
    key = d["key"]
    cache = os.path.join(ROOT, key, "tapis")
    tmp = tempfile.mkdtemp(prefix="ftsens-")
    try:
        sel = _sel(sheet, i).get("dec") or {}
        cells = []   # (kunci, laluan gambar)
        for f in d.get("files") or []:
            for n, sg in enumerate(f.get("segs") or []):
                k = "%s|%s" % (f["f"], ("%g" % sg[0]))
                if sel.get(k) != "x":
                    cells.append((k, os.path.join(cache, "cells", f["f"], "%03d.jpg" % n)))
        if not cells:
            raise RuntimeError("Tiada bahagian untuk disemak")
        lf = os.path.join(tmp, "cells.json")
        json.dump([p for _, p in cells], open(lf, "w"))
        r = subprocess.run([VENV, TOOL, "--sheets", tmp, lf], capture_output=True, text=True, timeout=300)
        if r.returncode:
            raise RuntimeError("Grid gambar gagal: " + (r.stderr or "")[-200:])
        sheets = json.loads(r.stdout.strip().splitlines()[-1])
        _merge(sheet, i, sens={"status": "proses", "pct": 10, "at": _now(), "t0": _now()})
        j, u = sbhs._claude(W, cfg, SENS_PROMPT.format(sheets=", ".join(sheets)), read_dir=tmp, effort="low", timeout=900)
        flag = dict(d.get("flag") or {})
        n = 0
        for x in j.get("flag") or []:
            try:
                k = cells[int(x.get("n"))][0]
            except Exception:
                continue
            flag[k] = ("nampak badan" if x.get("k") == "badan" else "mungkin sensitif") + (": " + str(x.get("why"))[:28] if x.get("why") else "")
            n += 1
        nd = _merge(sheet, i, flag=flag, sens={"status": "siap", "pct": 100, "at": _now(), "n": n, "cells": len(cells), "usage": u})
        export(sheet, key, nd)
        W.log.info("Semak sensitif %s: %d daripada %d bahagian ditanda, token %s", key, n, len(cells), u)
    except Exception as e:
        W.log.exception("ft_sens gagal: %s", i)
        _merge(sheet, i, sens={"status": "error", "at": _now(), "msg": str(e)[:200]})
    finally:
        shutil.rmtree(tmp, ignore_errors=True)


def job_ft_sens(inp, sheet, cfg, W):
    i = re.sub(r"[^A-Za-z0-9_-]", "", str(inp.get("id") or ""))
    d = sheet.call("dget", path="ftap/" + i).get("doc") or {}
    if d.get("status") != "sedia":
        raise RuntimeError("Tapis footage dulu sebelum semak sensitif")
    _merge(sheet, i, sens={"status": "proses", "pct": 3, "at": _now(), "t0": _now()})
    threading.Thread(target=_sens_run, args=(sheet, cfg, W, i, d), daemon=True).start()
    return {"id": i}
