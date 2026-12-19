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
Auto 0 token (12 Dis 2026, Mira lulus lakaran https://claude.ai/artifact/4R1j3P4S4DFNu72AMBbqRR):
             python3 stories.py auto "<folder utama>/<projek>" [hardsell|creative] [gambar|klip] [os=<id One Shoot>] [manual]
             Mac mini pilih sendiri dari footage projek (picks B-roll storyboard / bahagian berbintang Filter / frame paling tajam), TIADA sesi Claude.
             Gambar disimpan KOSONG (item.blank); ayat hard sell (teks hook skrip produk) jadi lapisan boleh ubah dalam Photo Editor Studio.
             Creative = tanpa ayat. Akaun: creative @miracikcit, hard sell @miracikcitjuga. Job Studio: story_auto {key, manual}.
             18 Dis 2026 (Mira, lakaran CpJhL7pDUp3Q5tqo9LAc9n): os=<id> dan doc oneshoot ada `stp` (pilihan sesi START One Shoot) =
             guna fail + saat Claude, ayat Claude jadi item.line (lapisan, Mira ubah dalam Photo Editor). Setiap gambar dapat 2-3 gambar ganti
             (item.alt = id Drive, untuk Change photo dalam editor, 0 token); sweep buang bila set posted / buang.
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
                 f"exec /usr/bin/script -q {q(logf)} {q(W.rc_cli(cli))} --model {W.EDIT_MODEL} --effort {W.EDIT_EFFORT} -n {q(title)} --no-chrome --remote-control {q(title)} {q(prompt)}\n")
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


def clip(W, sheet, sid, mp4, start, dur, safe=False):
    d0 = _get(sheet, sid)
    start, dur, p = float(start), float(dur), (os.path.realpath(mp4) if safe else _in(mp4))   # safe = dah disemak auto (raw boleh di PERTAMA)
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
    # 18 Dis 2026 (Mira): gambar creative boleh ada ayat (dari sesi One Shoot), jadi tiada lagi sekatan "creative = klip sahaja"
    old = {it.get("file"): it.get("drive") for it in d0.get("items") or [] if it.get("drive")}
    parent = sheet.call("dpath", base="studio", path=["TO POST FINAL", "STORIES"], share=True)["id"]   # 10 Dis: mesti dalam TO POST FINAL, kalau tak Apps Script file_chunk tolak (Share gagal di phone)
    items = []
    for i, x in enumerate(m):
        if not os.path.isfile(x["file"]):
            raise SystemExit("Fail hilang: " + x["file"])
        _merge(sheet, sid, {"pct": min(98, 60 + i * 10), "status": f"Naik Drive {i + 1}/{len(m)}"})
        fid = old.get(x["file"]) or W.drive_upload(sheet, x["file"], parent)
        it = {"k": x["k"], "type": x["type"], "file": x["file"], "name": os.path.basename(x["file"]), "drive": fid, "size": os.path.getsize(x["file"])}
        for k in ("dur", "line", "alt"):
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


# ---------- AUTO 0 token (12 Dis 2026): Mac mini pilih gambar kosong / klip dari footage projek ----------
VID = (".mp4", ".mov", ".m4v")
BAD = re.compile(r"beg kuning|RM\s?\d|beli sekarang", re.I)


def _proj_dir(key):
    p = os.path.realpath(os.path.join(ROOT, str(key)))
    if not p.startswith(os.path.realpath(ROOT) + os.sep) or not os.path.isdir(p) or p.count(os.sep) - os.path.realpath(ROOT).count(os.sep) != 2:
        raise SystemExit("Folder projek tak dijumpai: " + str(key))
    return p


def _vids(p):
    return [os.path.join(p, f) for f in sorted(os.listdir(p)) if f.lower().endswith(VID) and not f.startswith(".")]


def _tapis(p):
    try:
        return json.load(open(os.path.join(p, "tapis.json"), encoding="utf-8")).get("files") or {}
    except Exception:
        return {}


