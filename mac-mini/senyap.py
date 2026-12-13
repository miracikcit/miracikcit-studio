"""Fasa 3 Cleaner (9 Dis 2026, Mira: "mula FASA 3"): raw projek SENYAP ke PERTAMA, ikut semakan kerja.

rawfoot.py asalnya hanya pindah raw projek yang Studio masukkan dalam pelan (semua video dah post).
Fasa 3 tambah projek yang tak masuk pelan tapi dah senyap: tiada fail diubah 7 hari DAN tiada kerja
yang masih bergerak dalam Studio / proses Mac mini. Salinan, semakan isi dan buang ke Trash masih
guna kod rawfoot.py yang sama (salin .part, banding isi, Trash boleh pulih). Tambahan di sini:
  - semua semakan di bawah mesti lulus, satu sahaja gagal = projek ditahan (raw tak disentuh);
  - buang dari Mac hanya pusingan malam SELEPAS 20 jam dari salinan lengkap (dua malam berasingan);
  - fail kerja Claude (build, editor, page, render) TAK dibuang untuk projek senyap, raw video sahaja;
  - hanya jalan dalam tetingkap malam (malam.ok()), PERTAMA mesti disambung (rawfoot yang semak).

Semakan (sebab ditahan ditulis dalam log dan `python3 senyap.py` tanpa ubah apa-apa):
  senyap     fail dalam projek diubah dalam 7 hari (selain .DS_Store)
  editor     tracker projek belum siap (ada bahagian tanpa final) dalam Studio
  shoot      kad Shoot / Shot / To Edit masih guna folder projek
  pov        idea POV guna footage di Mac dan belum siap (st != siap)
  oneshoot   One Shoot / Enhance / Redo masih ada untuk projek
  vo         VO projek belum dirakam (status perlu)
  sibuk      render, MuseTalk, Flow, ffmpeg dsb jalan, atau nama projek ada dalam proses lain
"""
import json
import os
import re
import subprocess
import sys
import time

HOME = os.path.expanduser("~/MiracikcitTranscribe")
BASE = os.path.expanduser("~/Desktop/WORK 2026/CLAUDE EDITS")
TOPS = ("01. HARD SELL", "03. VLOG & RUMAH", "05. CREATIVE")      # folder baru; 02 / 04 lama dan 06 AI tak disentuh
QUIET_DAYS = 7
CONFIRM_H = 20            # jam antara salinan lengkap dan buang dari Mac
MIN_BYTES = 100 << 20
DAY = 86400.0
HELPER = re.compile(r"^(videos)$", re.I)


def _norm(t):
    return re.sub(r"[^a-z0-9]", "", str(t or "").lower())


def newest(root):
    """mtime terbaru dalam pokok projek (.DS_Store dan fail ._ diabaikan)."""
    top = 0.0
    for d, dirs, fs in os.walk(root):
        for f in fs + dirs:
            if f == ".DS_Store" or f.startswith("._"):
                continue
            try:
                top = max(top, os.lstat(os.path.join(d, f)).st_mtime)
            except OSError:
                pass
    return top


def _editor_open(d):
    st = str(d.get("status") or "")
    if st.lower() == "dibuang":
        return False
    parts = [p for p in (d.get("parts") or []) if isinstance(p, dict)]
    if parts:
        return any(not p.get("final") and str(p.get("status") or "").lower() != "dibuang" for p in parts)
    return not (d.get("final") or "siap" in st.lower())


def studio_reasons(docs, top, name):
    """Sebab ditahan daripada data Studio. docs = [{p, d}] dari `pull`."""
    key = top + "/" + name
    nn = _norm(name)
    R = []
    for x in docs:
        d = x.get("d")
        if not isinstance(d, dict):
            continue
        col = x["p"].split("/")[0]
        folder = str(d.get("folder") or "")
        if col == "editor" and (folder == key or folder.startswith(key + "#r")) and _editor_open(d):
            R.append("editor: tracker %s belum siap" % x["p"])
        elif col == "items" and d.get("stage") in ("toshoot", "shot", "toedit"):
            if folder == key or (folder in ("", top) and len(nn) >= 5 and _norm(d.get("title")) == nn):
                R.append("shoot: kad '%s' (%s)" % (d.get("title"), d.get("stage")))
        elif col == "pov":
            src = str(d.get("src") or "")
            if (key in src) and not src.startswith("/Volumes/") and str(d.get("st") or "") != "siap":
                R.append("pov: %s (%s) guna footage di Mac" % (x["p"], d.get("st")))
        elif col in ("oneshoot", "enhance", "redo"):
            blob = json.dumps(d, ensure_ascii=False)
            idn, nk = _norm(x["p"].split("/", 1)[1]), "edf" + _norm(key)     # id = ed-f-<kunci folder dipendekkan>
            if key in blob or (col != "redo" and len(idn) > 12 and (nk.startswith(idn[:24]) or idn.startswith(nk[:24]))):
                R.append("%s: %s masih ada" % (col, x["p"]))
        elif col == "vo" and str(d.get("folder") or "") == top and _norm(d.get("sub")) == nn and d.get("status") == "perlu":
            R.append("vo: VO belum dirakam")
    return R


