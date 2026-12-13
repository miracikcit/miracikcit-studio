#!/usr/bin/env python3
"""Set Gaya dari screenshot (job gset_make, 30 Nov 2026, Mira lulus lakaran https://claude.ai/artifact/GdtqFUJEcUphxQDQauMm7i).

Studio > Gaya > pilih gambar rujukan > "Jadikan Set". Mac mini:
1. muat turun gambar (Drive), kecilkan;
2. Claude (Sonnet, effort low, SATU panggilan) baca gambar: ayat setiap baris, kotak baris, huruf, tebal, italic dan
   TIGA calon fon Google Fonts setiap baris + fon caption yang sepadan;
3. warna setiap baris diambil TERUS dari piksel gambar (kelompok warna dalam kotak baris; tekaan Claude hanya memilih kelompok);
4. calon fon yang tiada di Google Fonts dibuang;
5. doc gsets/<id> ditulis dengan status 'semak'. Set hanya masuk editor selepas Mira tekan Simpan (status 'aktif').

Doc gsets/<id>: {name, src (id inspo), asset, status queued|run|semak|aktif|error, pct, msg, err,
  txt{a,b,c}, a|b|c {f,w,i,u,c,al,size}, cand{a|b|c:[{f,w,i}]}, pal[hex], cap{f,w,z}, capc[{f,w}], key{f,w,i}, col{t,k},
  capStyle, fxf, note (apa yang tak dapat ditiru), usage}. Editor baca medan a/b/c/cap/key/col/capStyle/fxf (gsFromDoc dalam src/editor.js).
"""
import json
import os
import re
import shutil
import tempfile
import time
import urllib.parse
import urllib.request

UA = "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Safari/605.1.15"
ROLES = ("a", "b", "c")

PROMPT = """Baca SATU gambar rujukan design ni dengan tool Read: {file}

Ia screenshot reel / poster dengan TAJUK bergaya. Tugas: huraikan tajuk tu supaya boleh ditiru dengan fon Google Fonts.
Abaikan teks antara muka app (nama akaun, butang, kiraan like, caption kecil platform).

Pilih sehingga TIGA baris tajuk dan beri peranan:
- "b" = baris PALING BESAR / kata kunci (wajib ada)
- "a" = baris kecil di atas atau sebelum kata kunci (kalau ada)
- "c" = baris di bawah atau selepas kata kunci (kalau ada)
Kalau tajuk lebih tiga baris, gabungkan baris yang gayanya sama.
{note}
Jawab JSON SAHAJA, tanpa ayat lain:
{{"lines": [{{"role": "a|b|c", "text": "ayat baris tu tepat macam dalam gambar",
   "box": [x0, y0, x1, y1],
   "case": "upper|lower|title|asis", "italic": true|false, "weight": 300,
   "color": "#rrggbb", "size": 100,
   "cands": [{{"f": "Nama Fon Google", "w": 800, "i": 0}}, {{...}}, {{...}}]}}],
 "caption": [{{"f": "Nama Fon Google", "w": 500}}, {{...}}],
 "fx": "Nama Fon Google untuk label / effect (mudah dibaca, bukan skrip)",
 "note": "satu ayat pendek Bahasa Melayu: apa dalam gambar yang TAK dapat ditiru dengan fon dan warna sahaja (cth bayang 3D, teks melengkung, sticker). Kosong kalau tiada."}}

Peraturan:
- "box" = kotak baris tu sebagai pecahan lebar dan tinggi gambar (0 hingga 1), ketat pada huruf.
- "size" = tinggi huruf baris tu berbanding baris "b" dalam peratus (b = 100).
- "cands" = TIGA fon Google Fonts yang paling hampir dengan rupa huruf, yang paling hampir dulu. Nama keluarga mesti tepat macam di fonts.google.com
  (contoh: Poppins, Anton, League Gothic, Instrument Serif, Playfair Display, Caveat, Patrick Hand SC, Allura,
  Josefin Sans, Outfit, Libre Caslon Text, Gloock, Plus Jakarta Sans; JANGAN cadang Permanent Marker, Montserrat, Nunito,
  Londrina Solid, Reenie Beanie, Fredoka, Mrs Saint Delafield: Mira dah buang). "w" = ketebalan
  yang fon tu ada (100 hingga 900). "i" = 1 kalau italic.
- "caption" = DUA fon untuk sari kata kecil yang sepadan dengan gaya tajuk, pilih HANYA daripada: Poppins 500, Outfit 600, Inter 700, Plus Jakarta Sans 800 (pilihan Mira).
- "color" = warna huruf baris tu (anggaran; warna tepat akan diambil dari piksel).
"""