def _cands(W, p, vids):
    """Masa calon [(fail, saat, berat)]: picks B-roll storyboard, bahagian berbintang Filter footage; tak cukup = setiap beberapa saat."""
    c = []
    try:
        for x in json.load(open(os.path.join(p, "sb", "broll", "picks.json"), encoding="utf-8")).get("picks") or []:
            if os.path.isfile(x.get("file") or ""):
                c.append((x["file"], (float(x["in"]) + float(x["out"])) / 2, 2.0 + float(x.get("score") or 0)))
    except Exception:
        pass
    for f, v in _tapis(p).items():
        fp = os.path.join(p, f)
        if os.path.isfile(fp):
            for a, b in v.get("picks") or []:
                c.append((fp, (float(a) + float(b)) / 2, 2.0))
    if len(c) < 8:
        for fp in vids:
            d = _dur(W, fp)
            n = max(1, min(10, int(d // 6)))
            c += [(fp, d * (i + 0.5) / n, 1.0) for i in range(n)]
    c.sort(key=lambda x: -x[2])
    return c[:45]


def _pick_frames(W, p, vids, tmp, want=3):
    """Pilih frame paling tajam, terang sederhana, tak serupa antara satu sama lain. Pulang [(fail, saat)]."""
    from PIL import Image, ImageFilter, ImageStat
    sc = []
    for i, (fp, t, w) in enumerate(_cands(W, p, vids)):
        out = os.path.join(tmp, f"c{i}.jpg")
        r = subprocess.run([_ff(W), "-y", "-v", "error", "-ss", f"{t:.2f}", "-i", fp, "-frames:v", "1", "-vf", "scale=270:480:force_original_aspect_ratio=increase,crop=270:480", out], capture_output=True, text=True)
        if r.returncode != 0 or not os.path.isfile(out):
            continue
        g = Image.open(out).convert("L")
        br = ImageStat.Stat(g).mean[0]
        if br < 45 or br > 232:
            continue
        sharp = ImageStat.Stat(g.filter(ImageFilter.FIND_EDGES)).var[0]
        sc.append((sharp * w, fp, t, list(g.resize((12, 20)).tobytes())))
    sc.sort(key=lambda x: -x[0])
    got = []
    dif = lambda a, b: sum(abs(x - y) for x, y in zip(a, b)) / len(a)
    for same_file, gap, far in ((False, 0, 16), (True, 25, 20), (True, 8, 12)):   # gambar berlainan dulu: fail lain, kemudian jauh masa, baru longgar
        for s0, fp, t, sig in sc:
            if len(got) >= want:
                break
            if all((x[1] != fp if not same_file else (x[1] != fp or abs(t - x[2]) > gap)) and dif(sig, x[3]) > far for x in got):
                got.append((s0, fp, t, sig))
    return [(g[1], g[2]) for g in sorted(got, key=lambda g: (g[1], g[2]))]


def _prod(sheet, name):
    """Produk untuk folder ni: (ayat hook skrip <= 9 patah, link). Tiada skrip = tiada ayat (Mira taip sendiri dalam editor)."""
    nrm = lambda x: re.sub(r"[^a-z0-9]", "", str(x or "").lower())
    n = nrm(name)
    best = None
    for x in sheet.call("pull", since=0).get("docs", []):
        d = x.get("d") or {}
        if not x["p"].startswith("products/") or not n:
            continue
        f, nm = nrm(os.path.basename(str(d.get("folder") or ""))), nrm(d.get("name"))
        if f == n or (len(n) >= 4 and (n in nm or (nm and nm in n))):
            best = d
            if f == n:
                break
    if not best:
        return [], ""
    lines = []
    for sc in ((best.get("skrip") or {}).get("scripts") or []):
        t = re.sub(r"\s+", " ", str((sc.get("hook") or {}).get("text") or "")).strip()
        if t and len(t.split()) <= 9 and not BAD.search(t) and t not in lines:
            lines.append(t)
    return lines, str(best.get("shopee") or best.get("link") or "")


def _alts(W, fp, t, d, base, want=3):
    """2-3 gambar ganti dekat momen yang sama (saat lain dalam klip yang sama), paling tajam dan tak serupa. Pulang [fail jpg 1080x1920]."""
    from PIL import Image, ImageFilter, ImageStat
    tot = _dur(W, fp) or (t + 5)
    sc = []
    for j, off in enumerate((-4.5, -3, -1.5, 1.5, 3, 4.5)):
        x = t + off
        if x < 0.2 or x > tot - 0.2:
            continue
        lo = os.path.join(d, f"{base}_c{j}.jpg")
        r = subprocess.run([_ff(W), "-y", "-v", "error", "-ss", f"{x:.2f}", "-i", fp, "-frames:v", "1", "-vf", "scale=270:480:force_original_aspect_ratio=increase,crop=270:480", lo], capture_output=True, text=True)
        if r.returncode or not os.path.isfile(lo):
            continue
        g = Image.open(lo).convert("L")
        br = ImageStat.Stat(g).mean[0]
        os.remove(lo)
        if 45 <= br <= 232:
            sc.append((ImageStat.Stat(g.filter(ImageFilter.FIND_EDGES)).var[0], x, list(g.resize((12, 20)).tobytes())))
    sc.sort(key=lambda z: -z[0])
    got, out = [], []
    for s0, x, sig in sc:
        if len(got) < want and all(sum(abs(a - b) for a, b in zip(sig, g[2])) / len(sig) > 6 for g in got):
            got.append((s0, x, sig))
    for k, (s0, x, sig) in enumerate(sorted(got, key=lambda z: z[1])):
        f = os.path.join(d, f"{base}_alt{k + 1}.jpg")
        r = subprocess.run([_ff(W), "-y", "-v", "error", "-ss", f"{x:.3f}", "-i", fp, "-frames:v", "1", "-q:v", "2",
                            "-vf", "scale=1080:1920:force_original_aspect_ratio=increase,crop=1080:1920,setsar=1", f], capture_output=True, text=True)
        if not r.returncode and os.path.isfile(f):
            out.append(f)
    return out


def _stp(sheet, os_id, p):
    """Pilihan sesi START One Shoot: ([(fail, saat, ayat)], [(fail, mula, panjang)]). Fail mesti wujud (folder projek atau path penuh, cth PERTAMA)."""
    if not os_id:
        return [], []
    try:
        st = (sheet.call("dget", path="oneshoot/" + os_id).get("doc") or {}).get("stp") or {}
    except Exception:
        return [], []

    def res(f):
        for c in (f, os.path.join(p, os.path.basename(str(f)))):
            if c and os.path.isfile(c) and str(c).lower().endswith(VID):
                return os.path.realpath(c)
        return ""
    ph = [(res(x.get("f")), float(x.get("t") or 0), str(x.get("line") or "")) for x in st.get("photos") or []]
    cl = [(res(x.get("f")), float(x.get("t") or 0), float(x.get("len") or 12)) for x in st.get("clips") or []]
    return [x for x in ph if x[0]], [x for x in cl if x[0]]


def auto(W, sheet, key, kind="", sort="gambar", os_id="", manual=False):
    """Satu set Story dari footage projek, 0 token. Pulang id set."""
    p = _proj_dir(key)
    stage, name = os.path.basename(os.path.dirname(p)), os.path.basename(p)
    kind = kind if kind in ("creative", "hardsell") else ("hardsell" if stage.startswith(("01.", "06.")) else "creative")
    sort = "klip" if sort == "klip" and kind == "creative" else "gambar"
    if name.lower().startswith("moom"):
        raise SystemExit("Produk Moom tak dipakai untuk Stories (Mira)")
    for d in _docs(sheet):
        if d.get("key") == key and (d.get("sort") or "gambar") == sort and (d.get("st") in ("buat", "semak", "ok") or (d.get("st") == "buang" and not manual)):
            raise SystemExit("Set Story projek ni dah ada" if d.get("st") != "buang" else "Set Story projek ni dah dibuang Mira; hanya butang Make Story boleh buat semula")
    vids = _vids(p)
    cph, ccl = _stp(sheet, os_id, p) if kind == "creative" else ([], [])
    if not vids and not (cph if sort == "gambar" else ccl):
        raise SystemExit("Tiada footage lagi dalam folder projek ni")
    want = 3
    if os_id:
        try:
            pk = (sheet.call("dget", path="oneshoot/" + os_id).get("doc") or {}).get("pick") or {}
            want = max(1, min(4, int(pk.get("photo" if sort == "gambar" else "clip") or 3)))
        except Exception:
            pass
    sid = "st-" + (re.sub(r"[^a-z0-9]+", "-", name.lower()).strip("-")[:40] or "projek") + "-" + datetime.datetime.now().strftime("%m%d%H%M") + "-" + sort
    lines, link = _prod(sheet, name) if kind == "hardsell" else ([], "")
    doc = {"src": name, "name": name, "kind": kind, "items": [], "st": "buat", "pct": 5, "status": "Mac mini memilih", "created": now(), "updated": now(), "auto": 1, "key": key, "sort": sort}
    if link:
        doc["link"] = link
    if os_id:
        doc["os"] = os_id
    sheet.call("dset", path="stories/" + sid, data=doc)
    try:
        d, f, m = _man(sid)
        if sort == "klip" and ccl:                      # 18 Dis: klip pilihan sesi One Shoot
            for fp, a, ln in ccl[:want]:
                tot = _dur(W, fp)
                ln = max(10.0, min(15.0, ln))
                a = max(0.0, min(a, tot - ln)) if tot else a
                clip(W, sheet, sid, fp, a, ln, safe=True)
        elif sort == "klip":
            segs = []
            for fn, v in _tapis(p).items():
                fp, tot = os.path.join(p, fn), float(v.get("dur") or 0)
                if os.path.isfile(fp):
                    segs += [(fp, float(a), max(10.0, min(15.0, float(b) - float(a))), tot) for a, b in v.get("picks") or []]
            segs = [x for x in segs if not x[3] or x[1] + x[2] <= x[3]]
            if not segs:
                raise SystemExit("Tiada bahagian berbintang dari Filter footage untuk dijadikan klip")
            step = max(1, len(segs) // 3)
            for fp, a, ln, _ in segs[::step][:want]:
                clip(W, sheet, sid, fp, a, ln)
        else:
            tmp = os.path.join(d, "calon")
            os.makedirs(tmp, exist_ok=True)
            if cph:                                     # 18 Dis: momen + ayat pilihan sesi One Shoot
                fr, lines = [(fp, t) for fp, t, _ in cph[:want]], [ln for _, _, ln in cph[:want]]
            else:
                fr = _pick_frames(W, p, vids, tmp, want=want)
            shutil.rmtree(tmp, ignore_errors=True)
            if not fr:
                raise SystemExit("Tiada frame yang cukup tajam dan terang dalam footage ni")
            for i, (fp, t) in enumerate(fr):
                out = os.path.join(d, f"{sid}_{i + 1}.jpg")
                r = subprocess.run([_ff(W), "-y", "-v", "error", "-ss", f"{t:.3f}", "-i", fp, "-frames:v", "1", "-q:v", "2",
                                    "-vf", "scale=1080:1920:force_original_aspect_ratio=increase,crop=1080:1920,setsar=1", out], capture_output=True, text=True)
                if r.returncode != 0 or not os.path.isfile(out):
                    raise SystemExit("ffmpeg gagal ambil frame: " + (r.stderr or "")[-200:])
                m.append({"k": str(i + 1), "type": "photo", "file": out, "line": lines[i] if i < len(lines) else "", "at": round(t, 2), "pos": "top", "from": os.path.basename(fp),
                          "alts": _alts(W, fp, t, d, f"{sid}_{i + 1}")})
            _save(f, m)
        semak(W, sheet, sid)
        alt = {x["k"]: x.get("alts") or [] for x in m}
        if any(alt.values()):                         # 18 Dis: gambar ganti naik Drive (Change photo dalam Photo Editor)
            parent = sheet.call("dpath", base="studio", path=["TO POST FINAL", "STORIES"], share=True)["id"]
            d2 = _get(sheet, sid)
            for it in d2.get("items") or []:
                ids = []
                for af in alt.get(it.get("k")) or []:
                    try:
                        ids.append(W.drive_upload(sheet, af, parent))
                    except Exception:
                        pass
                if ids:
                    it["alt"] = ids
            _merge(sheet, sid, {"items": d2.get("items") or []})
        d1 = _get(sheet, sid)
        for it in d1.get("items") or []:
            if it.get("type") == "photo":
                it["blank"], it["pos"] = it["drive"], "top"     # gambar kosong; app tulis gambar siap (drive baru) masa Mira Approve
        _merge(sheet, sid, {"items": d1.get("items") or []})
    except BaseException as e:
        try:
            reset(sheet, sid)
            sheet.call("dset", path="stories/" + sid, data=None)
        except Exception:
            try:
                _merge(sheet, sid, {"st": "buang", "status": str(e)[:120], "delAt": now()})
            except Exception:
                pass
        raise
    print(sid)
    return sid


def job_story_auto(inp, sheet, cfg, W):
    """Butang Make Story from a project (Studio > Photo), atau dipanggil selepas Enhance / One Shoot. Jalan dalam venv (PIL)."""
    key = str(inp.get("key") or "")
    try:
        _proj_dir(key)
    except SystemExit as e:      # worker hanya tangkap Exception
        raise RuntimeError(str(e))
    py = os.path.join(HOME, "venv", "bin", "python3")
    out = []
    for sort in ([str(inp.get("sort"))] if inp.get("sort") else ["gambar"]):
        a = [py if os.path.isfile(py) else sys.executable, os.path.abspath(__file__), "auto", key, sort]
        if inp.get("kind"):
            a.append(str(inp["kind"]))
        if inp.get("os"):
            a.append("os=" + str(inp["os"]))
        if inp.get("manual"):
            a.append("manual")
        r = subprocess.run(a, capture_output=True, text=True, timeout=600)
        if r.returncode != 0:
            raise RuntimeError(((r.stderr or r.stdout or "").strip().splitlines() or ["Story auto gagal"])[-1][:200])
        out.append((r.stdout or "").strip().splitlines()[-1])
    return {"story": out}


# ---------- Story klip bertulis (12 Dis 2026, Mira: Photo & Stories, lakaran https://claude.ai/artifact/SvpgyrsQbSJwCiM9TMTuEN) ----------
def job_story_ov(inp, sheet, cfg, W):
    """Mira Approve set dalam Photo Editor: setiap klip yang ada item.ov (PNG lapisan tulisan + sticker + watermark, 1080x1920 telus)
    dicantum ke klip KOSONG (item.file di Mac, salinan Drive item.blank). 0 token. Fail bertulis lama masuk d.old (dibuang sweep)."""
    import base64
    import tempfile
    sid = str(inp.get("id") or "")
    d0 = _get(sheet, sid)
    if not d0:
        raise RuntimeError("Set Story tiada")
    items = [dict(it) for it in d0.get("items") or []]
    todo = [it for it in items if it.get("type") == "clip" and it.get("ov") and it.get("ov") != it.get("ovDone")]
    if not todo:
        _merge(sheet, sid, {"ovBusy": 0})
        return {"n": 0}
    parent = sheet.call("dpath", base="studio", path=["TO POST FINAL", "STORIES"], share=True)["id"]
    out_dir = os.path.join(WORK, sid)
    os.makedirs(out_dir, exist_ok=True)
    old = list(d0.get("old") or [])
    try:
        for n, it in enumerate(todo):
            src = it.get("file") or ""
            if not os.path.isfile(src):
                raise RuntimeError("Klip asal tiada lagi di Mac mini (%s)" % (it.get("name") or it.get("k")))
            f = sheet.call("file_get", id=it["ov"])
            with tempfile.TemporaryDirectory(prefix="story-ov-") as tmp:
                png = os.path.join(tmp, "ov.png")
                with open(png, "wb") as fh:
                    fh.write(base64.b64decode(f["b64"]))
                out = os.path.join(out_dir, "%s_%s_t%s.mp4" % (sid, it.get("k"), datetime.datetime.now().strftime("%H%M%S")))
                cmd = [_ff(W), "-y", "-v", "error", "-i", src, "-i", png, "-filter_complex",
                       "[0:v]scale=1080:1920:force_original_aspect_ratio=decrease,pad=1080:1920:(ow-iw)/2:(oh-ih)/2,setsar=1[b];"
                       "[1:v]scale=1080:1920,format=rgba[o];[b][o]overlay=0:0,format=yuv420p[v]",
                       "-map", "[v]", "-map", "0:a?", "-c:v", "libx264", "-preset", "medium", "-crf", "22", "-maxrate", "9M", "-bufsize", "18M",
                       "-c:a", "copy", "-movflags", "+faststart", out]
                r = subprocess.run(cmd, capture_output=True, text=True, timeout=600)
                if r.returncode != 0 or not os.path.isfile(out) or os.path.getsize(out) < 20000:
                    raise RuntimeError("ffmpeg gagal: " + (r.stderr or "")[-200:])
            fid = W.drive_upload(sheet, out, parent)
            prev = it.get("drive")
            if prev and prev != it.get("blank"):
                old.append(prev)
            for x in items:
                if x.get("k") == it.get("k") and x.get("ov") == it.get("ov"):
                    x.update({"drive": fid, "ovDone": it["ov"], "size": os.path.getsize(out), "name": os.path.basename(out), "out": out})
            # set mungkin diubah di phone semasa kerja: ambil yang terbaru, ganti klip ni sahaja
            cur = _get(sheet, sid)
            ci = [dict(x) for x in cur.get("items") or []]
            for x in ci:
                if x.get("k") == it.get("k") and x.get("ov") == it.get("ov"):
                    x.update({"drive": fid, "ovDone": it["ov"], "size": os.path.getsize(out), "name": os.path.basename(out), "out": out})
            _merge(sheet, sid, {"items": ci, "old": old, "status": "Klip %d/%d siap" % (n + 1, len(todo))})
            try:                                   # PNG dibuang SELEPAS rekod disimpan (cuba semula masih ada PNG kalau simpan gagal)
                sheet.call("dtrash", id=it["ov"])
            except Exception:
                pass
    except Exception as e:
        try:
            _merge(sheet, sid, {"ovErr": str(e)[:160]})
        except Exception:
            pass
        raise
    finally:
        try:
            _merge(sheet, sid, {"ovBusy": 0})
        except Exception:
            pass
    return {"n": len(todo)}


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
        ids = {it.get(k) for it in d.get("items") or [] for k in ("drive", "blank", "Lf", "ov") if it.get(k)} | {x for x in d.get("old") or [] if x} \
            | {a for it in d.get("items") or [] for a in it.get("alt") or [] if a}      # 18 Dis: gambar ganti
        for fid in ids:
            try:
                sheet.call("dtrash", id=fid)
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
    return   # 12 Dis 2026 (Mira): Stories kini 0 token dari footage projek (auto); sesi Claude malam (story_go) tak dijalankan sendiri lagi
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
    elif c == "auto" and len(a) >= 2:
        o = a[2:]
        auto(W, sheet, a[1], next((x for x in o if x in ("creative", "hardsell")), ""), next((x for x in o if x in ("gambar", "klip")), "gambar"),
             next((x[3:] for x in o if x.startswith("os=")), ""), "manual" in o)
    elif c == "reset" and len(a) >= 2:
        reset(sheet, a[1])
    elif c == "semak" and len(a) >= 2:
        semak(W, sheet, a[1])
    else:
        raise SystemExit(__doc__)


if __name__ == "__main__":
    main()
