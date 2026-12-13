#!/usr/bin/env python3
"""Cleaner: semakan mingguan "bahagian app tiada butang" (11 Dis 2026, Mira, Fasa 5 D). LAPOR SAHAJA, tiada apa dibuang, 0 token.

Imbas Studio PWA (`app/js/**/*.js` + `app/index.html`) dan cari:
  1. tindakan `A.<nama>=` yang tiada butang / kod rujuk (tiada `data-act="<nama>"`, tiada '<nama>' dalam kod, tiada `A.<nama>` lain)
  2. skrin `V.<tab>=` yang tak boleh dicapai (bukan dalam NAV, tiada '<tab>' / '#<tab>' / go('<tab>') di luar senarai TABS_)
  3. fail js/tabs/*.js yang index.html tak muat
Laporan: ~/.claude/nota/cleaner-app-cek.md (tarikh + kiraan + paling banyak 30 nama, fail paling lama diubah dulu).
launchd `com.miracikcit.appcek`: Ahad 22:30. Uji: python3 appcek.py --lihat (cetak, tak tulis fail).
"""
import datetime, glob, os, re, sys

APP = os.path.expanduser("~/Desktop/WORK 2026/CLAUDE WORK FOLDERS/STUDIO-PWA/app")
OUT = os.path.expanduser("~/.claude/nota/cleaner-app-cek.md")
MAXN = 30
IDENT = r"[A-Za-z_$][\w$]*"


def _strip(src):
    return re.sub(r"/\*.*?\*/", " ", src, flags=re.S)   # komen blok; komen // dibiar (URL dalam string)


def scan(app=APP):
    files = sorted(glob.glob(os.path.join(app, "js", "**", "*.js"), recursive=True))
    html = open(os.path.join(app, "index.html"), encoding="utf-8", errors="ignore").read()
    src = {f: _strip(open(f, encoding="utf-8", errors="ignore").read()) for f in files}
    mt = {f: os.path.getmtime(f) for f in files}
    every = "\n".join(src.values()) + "\n" + html
    # 1. tindakan
    defs = {}
    for f, s in src.items():
        for m in re.finditer(r"\bA\.(" + IDENT + r")\s*=(?![=>])|\bA\[['\"](" + IDENT + r")['\"]\]\s*=(?![=>])", s):
            defs.setdefault(m.group(1) or m.group(2), f)
    acts = []
    for n, f in defs.items():
        e = re.escape(n)
        q = len(re.findall(r"""(?<![\w$])['"`]""" + e + r"""['"`]""", every))
        dot = len(re.findall(r"\bA\." + e + r"\b(?!\s*=(?![=>]))", every))
        da = len(re.findall(r"data-act\s*=\s*" + e + r"\b", every))
        if not (q or dot or da):
            acts.append((mt.get(f, 0), n, os.path.relpath(f, app)))
    # 2. skrin
    tabs_def = re.compile(r"const TABS_\s*=\s*\[.*?\]\.map", re.S)
    noTabs = tabs_def.sub(" ", every)
    nav = re.search(r"const NAV\s*=\s*\[([^\]]*)\]", every)
    navk = set(re.findall(r"['\"]([\w-]+)['\"]", nav.group(1))) if nav else set()
    views = {}
    for f, s in src.items():
        for m in re.finditer(r"\bV\.(" + IDENT + r")\s*=(?![=>])|\bV\[['\"]([\w-]+)['\"]\]\s*=(?![=>])", s):
            views.setdefault(m.group(1) or m.group(2), f)
    vw = []
    for k, f in views.items():
        e = re.escape(k)
        if k in navk or k == "home":
            continue
        q = re.search(r"""(?<![\w$-])['"`]#?""" + e + r"""['"`]|#""" + e + r"""\b|data-id\s*=\s*['"]""" + e + r"""['"]""", noTabs)
        if not q:
            vw.append((mt.get(f, 0), k, os.path.relpath(f, app)))
    # 3. fail tabs tak dimuat
    loaded = set(re.findall(r"""src\s*=\s*['"]([^'"?]+\.js)""", html))
    fl = []
    for f in glob.glob(os.path.join(app, "js", "tabs", "*.js")):
        rel = os.path.relpath(f, app)
        if rel not in loaded and os.path.basename(f) not in every.replace(html, ""):
            fl.append((os.path.getmtime(f), os.path.basename(f), rel))
    return sorted(acts), sorted(vw), sorted(fl), len(defs), len(views)


def report(acts, vw, fl, nA, nV):
    d = lambda t: datetime.datetime.fromtimestamp(t).strftime("%d/%m")
    L = [f"# Cleaner: bahagian app tiada butang (lapor sahaja)", "",
         f"Semakan: {datetime.datetime.now():%d %b %Y %H:%M}. Studio PWA. Tiada apa dibuang; Cleaner TAK buang kod app sendiri (Mira pilih dulu).", "",
         f"- Tindakan tiada butang: {len(acts)} (daripada {nA})",
         f"- Skrin tak boleh dicapai: {len(vw)} (daripada {nV})",
         f"- Fail tabs tak dimuat: {len(fl)}", "",
         "Senarai (fail paling lama diubah dulu; nama, fail, tarikh fail diubah). Mungkin tersalah: butang yang namanya dibina dari pemboleh ubah.", ""]
    rows = [("tindakan", *x) for x in acts] + [("skrin", *x) for x in vw] + [("fail", *x) for x in fl]
    rows.sort(key=lambda r: r[1])
    for kind, t, n, f in rows[:MAXN]:
        L.append(f"- {kind} `{n}` · {f} · {d(t)}")
    if len(rows) > MAXN:
        L.append(f"- ... dan {len(rows) - MAXN} lagi (python3 ~/MiracikcitTranscribe/appcek.py --lihat)")
    return "\n".join(L) + "\n", rows


def main():
    acts, vw, fl, nA, nV = scan()
    txt, rows = report(acts, vw, fl, nA, nV)
    if "--lihat" in sys.argv:
        print(txt)
        if "--semua" in sys.argv:
            for r in rows:
                print(r)
        return
    with open(OUT + ".tmp", "w", encoding="utf-8") as fh:
        fh.write(txt)
    os.replace(OUT + ".tmp", OUT)
    print(f"appcek: tindakan {len(acts)}, skrin {len(vw)}, fail {len(fl)} -> {OUT}")


if __name__ == "__main__":
    main()
