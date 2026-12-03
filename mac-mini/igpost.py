"""Trial Reels Auto (30 Nov 2026, Mira lulus lakaran https://claude.ai/artifact/WvtM2qUX7L5Qmj8c6GVajz).

Mac mini post Trial Reels ke IG sendiri, tarik stats, kumpul soalan dari komen, tulis laporan "Apa yang menang"
seminggu sekali. IG SAHAJA. Stats untuk BELAJAR, bukan ads / boost (Mira).

API: Instagram API with Instagram Login (graph.instagram.com). Kunci dalam `ig_accounts.json` (JANGAN masuk repo):
  {"ver": "v23.0", "accounts": {"miracikcit": {"ig_id": "...", "token": "...", "exp": <ms>}, "miracikcitjuga": {...}}}
Tambah / tukar kunci: python3 igpost.py add <akaun> <token>

Doc (koleksi `trauto`):
  trauto/settings  app tulis  {on, paused, cap, grad: auto|manual, capAt, learnSkip: [minggu]}
  trauto/plan      app tulis  {at, items: [{id, k, acc, date, time, cap, block}]}   (3 hari ke depan)
  trauto/hooks     app tulis  {ok: [{week, points, hooks}]}   (laporan yang Mira tekan ✓)
  trauto/status    worker     {at, conn: {acc: {ok, user, exp, err}}, stop: {acc: msg}, last: {acc: ms}}
  trauto/learn     worker     {week, at, status, points, hooks, n}
  trauto/qs        worker     {items: [{t, src, k, at}]}   (soalan dari komen trial)
Hasil setiap post masuk state trial.py (`e.ig[k]`), jadi doc `trials/<id>` kekal ditulis worker sahaja.
"""
import json, os, re, threading, time, urllib.parse, urllib.request, datetime

HOME = os.path.dirname(os.path.abspath(__file__))
ACC_FILE = os.environ.get("IG_ACC") or os.path.join(HOME, "ig_accounts.json")
GRAPH = "https://graph.instagram.com"
RUPLOAD = "https://rupload.facebook.com/ig-api-upload"
BASE = {"miracikcit": 3000, "miracikcitjuga": 150}   # views biasa (sama macam TR_BASE dalam trial.js)
GAP = 60 * 60          # sekurang-kurangnya sejam antara dua auto-post satu akaun
LATE_END = 23          # tiada auto-post selepas 11 malam
STATS_AT = (("d1", 1), ("d3", 3), ("d7", 7))
METRICS = ["views", "reach", "likes", "comments", "saved", "shares", "total_interactions", "ig_reels_avg_watch_time"]
_lock = threading.RLock()
_run = {"busy": False, "t": 0}
_bad = {}              # metrik yang IG tolak: jangan minta lagi


def log(*a):
    print("[igpost]", *a, flush=True)


# ---------- kunci akaun ----------
def accs():
    try:
        return json.load(open(ACC_FILE))
    except Exception:
        return {"ver": "v23.0", "accounts": {}}


def accs_save(d):
    tmp = ACC_FILE + ".tmp"
    with open(tmp, "w") as fh:
        json.dump(d, fh, indent=1)
    os.chmod(tmp, 0o600)
    os.replace(tmp, ACC_FILE)


def _ver():
    return accs().get("ver") or "v23.0"


def _req(method, url, params=None, data=None, headers=None, timeout=120):
    if params:
        url += ("&" if "?" in url else "?") + urllib.parse.urlencode(params)
    body = data
    if isinstance(data, dict):
        body = urllib.parse.urlencode(data).encode()
    req = urllib.request.Request(url, data=body, method=method, headers=headers or {})
    try:
        with urllib.request.urlopen(req, timeout=timeout) as r:
            return json.loads(r.read().decode() or "{}")
    except urllib.error.HTTPError as ex:
        try:
            err = json.loads(ex.read().decode()).get("error") or {}
        except Exception:
            err = {}
        raise IGError(err.get("message") or str(ex), err.get("code"), err.get("error_subcode"))


class IGError(RuntimeError):
    def __init__(self, msg, code=None, sub=None):
        super().__init__(msg)
        self.code, self.sub = code, sub


