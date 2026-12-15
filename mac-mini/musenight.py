#!/usr/bin/env python3
"""musenight.py (5 Dis 2026, Mira): MuseTalk WAKTU MALAM sahaja (00:00–05:00; 7 Dis: Mac restart 6 pagi), 0 token, satu kerja pada satu masa.

  venv/bin/python musenight.py once [--now]   # satu kerja (--now = abaikan waktu, untuk ujian)
  venv/bin/python musenight.py list           # senarai kerja yang menunggu

Dipanggil setiap minit oleh `_bulk/bulk.py watch`. Kerja = setiap video dalam storyboard yang Mira LULUS (aisel.status):
hook pilihan Mira (aisel.hook[V], kalau tiada = hook pertama) -> potong ayat tu dari suara-raw.mp3 -> lipsync.py atas
klip Flow (muka AI) -> `06. AI/AI <nama>/muse/<V>-<i>.mp4`. Setiap video guna klip Flow lain (giliran).
Mula kerja hanya kalau jangkaan siap sebelum 05:00 (±2 min proses setiap 1 s audio). Tracker aibank/<id>.tr.muse {st,n,of}.
"""
import glob, json, os, subprocess, sys, time

HOME = os.path.dirname(os.path.abspath(__file__))
HS = "/Users/miracikcit/Desktop/WORK 2026/CLAUDE EDITS/06. AI"   # 6 Dis: projek AI dipindah dari 01. HARD SELL
BANK = "/Users/miracikcit/Desktop/WORK 2026/CODEX GAMBAR/AI FOOTAGE BANK"
MT = os.path.join(HOME, "musetalk")
LOG = os.path.join(HOME, "logs", "musenight.log")
START, END, SEC = "00:00", "05:00", 130   # SEC = jangkaan saat proses setiap 1 s audio
sys.path.insert(0, os.path.join(BANK, "_bulk"))


def log(*a):
    line = time.strftime("%d/%m %H:%M:%S ") + " ".join(str(x) for x in a)
    print(line, flush=True)
    open(LOG, "a").write(line + "\n")


def jobs(sheet):
    for k in range(3):   # Sheet kadang lambat
        try:
            pulled = sheet.call("pull", since=0).get("docs", [])
            break
        except Exception:
            if k == 2:
                raise
            time.sleep(20)
    sel = {x["p"][6:]: x["d"] for x in pulled if x["p"].startswith("aisel/") and x.get("d")}
    out = {}
    for pj in sorted(glob.glob(os.path.join(HS, "AI *", "plan.json"))):
        proj = os.path.dirname(pj)
        p = json.load(open(pj))
        s = sel.get(p.get("id")) or {}
        if s.get("status") != "lulus":
            continue
        clips = sorted(glob.glob(os.path.join(proj, "klip", "*.mp4"))) or sorted(glob.glob(os.path.join(BANK, p["id"], "flow", "*.mp4")))
        aud = os.path.join(proj, "suara-raw.mp3")
        if not clips or not os.path.exists(aud):
            continue
        L = p["lines"]
        lst = []
        for n, v in enumerate(p["vids"]):
            i = (s.get("hook") or {}).get(v["k"], (v.get("hooks") or [None])[0])
            if i is None or not (0 <= int(i) < len(L)):
                continue
            i = int(i)
            out_f = os.path.join(proj, "muse", f"{v['k']}-{i}.mp4")
            tries = int(open(out_f + ".gagal").read().strip() or 0) if os.path.exists(out_f + ".gagal") else 0
            lst.append({"pid": p["id"], "v": v["k"], "i": i, "s": L[i]["s"], "e": L[i]["e"], "clip": clips[(n + tries) % len(clips)], "tries": tries,
                        "aud": aud, "out": os.path.join(proj, "muse", f"{v['k']}-{i}.mp4")})
        out[p["id"]] = lst
    return out


_TR = {}
_TRF = os.path.join(os.path.dirname(os.path.abspath(__file__)), "cache", "muse_tr.json")


