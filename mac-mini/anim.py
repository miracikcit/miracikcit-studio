#!/usr/bin/env python3
"""anim.py (3 Dis 2026, Mira lulus lakaran claude.ai/artifact/HNAhGUhWFSkSLfEcUBAMb7).
Footage B-roll tak cukup = Mira pilih gaya animasi dalam app Editor (kad "Footage tak cukup"), sesi Claude buat animasi.

Data (STUDIO_DATA):
  anim/<edpwa id>     ditulis sesi Claude + worker: rows (ayat tiada footage), status tanya|proses|limit|siap|error|shoot, pct, step, lukis, gerak
  animsel/<edpwa id>  pilihan Mira: style (0-9), mode {i: anim|shoot}, doodle
  settings/animgaya   gaya lalai setiap folder {"03": 7}

Sesi Claude (selepas padan.py check ada bahagian tiada):
  python3 ~/MiracikcitTranscribe/anim.py ask <edpwa id> <beats.json> <plan.json> --stage "03. VLOG & RUMAH" --dir <folder projek> [--title T] [--sb <sb id> --k <video>]
Sesi animasi (dibuka oleh butang Buat animasi, job anim_go):
  anim.py prog <id> <pct> "<langkah>" [--lukis 1/2] [--gerak 0/3]
  anim.py limit <id> "<masa reset>"      limit ChatGPT habis: app tunjuk Tunggu / Guna doodle
  anim.py done <id> ["<nota>"]
  anim.py err <id> "<sebab>"
"""
import json
import os
import re
import sys
import threading
import time

HOME = os.path.dirname(os.path.abspath(__file__))
DESC = os.path.expanduser("~/Movies/B-ROLL LIBRARY/desc.json")
GAYA = ["Doodle pastel", "Paper cut", "Cat air", "Flat vector", "Clay", "3D kartun", "Krayon / pensel", "Anime", "Pixel art", "Line art + coral"]
MODES = ("anim", "shoot")


def _now():
    return int(time.time() * 1000)


def _sid(x):
    return re.sub(r"[^A-Za-z0-9_-]", "", str(x or ""))[:80]


def _get(sheet, path):
    return sheet.call("dget", path=path).get("doc") or {}


def _merge(sheet, path, fields):
    cur = _get(sheet, path)
    cur.update(fields)
    cur["updated"] = _now()
    sheet.call("dset", path=path, data=cur)
    return cur


def _mmss(s):
    s = max(0, int(round(float(s or 0))))
    return f"{s // 60}:{s % 60:02d}"


def bank_for(what):
    """Gaya (nombor) yang dah ada klip animasi untuk benda ni dalam desc.json (kat animasi + medan gaya)."""
    try:
        D = json.load(open(DESC))
    except Exception:
        return []
    words = [w for w in re.findall(r"[a-z0-9]+", str(what or "").lower()) if len(w) > 2]
    if not words:
        return []
    out = set()
    for v in D.values():
        if v.get("kat") != "animasi" or not isinstance(v.get("gaya"), int):
            continue
        d = str(v.get("desc") or "").lower()
        if all(w in d for w in words):
            out.add(v["gaya"])
    return sorted(out)


def ask(sheet, vid, beats_path, plan_path, stage, pdir, title="", sb="", k=""):
    """Tulis anim/<vid> status tanya dari bahagian tiada dalam plan.json. Kad keluar dalam app Editor."""
    B = {int(b["i"]): b for b in json.load(open(beats_path))}
    rows = []
    for p in json.load(open(plan_path)):
        if not p.get("tiada"):
            continue
        b = B.get(int(p["i"]))
        if not b:
            continue
        what = str(p.get("doodle") or p.get("kurang") or p.get("nak") or "").strip()[:40]
        rows.append({"i": int(p["i"]), "t": _mmss(b["s"]), "text": str(b.get("text") or "")[:120], "what": what, "bank": bank_for(what)})
    if not rows:
        print("Tiada bahagian tiada: anim tak ditulis")
        return None
    m = re.match(r"^(\d+)\.", os.path.basename(str(stage)))
    if not m:
        raise SystemExit("--stage mesti nama folder utama, cth \"03. VLOG & RUMAH\"")
    if not title:
        title = str(_get(sheet, "edpwa/" + vid).get("title") or vid)
    dur = max((float(b.get("e") or 0) for b in B.values()), default=0)
    doc = {"vid": vid, "title": title, "folder": m.group(1).zfill(2), "stage": os.path.basename(str(stage)), "dir": os.path.realpath(pdir),
           "dur": round(dur), "rows": rows, "status": "tanya", "pct": 0, "step": "", "msg": "", "created": _now(), "updated": _now()}
    if sb:
        doc.update({"sb": _sid(sb), "k": str(k)[:20]})
    sheet.call("dset", path="anim/" + vid, data=doc)
    print(f"anim/{vid}: {len(rows)} ayat tanya gaya")
    return doc