def api(acc, method, path, **params):
    a = accs()["accounts"].get(acc) or {}
    if not a.get("token"):
        raise IGError("Akaun @%s belum disambung" % acc)
    params["access_token"] = a["token"]
    url = "%s/%s/%s" % (GRAPH, _ver(), path.lstrip("/"))
    if method == "GET":
        return _req("GET", url, params=params)
    return _req("POST", url, data=params)


def add_account(acc, token):
    """Simpan kunci baru: tukar ke kunci 60 hari kalau perlu, baca ig_id + username."""
    d = accs()
    me = _req("GET", "%s/%s/me" % (GRAPH, d.get("ver") or "v23.0"),
              params={"fields": "user_id,username,account_type", "access_token": token})
    exp = int(time.time() * 1000) + 60 * 864e5
    try:   # kunci dari dashboard biasanya dah 60 hari; refresh untuk dapat tarikh luput sebenar
        r = _req("GET", GRAPH + "/refresh_access_token", params={"grant_type": "ig_refresh_token", "access_token": token})
        token, exp = r.get("access_token") or token, int(time.time() * 1000 + int(r.get("expires_in") or 5184000) * 1000)
    except Exception as ex:
        log("refresh masa tambah gagal (biasa untuk kunci baru):", ex)
    d.setdefault("accounts", {})[acc] = {"ig_id": str(me.get("user_id") or me.get("id")), "user": me.get("username"),
                                         "type": me.get("account_type"), "token": token, "exp": int(exp)}
    accs_save(d)
    return d["accounts"][acc]


def refresh_all():
    """Kunci luput 60 hari: perbaharui bila tinggal <15 hari (IG benarkan selepas kunci berumur 24 jam)."""
    d, ch = accs(), False
    for acc, a in (d.get("accounts") or {}).items():
        if a.get("token") and a.get("exp", 0) - time.time() * 1000 < 15 * 864e5:
            try:
                r = _req("GET", GRAPH + "/refresh_access_token", params={"grant_type": "ig_refresh_token", "access_token": a["token"]})
                a["token"] = r["access_token"]
                a["exp"] = int(time.time() * 1000 + int(r.get("expires_in") or 5184000) * 1000)
                a.pop("err", None)
                ch = True
                log("kunci diperbaharui", acc)
            except Exception as ex:
                a["err"] = str(ex)[:200]
                ch = True
    if ch:
        accs_save(d)


# ---------- post ----------
def publish(acc, path, caption, grad="auto", progress=None, before_publish=None):
    """Post satu Trial Reel. Pulang {media, link}. grad auto = IG share ke follower sendiri bila perform."""
    a = accs()["accounts"][acc]
    tp = {"graduation_strategy": "SS_PERFORMANCE" if grad == "auto" else "MANUAL"}
    c = api(acc, "POST", "%s/media" % a["ig_id"], media_type="REELS", upload_type="resumable",
            caption=caption[:2200], trial_params=json.dumps(tp))
    cid = c["id"]
    size = os.path.getsize(path)
    with open(path, "rb") as fh:
        up = _req("POST", c.get("uri") or "%s/%s/%s" % (RUPLOAD, _ver(), cid), data=fh.read(), timeout=900,
                  headers={"Authorization": "OAuth " + a["token"], "offset": "0", "file_size": str(size)})
    if not up.get("success", True):
        raise IGError("Upload video ke IG gagal")
    if progress:
        progress()
    for _ in range(90):     # IG proses video: biasanya 30 s - 3 min
        s = api(acc, "GET", cid, fields="status_code,status")
        if s.get("status_code") == "FINISHED":
            break
        if s.get("status_code") in ("ERROR", "EXPIRED"):
            raise IGError("IG tolak video: " + str(s.get("status") or s.get("status_code")))
        time.sleep(10)
    else:
        raise IGError("IG ambil masa terlalu lama proses video")
    # 3 Dis: simpan masa cubaan sebelum hantar arahan terbit.
    if before_publish:
        before_publish()
    m = api(acc, "POST", "%s/media_publish" % a["ig_id"], creation_id=cid)
    mid = m["id"]
    link = ""
    try:
        link = api(acc, "GET", mid, fields="permalink").get("permalink") or ""
    except Exception:
        pass
    return {"media": mid, "link": link}


