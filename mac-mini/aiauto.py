#!/usr/bin/env python3
"""aiauto.py (15 Dis 2026, Mira lulus lakaran Video AI A–G): jalankan aliran Video AI sendiri, 0 token di sini.

  venv/bin/python aiauto.py            # satu pusingan (launchd com.miracikcit.aiauto, setiap 10 minit)
  venv/bin/python aiauto.py --dry      # tunjuk apa akan dibuat, tiada tulis

Setiap pusingan:
1. Kira langkah setiap produk (img > flow > sb / sbw > muse > draft > check > done), sama makna dengan bkStage (aibank.js).
2. Had 3 produk serentak (D): `act` = produk yang sedang dibuka; kekal sampai final, tempat kosong diisi produk paling hampir siap.
   flowbot.py hanya jana Flow untuk produk dalam `act`; musenight.py dahulukan `act`.
3. Suis Video AI ON (doc tpbank/on.ai bukan false):
   C storyboard: produk act yang Flow siap + tiada storyboard = tulis aibanksel.sbreq (bulk.py watch jalankan aisb.py, Opus).
   B draf: produk act yang MuseTalk siap + belum ada draf = job edit_now (sama butang Start draft, bk4Draft tpseg.js),
     07:00–21:00 sahaja, satu sesi pada satu masa, cuba paling banyak 2 kali setiap produk.
4. Status draf dari app Editor (edpwa, folder 06. AI/AI <nama>): draf terbuka = tr.draf tunggu, semua final = tr.draf lulus.
5. Tulis doc sync/aiboard {at, on, act, max, since, ev, done} untuk Studio (papan Video AI, Home), widget phone dan Maskot.
Auto hanya MULAKAN kerja; storyboard dan draf tetap tunggu Mira lulus.
"""
import json, os, re, sys, time

HOME = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HOME)
STATE = os.path.join(HOME, "cache", "aiauto.json")
LOG = os.path.join(HOME, "logs", "aiauto.log")
MAX = 5   # 18 Dis 2026 (Mira): 5 produk shoot seminggu = 5 storyboard dibuka serentak
DRY = "--dry" in sys.argv
RANK = {"img": 0, "flow": 1, "sb": 2, "sbw": 3, "muse": 4, "shoot": 5, "draft": 6, "check": 7, "done": 9}


def log(*a):
    line = time.strftime("%d/%m %H:%M:%S ") + " ".join(str(x) for x in a)
    print(line, flush=True)
    if not DRY:
        open(LOG, "a").write(line + "\n")


def nm_folder(name):
    """Sama dengan bk4Draft: 'AI ' + nama aied, aksara larangan dibuang."""
    return re.sub(r"\s+", " ", re.sub(r'[\\/:*?"<>|]+', " ", "AI " + str(name or ""))).strip()[:60]


def drafts(docs):
    """{nama folder 06. AI: {'open': n, 'final': n, 'at': ms}} dari doc edpwa (tiada baca Desktop)."""
    out = {}
    for p, d in docs.items():
        if not p.startswith("edpwa/") or not d:
            continue
        m = re.search(r"/06\. AI/([^/]+)/", str(d.get("dir") or d.get("project") or ""))
        if not m or d.get("hidden"):
            continue
        o = out.setdefault(m.group(1), {"open": 0, "final": 0, "at": 0, "fin": []})
        if d.get("final") == "siap":
            o["final"] += 1
            o["fin"] += [x.get("name") for x in (d.get("finRes") or []) if isinstance(x, dict)]
            o["at"] = max(o["at"], d.get("finAt") or d.get("updated") or 0)
        else:
            o["open"] += 1
            o["at"] = max(o["at"], (d.get("draft") or {}).get("at") or d.get("created") or 0)
    return out