def job_anim_go(inp, sheet, cfg, w):
    """Butang Buat animasi / Guna doodle / Shoot tambah dalam app Editor. Simpan pilihan, buka sesi Claude (Opus M) kalau ada ayat animasi."""
    vid = _sid(inp.get("id"))
    doc = _get(sheet, "anim/" + vid)
    rows = doc.get("rows") or []
    if not vid or not rows:
        raise RuntimeError("Kad animasi tiada")
    if doc.get("status") == "proses" and _now() - int(doc.get("t0") or 0) < 20 * 60000 and not inp.get("force"):
        return {"anim": vid, "skip": "sedang jalan"}
    try:
        style = int(inp.get("style"))
    except (TypeError, ValueError):
        style = 0
    style = style if 0 <= style < len(GAYA) else 0
    raw = inp.get("mode") if isinstance(inp.get("mode"), dict) else {}
    mode = {str(r["i"]): (raw.get(str(r["i"])) if raw.get(str(r["i"])) in MODES else "anim") for r in rows}
    doodle = bool(inp.get("doodle"))
    sheet.call("dset", path="animsel/" + vid, data={"style": style, "mode": mode, "doodle": doodle, "at": _now(), "updated": _now()})
    if inp.get("def") and re.match(r"^\d{2}$", str(doc.get("folder") or "")):
        _merge(sheet, "settings/animgaya", {doc["folder"]: style})
    n = sum(1 for v in mode.values() if v == "anim")
    if not n:
        _merge(sheet, "anim/" + vid, {"status": "shoot", "pct": 0, "step": "", "msg": ""})
        return {"anim": vid, "shoot": len(mode)}
    main, _ = w._edit_main(doc.get("stage"))
    cara = ("Guna DOODLE PAPER CUT (pc-* + mv, peraturan/VO.md bahagian 'Doodle paper cut (sandaran)') ganti animasi; jangan panggil ChatGPT."
            if doodle else
            f"Buat klip animasi 'ChatGPT lukis, Claude gerak' dalam gaya {style} ({GAYA[style]}); guna klip bank (desc.json kat animasi, gaya {style}) kalau benda sama dah ada.")
    prompt = (f"ANIMASI {vid} (\"{doc.get('title', vid)}\"): footage B-roll tak cukup dan Mira dah pilih dalam app Editor. "
              "Baca ~/.claude/assets/cut-tools/anim/ANIMASI.md dulu. "
              f"Data: python3 ~/MiracikcitTranscribe/studio.py get anim/{vid} (rows = ayat tiada footage, dir = folder projek dengan beats.json / plan.json / project.json) "
              f"dan get animsel/{vid} (mode setiap ayat: anim / shoot). {cara} "
              "Ayat mode shoot: kekal shot umum tempat tu dan tulis dalam kurang (Mira akan shoot). "
              f"Lapor kemajuan dalam app: python3 ~/MiracikcitTranscribe/anim.py prog {vid} <pct> '<langkah>' --lukis a/b --gerak a/b. "
              f"Limit ChatGPT habis: anim.py limit {vid} '<masa reset>' kemudian berhenti. "
              f"Siap: padan.py check + grid, bina semula project, render draf dan semak frame, hantar ke app Editor (make_page.py --refresh), kemudian anim.py done {vid}. "
              f"Gagal: anim.py err {vid} '<sebab>'. Jangan ubah video lain.")
    _merge(sheet, "anim/" + vid, {"status": "proses", "pct": 3, "step": "Buka sesi Claude", "msg": "", "reset": "", "t0": _now(), "style": style,
                                  "doodle": doodle, "lukis": [0, 0 if doodle else sum(1 for r in rows if mode[str(r["i"])] == "anim" and style not in (r.get("bank") or []))],
                                  "gerak": [0, n], "chat": ""})
    try:
        logf = w.open_claude_session(main, f"Animasi · {doc.get('title', vid)}"[:60], prompt, "anim-" + vid, cfg)
    except Exception as e:   # sesi tak terbuka: kad terus tunjuk Cuba lagi, bukan tunggu 45 minit
        _merge(sheet, "anim/" + vid, {"status": "error", "msg": ("Sesi Claude tak terbuka: " + str(e))[:200]})
        raise

    def put(f):
        f = {"chat": f["chat"]} if f.get("chat") else ({"step": f["status"]} if str(f.get("status", "")).startswith("Perlu") else {})
        if f:
            try:   # jangan tulis atas status siap / limit / error yang sesi dah lapor
                cur = _get(sheet, "anim/" + vid)
                if cur.get("status") == "proses":
                    cur.update(f)
                    cur["updated"] = _now()
                    sheet.call("dset", path="anim/" + vid, data=cur)
            except Exception:
                pass
    threading.Thread(target=w._watch_session, args=(sheet, vid, logf), kwargs={"put": put}, daemon=True).start()
    return {"anim": vid, "n": n}


