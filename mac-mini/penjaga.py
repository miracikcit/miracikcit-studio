"""Penjaga malam (13 Dis 2026, Mira). Kod biasa, 0 token. Dipanggil di hujung kemas_malam.py (23:30).
Semak benda yang dulu hanya dijumpai bila Mira sendiri nampak, tulis ke Studio doc sync/penjaga {at, n, items:[{k, n, t}]}.
TIADA apa dibaiki sendiri; skrip ni hanya baca Sheet dan tulis satu doc tu. Home tunjuk baris merah hanya bila n > 0.
`python3 penjaga.py --lihat` = cetak sahaja, tak tulis.
"""
import json, os, re, sys, time

HOME = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HOME)
SIAP = os.path.expanduser("~/Desktop/WORK 2026/CLAUDE EDITS/00. SIAP POST")
HAD = 50000                    # satu kotak Sheet = 50,000 aksara
PHONE = 2621440                # had simpanan Studio dalam iPhone (aksara)
TAB = {"PRODUCTS": (6, 10, 20), "NON": (3, 7, 15)}     # lajur tick scheduled, tick posted, jadual (sama macam SH dalam js/core/sheet.js)


def _t(v):
    return str(v or "").strip()


def _ya(v):
    return _t(v).upper() == "TRUE"


def _tarikh(v):
    v = _t(v)
    m = re.match(r"(\d{4})-(\d{1,2})-(\d{1,2})", v)
    if m:
        return "%s-%02d-%02d" % (m[1], int(m[2]), int(m[3]))
    m = re.match(r"(\d{1,2})/(\d{1,2})/(\d{4})", v)
    return "%s-%02d-%02d" % (m[3], int(m[2]), int(m[1])) if m else ""


def baris(prod, non):
    """Semua baris video: {tab,row,name,vid,date,time,acc,status}. Nama produk = baris pertama kumpulan (ada nombor dalam lajur A)."""
    out, nama = [], ""
    for tab, vals in (("PRODUCTS", prod), ("NON", non)):
        c = TAB[tab][2]
        for i, r in enumerate(vals):
            if i < 4:
                continue
            r = list(r) + [""] * (26 - len(r))
            if tab == "PRODUCTS":
                if _t(r[0]):
                    nama = _t(r[1])
                vid = _t(r[4])
                if not vid:
                    continue
            else:
                nama, vid = _t(r[1]), ""
                if not nama:
                    continue
            out.append({"tab": tab, "row": i + 1, "name": nama, "vid": vid, "date": _tarikh(r[c]), "time": _t(r[c + 1])[:5], "acc": _t(r[c + 2]),
                        "status": _t(r[c + 5]).lower(), "dijadual": any(_ya(x) for x in r[TAB[tab][0]:TAB[tab][0] + 4])})
    return out


def lbl(r):
    return r["name"] + (" VID " + r["vid"] if r["vid"] else "")


def jadual(R, hari):
    """Dua video pada masa + akaun yang sama, dan dua POV pada hari yang sama (hari ni ke depan)."""
    slot, pov, out = {}, {}, []
    for r in R:
        if not r["date"] or r["date"] < hari or r["status"] in ("posted", "excluded"):
            continue
        if r["time"]:
            slot.setdefault((r["date"], r["time"], r["acc"]), []).append(r)
        if r["tab"] == "NON" and re.match(r"POV\b", r["name"], re.I):
            pov.setdefault(r["date"], []).append(r)
    for (d, t, a), l in sorted(slot.items()):
        if len(l) > 1:
            out.append({"k": "jadual", "n": len(l), "t": "%s %s @%s: %s" % (d, t, a, " + ".join(map(lbl, l))), "d": d, "h": t, "a": a, "v": [lbl(r) for r in l], "rows": [[r["tab"], r["row"]] for r in l]})
    for d, l in sorted(pov.items()):
        if len(l) > 1:
            out.append({"k": "pov", "n": len(l), "t": "%s: %s" % (d, " + ".join(map(lbl, l))), "d": d, "v": [lbl(r) for r in l], "rows": [[r["tab"], r["row"]] for r in l]})
    return out


