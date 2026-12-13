#!/usr/bin/env python3
"""Belajar gaya edit akhir Mira (27 Nov 2026). 0 token: skrip biasa, dipanggil oleh worker setiap kali Mira tekan render.

  learn_edits.py <project.json> <edits.json> [--kind draft|final] [--vid <id>]
  learn_edits.py --summary            # tulis semula GAYA-MIRA.md dari log sahaja

Banding versi Claude (project.json) dengan edit akhir Mira (edits.json), tambah satu baris ke
~/.claude/assets/learn/edits.jsonl, dan kemaskini bahagian automatik dalam ~/.claude/skills/edit-reel/GAYA-MIRA.md.
"""
import argparse, hashlib, json, os, sys, time
from collections import defaultdict

LOG = os.environ.get("LEARN_LOG") or os.path.expanduser("~/.claude/assets/learn/edits.jsonl")
GAYA = os.environ.get("LEARN_GAYA") or os.path.expanduser("~/.claude/skills/edit-reel/GAYA-MIRA.md")
MARK = "<!-- AUTO: jangan ubah di bawah baris ni, learn_edits.py tulis semula -->"
MOVE, SIZE, SHIFT = 0.03, 0.10, 0.35   # ambang: alih 3% skrin, saiz 10%, masa 0.35 s


def f(v, d=0.0):
    try:
        return float(v)
    except (TypeError, ValueError):
        return d


def short(s):
    return {k: s.get(k) for k in ("k", "t", "text", "x", "y", "s") if k in s}


def match(A, B):
    """Padankan sticker Claude (A) dengan sticker Mira (B): jenis sama, masa paling dekat (<= 2 s)."""
    used, pairs, gone = set(), [], []
    for a in A:
        best, bd = None, 2.01
        for j, b in enumerate(B):
            if j in used or b.get("k") != a.get("k"):
                continue
            d = abs(f(b.get("t")) - f(a.get("t")))
            if d < bd:
                best, bd = j, d
        if best is None:
            gone.append(a)
        else:
            used.add(best)
            pairs.append((a, B[best]))
    return pairs, gone, [b for j, b in enumerate(B) if j not in used]


def diff(P, E):
    A, B = P.get("stickers") or [], E.get("stickers") or []
    pairs, gone, new = match(A, B)
    changed = []
    for a, b in pairs:
        c = {}
        dx, dy = f(b.get("x"), .5) - f(a.get("x"), .5), f(b.get("y"), .5) - f(a.get("y"), .5)
        if abs(dx) > MOVE or abs(dy) > MOVE:
            c["alih"] = [round(dx, 3), round(dy, 3)]
        sa, sb = f(a.get("s"), 1), f(b.get("s"), 1)
        if sa and abs(sb / sa - 1) > SIZE:
            c["saiz"] = round(sb / sa, 2)
        dt = f(b.get("t")) - f(a.get("t"))
        if abs(dt) > SHIFT:
            c["masa"] = round(dt, 2)
        if a.get("d") is not None and b.get("d") is not None and abs(f(b["d"]) - f(a["d"])) > SHIFT:
            c["lama"] = round(f(b["d"]) - f(a["d"]), 2)
        for k in ("text", "a", "b", "fv", "c", "bh", "vid", "items", "sk", "tn"):
            if a.get(k) != b.get(k) and (k in a or k in b):
                c[k] = [a.get(k), b.get(k)]
        if c:
            changed.append({"k": a.get("k"), "t": round(f(a.get("t")), 2), **c})

    def dur(cl):
        return sum((f(c.get("out")) - f(c.get("in"))) / (f(c.get("sp"), 1) or 1) for c in cl)

    pc, ec = P.get("clips") or [], E.get("clips") or []
    trims = 0
    for c in ec:   # klip Mira yang bertindih dengan klip Claude tapi tepinya lain
        for o in pc:
            if o.get("file") == c.get("file") and f(c.get("in")) < f(o.get("out")) and f(o.get("in")) < f(c.get("out")):
                if abs(f(c.get("in")) - f(o.get("in"))) > 0.2 or abs(f(c.get("out")) - f(o.get("out"))) > 0.2:
                    trims += 1
                break
    pz, ez = P.get("zooms") or [], E.get("zooms") or []
    r = {
        "sticker": {"claude": len(A), "mira": len(B), "buang": [short(s) for s in gone], "tambah": [short(s) for s in new], "ubah": changed},
        "klip": {"claude": len(pc), "mira": len(ec), "potong": trims, "panjang_claude": round(dur(pc), 1), "panjang_mira": round(dur(ec), 1)},
        "zoom": {"claude": len(pz), "mira": len(ez)},
        "tr": {"claude": sum(1 for c in pc if c.get("tr")), "mira": sum(1 for c in ec if c.get("tr"))},
    }
    if (E.get("hook") or "") != (P.get("hook") or "") and "hook" in E:
        r["hook"] = [P.get("hook"), E.get("hook")]
    st = {k: [(P.get("style") or {}).get(k), v] for k, v in (E.get("style") or {}).items() if (P.get("style") or {}).get(k) != v}
    if st:
        r["style"] = st
    for k in ("hlStyle", "hlFont", "hlPlace", "capPos", "capMode", "overlay"):
        if E.get(k) not in (None, "", {}, []):
            r.setdefault("pilihan", {})[k] = E[k]
    m = E.get("music") or {}
    r["muzik"] = m.get("name") or m.get("id") or m.get("f") or ("ada" if m else "tiada")
    return r


