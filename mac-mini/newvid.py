"""newvid.py (14 Dis 2026, Mira lulus lakaran claude.ai/artifact/UC5FZyRJWdj9bBanzEdHua): MAKE NEW VIDEO dalam tab Video.

App tulis newvid/<id> (borang Mira: key, stage, name, title, out[reel|story|photo], type, dir, prod, pid, vo, voId, item). App SAHAJA tulis.
Job nv_go {id, doc} daftarkan projek di sini (newvid_state.json); quick() tunggu Mira siap langkah pertama, kemudian mula SEKALI:
  reel   = W.run_edit_now dengan arahan Mira (sesi Claude, storyboard dulu; draf tetap tunggu Mira okay)
  story  = stories.job_story_auto (0 token)
Langkah pertama: 02 / 03 / 05 = Filter footage SIAP (19 Dis 2026, Mira setuju: tak tunggu Lulus; kuning yang belum diputus tak dipakai). 01 = Enhance siap atau di-skip.
Storyboard: 01 = storyboard dulu, tunggu Mira (kekal). 02 / 03 / 05 = terus draf, tiada storyboard (19 Dis, pelan aliran v5).
POV (tiada Filter) dan 04 = footage dah habis sampai. Projek yang Mira tanda "With VO" tunggu VO siap juga.
HANYA projek dari borang ni. Auto lain (tpbank, stories/_set, Trial) tak disentuh.
nvst/<id> (worker SAHAJA) {st: wait|go|open|error|off, why: footage|filter|enhance|vo, msg, story{st, msg}, at}
"""
import json
import os
import re
import threading
import time

HOME = os.path.dirname(os.path.abspath(__file__))
STATE = os.path.join(HOME, "newvid_state.json")
LOCK = threading.RLock()
ST = {"at": 0.0, "net": {}, "boot": False}
GAP, NET, TUA = 20, 150, 45 * 86400      # saat antara semakan; antara semakan Sheet; projek yang ditinggal lebih 45 hari berhenti dipantau
MAXDIR = 1500


def _now():
    return int(time.time() * 1000)


def _load():
    try:
        return json.load(open(STATE, encoding="utf-8"))
    except Exception:
        return {}


def _save(d):
    tmp = STATE + ".tmp"
    with open(tmp, "w", encoding="utf-8") as fh:
        json.dump(d, fh, ensure_ascii=False)
    os.replace(tmp, STATE)


def _set(i, **kw):
    with LOCK:
        d = _load()
        x = d.setdefault(i, {})
        x.update(kw)
        x["at"] = _now()
        _save(d)
        return dict(x)


def _put(sheet, i, **kw):
    """Simpan dalam Mac dulu, kemudian Sheet. Sheet gagal = dirty, dihantar semula oleh quick()."""
    x = _set(i, dirty=1, **kw)
    try:
        sheet.call("dset", path="nvst/" + i, data={k: x[k] for k in ("st", "why", "msg", "story", "at") if k in x})
        _set(i, dirty=0)
    except Exception:
        pass
    return x


def _doc(sheet, path):
    return sheet.call("dget", path=path).get("doc") or {}


def job_nv_go(inp, sheet, cfg, W):
    """Daftar / daftar semula (retry) / berhenti (off) / buat Story semula (story)."""
    i = re.sub(r"[^A-Za-z0-9_-]", "", str(inp.get("id") or ""))
    if not i:
        raise RuntimeError("id kosong")
    if inp.get("off"):
        if i in _load():
            _put(sheet, i, st="off", msg="", why="")
        return {"id": i, "off": 1}
    old = _load().get(i) or {}
    d = inp.get("doc") if isinstance(inp.get("doc"), dict) else {}
    d = dict(old.get("doc") or {}, **d)
    main, _ = W._edit_main(d.get("stage"))
    stage, name = os.path.basename(main), W._safe_name(d.get("name"))
    out = [o for o in (d.get("out") or []) if o in ("reel", "story", "photo")]
    if not out:
        raise RuntimeError("Tiada jenis video dipilih")
    d.update(stage=stage, name=name, key=stage + "/" + name, out=out)
    if inp.get("story"):
        if old.get("st") != "open":
            raise RuntimeError("Projek ni belum mula")
        _story(i, d, sheet, cfg, W)
        return {"id": i}
    if not os.path.isdir(os.path.join(main, name)):
        W.run_mkfolder({"stage": stage, "name": name}, sheet)
    if old.get("st") in ("go", "open") or (old.get("st") == "wait" and not inp.get("retry")):
        _set(i, doc=d)                       # job yang sama sampai dua kali: jangan mula dua kali
        return {"id": i, "dup": 1}
    ST["net"].pop(i, None)
    _put(sheet, i, doc=d, st="wait", why="footage", msg="", t0=_now())
    return {"id": i}