def insights(acc, mid):
    want = [x for x in METRICS if x not in _bad]
    out = {}
    try:
        r = api(acc, "GET", "%s/insights" % mid, metric=",".join(want))
    except IGError as ex:      # satu metrik tak disokong = semua gagal; cuba satu-satu sekali
        log("insights pukal gagal, cuba satu-satu:", ex)
        r = {"data": []}
        for x in want:
            try:
                r["data"] += api(acc, "GET", "%s/insights" % mid, metric=x).get("data") or []
            except IGError:
                _bad[x] = 1
    for it in r.get("data") or []:
        v = (it.get("values") or [{}])[0].get("value")
        if v is None:
            v = (it.get("total_value") or {}).get("value")
        out[it.get("name")] = v
    return out


QWORD = re.compile(r"\?|\b(mana|berapa|camne|macam ?mana|boleh|beli|link|harga|kat ?mana|ada tak|nak tanya|apa nama|brand|size|order)\b", re.I)


def comments(acc, mid):
    try:
        r = api(acc, "GET", "%s/comments" % mid, fields="text,timestamp", limit=50)
    except IGError as ex:
        log("komen gagal", mid, ex)
        return []
    return [c.get("text", "") for c in r.get("data") or [] if QWORD.search(c.get("text") or "")]


# ---------- tick ----------
def _now():
    return datetime.datetime.now()


def _dget(sheet, p):
    try:
        return sheet.call("dget", path=p).get("doc") or {}
    except Exception:
        return {}


def _status(sheet, **kw):
    cur = _dget(sheet, "trauto/status")
    for k, v in kw.items():
        if isinstance(v, dict) and isinstance(cur.get(k), dict):
            cur[k].update(v)
            cur[k] = {a: b for a, b in cur[k].items() if b is not None}
        else:
            cur[k] = v
    cur["at"] = int(time.time() * 1000)
    try:
        sheet.call("dset", path="trauto/status", data=cur)
    except Exception as ex:
        log("status gagal", ex)
    return cur


def conn_state():
    out = {}
    for acc, a in (accs().get("accounts") or {}).items():
        out[acc] = {"ok": bool(a.get("token")) and not a.get("err"), "user": a.get("user"), "exp": a.get("exp"), "err": a.get("err")}
    return out