def sibuk_umum():
    try:
        import storan_kemas
        return list(storan_kemas.sibuk(os.path.expanduser("~")))
    except Exception as e:
        return ["sibuk tak dapat disemak: %s" % e]


def proses_reasons(name):
    R = []
    if len(_norm(name)) >= 4:
        try:
            out = subprocess.run(["/bin/ps", "-axo", "pid=,command="], capture_output=True, text=True).stdout
            me = str(os.getpid())
            for ln in out.splitlines():
                pid, _, cmd = ln.strip().partition(" ")
                if pid != me and name in cmd and "senyap.py" not in cmd:
                    R.append("proses %s guna %s" % (pid, name))
                    break
        except Exception:
            R.append("proses tak dapat disemak")
    return R


def candidates(raw):
    """Projek dalam TOPS yang ada raw video cukup besar. raw = modul rawfoot."""
    out = []
    for top in TOPS:
        tp = os.path.join(BASE, top)
        if not os.path.isdir(tp):
            continue
        for name in sorted(os.listdir(tp)):
            p = os.path.join(tp, name)
            if name.startswith(".") or HELPER.match(name) or not os.path.isdir(p) or os.path.islink(p):
                continue
            key = top + "/" + name
            if not raw._ok_key(key):
                continue
            out.append((key, top, name, p))
    return out


def evaluate(raw, docs, state, now=None, skip=()):
    """{key: {since, hold, names, senyap, why:[...]}} untuk projek calon yang ada raw video, ditahan atau tidak.
    skip = kunci dalam pelan Studio (Studio yang tentukan, tak dinilai di sini)."""
    now = now or time.time()
    out = {}
    umum = None
    for key, top, name, p in candidates(raw):
        if key in skip:
            continue
        files = raw._files(p)
        gone = (state.get(key) or {}).get("gone")
        if not files and not (gone and (state.get(key) or {}).get("senyap")):
            continue
        if files and sum(f[1] for f in files) < MIN_BYTES and not gone:
            continue
        nw = newest(p)
        why = []
        age = (now - nw) / DAY if nw else 999
        if age < QUIET_DAYS:
            why.append("senyap: diubah %.1f hari lalu" % age)
        why += studio_reasons(docs, top, name)
        if umum is None:
            umum = sibuk_umum()
        why += umum + proses_reasons(name)
        st = state.get(key) or {}
        full = st.get("fullAt") or 0
        tunggu = bool(not why and files and (not full or (now - full / 1000.0) < CONFIRM_H * 3600))
        out[key] = {"since": int(nw * 1000) or int(now * 1000), "hold": bool(why) or tunggu, "names": [name], "senyap": True,
                    "why": why, "tunggu": tunggu}
    return out


def augment(sheet, plan, state, raw, log=None):
    """Tambah projek senyap ke pelan rawfoot (pelan Studio menang). Pulang {key: entri} yang ditambah."""
    docs = sheet.call("pull", since=0).get("docs", [])
    res = evaluate(raw, docs, state, skip=plan)
    add = {}
    for key, e in res.items():
        archived = bool((state.get(key) or {}).get("gone") and (state.get(key) or {}).get("senyap"))
        if e["why"] and not archived:
            if log:
                log.info("Fasa 3 %s ditahan (tiada salinan dibuat): %s", key, "; ".join(e["why"]))
            continue
        add[key] = e
        if log:
            log.info("Fasa 3 %s: %s", key, "ditahan: " + "; ".join(e["why"]) if e["why"] else
                     ("senyap, lulus semua semakan, tunggu %d jam sebelum buang dari Mac" % CONFIRM_H if e["tunggu"] else "senyap, lulus semua semakan"))
    return add


if __name__ == "__main__":      # tanpa ubah apa-apa: jadual semakan semasa
    sys.path.insert(0, HOME)
    import rawfoot
    cfg = json.load(open(os.path.join(HOME, "config.json")))
    import urllib.request

    class Sheet:
        def call(self, action, **kw):
            body = json.dumps(dict(kw, key=cfg["key"], action=action)).encode()
            r = urllib.request.urlopen(urllib.request.Request(cfg["sheet_url"], data=body, headers={"Content-Type": "application/json"}), timeout=120)
            o = json.loads(r.read().decode())
            if not o.get("ok"):
                sys.exit("Gagal: %s" % o.get("error"))
            return o
    plan = (Sheet().call("dget", path="sync/rawplan").get("doc") or {}).get("folders") or {}
    res = evaluate(rawfoot, Sheet().call("pull", since=0).get("docs", []), rawfoot._load(), skip=plan)
    for k in plan:
        print("PELAN STUDIO %s (hold=%s)" % (k, plan[k].get("hold")))
    for k, e in res.items():
        tag = "TAHAN" if e["why"] else "LULUS"
        print("%-8s %s" % (tag, k))
        for w in e["why"]:
            print("           -", w)