def kongsi(R, rows, files):
    """Dua fail final dalam 00. SIAP POST yang menunjuk ke satu baris Sheet, dan dua baris Sheet untuk video yang sama."""
    out, ke = [], {}
    for f in files:
        x = rows.get(f)
        if isinstance(x, dict):
            k = (x.get("tab"), _t(x.get("name")).lower(), _t(x.get("vid"))) if x.get("vid") else (x.get("tab"), x.get("row"))
            ke.setdefault(k, []).append(f)
    out += [{"k": "kad", "n": len(l), "t": " + ".join(sorted(l))} for l in ke.values() if len(l) > 1]
    sama = {}
    for r in R:
        if r["status"] != "posted":
            sama.setdefault((r["tab"], r["name"].lower(), r["vid"]), []).append(r)
    out += [{"k": "kad", "n": len(l), "t": "%s is in the Sheet %d times (rows %s)" % (lbl(l[0]), len(l), ", ".join(str(r["row"]) for r in l)), "rows": [[r["tab"], r["row"]] for r in l]}
            for l in sama.values() if len(l) > 1]
    return out


def gantung(docs, yatim, now):
    """Kerja yang bertanda jalan terlalu lama. Had 3 jam: final dan draf paling panjang pun siap sebelum tu."""
    import pulih
    out, lama = [], 3 * 3600e3
    for j in yatim:
        if now - float(j.get("created") or now) > lama:
            out.append({"k": "gantung", "n": 1, "t": "Mac mini job: %s" % j.get("type")})
    for x in docs:
        p, d = x["p"], x["d"]
        last = max([float(v) for v in (d.get("updated"), d.get("at"), d.get("asked"), d.get("finAt"), (d.get("draft") or {}).get("at") if isinstance(d.get("draft"), dict) else 0)
                    if isinstance(v, (int, float))] or [0])
        if now - last > lama and pulih.betul(p, d, lambda *a, **k: False):
            out.append({"k": "gantung", "n": 1, "t": _t(d.get("title") or d.get("name") or p)[:60], "p": p})
    return out


def had(docs):
    """Rekod yang hampir tak muat dalam satu kotak Sheet (bila penuh, simpanan seterusnya ditolak)."""
    return [{"k": "had", "n": round(n / HAD * 100), "t": "%s %d%%" % (_t(x["d"].get("title") or x["d"].get("name") or x["p"])[:50], round(n / HAD * 100)), "p": x["p"]}
            for x in docs for n in [len(json.dumps(x["d"], ensure_ascii=False, separators=(",", ":")))] if n > 0.9 * HAD]


def phone(docs):
    n = sum(len(x["p"]) + len(json.dumps(x["d"], ensure_ascii=False, separators=(",", ":"))) + 4 for x in docs)
    pct = round(n / PHONE * 100)
    return [{"k": "phone", "n": pct, "t": "%d%%" % pct}] if pct >= 70 else [], pct


def repo():
    import samakan
    salin, ubah, rahsia = samakan.semak()
    return [{"k": "kod", "n": len(l), "t": ", ".join(l)[:160]} for l in (salin, ubah, rahsia) if l]


def jalan(sheet, say=print, lihat=False):
    now = time.time() * 1000
    hari = time.strftime("%Y-%m-%d")
    docs = [x for x in sheet.call("pull", since=0, skip=["edx/"]).get("docs", []) if isinstance(x.get("d"), dict)]
    R = baris(*(sheet.call("get_values", range=r)["payload"]["values"] for r in ("PRODUCTS!A1:Z", "'NON PRODUCT'!A1:U")))
    try:
        rows = json.load(open(os.path.join(HOME, "cache", "final_rows.json")))
    except Exception:
        rows = {}
    files = [f for f in os.listdir(SIAP) if f.lower().endswith(".mp4")] if os.path.isdir(SIAP) else []
    items, pct = [], 0
    for nama, f in (("jadual", lambda: jadual(R, hari)), ("kad", lambda: kongsi(R, rows, files)),
                    ("gantung", lambda: gantung(docs, sheet.call("jorphan").get("jobs", []), now)),
                    ("had", lambda: had(docs)), ("kod", repo)):
        try:
            items += f()
        except Exception as e:      # satu semakan rosak tak matikan yang lain, tapi jangan senyap
            items.append({"k": "rosak", "n": 1, "t": "Semakan %s: %s" % (nama, str(e)[:80])})
    ph, pct = phone(docs)
    items += ph
    out = {"at": int(now), "n": len(items), "items": items[:40], "phone": pct}
    for x in items:
        say("Penjaga:", x["k"], "|", x["t"])
    say("Penjaga: %d jumpa, simpanan phone %d%%" % (len(items), pct))
    if not lihat:
        sheet.call("dset", path="sync/penjaga", data=dict(out, updated=int(now)))
    return out


if __name__ == "__main__":
    import worker
    jalan(worker.Sheet(worker.load_cfg()), lihat="--lihat" in sys.argv)
