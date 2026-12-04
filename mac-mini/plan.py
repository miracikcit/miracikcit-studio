"""Pelan Bulan Creative (4 Dis 2026, Mira lulus lakaran https://claude.ai/artifact/NCtUXN5YjsrpypdrdtkYKb).

Studio › Shoot › Creative › Pelan Bulan. Doc insight/plan-YYYY-MM:
  {id, month, st jalan|siap|gagal, at, err, usage, dates:[{d,l}], ideas:[{k,date,media,cat,title,why,hook,fmt,plat,acc,prio,st,item,note,fix}]}
job plan_make {month, n, slots[], avoid[]}  -> Claude Opus 5.5 (medium) cadang n idea Creative ikut Insight. Idea st 'ok' kekal bila buat semula.
job plan_fix  {month, k, note}              -> Claude Sonnet 5.5 (low) tulis semula SATU idea ikut nota Mira.
Video produk TAK masuk pelan ni (ikut deadline sample)."""
import datetime
import json
import re
import tempfile
import time

MAKE_MODEL, MAKE_EFFORT = "claude-opus-5-5", "medium"
FIX_MODEL, FIX_EFFORT = "claude-sonnet-5-5", "low"
BULAN = ["Januari", "Februari", "Mac", "April", "Mei", "Jun", "Julai", "Ogos", "September", "Oktober", "November", "Disember"]
PLAT = {"tt", "ig", "fb", "th", "yt"}
ACC = {"miracikcit", "miracikcitjuga"}

SUARA = """Suara Mira (@miracikcit, ibu, content creator Malaysia): rojak Melayu-English santai macam cakap dengan kawan,
ayat pendek, jujur, tiada bunyi iklan / AI (elak "jom kita", "rahsia", "wajib tahu", "game changer"), tiada emoji, tiada hashtag.
JANGAN sebut "beg kuning". CTA guna "link kat bio" atau "komen NAK" kalau perlu."""

MAKE_PROMPT = """Kau rancang pelan content CREATIVE (bukan video jual produk) untuk bulan {bulan} {tahun} bagi Mira.

{suara}

Akaun: @miracikcit (utama: vlog rumah, masak, tips ibu, cerita) dan @miracikcitjuga (sikit sahaja creative/tips).
Matlamat Creative/Tips: @miracikcit lebih banyak, @miracikcitjuga sedikit (lebih kurang 70/30 dari semua idea).

DATA INSIGHT (90 hari terakhir, dari akaun Mira sendiri):
{insight}

IDEA / VIDEO YANG DAH ADA (jangan ulang tajuk atau sudut yang sama):
{avoid}

IDEA YANG MIRA DAH LULUS UNTUK BULAN NI (kekal, jangan ulang):
{kept}

TARIKH YANG ADA SLOT CREATIVE (pilih tarikh dari senarai ni sahaja, sebar sepanjang bulan, jangan dua idea hari sama kalau boleh):
{slots}

Tugasan: cadang TEPAT {n} idea baru. Setiap idea mesti bersandar pada Insight (formula yang menjadi, soalan penonton, best post).
Campur video dan gambar (gambar = carousel / Threads), kebanyakan video. Hook dalam suara Mira, satu ayat yang dia sebut di saat pertama.
"why" = sebab ringkas merujuk data Insight sebenar di atas (sebut nama formula / soalan / post); JANGAN reka nombor yang tiada dalam data.
"dates" = tarikh penting di Malaysia dalam bulan tu yang berkaitan content (cuti umum, cuti / buka sekolah, hari jualan 1.1 / 2.2 dan seumpamanya, musim perayaan).
Hanya tarikh yang kau PASTI; kalau tarikh berubah ikut tahun (contoh perayaan ikut kalendar Islam / Cina), tulis "(semak tarikh)" di hujung label.

Balas JSON sahaja:
{{"dates":[{{"d":"YYYY-MM-DD","l":"label pendek"}}],
 "ideas":[{{"date":"YYYY-MM-DD","media":"video|gambar","cat":"Vlog & Rumah|Masak|Tips|Cerita|Lain","title":"tajuk pendek (maks 60 aksara)",
   "why":"1-2 ayat","hook":"ayat hook","fmt":["panjang / jenis, cth 30-45 s","VO / talking / carousel 5 slide"],
   "plat":["tt","ig","fb","th"],"acc":"miracikcit|miracikcitjuga","prio":"p1|p2|p3"}}]}}"""

