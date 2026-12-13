"""Kerja yang tergantung masa Mac mini restart (13 Dis 2026, Mira). Kod biasa, 0 token. Dipanggil SEKALI bila worker baru mula.

Worker yang mati di tengah jalan tinggalkan job 'running' dan kad 'sedang dibuat' selama-lamanya. Masa worker baru mula, tiada satu pun
thread lama hidup, jadi semua yang masih bertanda jalan memang tergantung:
1. Job jenis SAMBUNG (selamat diulang, 0 token), bawah 24 jam: masuk giliran semula SEKALI (input._re). Yang lain ditutup dengan ralat,
   supaya Studio tunjuk Cuba lagi. Job yang guna token Claude atau buka sesi TIDAK diulang sendiri.
2. Kad / video yang statusnya masih jalan tapi tiada job dalam giliran untuknya: ditukar kepada ralat (perkataan sama macam gagal biasa).
   Sesi Claude dalam Terminal (pov, stories 'buat', oneshoot) tak disentuh: ia hidup sendiri.
"""
import json, logging, re, time

log = logging.getLogger("transcribe")
SAMBUNG = {"scan", "mkfolder", "ft_save", "ft_scan", "final_posted", "final_undo", "vo_final", "vo_del", "story_ov", "design", "ed_cover",
           "folder_peek", "ed_still", "raw_now", "raw_back", "pov_ok", "ph_auto", "kit_fonts", "disk_now", "trial_clear", "trial_skip", "ft_best", "nv_go"}
SEBAB = "Mac mini restart masa kerja ni sedang jalan. Cuba lagi"


def job(sheet, now):
    """Pulang senarai job yang akan jalan (giliran sedia ada + yang disambung)."""
    akan = list(sheet.call("jpoll").get("jobs", []))
    for j in sheet.call("jorphan").get("jobs", []):
        inp = j.get("input") if isinstance(j.get("input"), dict) else {}
        muda = now - float(j.get("created") or 0) < 24 * 3600e3
        try:
            if j.get("type") in SAMBUNG and not inp.get("_re") and muda:
                inp = dict(inp, _re=1)
                sheet.call("jrequeue", id=j["id"], input=inp)
                akan.append(dict(j, input=inp))
                log.info("Kerja tergantung disambung: %s (%s)", j.get("type"), j["id"])
            else:
                sheet.call("jdone", id=j["id"], error=SEBAB)
                log.info("Kerja tergantung ditutup: %s (%s)", j.get("type"), j["id"])
        except Exception as e:
            log.warning("Kerja tergantung %s: %s", j.get("id"), str(e)[:100])
    return akan


def betul(p, d, ada):
    """Medan yang perlu ditukar untuk satu rekod, {} = tiada. ada(*jenis, id=) = masih ada job untuknya dalam giliran."""
    col, _, i = p.partition("/")
    if col == "edpwa":
        f = {}
        if d.get("finStatus") == "proses" and not d.get("finChat"):
            f.update(finStatus="error", finStep="Mac mini restart masa final. Tekan FINAL sekali lagi")
        if d.get("status") == "proses":
            f.update(status="error", msg=SEBAB)
        if isinstance(d.get("draft"), dict) and d["draft"].get("status") == "proses":
            f["draft"] = dict(d["draft"], status="error", msg=SEBAB)
        return f
    if col == "vosplit" and d.get("status") in ("dengar", "cadang", "potong") and not ada("vo_memo", "vo_plan", "vo_cut", id=i):
        return {"status": "semak" if d.get("S") else "error", "msg": "", "err": SEBAB}
    if col == "design" and d.get("status") in ("queued", "run") and not ada("design", "ed_cover", id=i):
        return {"status": "error", "msg": "", "err": SEBAB}
    if col == "sb":
        f = {}
        if d.get("status") == "proses" and not ada("sb_hs", "sb_redo", id=i):
            f.update(status="error", msg=SEBAB, step="")
        if any(v.get("st") == "build" for v in d.get("vids") or []) and not ada("sb_ok", id=i):
            f["vids"] = [dict(v, st="error", pct=0, step="", err=SEBAB) if v.get("st") == "build" else v for v in d["vids"]]
        return f
    if col == "vo":
        f = {}
        if not ada("vo_final", id=i):
            if any(v.get("status") == "proses" for v in d.get("vos") or []):
                f["vos"] = [dict(v, status="error", err=SEBAB) if v.get("status") == "proses" else v for v in d["vos"]]
        if d.get("shotsSt") == "proses" and not ada("vo_shots", id=i):
            f.update(shotsSt="error", shotsMsg=SEBAB)
        return f
    if col == "stories" and d.get("ovBusy") and not ada("story_ov", id=i):
        return {"ovBusy": 0, "ovErr": SEBAB}
    if col == "ftap" and (d.get("sens") or {}).get("status") == "proses" and not ada("ft_sens", id=i):
        return {"sens": {"status": "error", "at": int(time.time() * 1000), "msg": SEBAB}}
    if col == "gaya" and d.get("status") == "scan" and not ada("gaya_scan", id=i):
        return {"status": "error", "err": SEBAB, "msg": ""}
    if col == "carousel" and d.get("status") in ("scan", "make") and not ada("car_scan", "car_make", id=i):
        return {"status": "error", "msg": SEBAB}
    return {}


def mula(sheet, cfg, W):
    now = time.time() * 1000
    akan = job(sheet, now)
    try:
        import edcover
        cov = set(edcover.sambung(cfg, W))
    except Exception:
        log.exception("Cover tergantung tak dapat disambung")
        cov = set()

    def ada(*jenis, id=""):
        return any(j.get("type") in jenis and id in json.dumps(j.get("input") or {}) for j in akan)
    n = 0
    for x in sheet.call("pull", since=0, skip=["edx/"]).get("docs", []):
        p, d = x.get("p") or "", x.get("d")
        if not isinstance(d, dict) or p[7:] in cov and p.startswith("design/"):
            continue
        f = betul(p, d, ada)
        if f:
            try:
                sheet.call("dmerge", path=p, patch=dict(f, updated=int(now)))
                n += 1
                log.info("Status tergantung dibetulkan: %s", p)
            except Exception as e:
                log.warning("Status tergantung %s: %s", p, str(e)[:100])
    return {"job": len(akan), "cover": len(cov), "rekod": n}