def folder_of(proj):
    p = os.path.abspath(proj)
    key = "CLAUDE EDITS/"
    i = p.find(key)
    return p[i + len(key):].split("/")[0] if i >= 0 else ""


def record(proj, edits, kind, vid):
    P = json.load(open(proj))
    E = json.load(open(edits)) if edits and edits != "none" and os.path.isfile(edits) else {}
    if not E:
        return None   # Mira tak ubah apa-apa / render tanpa edit: tiada pelajaran
    d = diff(P, E)
    h = hashlib.md5(json.dumps(d, sort_keys=True, ensure_ascii=False).encode()).hexdigest()[:12]
    rows = load()
    if any(x.get("vid") == vid and x.get("kind") == kind and x.get("h") == h for x in rows):
        return "sama"   # render semula tanpa ubah apa-apa
    row = {"at": time.strftime("%Y-%m-%d %H:%M"), "vid": vid or os.path.basename(os.path.dirname(proj)), "kind": kind,
           "folder": folder_of(proj), "project": os.path.abspath(proj), "h": h, **d}
    os.makedirs(os.path.dirname(LOG), exist_ok=True)
    with open(LOG, "a") as fh:
        fh.write(json.dumps(row, ensure_ascii=False) + "\n")
    return row


def load():
    if not os.path.isfile(LOG):
        return []
    out = []
    for ln in open(LOG):
        try:
            out.append(json.loads(ln))
        except ValueError:
            pass
    return out


