#!/usr/bin/env python3
"""Stories harian @miracikcit (8 Dis 2026, Mira lulus lakaran https://claude.ai/artifact/F8DB1ojBprzaXere7wPwLF v7).

Setiap video final boleh jadi satu SET Stories:
  creative  = 2 hingga 4 klip pendek (setiap satu >= 10 s), TANPA tulisan tambahan.
  hardsell  = 1 hingga 3 GAMBAR (frame dari video) + satu ayat paling menarik perhatian di atas gambar, diolah supaya tak bunyi hard sell.
              Link produk dibawa dalam kad Studio (medan link).
Koleksi `stories`, st: buat (sesi Claude) -> semak (Mira approve dalam Studio) -> ok (bank, dijadual app) -> posted | buang.
Mira approve / minta baiki / buang dalam Studio (To Publish > Bank > Stories). App yang susun hari post (1 set sehari, gilir creative / hard sell).

Job Studio:  story_go {src, kind, name, hook, link, tab, row} = set baru; {id, mode:'fix', note} = baiki. Buka sesi Claude (Opus M).
Dalam sesi:  python3 stories.py pct <id> <0-99> "<langkah>"
             python3 stories.py clip <id> "<mp4>" <mula s> <panjang s>
             python3 stories.py photo <id> "<mp4>" <saat> "<ayat>" [top|mid|low]
             python3 stories.py reset <id>            (buang semua item set ni, mula semula)
             python3 stories.py semak <id>            (naik Drive, hantar untuk Mira approve)
Director masa final (tanpa job): python3 stories.py start "<final dalam 00. SIAP POST>" creative|hardsell  -> cetak id, kemudian clip / photo / semak.
             One Shoot: start "<final>" creative <tanda> (set kedua dari final sama); photo ... "-" = gambar tanpa ayat.
Harian:      quick() dalam worker: buang fail set yang dah posted / buang; kalau `stories/_set`.auto hidup dan bank rendah, buka SATU sesi sehari (8-10 malam).
"""
import datetime, json, os, re, shutil, subprocess, sys, threading, time

HOME = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.expanduser("~/Desktop/WORK 2026/CLAUDE EDITS")
TOPOST = os.path.join(ROOT, "00. SIAP POST")
WORK = os.path.join(HOME, "stories-work")
FONTS = os.path.expanduser("~/MiracikcitTranscribe/fonts/gs")
FONT = "Poppins-800.ttf"
_q = {"t": 0, "day": ""}
now = lambda: int(time.time() * 1000)

RULES = ("PERATURAN STORIES (Mira 8 Dis 2026). Sumber: {path}. Jenis: {kind}. "
         "Tengok video dulu (ffmpeg: grid frame setiap 2 s) dan baca caption / hook: `python3 ~/MiracikcitTranscribe/studio.py get stories/{id}`. "
         "CREATIVE (Mira 9 Dis) = FOOTAGE RAW asal projek (folder footage dalam CLAUDE EDITS, BUKAN video final; tiada VO, tiada tulisan): pilih 2 hingga 4 klip paling menarik (aksi jelas, anak main, shot paling cantik), bilangan ikut kesesuaian footage. "
         "Setiap klip SEKURANG-KURANGNYA 10 saat, mula dan habis pada sempadan ayat / aksi (jangan potong tengah perkataan), TIADA tulisan tambahan: "
         "python3 ~/MiracikcitTranscribe/stories.py clip {id} \"<mp4>\" <mula s> <panjang s>. "
         "HARD SELL (Mira 9 Dis) = fokus PRODUK + USP: gambar dari footage RAW (tanpa tulisan): 1 gambar produk close-up tajam, kemudian gambar yang tunjuk USP utama berlaku (aksi produk). Ayat setiap gambar = satu USP sebenar dari transkrip / skrip video, bukan ayat masalah rawak. JANGAN guna produk Moom (Mira buang). 1 hingga 3 gambar: pilih frame paling tajam dan cantik (produk + tangan / muka jelas; elak frame yang penuh tulisan, blur, Mira tak bertudung / lengan pendek), "
         "dan untuk setiap gambar tulis SATU ayat paling menarik perhatian dari video tu, diolah jadi cerita / rasa ingin tahu supaya TAK bunyi hard sell "
         "(tiada harga, tiada 'beli sekarang', tiada 'beg kuning', tiada nama kedai; paling banyak 9 patah perkataan; suara Mira ikut ~/.claude/skills/caption-mira/voice.md; setiap gambar ayat lain): "
         "~/MiracikcitTranscribe/venv/bin/python3 ~/MiracikcitTranscribe/stories.py photo {id} \"<mp4>\" <saat> \"<ayat>\" [top|mid|low] (letak ayat di kawasan yang tak tutup muka Mira atau produk). "
         "Lapor langkah: python3 ~/MiracikcitTranscribe/stories.py pct {id} <0-99> \"<langkah>\". "
         "SEMAK setiap hasil sebelum hantar (buka jpg; tengok frame awal / tengah / hujung setiap klip): tajam, ayat boleh dibaca, tiada salah eja. "
         "Kemudian: python3 ~/MiracikcitTranscribe/stories.py semak {id}. JANGAN ubah video final, JANGAN tulis Sheet, JANGAN post. Mira approve dalam Studio.")