def stage(d, s, a, ed):
    t = d.get("tr") or {}
    noimg = not d.get("imgs")
    if not noimg:
        keys = {im["k"] for im in d["imgs"]}
        ok = sum(1 for k, v in (s.get("img") or {}).items() if v == "ok" and k in keys)
        if ok < (d.get("need") or 3):
            return "img"
        if (t.get("flow") or {}).get("st") != "siap":
            return "flow"
    if not (a.get("status") == "lulus" or (t.get("sb") or {}).get("st") == "lulus"):
        return "sbw" if (t.get("sb") or {}).get("st") == "tunggu" else "sb"
    # 18 Dis 2026 (Mira): langkah Shoot. Lepas storyboard lulus, tunggu Mira tekan Shot done (aibanksel.shot).
    # Final lama dari footage lama sahaja (cth Seashell VID 1 v4) tak dikira siap: siap = final SELEPAS shoot.
    shot = s.get("shot") or 0
    if (t.get("muse") or {}).get("st") != "siap":
        return "muse"
    if not shot:
        return "shoot"
    if ed and ed["open"]:
        return "check"
    if ed and ed["final"] and (ed.get("at") or 0) > shot:
        return "done"
    return "draft"


def first_since(st, d, s, a, ed, now):
    """Bila langkah sekarang bermula, untuk produk yang belum pernah dilihat (kali pertama sahaja)."""
    t = d.get("tr") or {}
    c = {"flow": (t.get("flow") or {}).get("at"), "sbw": (t.get("sb") or {}).get("at"), "sb": (t.get("flow") or {}).get("at"),
         "muse": a.get("at") or (t.get("sb") or {}).get("at"), "shoot": a.get("at"), "draft": s.get("shot") or a.get("at"), "check": (ed or {}).get("at"),
         "done": (ed or {}).get("at"), "img": s.get("at") or d.get("updated")}.get(st)
    return int(c or now)


