#!/usr/bin/env python3
"""Draf posting gambar auto dari folder GAMBAR (29 Nov 2026, Fasa 3 workflow baru).

Mira shoot G1-G5 bersama video dan AirDrop / upload sekali; gambar masuk <folder kad>/GAMBAR (01. HARD SELL / 02. SOFT SELL VO).
Mac mini: kecilkan gambar (sips, 1440 px), muat naik ke Drive "PHOTO DRAF/<produk>", Claude Sonnet tulis carousel 5 slide
dalam format Photo Editor Fasa B ({k, g, t}) + caption Threads / IG / TikTok / FB, tulis doc phdraft/<item>.
Photo Editor tunjuk "Draf auto": Mira buka, betulkan, lulus (watermark ditambah masa hantar). Sonnet tanpa gambar, ~6k-10k token.
Status: phdraft/<item>.status proses | baru | dibuka | error (msg)."""
import json, logging, os, re, subprocess, tempfile, threading, time

log = logging.getLogger("worker")
IMAGE = (".jpg", ".jpeg", ".heic", ".png")
MAXN = 6

PROMPT = """Kau tulis POSTING GAMBAR (carousel) untuk content creator Malaysia @miracikcit. Balas SATU objek JSON sahaja, tanpa markdown.

PRODUK (dari nota):
{nota}

MOD: {mode}
GAMBAR YANG ADA (indeks ikut susunan Mira shoot; biasanya 0 = hero produk, 1 = dalam tangan / dipakai, 2 = flatlay isi kotak, 3 = detail dekat, 4 = Mira + produk):
{imgs}
{extra}
CAROUSEL 5 SLIDE (format editor):
- k = layout: "cover" (gambar penuh + tajuk besar), "step" (gambar + 1-2 baris), "pair" (2 gambar banding), "grid" (3-4 gambar), "text" (tulisan sahaja), "cta" (penutup tulisan besar).
- g = senarai indeks gambar untuk slide tu (cover / step 1 gambar, pair 2, grid 3-4, text / cta []).
- t = baris teks slide (paling banyak 3 baris pendek, baris pertama paling besar, setiap baris max 32 aksara).
{struktur}
PERATURAN: TIADA nombor harga (tiada RM, diskaun %, harga asal). Tiada health claim. Ikut "JANGAN Sebut" dalam nota. Bahasa santai rojak macam Mira, tanpa emoji dalam slide.
CAPTION: th = Threads (cerita pendek 3-5 ayat suara Mira, boleh 1 emoji), ig, tt, fb (2-4 ayat + hashtag ringkas, tiada harga).

BENTUK JSON:
{{"title": "nama pendek", "slides": [{{"k": "cover", "g": [0], "t": ["..", ".."]}}], "points": "2-4 baris isi utama", "caps": {{"th": "..", "ig": "..", "tt": "..", "fb": ".."}}}}"""

HS = """STRUKTUR HARD SELL (sama dengan video Hard Sell): 1 cover = hook + promo (cth "Mak-mak, ni tengah promo"), 2 masalah pembeli,
3 benefit utama dengan gambar (pair / grid), 4 bukti: komen / review pembeli (text), 5 cta: "Promo murah, komen NAK" (TIADA "link kat bio", Mira 16 Dis) (JANGAN sebut beg kuning: Mira tiada beg kuning)."""
VO = """STRUKTUR SOFT (produk ni TAK hard sell): 1 cover = situasi / perasaan, 2-3 cerita guna produk dalam rutin, 4 satu kelebihan yang Mira suka,
5 penutup lembut (tiada "tekan beg kuning", tiada promo, tiada desak)."""


def _photos(W, item):
    folder = str(item.get("folder") or "")
    if "/" not in folder:
        return None, []
    main, _ = W._edit_main(folder.split("/")[0])
    gdir = os.path.join(main, folder.split("/", 1)[1], "GAMBAR")
    if not os.path.isdir(gdir):
        return gdir, []
    fs = sorted((os.path.join(gdir, n) for n in os.listdir(gdir) if n.lower().endswith(IMAGE) and not n.startswith(".")),
                key=lambda p: os.path.getmtime(p))
    return gdir, fs[:MAXN]


def _merge(sheet, item_id, fields):
    cur = sheet.call("dget", path="phdraft/" + item_id).get("doc") or {}
    cur.update(fields)
    cur["updated"] = int(time.time() * 1000)
    cur.setdefault("created", cur["updated"])
    sheet.call("dset", path="phdraft/" + item_id, data=cur)