BUILD = "STORIES untuk Studio (rekod stories/{id}). " + RULES
FIX = ("STORIES: Mira minta BAIKI set stories/{id}: <<{note}>>. Tengok item sedia ada (`studio.py get stories/{id}`, fail dalam ~/MiracikcitTranscribe/stories-work/{id}/). "
       "Kalau perlu ganti semua: python3 ~/MiracikcitTranscribe/stories.py reset {id} dulu. " + RULES)


def _W():
    sys.path.insert(0, HOME)
    import worker as W
    return W


def _get(sheet, sid):
    if not re.fullmatch(r"[a-z0-9-]{3,90}", sid or ""):
        raise RuntimeError("id Stories tak sah")
    d = sheet.call("dget", path="stories/" + sid).get("doc")
    if not d:
        raise RuntimeError("Set Stories ni dah tiada dalam Studio")
    return d


def _merge(sheet, sid, f):
    d = _get(sheet, sid)
    d.update(f)
    d["updated"] = now()
    sheet.call("dset", path="stories/" + sid, data=d)
    return d


def _watch_put(sheet, sid, f):
    try:
        d = _get(sheet, sid)
        for k in ("chat", "sessionAt"):
            if f.get(k):
                d[k] = f[k]
        sheet.call("dset", path="stories/" + sid, data=dict(d, updated=now()))
    except Exception:
        pass


def _slug(name):
    s = re.sub(r"\.(mp4|mov|m4v)$", "", str(name), flags=re.I)
    s = re.sub(r"[^a-z0-9]+", "-", s.lower()).strip("-")[:60] or "video"
    return "st-" + s + "-" + datetime.datetime.now().strftime("%m%d%H%M")


def _src(name):
    p = os.path.realpath(os.path.join(TOPOST, os.path.basename(str(name))))
    if not p.startswith(os.path.realpath(TOPOST) + os.sep) or not os.path.isfile(p):
        raise RuntimeError("Video final tak dijumpai dalam 00. SIAP POST: " + str(name))
    return p


def _new(sheet, src, kind, extra=None, tag=""):
    if kind not in ("creative", "hardsell"):
        raise RuntimeError("jenis mesti creative atau hardsell")
    p = _src(src)
    sid = _slug(os.path.basename(p)) + ("-" + re.sub(r"[^a-z0-9]", "", str(tag).lower())[:8] if tag else "")   # One Shoot: set klip + set gambar dari final sama
    d = {"src": os.path.basename(p), "kind": kind, "items": [], "st": "buat", "pct": 1, "status": "Mula", "created": now(), "updated": now()}
    for k in ("name", "hook", "link", "tab", "row"):
        if extra and extra.get(k) not in (None, ""):
            d[k] = extra[k]
    sheet.call("dset", path="stories/" + sid, data=d)
    return sid, p