FIX_PROMPT = """Tulis semula SATU idea content creative Mira ikut nota dia.

{suara}

DATA INSIGHT ringkas:
{insight}

IDEA SEKARANG:
{idea}

NOTA MIRA: {note}

Kekalkan tarikh {date} kecuali nota minta tukar hari (mesti dalam bulan {bulan}).
Balas JSON sahaja dengan medan yang sama: {{"date","media","cat","title","why","hook","fmt":[],"plat":[],"acc","prio"}}"""


def _path(month):
    return "insight/plan-" + month


def _ok_month(m):
    if not re.match(r"^20\d\d-(0[1-9]|1[0-2])$", str(m or "")):
        raise RuntimeError("bulan tak sah")
    return m


def _get(sheet, month):
    return sheet.call("dget", path=_path(month)).get("doc") or {"id": "plan-" + month, "month": month, "ideas": [], "dates": []}


def _put(sheet, month, doc):
    doc["updated"] = int(time.time() * 1000)
    sheet.call("dset", path=_path(month), data=doc)
    return doc


def _insight_text(sheet, limit=6000):
    d = sheet.call("dget", path="insight/latest").get("doc") or {}
    keep = {
        "tempoh": d.get("period"),
        "formula": [{k: f.get(k) for k in ("title", "good", "stat", "act", "plats")} for f in d.get("formulas") or []],
        "soalan_penonton": [{k: x.get(k) for k in ("title", "quote", "idea", "tt", "ig", "th")} for x in d.get("demand") or []],
        "best_post": {k: [{"t": p.get("t"), "v": p.get("v")} for p in (v or [])[:5]] for k, v in (d.get("best") or {}).items()},
    }
    t = json.dumps(keep, ensure_ascii=False)
    return t[:limit] if d else "(tiada data Insight; guna pengalaman umum content ibu Malaysia, dan tulis why dengan jujur tanpa rujukan data)"


def _clean(x, month, slots):
    s = lambda v, n: re.sub(r"\s+", " ", str(v or "")).strip()[:n]
    date = s(x.get("date"), 10)
    try:
        ok = datetime.date.fromisoformat(date).strftime("%Y-%m") == month
    except ValueError:
        ok = False
    if not ok:   # Codex semak 4 Dis: tarikh rosak (cth 2027-01-99) = slot pertama
        date = slots[0] if slots else month + "-01"
    plat = [p for p in (x.get("plat") or []) if p in PLAT][:5] or ["tt", "ig"]
    return {"date": date, "media": "gambar" if x.get("media") == "gambar" else "video", "cat": s(x.get("cat"), 30) or "Lain",
            "title": s(x.get("title"), 80) or "Idea tanpa tajuk", "why": s(x.get("why"), 400), "hook": s(x.get("hook"), 300),
            "fmt": [s(f, 80) for f in (x.get("fmt") or [])][:4], "plat": plat,
            "acc": x.get("acc") if x.get("acc") in ACC else "miracikcit", "prio": x.get("prio") if x.get("prio") in ("p1", "p2", "p3") else "p2"}