def make(sheet, W, item_id, cfg):
    item = sheet.call("dget", path="items/" + item_id).get("doc") or {}
    if not item:
        raise RuntimeError("Kad tak dijumpai")
    gdir, fs = _photos(W, item)
    if not fs:
        raise RuntimeError("Tiada gambar dalam folder GAMBAR produk ni. AirDrop gambar G1-G5 dari kad Shoot dulu.")
    p = (sheet.call("dget", path="products/" + str(item.get("productId"))).get("doc") or {}) if item.get("productId") else {}
    mode = "vo" if item.get("mode") == "vo" else "hs"
    sk = p.get("skrip") or {}
    extra = ""
    if sk.get("bagLabel") and mode == "hs":
        extra += "Ayat promo (tiada beg kuning): %s\n" % sk["bagLabel"]
    hooks = [str((s.get("hook") or {}).get("say") or "") for s in (sk.get("scripts") or [])][:6]
    if hooks:
        extra += "Hook video (jangan ulang sebiji, ambil rasa):\n" + "\n".join("- " + h for h in hooks if h) + "\n"
    slug = re.sub(r"[^A-Za-z0-9]+", "-", str(item.get("title") or item_id)).strip("-")[:50] or item_id
    fid = sheet.call("dpath", base="studio", path=["PHOTO DRAF", slug], share=True)["id"]
    ids = []
    with tempfile.TemporaryDirectory(prefix="miracikcit-phauto-") as tmp:
        for i, f in enumerate(fs):
            out = os.path.join(tmp, "G%d.jpg" % (i + 1))
            r = subprocess.run(["sips", "-s", "format", "jpeg", "-s", "formatOptions", "85", "-Z", "1440", f, "--out", out], capture_output=True, text=True, timeout=120)
            if r.returncode or not os.path.exists(out):
                raise RuntimeError("Gambar tak dapat dibaca: " + os.path.basename(f))
            ids.append(W.drive_upload(sheet, out, fid, "%s-G%d.jpg" % (slug, i + 1)))
            _merge(sheet, item_id, {"status": "proses", "pct": 10 + int(50 * (i + 1) / len(fs)), "msg": ""})
        cli = W.find_tool("claude", [cfg.get("claude_cli")])
        if not cli:
            raise RuntimeError("Claude Code tak dijumpai dalam Mac mini.")
        nota = W._skrip_nota_text(p) if p else str(item.get("title") or "")
        prompt = PROMPT.format(nota=nota or "(tiada nota)", mode="HARD SELL" if mode == "hs" else "SOFT (tanpa hard sell)",
                               imgs="\n".join("%d. %s" % (i, os.path.basename(f)) for i, f in enumerate(fs)), extra=extra, struktur=HS if mode == "hs" else VO)
        cmd = [cli, "-p", prompt, "--model", cfg.get("claude_model", "sonnet"), "--tools", "", "--system-prompt", W.AI_SYSTEM,
               "--no-session-persistence", "--output-format", "json", "--setting-sources", "", "--strict-mcp-config"]  # 3 Dis: hadkan MCP.
        r = subprocess.run(cmd, capture_output=True, text=True, timeout=600, cwd=tmp)
    try:
        d = json.loads(r.stdout)
    except Exception:
        raise RuntimeError("Claude tak jawab: " + (r.stderr or r.stdout or "")[-200:])
    txt = str(d.get("result") or "")
    if d.get("is_error") or "not logged in" in txt.lower():
        raise W.claude_err(txt)
    m = re.search(r"\{.*\}", txt, re.S)
    if not m:
        raise RuntimeError("Jawapan Claude bukan JSON")
    j = json.loads(m.group(0))
    slides = [s for s in (j.get("slides") or []) if isinstance(s, dict)][:8]
    caps = {k: str((j.get("caps") or {}).get(k) or "").strip() for k in ("th", "ig", "tt", "fb")}
    u = d.get("usage") or {}
    _merge(sheet, item_id, {"item": item_id, "prod": item.get("productId") or "", "title": str(j.get("title") or item.get("title") or "")[:60], "mode": mode,
                            "imgs": ids, "slides": slides, "points": str(j.get("points") or ""), "caps": caps, "status": "baru", "pct": 100, "msg": "",
                            "usage": {"in": u.get("input_tokens", 0) + u.get("cache_read_input_tokens", 0), "out": u.get("output_tokens", 0)}})
    return {"n": len(slides), "imgs": len(ids)}


def start(sheet, W, item_id, cfg=None):
    """Thread: status dalam phdraft/<item> supaya Studio tunjuk loader % / amaran."""
    cfg = cfg or json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "config.json")))

    def run():
        try:
            cur = sheet.call("dget", path="phdraft/" + item_id).get("doc") or {}
            if cur.get("status") in ("proses", "baru") and time.time() * 1000 - (cur.get("updated") or 0) < 600000:
                return   # dah ada draf baru / sedang buat
            _merge(sheet, item_id, {"status": "proses", "pct": 5, "msg": "", "t0": int(time.time() * 1000)})
            make(sheet, W, item_id, cfg)
            log.info("Draf gambar auto siap: %s", item_id)
        except Exception as e:
            log.exception("Draf gambar auto gagal: %s", item_id)
            try:
                _merge(sheet, item_id, {"status": "error", "msg": str(e)[:200]})
            except Exception:
                pass
    threading.Thread(target=run, daemon=True).start()