def job_story_go(inp, sheet, cfg, W):
    mode = str(inp.get("mode") or "build")
    if mode == "fix":
        sid = str(inp.get("id") or "")
        d = _get(sheet, sid)
        if d.get("st") not in ("semak", "ok", "buat"):
            raise RuntimeError("Set ni tak boleh dibaiki (" + str(d.get("st")) + ")")
        if d.get("st") == "buat" and now() - (d.get("sessionAt") or 0) < 10 * 60000:
            return {"dup": 1}
        note = str(inp.get("note") or "").strip()[:600]
        if not note:
            raise RuntimeError("Tulis apa nak dibaiki")
        path = _src(d.get("src"))
        prompt = FIX.replace("{note}", note)
    else:
        if now() - _q.get("go:" + str(inp.get("src")), 0) < 10 * 60000:
            return {"dup": 1}
        _q["go:" + str(inp.get("src"))] = now()
        sid, path = _new(sheet, inp.get("src"), str(inp.get("kind") or ""), inp)
        d, note, prompt = _get(sheet, sid), "", BUILD
    kind = d.get("kind")
    prompt = prompt.replace("{id}", sid).replace("{path}", path).replace("{kind}", "CREATIVE" if kind == "creative" else "HARD SELL")
    main = os.path.join(ROOT, "05. CREATIVE" if kind == "creative" else "01. HARD SELL")
    cli = W.find_tool("claude", [cfg.get("claude_cli")])
    if not cli:
        raise RuntimeError("Claude Code tak dijumpai dalam Mac mini.")
    W.ensure_edit_settings(main)
    q = lambda x: "'" + str(x).replace("'", "'\\''") + "'"
    dd = os.path.join(HOME, "edit-now")
    os.makedirs(dd, exist_ok=True)
    cmdf, logf = os.path.join(dd, sid + ".command"), os.path.join(dd, sid + ".log")
    if os.path.exists(logf):
        os.remove(logf)
    title = "Stories · " + str(d.get("name") or d.get("src") or sid)[:40]
    with open(cmdf, "w", encoding="utf-8") as fh:
        fh.write("#!/bin/zsh -l\n# Dibuat oleh Stories dalam Miracikcit Studio\n" f"cd {q(main)} || exit 1\n"
                 f"exec /usr/bin/script -q {q(logf)} {q(W.rc_cli(cli))} --model {W.EDIT_MODEL} --effort {W.EDIT_EFFORT} -n {q(title)} --remote-control {q(title)} {q(prompt)}\n")
    os.chmod(cmdf, 0o755)
    r = subprocess.run(["/usr/bin/open", "-a", "Terminal", cmdf], capture_output=True, text=True, timeout=30)
    if r.returncode != 0:
        raise RuntimeError("Tak dapat buka Terminal: " + (r.stderr or "")[-200:])
    _merge(sheet, sid, {"st": "buat", "pct": 2, "status": "Sesi dibuka", "note": note, "sessionAt": now(), "chat": ""})
    threading.Thread(target=W._watch_session, args=(sheet, sid, logf), kwargs={"put": lambda f: _watch_put(sheet, sid, f)}, daemon=True).start()
    return {"story": sid}


# ---------- potong klip / buat gambar (dipanggil dari sesi Claude) ----------
def _ff(W):
    return W.find_tool("ffmpeg") or "ffmpeg"


def _man(sid):
    d = os.path.join(WORK, sid)
    os.makedirs(d, exist_ok=True)
    f = os.path.join(d, "manifest.json")
    try:
        return d, f, json.load(open(f, encoding="utf-8"))
    except Exception:
        return d, f, []


def _save(f, m):
    with open(f, "w", encoding="utf-8") as fh:
        json.dump(m, fh, ensure_ascii=False, indent=1)


def _in(mp4):
    p = os.path.realpath(mp4)
    if not os.path.isfile(p) or not (p.startswith(os.path.realpath(ROOT) + os.sep)):
        raise SystemExit("Sumber mesti video dalam CLAUDE EDITS")
    return p