def tracker(sheet, J):
    import bulk
    for pid, lst in J.items():
        done = sum(os.path.exists(j["out"]) for j in lst)
        mati = [j for j in lst if not os.path.exists(j["out"]) and j["tries"] >= 3]   # 3 kali gagal: dulu dilangkau senyap, tracker kekal "jalan"
        new = {"st": "siap" if done >= len(lst) else ("gagal" if mati and done + len(mati) >= len(lst) else "jalan"), "n": done, "of": len(lst)}
        if mati:
            new["err"] = "Gagal 3 kali (semak musenight.log): " + ", ".join("%s ayat %s" % (j["v"], j["i"]) for j in mati)[:150]
        sig = json.dumps(new, sort_keys=True)
        if not _TR:
            try:
                _TR.update(json.load(open(_TRF)))
            except Exception:
                pass
        if _TR.get(pid) == sig:
            continue                      # tulis Sheet hanya bila berubah (dulu 2 panggilan setiap minit, setiap projek)
        try:
            bulk.tr_set(sheet, pid, "sb", {"st": "lulus", "at": int(time.time() * 1000)})
            bulk.tr_set(sheet, pid, "muse", new)
            _TR[pid] = sig
            json.dump(_TR, open(_TRF, "w"))
        except Exception as e:
            log("tracker ralat", pid, e)


def once(now=False):
    import bulk
    t = time.strftime("%H:%M")
    if not now and not (START <= t < END):
        return "luar waktu"
    sheet = bulk._sheet()
    act = []
    try:   # 10 Dis 2026 (Mira): Bank › Video AI OFF = MuseTalk tak jalan
        pulled = sheet.call("pull", since=0).get("docs", [])
        if not now and any(x["p"] == "tpbank/on" and (x.get("d") or {}).get("ai") is False for x in pulled):
            return "OFF"
        act = (next((x.get("d") for x in pulled if x["p"] == "sync/aiboard"), None) or {}).get("act") or []   # 15 Dis (Mira D): produk dibuka dulu
    except Exception:
        pass
    J = jobs(sheet)
    todo = [j for lst in J.values() for j in lst if not os.path.exists(j["out"]) and j["tries"] < 3]   # gagal = cuba lagi (klip lain), 3 kali
    todo.sort(key=lambda j: j["pid"] not in act)
    if not todo:
        tracker(sheet, J)
        return "tiada"
    j = todo[0]
    d = j["e"] - j["s"] + 0.3
    left = (time.mktime(time.strptime(time.strftime("%Y-%m-%d ") + END, "%Y-%m-%d %H:%M")) - time.time())
    if not now and d * SEC > left:
        return "tak sempat"
    os.makedirs(os.path.dirname(j["out"]), exist_ok=True)
    wav = j["out"][:-4] + ".wav"
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-ss", str(max(0, j["s"] - 0.1)), "-t", str(d), "-i", j["aud"],
                    "-ac", "1", "-ar", "16000", wav], check=True)
    log("mula", j["pid"], j["v"], "ayat", j["i"], round(d, 1), "s", os.path.basename(j["clip"]))
    t0 = time.time()
    tmp = j["out"][:-4] + ".tmp.mp4"
    with open(LOG, "a") as lf:
        try:
            rc = subprocess.run([os.path.join(MT, "env/bin/python"), os.path.join(MT, "lipsync.py"), j["clip"], wav, tmp],
                                stdout=lf, stderr=subprocess.STDOUT, timeout=3600).returncode
        except subprocess.TimeoutExpired:
            rc = -9
    if os.path.exists(wav):
        os.remove(wav)
    if rc == 0 and os.path.exists(tmp):
        os.rename(tmp, j["out"])
        if os.path.exists(j["out"] + ".gagal"):
            os.remove(j["out"] + ".gagal")
        log("siap", j["out"], round(time.time() - t0), "s")
    else:
        open(j["out"] + ".gagal", "w").write(str(j["tries"] + 1))
        j["tries"] += 1
        log("GAGAL", j["out"], "rc", rc)
    tracker(sheet, J)
    return "ok"


if __name__ == "__main__":
    a = sys.argv[1:] or ["once"]
    if a[0] == "once":
        print(once("--now" in a))
    elif a[0] == "list":
        import bulk
        for pid, lst in jobs(bulk._sheet()).items():
            for j in lst:
                print(pid, j["v"], j["i"], round(j["e"] - j["s"], 1), "s", "SIAP" if os.path.exists(j["out"]) else "-", os.path.basename(j["clip"]))