def _hex(rgb):
    return "#%02x%02x%02x" % tuple(int(v) for v in rgb[:3])


def _rgb(h):
    h = str(h or "").lstrip("#")
    if len(h) == 3:
        h = "".join(c * 2 for c in h)
    try:
        return tuple(int(h[i:i + 2], 16) for i in (0, 2, 4))
    except Exception:
        return (255, 255, 255)


def line_colors(img_path, box, guess, n=5):
    """Kelompok warna dalam kotak baris (piksel sebenar). Pulang (warna teks, semua kelompok).
    Warna teks = kelompok paling dekat dengan tekaan Claude; kelompok paling besar dianggap latar kecuali ia memang paling dekat."""
    from PIL import Image
    im = Image.open(img_path).convert("RGB")
    W, H = im.size
    x0, y0, x1, y1 = [max(0.0, min(1.0, float(v))) for v in (list(box) + [0, 0, 1, 1])[:4]]
    if x1 - x0 < 0.02 or y1 - y0 < 0.01:
        x0, y0, x1, y1 = 0, 0, 1, 1
    crop = im.crop((int(x0 * W), int(y0 * H), max(int(x0 * W) + 2, int(x1 * W)), max(int(y0 * H) + 2, int(y1 * H))))
    crop.thumbnail((240, 240))
    q = crop.quantize(colors=n, method=Image.Quantize.MEDIANCUT)
    pal = q.getpalette()[:n * 3]
    counts = sorted(q.getcolors() or [], reverse=True)
    cl = [(c, tuple(pal[i * 3:i * 3 + 3])) for c, i in counts if i * 3 + 2 < len(pal)]
    if not cl:
        return guess, []
    g = _rgb(guess)
    d = lambda c: sum((a - b) ** 2 for a, b in zip(c, g))
    best = min(cl, key=lambda x: d(x[1]))
    return _hex(best[1]), [_hex(c) for _, c in cl]


_font_ok = {}


def font_ok(f, w=400, i=0):
    """Fon wujud di Google Fonts? (cache dalam proses). Pulang ketebalan yang sah, atau None."""
    f = re.sub(r"[^A-Za-z0-9 ]", "", str(f or "")).strip()
    if not f:
        return None
    key = (f, int(w or 400), 1 if i else 0)
    if key in _font_ok:
        return _font_ok[key]
    fam = urllib.parse.quote_plus(f)
    out = None
    for q, ww in ((f"family={fam}:ital,wght@{key[2]},{key[1]}", key[1]), (f"family={fam}", 400)):
        try:
            css = urllib.request.urlopen(urllib.request.Request(f"https://fonts.googleapis.com/css2?{q}&display=swap", headers={"User-Agent": UA}), timeout=20).read().decode()
            if "@font-face" in css:
                m = re.search(r"font-weight:\s*(\d+)", css)
                out = {"f": f, "w": ww if q.endswith(str(key[1])) else int(m.group(1)) if m else 400, "i": key[2] if "ital" in q else 0}
                break
        except Exception:
            continue
    _font_ok[key] = out
    return out


