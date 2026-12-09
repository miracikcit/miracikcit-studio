"""Suruh Claude tukar footage (p100, 9 Dis 2026, Mira lulus lakaran https://claude.ai/artifact/8GLdibTxdNNVGQRgX3zYA3).

Kerja ed_foot mode "pick" {vid, items: [{k, n, q, vo, len}], used: [[abs, a, b]], idx}:
  k = id klip, q = apa Mira nak (kosong = ikut VO), vo = ayat VO pada klip tu, len = saat footage yang diperlukan.
  SATU panggilan Claude Sonnet effort low untuk semua klip, TEKS sahaja (ayat cerita footage dalam desc.json, kapsyen.py). Tiada gambar, tiada video.
  Scene yang dah dipakai dan scene ber-awas (plat, muka orang asing, Mira dah buang dalam tapis) tak dihantar langsung.
Status + hasil: doc edpick/<vid> {status, pct, res: [{k, a: [{f, abs, t, d}], m}], usage}. noidx = footage belum ada ayat cerita:
  editor tanya Mira dulu, kemudian hantar semula dengan idx 1 (Claude Sonnet tengok gambar SEKALI, nota masuk desc.json dan diguna semula oleh semua kerja edit).
"""
import json, os, re, subprocess, sys, tempfile, shutil
from concurrent.futures import ThreadPoolExecutor

CUT = os.path.expanduser("~/.claude/assets/cut-tools")
VENV = os.path.expanduser("~/.claude/venv-edit/bin/python")
MAXROW = 420

PROMPT = """Kau bantu Mira (@miracikcit) tukar klip footage dalam video yang dah ada VO. Di bawah: SENARAI scene footage projek ni (nombor, panjang saat, cantik 1-3, jenis shot, apa yang nampak) dan KLIP yang dia nak tukar.
Untuk setiap klip pilih 3 scene: pertama yang PALING kena, kemudian dua pilihan ganti yang berbeza.
Peraturan:
- "nak" = apa Mira minta, ikut maksudnya walaupun perkataan lain. "nak" kosong = pilih yang menunjukkan apa yang "vo" sebut.
- Utamakan apa yang NAMPAK sepadan, kemudian cantik lebih tinggi, kemudian panjang scene cukup untuk klip.
- Jangan guna scene yang sama sebagai pilihan pertama untuk dua klip.
- Tiada scene yang betul-betul sepadan = pilih yang paling hampir dan tulis "m": satu ayat pendek Bahasa Melayu apa yang tiada. Kalau sepadan, "m" kosong.
SENARAI:
%s
KLIP:
%s
Balas JSON sahaja: {"p":[{"k":1,"s":[12,40,7],"m":""}]}"""

LOOK = """Baca gambar ini dengan tool Read: %s
Ia grid klip footage (tempat: %s). Ikut arahan di bawah, tapi JANGAN tulis fail: balas SATU objek JSON sahaja {"r":[...]} dengan satu entri setiap sel bernombor (%d sel).

%s"""


def _kaps():
    if CUT not in sys.path:
        sys.path.insert(0, CUT)
    import kapsyen
    return kapsyen


def rows_of(cat, K):
    """Ayat cerita yang merujuk footage dalam katalog: [{v, a, b, desc, q, shot}] (v = indeks video katalog)."""
    by = {}
    for j, v in enumerate(cat["vids"]):
        try:
            by[(os.path.basename(v["abs"]), os.path.getsize(v["abs"]))] = j
        except OSError:
            pass
    path = {os.path.realpath(v["abs"]): j for j, v in enumerate(cat["vids"])}
    try:
        lib = {c["kunci"]: c for c in json.load(open(os.path.join(K.LIB, "index.json")))["clips"]}
    except Exception:
        lib = {}
    out, cov = [], set()
    for k, v in K.load_desc().items():
        c = v.get("x") or lib.get(k)
        if not c:
            continue
        a = c.get("asal")
        j = by.get((os.path.basename(a["rel"]), a["size"])) if a else path.get(os.path.realpath(c.get("path") or "-"))
        if j is None:
            continue
        cov.add(j)
        if K.awas(c, v):
            continue
        s, e = (float(a["a"]), float(a["b"])) if a else (0.0, float(c.get("len") or cat["vids"][j]["d"]))
        out.append({"v": j, "a": s, "b": e, "desc": v["desc"], "q": int(v.get("cantik") or 2), "shot": v.get("shot") or ""})
    out.sort(key=lambda r: (r["v"], r["a"]))
    return out, cov