def summary():
    rows = load()
    last = {}   # satu video dikira sekali: rekod terakhir (final menang atas draf)
    for r in rows:
        k = r.get("vid")
        if k not in last or r.get("kind") == "final" or last[k].get("kind") != "final":
            last[k] = r
    V = list(last.values())
    given, gone, moved, sized, txt, added = defaultdict(int), defaultdict(int), defaultdict(list), defaultdict(list), defaultdict(int), defaultdict(int)
    for r in V:
        s = r["sticker"]
        for st in s["buang"]:
            gone[st["k"]] += 1
        for st in s["tambah"]:
            added[st["k"]] += 1
        for c in s["ubah"]:
            if "alih" in c:
                moved[c["k"]].append(c["alih"])
            if "saiz" in c:
                sized[c["k"]].append(c["saiz"])
            if "text" in c:
                txt[c["k"]] += 1
        try:
            P = json.load(open(r["project"]))
            for st in P.get("stickers") or []:
                given[st.get("k")] += 1
        except Exception:
            for st in s["buang"]:
                given[st["k"]] += 1
    L = [MARK, "", f"_Dikemaskini {time.strftime('%Y-%m-%d %H:%M')} dari {len(V)} video ({len(rows)} render)._", ""]
    if not V:
        L.append("Belum ada data. Rekod pertama masuk bila Mira tekan render dalam Editor.")
    else:
        L += ["### Effect / sticker Claude: berapa kerap Mira buang", "", "| Jenis | Claude letak | Mira buang | Mira alih | Mira ubah saiz | Mira tukar teks |", "|---|---|---|---|---|---|"]
        for k in sorted(given, key=lambda k: -(gone[k] / max(1, given[k]))):
            mv = moved[k]
            mvs = f"{len(mv)} (purata y {sum(m[1] for m in mv) / len(mv):+.2f})" if mv else "0"
            sz = sized[k]
            szs = f"{len(sz)} (x{sum(sz) / len(sz):.2f})" if sz else "0"
            L.append(f"| {k} | {given[k]} | {gone[k]} ({100 * gone[k] // max(1, given[k])}%) | {mvs} | {szs} | {txt[k]} |")
        if added:
            L += ["", "### Mira tambah sendiri", ""] + [f"- {k}: {n} kali" for k, n in sorted(added.items(), key=lambda x: -x[1])]
        pc = [r["klip"]["panjang_claude"] for r in V]
        pm = [r["klip"]["panjang_mira"] for r in V]
        L += ["", "### Panjang dan klip", "",
              f"- Panjang purata: Claude {sum(pc) / len(pc):.0f} s, Mira akhir {sum(pm) / len(pm):.0f} s.",
              f"- Klip yang Mira potong tepi: {sum(r['klip']['potong'] for r in V)} dalam {len(V)} video.",
              f"- Zoom: Claude {sum(r['zoom']['claude'] for r in V)}, kekal {sum(r['zoom']['mira'] for r in V)}. Transition: Claude {sum(r['tr']['claude'] for r in V)}, kekal {sum(r['tr']['mira'] for r in V)}."]
        hk = [r for r in V if r.get("hook")]
        if hk:
            L += ["", "### Tajuk yang Mira tukar", ""] + [f"- {r['vid']}: \"{r['hook'][0]}\" → \"{r['hook'][1]}\"" for r in hk[-8:]]
        L += ["", "### 8 render terakhir", ""]
        for r in rows[-8:]:
            s = r["sticker"]
            L.append(f"- {r['at']} {r['kind']} {r['vid']}: buang {len(s['buang'])}, tambah {len(s['tambah'])}, ubah {len(s['ubah'])}; "
                     f"{r['klip']['panjang_claude']}→{r['klip']['panjang_mira']} s; muzik {r.get('muzik')}")
    head = ("# Gaya edit akhir Mira\n\nDibaca Claude sebelum setiap storyboard / draf (peraturan: peraturan/ALL FOOTAGE.md, bahagian "
            "\"Belajar dari edit akhir Mira\"). Bahagian atas ditulis Claude bila corak naik jadi peraturan (seminggu sekali).\n\n"
            "## Peraturan terbukti\n\n_Belum ada._\n\n## Naik jadi peraturan terakhir\n\n_Belum pernah._\n\n")
    if os.path.isfile(GAYA):
        cur = open(GAYA).read()
        head = cur.split(MARK)[0] if MARK in cur else cur.rstrip() + "\n\n"
    open(GAYA, "w").write(head + "\n".join(L) + "\n")


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("project", nargs="?")
    ap.add_argument("edits", nargs="?")
    ap.add_argument("--kind", default="draft")
    ap.add_argument("--vid", default="")
    ap.add_argument("--summary", action="store_true")
    a = ap.parse_args()
    if not a.summary:
        if not a.project:
            ap.error("perlu project.json dan edits.json")
        r = record(a.project, a.edits, a.kind, a.vid)
        print("tiada edit" if r is None else "sama, tak direkod" if r == "sama" else "direkod: " + r["vid"])
    summary()


if __name__ == "__main__":
    main()