def run_gset_make(inp, sheet, cfg, W):
    import design
    import gaya
    gid = re.sub(r"[^A-Za-z0-9_-]", "", str(inp.get("id") or ""))
    if not gid or not inp.get("asset"):
        raise RuntimeError("gset_make perlukan id dan asset")
    path = "gsets/" + gid
    now = lambda: int(time.time() * 1000)

    def put(**kw):
        cur = sheet.call("dget", path=path).get("doc") or {"id": gid}
        cur.update(kw)
        cur["updated"] = now()
        sheet.call("dset", path=path, data=cur)
        return cur

    tmp = tempfile.mkdtemp(prefix="gset-")
    try:
        put(status="run", pct=10, msg="Muat turun gambar", err="")
        src = design._fetch(sheet, inp["asset"])
        img = design._small(src, os.path.join(tmp, "rujukan.jpg"))
        put(pct=30, msg="Claude sedang baca gambar")
        note = str(inp.get("note") or "").strip()[:300]
        prompt = PROMPT.format(file=img, note=("Nota Mira untuk cubaan ni: " + note + "\n") if note else "")
        out, usage = gaya._ask(dict(cfg, gaya_model=cfg.get("gset_model", "sonnet"), gaya_effort="low"), W, tmp, prompt, read=True)
        put(pct=70, msg="Ambil warna dari piksel, semak fon")
        doc, cand, txt, pal, extra = {}, {}, {}, [], []
        for L in (out.get("lines") or [])[:4]:
            r = L.get("role")
            if r not in ROLES or r in doc:
                continue
            cs = [c for c in (font_ok(c.get("f"), c.get("w"), c.get("i")) for c in (L.get("cands") or [])[:4] if isinstance(c, dict)) if c]
            seen, uniq = set(), []
            for c in cs:
                if (c["f"], c["w"], c["i"]) not in seen:
                    seen.add((c["f"], c["w"], c["i"])); uniq.append(c)
            if not uniq:
                uniq = [{"f": "Poppins", "w": 800 if r == "b" else 400, "i": 0}]
            col, cl = line_colors(img, L.get("box") or [0, 0, 1, 1], L.get("color") or "#ffffff")
            pal = [col] + [c for c in pal if c != col] if col not in pal[:3] else pal
            extra += [c for c in cl if c not in extra]
            size = int(max(20, min(220, float(L.get("size") or 100))))
            doc[r] = dict(uniq[0], u=L.get("case") if L.get("case") in ("upper", "lower", "title") else "", c=col, al="", size=size)
            cand[r] = uniq[:3]
            txt[r] = str(L.get("text") or "")[:60]
        if "b" not in doc:
            raise RuntimeError("Claude tak jumpa baris tajuk dalam gambar ni")
        # saiz dalam editor ikut templat Hx: asas baris b = 20cqw, baris a / c = 8.6cqw (43% daripada b).
        # Baris b diletak 80% supaya perkataan panjang tak terkeluar; baris kecil = nisbah dalam gambar x b, ditukar ke peratus asasnya.
        bz = 80
        for r in ("a", "c"):
            if r in doc:
                doc[r]["size"] = int(max(40, min(220, round(doc[r]["size"] * bz / 100 / 0.43 / 10) * 10)))
        doc["b"]["size"] = bz
        capc = [c for c in (font_ok(c.get("f"), c.get("w"), 0) for c in (out.get("caption") or [])[:3] if isinstance(c, dict)) if c]
        small = doc.get("a") or doc.get("c") or doc["b"]
        if not capc:
            capc = [{"f": small["f"], "w": small["w"], "i": 0}]
        fx = font_ok(out.get("fx"), 800, 0) or font_ok(doc["b"]["f"], doc["b"]["w"], 0) or {"f": "Poppins"}
        put(status="semak", pct=100, msg="", txt=txt, cand=cand, pal=(pal + [c for c in extra if c not in pal])[:8], capc=[{"f": c["f"], "w": c["w"]} for c in capc[:3]],
            cap={"f": capc[0]["f"], "w": capc[0]["w"], "z": 1}, key={"f": doc["b"]["f"], "w": doc["b"]["w"], "i": doc["b"]["i"]},
            col={"t": small["c"] if small is not doc["b"] else "#ffffff", "k": doc["b"]["c"]}, capStyle="bigkey", fxf=fx["f"],
            note=str(out.get("note") or "")[:200], usage=usage, a=doc.get("a"), b=doc["b"], c=doc.get("c"))
        return {"ok": True, "id": gid, "usage": usage}
    except Exception as e:
        put(status="error", pct=0, msg="", err=str(e)[:300])
        raise
    finally:
        shutil.rmtree(tmp, ignore_errors=True)