def look(W, cfg, cat, doc, K, st):
    """Footage belum ada ayat cerita: buat grid (0 token), Claude Sonnet tengok setiap grid sekali, nota masuk desc.json."""
    import edfoot, sbhs
    src = edfoot._src_root(doc)
    folder = src if src and edfoot._inside(edfoot.ROOT, src) else os.path.commonpath([os.path.dirname(v["abs"]) for v in cat["vids"]])
    name = "Raw " + re.sub(r"\s+", " ", os.path.basename(folder))[:60]
    work, tot = tempfile.mkdtemp(prefix="edpick-"), {"in": 0, "out": 0}
    try:
        st(status="proses", pct=6, step="Mac mini baca footage")
        p = subprocess.Popen([VENV, os.path.join(CUT, "kapsyen.py"), "raw", work, folder, "--tempat", name], stdout=subprocess.PIPE, stderr=subprocess.STDOUT, text=True)
        n, log = 0, []
        for ln in p.stdout:
            log.append(ln)
            if ln.startswith("baca "):
                n += 1
                if n % 5 == 0:
                    st(status="proses", pct=min(30, 6 + int(24 * n / max(1, len(cat["vids"])))), step="Mac mini baca footage")
        if p.wait():
            raise RuntimeError("Baca footage gagal: " + "".join(log)[-200:])
        mp = json.load(open(os.path.join(work, "map.json")))
        arah = open(os.path.join(CUT, "kapsyen-prompt.md")).read()
        done = []

        def one(it):
            nm, m = it
            j, u = sbhs._claude(W, cfg, LOOK % (os.path.join(work, nm + ".jpg"), m["tempat"], len(m["kunci"]), arah), read_dir=work, effort="low", timeout=600)
            tot["in"] += u["in"]
            tot["out"] += u["out"]
            json.dump(j.get("r") or [], open(os.path.join(work, nm + ".json"), "w"), ensure_ascii=False)
            done.append(nm)
            st(status="proses", pct=30 + int(45 * len(done) / len(mp)), step="Claude tengok footage (sekali sahaja)", usage=tot)
        try:
            with ThreadPoolExecutor(max_workers=2) as ex:
                list(ex.map(one, mp.items()))
        finally:
            if done:   # grid yang siap tetap disimpan walau ada yang gagal: token tak terbuang
                K.merge(work)
    except Exception as e:
        if tot["in"]:
            e.usage = tot
        raise
    finally:
        shutil.rmtree(work, ignore_errors=True)
    return tot


def choose(j, rows, items, cat):
    """Jawapan Claude -> [{k, a: [{f, abs, t, d}], m}]. Nombor tak sah, terlalu pendek dan pilihan berulang dibuang."""
    by, res, first = {}, [], set()
    for x in (j or {}).get("p") or []:
        try:
            by[int(x.get("k"))] = x
        except (TypeError, ValueError):
            pass
    for n, it in enumerate(items, 1):
        x, out, ln = by.get(n) or {}, [], float(it.get("len") or 2)
        for s in x.get("s") or []:
            try:
                r = rows[int(s) - 1] if int(s) > 0 else None
            except (TypeError, ValueError, IndexError):
                r = None
            if not r or any(o["_r"] is r for o in out) or (not out and id(r) in first):
                continue
            v = cat["vids"][r["v"]]
            if v["d"] - 0.05 < ln:
                continue
            t = r["a"] + min(1.0, max(0.0, (r["b"] - r["a"] - ln) / 2))   # langkau saat awal kalau scene lebih panjang dari klip
            t = max(0.0, min(t, v["d"] - 0.05 - ln))
            out.append({"f": v["f"], "abs": v["abs"], "t": round(t, 2), "d": r["desc"], "_r": r})
        if out:
            first.add(id(out[0]["_r"]))
        res.append({"k": it["k"], "a": [{q: o[q] for q in ("f", "abs", "t", "d")} for o in out[:3]], "m": str(x.get("m") or "")[:160]})
    return res


def run(inp, sheet, cfg, W, vid, doc):
    import capsemak, edfoot
    K = _kaps()
    st = lambda **kw: edfoot._put(sheet, vid, _doc="edpick/" + vid, mode="pick", job=inp.get("job"), **kw)
    try:
        cat = json.load(open(os.path.join(doc["dir"], "cat", "cat.json")))
    except Exception:
        raise RuntimeError("Gambar footage belum siap. Cuba lagi sekejap lagi")
    items = [x for x in (inp.get("items") or []) if x.get("k")][:12]
    if not items:
        raise RuntimeError("Tiada klip dipilih")
    rows, cov = rows_of(cat, K)
    u0 = {"in": 0, "out": 0}
    if len(cov) < 0.4 * len(cat["vids"]):
        if not inp.get("idx"):
            return st(status="sedia", noidx=1, n=len(cat["vids"]) - len(cov))
        u0 = look(W, cfg, cat, doc, K, st)
        rows, cov = rows_of(cat, K)
    used = [(os.path.realpath(str(u[0])), float(u[1]), float(u[2])) for u in inp.get("used") or [] if len(u) == 3]
    rows = [r for r in rows if not any(p == os.path.realpath(cat["vids"][r["v"]]["abs"]) and min(b, r["b"]) - max(a, r["a"]) > 0.5 * min(b - a, r["b"] - r["a"]) for p, a, b in used)]
    if not rows:
        raise RuntimeError("Semua scene yang bernota dah dipakai dalam video ni. Pilih sendiri dalam grid")
    if len(rows) > MAXROW:
        rows = sorted(sorted(rows, key=lambda r: -r["q"])[:MAXROW], key=lambda r: (r["v"], r["a"]))
    st(status="proses", pct=78 if u0["in"] else 25, step="Claude sedang pilih")
    sen = "\n".join("%d %.0fs c%d %s %s" % (i, r["b"] - r["a"], r["q"], r["shot"][:1], re.sub(r",? (siang|malam)\.$", "", r["desc"])) for i, r in enumerate(rows, 1))
    kl = "\n".join("%d (%.1fs) nak: %s | vo: %s" % (i, float(x.get("len") or 2), str(x.get("q") or "").strip()[:200] or "-", str(x.get("vo") or "").strip()[:200] or "-") for i, x in enumerate(items, 1))
    try:
        j, u = capsemak.ask(W, cfg, PROMPT % (sen, kl))
    except Exception as e:
        b = getattr(e, "usage", None) or {"in": 0, "out": 0}
        if u0["in"] or b["in"]:
            e.usage = {"in": u0["in"] + b["in"], "out": u0["out"] + b["out"]}
        raise
    u = {"in": u["in"] + u0["in"], "out": u["out"] + u0["out"]}
    st(status="sedia", res=choose(j, rows, items, cat), usage=u, rows=len(rows))
    W.log.info("edpick %s: %d klip, %d scene, %s token masuk + %s keluar", vid, len(items), len(rows), u["in"], u["out"])