def _vids(folder):
    import ftapis
    return ftapis.vids(folder)


def _footin(sheet, d):
    """Footage masih dalam perjalanan (AirDrop menunggu / Mac mini sedang simpan)?"""
    it = re.sub(r"[^\w-]", "", str(d.get("item") or ""))
    f = _doc(sheet, "footin/" + it) if it else {}
    return (f.get("status") == "tunggu" and _now() < (f.get("until") or 0)) or (f.get("status") == "proses" and _now() - (f.get("at") or 0) < 3 * 3600e3)


def _filter_ok(sheet, key, vs):
    """Filter siap DAN Mira dah tekan Lulus · Start dalam app Editor (19 Dis petang; ganti "tak tunggu Lulus" pagi 19 Dis).
    Bahagian dibuang / ditanda / dilorek TAK masuk tapis.json `ok` (export). Semua footage mesti dah ditapis."""
    import ftapis
    i = ftapis.sid(key)
    t = _doc(sheet, "ftap/" + i)
    if t.get("status") != "sedia" or t.get("key") != key:
        return False
    s = _doc(sheet, "ftsel/" + i)
    F = t.get("files") or []
    if set(vs) - {f.get("f") for f in F}:
        return False
    if not ftapis.approved(t, s):            # 19 Dis petang (Mira): tunggu Lulus · Start dalam app Editor (ganti "tak tunggu Lulus" pagi tadi)
        return False
    ftapis.export(sheet, key, t, s)          # tapis.json terkini sebelum sesi edit baca
    return True


def ready(i, d, sheet, W):
    """Pulang (sedia, sebab tunggu). None = belum disemak dengan Sheet pusingan ni (jimat panggilan)."""
    folder = os.path.join(W._edit_main(d["stage"])[0], d["name"])
    vs = _vids(folder) if os.path.isdir(folder) else []
    if not vs:
        return False, "footage"
    no = d["stage"][:2]
    pov = d["name"].upper().startswith("POV ")
    tj = os.path.join(folder, "tapis.json")
    sig = os.path.getmtime(tj) if os.path.exists(tj) else 0
    if no == "01":
        import enhance, sbhs
        if enhance._get(sheet, sbhs._sbid(d["key"])).get("st") not in ("done", "skip"):
            return False, "enhance"
    elif no in ("02", "03", "05") and not pov:
        if not sig:
            return False, "filter"
    elif time.time() - max(os.path.getmtime(os.path.join(folder, f)) for f in vs) < 120:
        return False, "footage"
    last = ST["net"].get(i) or (0, 0)
    if last[0] == sig and time.time() - last[1] < NET:
        return None, ""
    ST["net"][i] = (sig, time.time())
    if _footin(sheet, d):
        return False, "footage"
    if no in ("02", "03", "05") and not pov and not _filter_ok(sheet, d["key"], vs):
        return False, "filter"
    if d.get("vo") and "reel" in d["out"]:
        v = _doc(sheet, "vo/" + re.sub(r"[^a-z0-9-]", "", str(d.get("voId") or "")))
        if not (v.get("status") == "siap" or any(x.get("status") == "siap" for x in v.get("vos") or [])):
            return False, "vo"
    return True, ""


def _story(i, d, sheet, cfg, W):
    def run():
        import stories
        try:
            stories.job_story_auto({"key": d["key"]}, sheet, cfg, W)
            _put(sheet, i, story={"st": "ok", "msg": ""})
        except Exception as e:
            m = str(e)[:160]
            if "dah ada" in m:               # Enhance / One Shoot dah buat set untuk projek ni
                _put(sheet, i, story={"st": "ok", "msg": ""})
            else:
                W.log.warning("Make New Video: Story tak jadi (%s): %s", i, m)
                _put(sheet, i, story={"st": "error", "msg": m})
    _put(sheet, i, story={"st": "run", "msg": "", "t0": _now()})
    threading.Thread(target=run, daemon=True).start()