def main():
    from aied_seed import Sheet
    sh = Sheet()
    now = int(time.time() * 1000)
    docs = {x["p"]: x.get("d") for x in sh.call("pull", since=0).get("docs", [])}
    on = (docs.get("tpbank/on") or {}).get("ai") is not False
    try:
        S = json.load(open(STATE))
    except Exception:
        S = {}
    since, ev, act, tries = S.get("since") or {}, S.get("ev") or {}, S.get("act") or [], S.get("tries") or {}
    ED = drafts(docs)
    P = {}
    for p, d in docs.items():
        if not p.startswith("aibank/") or not d or p[7:].startswith("_"):
            continue
        pid = p[7:]
        s, e, a = docs.get("aibanksel/" + pid) or {}, docs.get("aied/" + pid) or {}, docs.get("aisel/" + pid) or {}
        if s.get("drop") or (not d.get("imgs") and not e):
            continue
        name = e.get("name") or d.get("name") or pid
        fold = nm_folder(e.get("name")) if e.get("name") else None
        ed = ED.get(fold) if fold else None
        st = stage(d, s, a, ed)
        P[pid] = {"d": d, "s": s, "e": e, "a": a, "st": st, "name": name, "fold": fold, "ed": ed,
                  "started": not d.get("imgs") or bool((d.get("tr") or {}).get("flow"))}
    # tempoh setiap langkah + peristiwa (Studio: "Last night: Flow done 1 product")
    day = time.strftime("%Y-%m-%d")
    for pid, o in P.items():
        old = since.get(pid)
        if not old:
            since[pid] = [o["st"], first_since(o["st"], o["d"], o["s"], o["a"], o["ed"], now)]
        elif old[0] != o["st"]:
            ev.setdefault(day, []).append([pid, old[0], o["st"], now])
            log("langkah", pid, old[0], "->", o["st"])
            since[pid] = [o["st"], now]
    for k in sorted(ev)[:-4]:
        del ev[k]
    since = {k: v for k, v in since.items() if k in P}
    # D: had 3 produk serentak. Yang dah dibuka kekal sampai final; tempat kosong = paling hampir siap (giliran ord bila sama)
    act = [pid for pid in act if pid in P and P[pid]["st"] != "done"]
    cand = sorted([pid for pid, o in P.items() if pid not in act and o["st"] not in ("img", "done")],
                  key=lambda pid: (-RANK[P[pid]["st"]], not P[pid]["started"], P[pid]["d"].get("ord") or 0))
    while len(act) < MAX and cand:
        pid = cand.pop(0)
        act.append(pid)
        log("dibuka", pid, P[pid]["st"])
    acts = []
    if on:
        busy = any(o["st"] == "draft" and (o["s"].get("drafreq") or 0) > now - 6 * 3600e3 for o in P.values())
        hm = time.strftime("%H:%M")
        for pid in act:
            o = P[pid]
            # tracker draf ikut app Editor
            r = ((o["d"].get("tr") or {}).get("draf")) or {}
            want = {"check": "tunggu", "done": "lulus"}.get(o["st"])
            if want and r.get("st") != want:
                acts.append(("draf", pid, want))
            if o["st"] == "sb" and not o["s"].get("sbreq") and ((o["d"].get("tr") or {}).get("sb") or {}).get("st") != "gagal":
                acts.append(("sb", pid, None))
            # 18 Dis 2026 (Mira): draf video AI hanya lepas shoot siap (aibanksel.shot), jangan draf dari footage lama sahaja
            if (o["st"] == "draft" and o["e"] and o["s"].get("shot") and not busy and "07:00" <= hm < "21:00" and tries.get(pid, 0) < 2
                    and (o["s"].get("drafreq") or 0) < now - 6 * 3600e3):
                acts.append(("draft", pid, None))
                busy = True
    for kind, pid, x in acts:
        o = P[pid]
        log("AUTO", kind, pid, x or "", "(dry)" if DRY else "")
        if DRY:
            continue
        if kind == "draf":
            d = (sh.call("dget", path="aibank/" + pid) or {}).get("doc") or {}
            d.setdefault("tr", {})["draf"] = {"st": x, "at": now}
            sh.call("dset", path="aibank/" + pid, data=d)
        elif kind == "sb":
            sh.call("dmerge", path="aibanksel/" + pid, patch={"id": pid, "sbreq": now, "at": now, "auto": 1})
        elif kind == "draft":
            e = o["e"]
            name = o["fold"]
            nota = (f"DRAF VIDEO AI (Mod AI, ikut 06. AI/CLAUDE.md), dimulakan SENDIRI oleh aiauto.py lepas MuseTalk siap (Mira lulus 15 Dis). "
                    f"Storyboard lulus: studio.py get aied/{pid} + aisel/{pid} (hook pilihan, ayat dibuang, ejaan fix). MuseTalk siap dalam folder muse/. "
                    f"Buat draf semua video, hantar ke Editor. Usage hampir habis = berhenti dan beritahu Mira. "
                    f"Bila draf siap: studio.py get aibank/{pid}, tambah tr.draf={{\"st\":\"tunggu\",\"at\":<ms>}}, put.")
            sh.call("job_add", type="edit_now", input={"stage": "06. AI", "name": name, "key": "06. AI/" + name, "nota": nota, "cid": "aiauto-%s-%d" % (pid, now)})
            sh.call("dmerge", path="aibanksel/" + pid, patch={"id": pid, "drafreq": now, "at": now, "auto": 1})
            tries[pid] = tries.get(pid, 0) + 1
    # produk siap tanpa doc Bank (cth AI Periuk Labu)
    known = {o["fold"] for o in P.values() if o["fold"]}
    done = [{"n": f[3:], "v": o["final"], "at": o["at"]} for f, o in ED.items() if f not in known and o["final"] and not o["open"]]
    done += [{"n": o["name"], "v": (o["ed"] or {}).get("final", 0), "at": (o["ed"] or {}).get("at", 0), "id": pid} for pid, o in P.items() if o["st"] == "done"]
    board = {"at": now, "on": on, "max": MAX, "act": act, "since": since, "ev": ev, "done": done,
             "draft": {pid: tries.get(pid, 0) for pid in P if tries.get(pid)}}
    if DRY:
        print(json.dumps({k: v for k, v in board.items() if k != "since"}, indent=1, ensure_ascii=False)[:3000])
        for pid, o in sorted(P.items(), key=lambda kv: -RANK[kv[1]["st"]]):
            print(f"{pid:28} {o['st']:6} {'AKTIF' if pid in act else ''}")
        return
    old = docs.get("sync/aiboard") or {}
    if any(old.get(k) != board[k] for k in board if k != "at") or now - (old.get("at") or 0) > 3600e3:
        sh.call("dset", path="sync/aiboard", data=board)
    os.makedirs(os.path.dirname(STATE), exist_ok=True)
    json.dump({"since": since, "ev": ev, "act": act, "tries": tries}, open(STATE, "w"))


if __name__ == "__main__":
    t = time.strftime("%H:%M")
    if "05:00" <= t < "07:00" and not DRY:   # Mac restart Isnin 6 pagi: tiada kerja 5–7 pagi
        sys.exit(0)
    main()