def post_due(sheet, W, st_all):
    import trial
    sets = _dget(sheet, "trauto/settings")
    if not sets.get("on") or sets.get("paused"):
        return
    plan = _dget(sheet, "trauto/plan")
    if not plan.get("items"):
        return
    status = _dget(sheet, "trauto/status")
    stop, last = status.get("stop") or {}, status.get("last") or {}
    conn = accs().get("accounts") or {}
    now = _now()
    if now.hour >= LATE_END:
        return
    today, hm = now.strftime("%Y-%m-%d"), now.strftime("%H:%M")
    done_acc = set()
    for it in sorted(plan["items"], key=lambda x: (x.get("date", ""), x.get("time", ""))):
        acc, eid, k = it.get("acc"), it.get("id"), it.get("k")
        if it.get("date") != today or (it.get("time") or "99") > hm or it.get("block") or acc in done_acc:
            continue
        if acc not in conn or stop.get(acc) or time.time() * 1000 - (last.get(acc) or 0) < GAP * 1000:
            continue
        e = (st_all or {}).get(eid)
        if not e or e.get("gone") or e.get("cleared"):
            continue
        g = (e.get("ig") or {}).get(k) or {}
        # 3 Dis: hasil terbit yang belum pasti hanya boleh dicuba semula secara manual.
        if g.get("pubTried") or g.get("st") in ("posted", "posting", "check", "manual"):
            continue
        if g.get("st") == "error" and (g.get("tries", 0) >= 2 or time.time() * 1000 - g.get("at", 0) < 30 * 60e3):
            continue
        s = (e.get("steps") or {}).get(k) or {}
        path = os.path.join(trial.OUT, s.get("file") or "")
        if s.get("st") != "ready" or not s.get("file") or not os.path.exists(path):
            continue
        done_acc.add(acc)
        trial.ig_set(sheet, eid, k, st="posting", at=int(time.time() * 1000), acc=acc)
        pub_tried = False

        def before_publish():
            nonlocal pub_tried
            at = int(time.time() * 1000)
            if not trial.ig_set(sheet, eid, k, pubTried=at, at=at):
                raise RuntimeError("Cubaan terbit tak dapat direkod")
            pub_tried = True

        try:
            r = publish(acc, path, it.get("cap") or e.get("title") or "", sets.get("grad") or "auto",
                        progress=lambda: trial.ig_set(sheet, eid, k, at=int(time.time() * 1000)),
                        before_publish=before_publish)
            try:
                dur = trial.probe(path)[2]
            except Exception:
                dur = 0   # 3 Dis: dah terbit; jangan jadikan "check" sebab probe gagal
            trial.ig_set(sheet, eid, k, st="posted", media=r["media"], link=r["link"], at=int(time.time() * 1000), acc=acc, dur=round(dur, 1), tries=0, err=None)
            _status(sheet, last={acc: int(time.time() * 1000)}, fails={acc: 0})
            log("posted", eid, k, acc, r["media"])
        except Exception as ex:
            definite = isinstance(ex, IGError) and ex.code is not None   # 3 Dis: IG jawab dengan kod ralat = memang tak terbit
            if pub_tried and not definite:
                trial.ig_set(sheet, eid, k, st="check", err=("Semak di Instagram dahulu: " + str(ex))[:220],
                             at=int(time.time() * 1000))
                log("perlu semak post", eid, k, acc, ex)
                continue
            tries = g.get("tries", 0) + 1
            trial.ig_set(sheet, eid, k, st="error", err=str(ex)[:220], at=int(time.time() * 1000), acc=acc, tries=tries, pubTried=None)
            fails = ((_dget(sheet, "trauto/status").get("fails") or {}).get(acc) or 0) + 1
            kw = {"fails": {acc: fails}}
            if fails >= 2:     # pagar: IG tolak 2 kali berturut-turut = berhenti untuk akaun ni
                kw["stop"] = {acc: "IG tolak 2 kali: " + str(ex)[:160]}
                try:
                    W.push_send(sheet, "Trial Reels berhenti", "@%s: IG tolak 2 kali. Buka Studio > To Publish." % acc)
                except Exception:
                    pass
            _status(sheet, **kw)
            log("gagal post", eid, k, ex)


def pull_stats(sheet, st_all):
    import trial
    now = time.time() * 1000
    for eid, e in (st_all or {}).items():
        for k, g in (e.get("ig") or {}).items():
            if g.get("st") != "posted" or not g.get("media"):
                continue
            stats = g.get("stats") or {}
            for key, days in STATS_AT:
                if key in stats or now - g.get("at", now) < days * 864e5:
                    continue
                try:
                    m = insights(g["acc"], g["media"])
                except Exception as ex:
                    log("stats gagal", eid, k, ex)
                    break
                aw = m.get("ig_reels_avg_watch_time")
                if aw and g.get("dur"):
                    m["pct"] = round(min(100, aw / 1000 / g["dur"] * 100))
                m["t"] = int(now)
                stats[key] = m
                upd = {"stats": stats}
                if key == "d3":
                    upd["win"] = 1 if (m.get("views") or 0) >= BASE.get(g["acc"], 3000) else 0
                    qs = comments(g["acc"], g["media"])
                    if qs:
                        add_qs(sheet, qs, e.get("title") or eid, k)
                trial.ig_set(sheet, eid, k, **upd)
                break   # satu tetingkap setiap tick, setiap langkah
    trial.check_c(sheet, BASE)


def add_qs(sheet, qs, src, k):
    d = _dget(sheet, "trauto/qs")
    items = d.get("items") or []
    seen = {re.sub(r"\W", "", x.get("t", "").lower()) for x in items}
    for q in qs:
        n = re.sub(r"\W", "", q.lower())
        if n and n not in seen:
            items.append({"t": q[:300], "src": src, "k": k, "at": int(time.time() * 1000)})
            seen.add(n)
    try:
        sheet.call("dset", path="trauto/qs", data={"items": items[-80:]})
    except Exception as ex:
        log("qs gagal", ex)