def nota(d):
    """Arahan Mira untuk sesi edit (medan nota_mira, diutamakan)."""
    a = re.sub(r"\s+", " ", str(d.get("dir") or "")).strip()[:MAXDIR]
    p = re.sub(r"\s+", " ", str(d.get("prod") or "")).strip()[:80]
    t = re.sub(r"\s+", " ", str(d.get("title") or d.get("name") or "")).strip()[:80]
    sb = str(d.get("stage") or "")[:2] == "01"     # 19 Dis 2026 (Mira setuju): storyboard kekal untuk Hard Sell sahaja
    return (f"Tajuk: {t}. " + (f"Produk: {p}. " if p else "") + (f"Arahan Mira: {a} " if a else "")
            + ("(Borang Make New Video: buat SATU reel. Storyboard dulu dan tunggu Mira okay sebelum draf.)" if sb else
               "(Borang Make New Video: buat SATU reel. Mira kata terus draf: TIADA storyboard, terus buat draf ke Editor PWA. Draf tetap tunggu Mira semak di Editor.)"))


def start(i, d, sheet, cfg, W):
    import ftapis
    _put(sheet, i, st="go", why="", msg="")      # ditulis SEBELUM sesi dibuka: worker mati di sini = ralat, bukan sesi kedua
    try:
        fresh = _doc(sheet, "newvid/" + i)       # arahan yang Mira ubah selepas hantar
        if not fresh:                            # rekod borang belum sampai ke Sheet: tunggu, jangan buka sesi untuk projek yang tiada borang
            return _put(sheet, i, st="wait", why="")
        if fresh.get("closed"):
            return _put(sheet, i, st="off")
        if ftapis.sid(str(fresh.get("key") or "")) != i or ftapis.sid(d["key"]) != i:
            raise RuntimeError("Folder projek tak sama dengan borang")
        for k in ("dir", "title", "prod", "pid"):
            if k in fresh:
                d[k] = fresh[k]
        _set(i, doc=d)
        if "reel" in d["out"]:
            e = _doc(sheet, "editor/" + ftapis.sid(d["key"]))
            if not (e.get("sessionAt") or e.get("chat") or e.get("parts")):      # Mira dah tekan EDIT NOW sendiri = jangan buka sesi kedua
                q = {"stage": d["stage"], "name": d["name"], "nota": nota(d), "product": d.get("pid") or ""}
                try:
                    W.run_edit_now(q, sheet, cfg)
                except Exception:
                    if not q.get("_opened"):
                        raise
                    W.log.exception("Make New Video: sesi %s dah terbuka, rekod Studio gagal", d["key"])   # jangan tawar Try again
                _set(i, opened=_now())
                W.log.info("Make New Video: %s, sesi storyboard dibuka", d["key"])
        _put(sheet, i, st="open")
    except Exception as ex:
        W.log.exception("Make New Video gagal: %s", i)
        return _put(sheet, i, st="error", msg=str(ex)[:200])
    if "story" in d["out"]:
        _story(i, d, sheet, cfg, W)


def baru_buka(stage, name):
    """EDIT NOW yang Mira tekan sampai sejurus selepas sesi auto dibuka (10 minit) = jangan buka sesi kedua."""
    k = (str(stage or "") + "/" + str(name or "")).lower()
    return any(str((x.get("doc") or {}).get("key") or "").lower() == k and _now() - (x.get("opened") or 0) < 600000 for x in _load().values())


def quick(sheet, cfg, W):
    """Dipanggil setiap pusingan worker. Paling banyak satu projek dimulakan setiap pusingan."""
    if not ST["boot"]:
        ST["boot"] = True
        for i, x in _load().items():
            if x.get("st") == "go":
                _put(sheet, i, st="error", msg="Mac mini restart masa sesi sedang dibuka. Cuba lagi")
            elif (x.get("story") or {}).get("st") == "run":
                _put(sheet, i, story={"st": "error", "msg": "Mac mini restart. Cuba lagi"})
    if time.time() - ST["at"] < GAP:
        return
    ST["at"] = time.time()
    for i, x in _load().items():
        if x.get("dirty"):
            _put(sheet, i)
        if x.get("st") != "wait" or not x.get("doc"):
            continue
        if _now() - (x.get("t0") or 0) > TUA * 1000:
            _put(sheet, i, st="off")
            continue
        try:
            ok, why = ready(i, dict(x["doc"]), sheet, W)
        except Exception as e:
            W.log.warning("Make New Video %s: %s", i, str(e)[:160])
            continue
        if ok:
            start(i, dict(x["doc"]), sheet, cfg, W)
            return
        if ok is False and why != x.get("why"):
            _put(sheet, i, why=why)