def _frac(s):
    m = re.match(r"^(\d+)/(\d+)$", str(s or ""))
    return [int(m.group(1)), int(m.group(2))] if m else None


if __name__ == "__main__":
    import urllib.request
    CFG = json.load(open(os.path.join(HOME, "config.json")))

    class S:   # sama dengan studio.call (studio.py jalankan CLI sendiri bila diimport, jadi tak diimport)
        def call(self, action, **kw):
            body = json.dumps(dict(kw, key=CFG["key"], action=action)).encode()
            req = urllib.request.Request(CFG["sheet_url"], data=body, headers={"Content-Type": "application/json"})
            with urllib.request.urlopen(req, timeout=60) as r:
                out = json.loads(r.read().decode())
            if not out.get("ok"):
                sys.exit("Gagal: " + str(out.get("error")))
            return out
    a, sh = sys.argv[1:], S()

    def opt(k, d=""):
        return a[a.index(k) + 1] if k in a and a.index(k) + 1 < len(a) else d
    cmd = a[0] if a else ""
    if cmd == "ask" and len(a) >= 4:
        ask(sh, _sid(a[1]), a[2], a[3], opt("--stage"), opt("--dir", os.path.dirname(os.path.abspath(a[3]))), opt("--title"), opt("--sb"), opt("--k"))
    elif cmd == "prog" and len(a) >= 4:
        f = {"status": "proses", "pct": max(0, min(99, int(float(a[2])))), "step": a[3][:120]}
        for k in ("lukis", "gerak"):
            v = _frac(opt("--" + k))
            if v:
                f[k] = v
        _merge(sh, "anim/" + _sid(a[1]), f)
        print("OK")
    elif cmd == "limit" and len(a) >= 3:
        _merge(sh, "anim/" + _sid(a[1]), {"status": "limit", "reset": a[2][:40], "step": "Limit ChatGPT habis"})
        print("OK")
    elif cmd == "done" and len(a) >= 2:
        _merge(sh, "anim/" + _sid(a[1]), {"status": "siap", "pct": 100, "step": "Draf siap", "msg": (a[2] if len(a) > 2 else "")[:200], "doneAt": _now()})
        print("OK")
    elif cmd == "err" and len(a) >= 3:
        _merge(sh, "anim/" + _sid(a[1]), {"status": "error", "msg": a[2][:200]})
        print("OK")
    else:
        print(__doc__)
