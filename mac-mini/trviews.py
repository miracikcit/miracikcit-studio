#!/usr/bin/env python3
"""Bacaan views Trial Reels setiap Ahad (3 Dis 2026, Mira lulus lakaran v3).

Meta tak bagi verify, jadi tiada API. Tugasan berjadual Claude (Ahad malam, Claude in Chrome) buka IG web setiap akaun,
baca views reel trial, dan guna skrip ni untuk baca senarai + tulis hasil. 0 token dalam skrip ni.

  python3 ~/MiracikcitTranscribe/trviews.py list            # trial yang dah dipost (28 hari lepas), JSON
  python3 ~/MiracikcitTranscribe/trviews.py set <id|k> <views> [likes] [link]
  python3 ~/MiracikcitTranscribe/trviews.py q <id|k> "<soalan dari komen, teks sahaja>"
  python3 ~/MiracikcitTranscribe/trviews.py learn '<json {"points":[],"hooks":[],"avoid":[]}>'
  python3 ~/MiracikcitTranscribe/trviews.py fail "<sebab ringkas>"     # bacaan tak jadi (IG log keluar dll.)
  python3 ~/MiracikcitTranscribe/trviews.py done [akaun ...]           # tanda bacaan minggu ni siap

Doc: `trauto/views` {items: {"id|k": {views, likes, link, at}}, okAt, acc: [..], err: {at, msg}}  (app baca: trVw dalam trial.js)
     `trauto/qs` {items: [{t, src, k, at}]}   `trauto/learn` {week, at, status: "baru", points, hooks, avoid, n}
"""
import json, os, re, sys, time, urllib.request

HOME = os.path.dirname(os.path.abspath(__file__))
_cfg = os.path.join(HOME, "config.json")
cfg = json.load(open(_cfg if os.path.exists(_cfg) else os.path.expanduser("~/MiracikcitTranscribe/config.json")))


def call(action, **kw):
    body = json.dumps(dict(kw, key=cfg["key"], action=action)).encode()
    req = urllib.request.Request(cfg["sheet_url"], data=body, headers={"Content-Type": "application/json"})
    with urllib.request.urlopen(req, timeout=60) as r:
        out = json.loads(r.read().decode())
    if not out.get("ok"):
        sys.exit("Gagal: " + str(out.get("error")))
    return out

BASE = {"miracikcit": 3000, "miracikcitjuga": 150}
KEYS = ("zoom", "hook", "hookb", "hookc", "hookx")
LBL = {"zoom": "Trial A zoom", "hook": "Trial B1", "hookb": "Trial B2", "hookc": "Trial B3", "hookx": "Trial C"}


def dget(path):
    return call("dget", path=path).get("doc") or {}


def now():
    return int(time.time() * 1000)


def hook_of(t, k):
    return t.get("hook2", "") if k == "hook" else (t.get("hooks") or {}).get(k, "")


def rows(days=28, all_=False):
    """Semua langkah trial yang ditanda posted dalam `days` hari lepas."""
    lim = now() - days * 86400000
    docs = [x for x in call("pull", since=0).get("docs", []) if x.get("d")]
    col = lambda c: [dict(x["d"], id=x["p"][len(c):]) for x in docs if x["p"].startswith(c)]
    trials = {t["id"]: t for t in col("trials/")}
    views = dget("trauto/views").get("items") or {}
    out = []
    for m in col("trialmeta/"):
        t = trials.get(m.get("id")) or {}
        for k in KEYS:
            s = (m.get("p") or {}).get(k) or {}
            if not s.get("posted") or (s.get("at") or 0) < lim:
                continue
            key = "%s|%s" % (m.get("id"), k)
            v = views.get(key) or {}
            # 11 Dis 2026 (Mira: baca bila tekan): hanya trial yang dah 3 hari, dan sekali sahaja setiap trial
            if not all_ and (now() - (s.get("at") or 0) < 3 * 86400000 or v.get("views") is not None):
                continue
            out.append({"key": key, "langkah": LBL[k], "akaun": s.get("acc") or m.get("acc") or "?",
                        "dipost": time.strftime("%Y-%m-%d %H:%M", time.localtime((s.get("at") or 0) / 1000)),
                        "tajuk": t.get("title") or m.get("id"), "hook_asal": t.get("hook0") or "",
                        "hook_video": hook_of(t, k) if k != "zoom" else "(sama dengan asal, zoom 1.05x)",
                        "caption_mula": s.get("cap") or "", "views_lama": v.get("views"), "link": v.get("link") or ""})
    out.sort(key=lambda r: r["dipost"])
    return out