def _dur(W, p):
    r = subprocess.run([W.find_tool("ffprobe") or "ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", p], capture_output=True, text=True)
    try:
        return float(r.stdout.strip())
    except Exception:
        return 0.0


def clip(W, sheet, sid, mp4, start, dur):
    d0 = _get(sheet, sid)
    start, dur, p = float(start), float(dur), _in(mp4)
    if d0.get("kind") == "creative" and dur < 10:
        raise SystemExit("Klip creative mesti sekurang-kurangnya 10 saat (Mira 8 Dis)")
    if dur > 60:
        raise SystemExit("Klip Story paling panjang 60 saat")
    tot = _dur(W, p)
    if tot and start + dur > tot + 0.05:
        raise SystemExit(f"Melebihi panjang video ({tot:.1f} s)")
    d, f, m = _man(sid)
    if len(m) >= 4:
        raise SystemExit("Paling banyak 4 item satu set")
    n = max([int(x["k"]) for x in m] + [0]) + 1
    out = os.path.join(d, f"{sid}_{n}.mp4")
    cmd = [_ff(W), "-y", "-v", "error", "-ss", f"{start:.3f}", "-i", p, "-t", f"{dur:.3f}",
           "-vf", "scale=1080:1920:force_original_aspect_ratio=decrease,pad=1080:1920:(ow-iw)/2:(oh-ih)/2,setsar=1,fade=t=in:st=0:d=0.15",
           "-af", f"afade=t=in:st=0:d=0.08,afade=t=out:st={max(0, dur - 0.15):.3f}:d=0.15",
           "-c:v", "libx264", "-preset", "medium", "-crf", "22", "-maxrate", "9M", "-bufsize", "18M", "-pix_fmt", "yuv420p", "-c:a", "aac", "-b:a", "160k", "-movflags", "+faststart", out]
    r = subprocess.run(cmd, capture_output=True, text=True)
    if r.returncode != 0 or not os.path.isfile(out) or os.path.getsize(out) < 20000:
        raise SystemExit("ffmpeg gagal: " + (r.stderr or "")[-300:])
    m.append({"k": str(n), "type": "clip", "file": out, "dur": round(_dur(W, out) or dur, 1), "from": [round(start, 2), round(dur, 2)]})
    _save(f, m)
    print(out)


def _wrap(draw, text, font, maxw):
    words, lines, cur = text.split(), [], ""
    for w in words:
        t = (cur + " " + w).strip()
        if draw.textlength(t, font=font) <= maxw or not cur:
            cur = t
        else:
            lines.append(cur)
            cur = w
    if cur:
        lines.append(cur)
    return lines