def job_plan_make(inp, sheet, cfg, worker):
    import gaya
    month = _ok_month(inp.get("month"))
    n = max(1, min(30, int(inp.get("n") or 12)))
    slots = sorted({str(d)[:10] for d in (inp.get("slots") or []) if str(d).startswith(month + "-")})
    avoid = [re.sub(r"\s+", " ", str(t)).strip()[:80] for t in (inp.get("avoid") or [])][:80]
    doc = _get(sheet, month)
    kept = [i for i in doc.get("ideas") or [] if i.get("st") == "ok"]
    gone = [i for i in doc.get("ideas") or [] if i.get("st") == "buang"]
    doc.update(st="jalan", at=int(time.time() * 1000), err="")
    _put(sheet, month, doc)
    y, m = month.split("-")
    try:
        want = max(1, n - len(kept))
        prompt = MAKE_PROMPT.format(bulan=BULAN[int(m) - 1], tahun=y, suara=SUARA, insight=_insight_text(sheet),
                                    avoid="\n".join("- " + t for t in avoid + [i.get("title", "") for i in gone]) or "(tiada)",
                                    kept="\n".join("- %s (%s)" % (i.get("title"), i.get("date")) for i in kept) or "(tiada)",
                                    slots=", ".join(slots) or "(semua hari dalam bulan)", n=want)
        with tempfile.TemporaryDirectory() as tmp:
            out, usage = gaya._ask(cfg, worker, tmp, prompt, read=False, model=cfg.get("plan_model", MAKE_MODEL),
                                   effort=cfg.get("plan_effort", MAKE_EFFORT))
        used = {i.get("k") for i in doc.get("ideas") or []}   # jangan guna semula kunci lama (id item pl-<bulan>-<k>)
        new, c = [], 0
        for x in (out.get("ideas") or [])[:want]:
            c += 1
            while "p%02d" % c in used:
                c += 1
            used.add("p%02d" % c)
            new.append(dict(_clean(x, month, slots), k="p%02d" % c, st="semak", item="", note="", fix=""))
        if not new:
            raise RuntimeError("Claude tak beri idea")
        dates = [{"d": str(d.get("d", ""))[:10], "l": re.sub(r"\s+", " ", str(d.get("l", ""))).strip()[:60]}
                 for d in out.get("dates") or [] if str(d.get("d", "")).startswith(month + "-")][:12]
        doc = _get(sheet, month)
        kept = [i for i in doc.get("ideas") or [] if i.get("st") == "ok"]   # baca semula: Mira mungkin lulus semasa job jalan
        gone = [i for i in doc.get("ideas") or [] if i.get("st") == "buang"]   # kekal dalam doc: kunci tak diguna semula, Mira boleh Pulih
        ideas = sorted(kept + gone + new, key=lambda i: (i.get("date") or "", i.get("k") or ""))
        doc.update(st="siap", at=int(time.time() * 1000), err="", usage=usage, dates=dates, ideas=ideas)
        _put(sheet, month, doc)
        return {"n": len(new)}
    except Exception as e:
        doc = _get(sheet, month)
        doc.update(st="gagal", err=str(e)[:200])
        _put(sheet, month, doc)
        raise


def job_plan_fix(inp, sheet, cfg, worker):
    import gaya
    month = _ok_month(inp.get("month"))
    k = str(inp.get("k") or "")
    note = re.sub(r"\s+", " ", str(inp.get("note") or "")).strip()[:400]
    if not note:
        raise RuntimeError("Tulis apa nak ditukar dulu")
    doc = _get(sheet, month)
    idea = next((i for i in doc.get("ideas") or [] if i.get("k") == k), None)
    if not idea:
        raise RuntimeError("Idea tak dijumpai")
    idea["fix"] = "jalan"
    _put(sheet, month, doc)
    y, m = month.split("-")
    try:
        show = {f: idea.get(f) for f in ("date", "media", "cat", "title", "why", "hook", "fmt", "plat", "acc", "prio")}
        prompt = FIX_PROMPT.format(suara=SUARA, insight=_insight_text(sheet, 2500), idea=json.dumps(show, ensure_ascii=False),
                                   note=note, date=idea.get("date"), bulan=BULAN[int(m) - 1] + " " + y)
        with tempfile.TemporaryDirectory() as tmp:
            out, usage = gaya._ask(cfg, worker, tmp, prompt, read=False, model=cfg.get("plan_fix_model", FIX_MODEL),
                                   effort=cfg.get("plan_fix_effort", FIX_EFFORT))
        new = _clean(out, month, [idea.get("date")])
    except Exception:
        doc = _get(sheet, month)
        for i in doc.get("ideas") or []:
            if i.get("k") == k:
                i["fix"] = ""
        _put(sheet, month, doc)
        raise
    doc = _get(sheet, month)
    for i in doc.get("ideas") or []:
        if i.get("k") == k:
            i.update(new, note=note, fix="", st="semak" if i.get("st") != "ok" else "ok", fixUsage=usage)
    doc["ideas"] = sorted(doc.get("ideas") or [], key=lambda i: (i.get("date") or "", i.get("k") or ""))
    _put(sheet, month, doc)
    return {"k": k}