def num(x):
    """'1,234' / '1.5K' / '2.1M' / '12 rb' -> int. Bukan nombor = None (jangan simpan 0 palsu)."""
    m = re.fullmatch(r"\s*([\d.,]+)\s*([kKmM]|rb|ribu|juta)?\s*", str(x))
    if not m:
        return None
    n, u = m.group(1), (m.group(2) or "").lower()
    if u:
        try:
            return int(float(n.replace(",", ".")) * (1000000 if u in ("m", "juta") else 1000))
        except ValueError:
            return None
    d = re.sub(r"[.,]", "", n)
    return int(d) if d else None


def main(a):
    cmd = a[0] if a else ""
    if cmd == "want":
        # 11 Dis 2026 (Mira): tugasan malam jalan HANYA bila Mira tekan Baca views dalam Studio, atau suis Auto Ahad hidup + hari Ahad.
        st = dget("trauto/settings")
        ok = dget("trauto/views").get("okAt") or 0
        req = st.get("viewsReq") or 0
        sun = time.localtime().tm_wday == 6 and st.get("viewsAuto") is not False and now() - ok > 20 * 3600000
        print("yes" if (req > ok or sun) and rows() else "no")
    elif cmd == "list":
        print(json.dumps(rows(), ensure_ascii=False, indent=1))
    elif cmd == "set" and len(a) >= 3:
        d = dget("trauto/views")
        it = d.get("items") or {}
        v = num(a[2])
        if v is None or not re.fullmatch(r"[\w.-]+\|(zoom|hook|hookb|hookc|hookx)", a[1]):
            sys.exit("Gagal: views mesti nombor (cth 1234 atau 1.5K) dan kunci mesti <id>|<langkah>")
        cur = dict(it.get(a[1]) or {})
        cur.update(views=v, at=now())
        if len(a) > 3 and num(a[3]) is not None:
            cur["likes"] = num(a[3])
        it = {k: x for k, x in it.items() if now() - (x.get("at") or 0) < 150 * 86400000}   # doc kekal kecil
        if len(a) > 4 and a[4].startswith("https://www.instagram.com/"):
            cur["link"] = a[4]
        it[a[1]] = cur
        d["items"] = it
        call("dset", path="trauto/views", data=d)
        print("OK", a[1], cur["views"])
    elif cmd == "q" and len(a) >= 3:
        d = dget("trauto/qs")
        items = d.get("items") or []
        seen = {re.sub(r"\W", "", x.get("t", "").lower()) for x in items}
        t = a[2].strip()[:300]
        if t and re.sub(r"\W", "", t.lower()) not in seen:
            items.append({"t": t, "src": a[1].split("|")[0], "k": a[1].split("|")[-1], "at": now()})
            call("dset", path="trauto/qs", data={"items": items[-80:]})
        print("OK")
    elif cmd == "learn" and len(a) >= 2:
        j = json.loads(a[1])
        doc = {"week": "%d-W%02d" % tuple(__import__("datetime").date.today().isocalendar())[:2], "at": now(), "status": "baru", "n": int(j.get("n") or 0),
               "points": [str(x) for x in (j.get("points") or [])][:5], "hooks": [str(x) for x in (j.get("hooks") or [])][:6],
               "avoid": [str(x) for x in (j.get("avoid") or [])][:3]}
        call("dset", path="trauto/learn", data=doc)
        print("OK laporan", doc["week"])
    elif cmd == "fail" and len(a) >= 2:
        d = dget("trauto/views")
        d["err"] = {"at": now(), "msg": a[1][:200]}
        call("dset", path="trauto/views", data=d)
        print("OK")
    elif cmd == "done":
        d = dget("trauto/views")
        d["okAt"] = now()
        d["acc"] = a[1:]
        d.pop("err", None)
        call("dset", path="trauto/views", data=d)
        print("OK")
    else:
        sys.exit(__doc__)


if __name__ == "__main__":
    main(sys.argv[1:])