# ---------- belajar seminggu sekali (Ahad malam) ----------
def _week(d=None):
    d = d or _now()
    y, w, _ = d.isocalendar()
    return "%d-W%02d" % (y, w)


def rows_for_learn(st_all):
    out = []
    for eid, e in (st_all or {}).items():
        for k, g in (e.get("ig") or {}).items():
            s3 = (g.get("stats") or {}).get("d3")
            if not s3:
                continue
            hook = e.get("hook0") if k == "zoom" else (e.get("hooks") or {}).get(k) or (e.get("hook2") if k == "hook" else "")
            t = datetime.datetime.fromtimestamp(g.get("at", 0) / 1000)
            out.append({"video": e.get("title"), "langkah": k, "hook": hook or "", "akaun": g.get("acc"), "saat": g.get("dur"),
                        "jam": t.strftime("%H:%M"), "hari": t.strftime("%a"), "views": s3.get("views"), "tonton_pct": s3.get("pct"),
                        "saves": s3.get("saved"), "shares": s3.get("shares"), "biasa": BASE.get(g.get("acc"), 3000)})
    return out


LEARN_PROMPT = """Kau bantu Mira (@miracikcit, content creator Malaysia) belajar dari Trial Reels Instagram dia.
Trial Reel = IG tunjuk pada BUKAN follower dahulu. Data ni untuk BELAJAR buat video dan hook yang lebih baik, BUKAN untuk ads atau boost.
Jangan cadang boost / ads / bayar.

Setiap baris = satu trial reel selepas 3 hari. langkah: zoom = video sama dizoom (hook asal), hook/hookb/hookc = hook baru,
hookx = peluang kedua. "biasa" = views biasa akaun tu. tonton_pct = purata masa tonton / panjang video.

DATA (JSON):
{data}

Tulis dalam Bahasa Melayu santai yang mudah (Mira bukan orang teknikal), ayat pendek, nombor sebenar dari data.
Jawab JSON sahaja:
{{"points": ["3 hingga 5 dapatan paling berguna, satu ayat setiap satu, sebut nombor"],
  "hooks": ["sehingga 6 hook dari data yang menang (views >= biasa atau tonton_pct tinggi), salin tepat"],
  "avoid": ["sehingga 3 corak hook / video yang kalah, satu ayat"]}}"""


def learn(sheet, W, force=False):
    now = _now()
    wk = _week(now)
    cur = _dget(sheet, "trauto/learn")
    if not force and (cur.get("week") == wk or now.weekday() != 6 or now.hour < 21):
        return None
    import trial
    rows = rows_for_learn(trial.load() or {})
    if len(rows) < 5 and not force:
        sheet.call("dset", path="trauto/learn", data=dict(cur, week=wk, status="sikit", n=len(rows), at=int(time.time() * 1000)))
        return None
    cfg = W.load_cfg()
    rows = sorted(rows, key=lambda r: -(r.get("views") or 0))[:120]
    j = W.run_claude(LEARN_PROMPT.format(data=json.dumps(rows, ensure_ascii=False)), cfg)["json"]
    doc = {"week": wk, "at": int(time.time() * 1000), "status": "baru", "n": len(rows),
           "points": [str(x) for x in (j.get("points") or [])][:5], "hooks": [str(x) for x in (j.get("hooks") or [])][:6],
           "avoid": [str(x) for x in (j.get("avoid") or [])][:3]}
    sheet.call("dset", path="trauto/learn", data=doc)
    try:
        W.push_send(sheet, "Apa yang menang minggu ni", "Laporan Trial Reels dah siap. Buka Studio > To Publish.")
    except Exception:
        pass
    return doc


def approved(sheet):
    """Laporan yang Mira lulus (✓): dibaca oleh penulis hook Trial B dan skrip."""
    d = _dget(sheet, "trauto/hooks")
    ok = d.get("ok") or []
    pts, hk, av = [], [], []
    for x in ok[-4:]:
        pts += x.get("points") or []
        hk += x.get("hooks") or []
        av += x.get("avoid") or []
    return {"points": pts[-10:], "hooks": hk[-12:], "avoid": av[-6:]}