def photo(W, sheet, sid, mp4, t, line, pos="low"):
    from PIL import Image, ImageDraw, ImageFont, ImageFilter
    _get(sheet, sid)
    line = re.sub(r"\s+", " ", str(line)).strip()
    plain = line == "-"                                  # 8 Dis (One Shoot): Story Photo creative = gambar sahaja, tiada ayat
    line = "" if plain else line
    if (not line and not plain) or len(line.split()) > 12:
        raise SystemExit("Ayat kosong atau terlalu panjang (paling banyak 9 hingga 12 patah perkataan)")
    if re.search(r"beg kuning|RM\s?\d|beli sekarang", line, re.I):
        raise SystemExit("Ayat tak boleh ada harga, 'beli sekarang' atau 'beg kuning'")
    p = _in(mp4)
    d, f, m = _man(sid)
    if len(m) >= 4:
        raise SystemExit("Paling banyak 4 item satu set")
    n = max([int(x["k"]) for x in m] + [0]) + 1
    raw, out = os.path.join(d, f"raw_{n}.png"), os.path.join(d, f"{sid}_{n}.jpg")
    r = subprocess.run([_ff(W), "-y", "-v", "error", "-ss", f"{float(t):.3f}", "-i", p, "-frames:v", "1",
                        "-vf", "scale=1080:1920:force_original_aspect_ratio=increase,crop=1080:1920,setsar=1", raw], capture_output=True, text=True)
    if r.returncode != 0 or not os.path.isfile(raw):
        raise SystemExit("ffmpeg gagal ambil frame: " + (r.stderr or "")[-300:])
    im = Image.open(raw).convert("RGB")
    if plain:
        im.save(out, "JPEG", quality=92)
        os.remove(raw)
        m.append({"k": str(n), "type": "photo", "file": out, "line": "", "at": round(float(t), 2), "pos": pos})
        _save(f, m)
        print(out)
        return
    W0, H0, maxw = 1080, 1920, 840                       # safe zone x 120-960
    fp = os.path.join(FONTS, FONT)
    dr = ImageDraw.Draw(im)
    size, lines, font = 88, [], None
    while size >= 52:
        font = ImageFont.truetype(fp, size)
        lines = _wrap(dr, line, font, maxw)
        if len(lines) <= 3:
            break
        size -= 6
    lh = int(size * 1.18)
    th = lh * len(lines)
    y0 = {"top": 300, "mid": (H0 - th) // 2, "low": 1500 - th}.get(pos, 1500 - th)   # Story: atas 250 dan bawah 340 ditutup UI IG
    # lembut gelap di belakang ayat sahaja (bukan pil), supaya putih boleh dibaca atas apa-apa gambar
    sh = Image.new("L", (W0, H0), 0)
    ImageDraw.Draw(sh).rectangle([0, max(0, y0 - 90), W0, min(H0, y0 + th + 90)], fill=120)
    sh = sh.filter(ImageFilter.GaussianBlur(70))
    im = Image.composite(Image.new("RGB", (W0, H0), (0, 0, 0)), im, sh)
    dr = ImageDraw.Draw(im)
    for i, ln in enumerate(lines):
        w = dr.textlength(ln, font=font)
        x, y = (W0 - w) / 2, y0 + i * lh
        dr.text((x + 2, y + 3), ln, font=font, fill=(0, 0, 0))
        dr.text((x, y), ln, font=font, fill=(255, 255, 255))
    im.save(out, "JPEG", quality=92)
    os.remove(raw)
    m.append({"k": str(n), "type": "photo", "file": out, "line": line, "at": round(float(t), 2), "pos": pos})
    _save(f, m)
    print(out)


def reset(sheet, sid):
    d0 = _get(sheet, sid)
    for it in d0.get("items") or []:
        if it.get("drive"):
            try:
                sheet.call("dtrash", id=it["drive"])
            except Exception:
                pass
    d = os.path.join(WORK, sid)
    if os.path.isdir(d):
        shutil.rmtree(d)
    _merge(sheet, sid, {"items": []})
    print("kosong")


def semak(W, sheet, sid):
    d0 = _get(sheet, sid)
    d, f, m = _man(sid)
    if not m:
        raise SystemExit("Belum ada klip / gambar. Guna clip atau photo dulu")
    if d0.get("kind") == "creative" and any(x["type"] != "clip" and x.get("line") for x in m):   # 8 Dis: gambar TANPA ayat dibenarkan (One Shoot Story Photos)
        raise SystemExit("Set creative = klip sahaja")
    old = {it.get("file"): it.get("drive") for it in d0.get("items") or [] if it.get("drive")}
    parent = sheet.call("dpath", base="studio", path=["TO POST FINAL", "STORIES"], share=True)["id"]   # 10 Dis: mesti dalam TO POST FINAL, kalau tak Apps Script file_chunk tolak (Share gagal di phone)
    items = []
    for i, x in enumerate(m):
        if not os.path.isfile(x["file"]):
            raise SystemExit("Fail hilang: " + x["file"])
        _merge(sheet, sid, {"pct": min(98, 60 + i * 10), "status": f"Naik Drive {i + 1}/{len(m)}"})
        fid = old.get(x["file"]) or W.drive_upload(sheet, x["file"], parent)
        it = {"k": x["k"], "type": x["type"], "file": x["file"], "name": os.path.basename(x["file"]), "drive": fid, "size": os.path.getsize(x["file"])}
        for k in ("dur", "line"):
            if x.get(k) is not None:
                it[k] = x[k]
        items.append(it)
    keep = {it["drive"] for it in items}
    for fid in old.values():
        if fid not in keep:
            try:
                sheet.call("dtrash", id=fid)
            except Exception:
                pass
    _merge(sheet, sid, {"st": "semak", "items": items, "pct": 100, "status": "", "note": "", "readyAt": now(), "p": {}})
    print("semak:", sid, len(items), "item")


# ---------- harian: kemas fail + auto buat ----------
def _docs(sheet):
    return [dict(x["d"], id=x["p"][8:]) for x in sheet.call("pull", since=0).get("docs", []) if x["p"].startswith("stories/") and x.get("d")]


def sweep(sheet, docs):
    """Set posted (lebih 1 hari) / buang: fail Mac + Drive dibuang, doc kekal sebagai rekod (items dikosongkan)."""
    for d in docs:
        if d["id"].startswith("_") or d.get("cleared"):
            continue
        done = d.get("st") == "buang" or (d.get("st") == "posted" and now() - (d.get("postedAt") or now()) > 24 * 3600e3)
        if not done:
            continue
        for it in d.get("items") or []:
            if it.get("drive"):
                try:
                    sheet.call("dtrash", id=it["drive"])
                except Exception:
                    pass
        w = os.path.join(WORK, d["id"])
        if os.path.isdir(w):
            shutil.rmtree(w, ignore_errors=True)
        try:
            _merge(sheet, d["id"], {"cleared": now(), "n": len(d.get("items") or []), "items": []})
        except Exception:
            pass


def quick(sheet, cfg, W):
    h = datetime.datetime.now().hour
    if time.time() - _q["t"] < 1800:
        return
    _q["t"] = time.time()
    docs = _docs(sheet)
    sweep(sheet, docs)
    st = next((d for d in docs if d["id"] == "_set"), {})
    today = datetime.date.today().isoformat()
    if not st.get("auto") or h not in (20, 21) or _q["day"] == today:
        return
    live = [d for d in docs if not d["id"].startswith("_") and d.get("st") in ("buat", "semak", "ok")]
    if len(live) >= 3 or any(d.get("st") == "buat" for d in live):
        return
    want = st.get("want") or []          # ditulis app: senarai {src, kind, name, hook, link, tab, row} video tanpa Stories, yang patut dibuat dulu
    have = {d.get("src") for d in docs}
    for w in want:
        if w.get("src") and not str(w["src"]).lower().startswith("moom") and w["src"] not in have and os.path.isfile(os.path.join(TOPOST, os.path.basename(w["src"]))):
            _q["day"] = today
            W.log.info("Stories harian: %s", w["src"])
            job_story_go(dict(w, mode="build"), sheet, cfg, W)
            return


def main():
    a = sys.argv[1:]
    if not a:
        raise SystemExit(__doc__)
    W = _W()
    sheet = W.Sheet(W.load_cfg())
    c = a[0]
    if c == "pct" and len(a) >= 4:
        _merge(sheet, a[1], {"pct": max(0, min(99, int(a[2]))), "status": a[3][:80]})
    elif c == "start" and len(a) >= 3:
        sid, p = _new(sheet, a[1], a[2], tag=a[3] if len(a) > 3 else "")
        print(sid)
    elif c == "clip" and len(a) >= 5:
        clip(W, sheet, a[1], a[2], a[3], a[4])
    elif c == "photo" and len(a) >= 5:
        photo(W, sheet, a[1], a[2], a[3], a[4], a[5] if len(a) > 5 else "low")
    elif c == "reset" and len(a) >= 2:
        reset(sheet, a[1])
    elif c == "semak" and len(a) >= 2:
        semak(W, sheet, a[1])
    else:
        raise SystemExit(__doc__)


if __name__ == "__main__":
    main()