# 3 Dis: pulihkan status tersangkut walaupun auto-post dimatikan.
def _expire_posting(sheet, trial, st_all):
    now = int(time.time() * 1000)
    for eid, e in st_all.items():
        for k, g in (e.get("ig") or {}).items():
            if g.get("st") == "posting" and now - g.get("at", 0) > 30 * 60e3:
                # pubTried ada = arahan terbit mungkin dah sampai IG: minta Mira semak dulu
                changes = dict(st="check", err="Tergendala. Semak IG dulu, kemudian Try again", tries=2, at=now) if g.get("pubTried") \
                    else dict(st="error", err="Tergendala, tekan Try again", tries=2, at=now)
                trial.ig_set(sheet, eid, k, **changes)


def tick(sheet, W):
    import trial
    with _lock:
        _expire_posting(sheet, trial, trial.load() or {})
        try:
            refresh_all()
        except Exception as ex:
            log("refresh gagal", ex)
        cs = conn_state()
        if cs != _run.get("conn") or time.time() - _run.get("ct", 0) > 6 * 3600:   # tulis bila berubah (atau 6 jam sekali)
            _status(sheet, conn=cs)
            _run.update(conn=cs, ct=time.time())
        if not cs:
            return
        post_due(sheet, W, trial.load() or {})
        pull_stats(sheet, trial.load() or {})
        try:
            learn(sheet, W)
        except Exception as ex:
            log("learn gagal", ex)


def quick(sheet, W):
    """Dipanggil dari gelung worker: setiap 5 minit, thread sendiri."""
    if _run["busy"] or time.time() - _run["t"] < 300:
        return
    _run.update(busy=True, t=time.time())

    def go():
        try:
            tick(sheet, W)
        except Exception as ex:
            log("tick gagal", ex)
        finally:
            _run["busy"] = False
    threading.Thread(target=go, daemon=True).start()


# ---------- job dari app ----------
def job_ig_retry(inp, sheet, cfg, W):
    """Butang Cuba lagi: kosongkan ralat langkah dan buka semula akaun yang berhenti."""
    import trial
    eid, k, acc = inp.get("id"), inp.get("k"), inp.get("acc")
    if eid and k:
        # 3 Dis: hanya permintaan manual buang tanda cubaan terbit.
        trial.ig_set(sheet, eid, k, only_st=("error", "check"), st=None, err=None, tries=0, pubTried=None)
    if acc:
        _status(sheet, stop={acc: None}, fails={acc: 0})
    _run["t"] = 0
    return {"ok": True}


def job_ig_manual(inp, sheet, cfg, W):
    """Butang Post sendiri: Mira post dalam app IG, langkah ni tak akan auto-post lagi."""
    import trial
    trial.ig_set(sheet, inp["id"], inp["k"], st="manual", err=None)
    return {"ok": True}


def job_ig_learn(inp, sheet, cfg, W):
    return {"ok": True, "doc": learn(sheet, W, force=True)}


if __name__ == "__main__":
    import sys
    if len(sys.argv) >= 4 and sys.argv[1] == "add":
        print(json.dumps({k: v for k, v in add_account(sys.argv[2], sys.argv[3]).items() if k != "token"}, indent=1))
    elif len(sys.argv) >= 2 and sys.argv[1] == "who":
        for acc, a in accs().get("accounts", {}).items():
            print(acc, a.get("user"), a.get("type"), "luput", time.strftime("%Y-%m-%d", time.localtime(a.get("exp", 0) / 1000)))
    elif len(sys.argv) >= 4 and sys.argv[1] == "test":   # python3 igpost.py test <akaun> <fail.mp4> [caption]
        print(publish(sys.argv[2], sys.argv[3], sys.argv[4] if len(sys.argv) > 4 else "Ujian"))
    elif len(sys.argv) >= 4 and sys.argv[1] == "stats":  # python3 igpost.py stats <akaun> <media_id>
        print(insights(sys.argv[2], sys.argv[3]))
    else:
        print(__doc__)
