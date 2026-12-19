#!/usr/bin/env python3
"""Tab POV dalam Studio (7 Dis 2026, Mira lulus lakaran https://claude.ai/artifact/VPWeKwF1x3RJt5QQy7rms4).

Koleksi `pov`, st: idea -> giliran (Mira lulus idea) -> buat (sesi Claude) -> semak (final siap) -> siap (To Publish) | buang.
TIADA Editor: sesi terus render final, Mira semak hasil akhir dalam tab POV.

Job Studio:  pov_go {id, mode: build|fix|idea} = buka sesi Claude (Opus M);  pov_ok {id} = final ke 00. SIAP POST + Sheet NON PRODUCT (0 token)
Dalam sesi:  python3 pov.py pct <id> <0-99> "<langkah>"
             python3 pov.py semak <id> "<mp4 final>" "<fail teks caption>"
             python3 pov.py idea '<json {"f","t","src","q"}>'
Mingguan:    quick() dalam worker: Isnin 9 pagi ke atas, satu idea giliran terawal setiap minggu.

POV Cepat (9 Dis 2026, Mira; lakaran https://claude.ai/artifact/TdbyoKCqaRMiHbxy2QFvcg): tambahan kepada mingguan, `quick: 1`.
  st footage (AirDrop / folder) -> pov_go mode quick: ayat kosong = Claude cadang 3 (st pilih, Mira pilih) / ada ayat = buat HARI ITU
  -> semak -> siap. Tak masuk giliran Isnin dan tak sekat pilih(). Video kedua dari footage sama = pov.py idea (masuk jadual mingguan).
Dalam sesi:  python3 pov.py opts <id> '<json senarai 3 ayat>'
             python3 pov.py lagu <id> "<link TikTok / IG>" "<folder build>"   (audio untuk cari beat SAHAJA, tak masuk video)
             python3 pov.py ig <id> "<link lagu di IG>"
"""
import datetime, json, os, re, shutil, subprocess, sys, threading, time

HOME = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.expanduser("~/Desktop/WORK 2026/CLAUDE EDITS")
MAIN = os.path.join(ROOT, "05. CREATIVE")
TOPOST = os.path.join(ROOT, "00. SIAP POST")
_ok_lock = threading.Lock()
_q = {"t": 0}
now = lambda: int(time.time() * 1000)

TAMBAH = (" IDEA: baca `python3 ~/MiracikcitTranscribe/studio.py list pov`. Jumlah st idea + giliran kurang dari 3 = tambah sampai 3 idea baru "
          "(ayat mesti buat mak-mak Malaysia nak KOMEN, ikut 'Ayat POV' dalam CLAUDE.md; bahan dari Insight `studio.py get insight/latest` dan POV lepas yang views naik, suara caption-mira/voice.md, jangan ulang idea st buang / siap). "
          "Sahkan footage wujud dan cukup aksi DULU. Satu idea: python3 ~/MiracikcitTranscribe/pov.py idea "
          "'{\"f\":\"<nama footage>\",\"t\":\"<ayat POV>\",\"src\":\"<path footage>\",\"q\":\"<soalan untuk Mira, kalau cerita perlu disahkan>\"}'.")
BUILD = ("KLIP POV MINGGUAN (rekod Studio: pov/{id}). Baca CLAUDE.md folder ni bahagian 'Mod Klip POV mingguan' dan ikut semuanya. "
         "Ayat yang Mira LULUS, jangan ubah, ada dalam `python3 ~/MiracikcitTranscribe/studio.py get pov/{id}` medan t; footage medan f / src. "
         "Footage: ikut 'Nota footage' dalam CLAUDE.md (kapsyen.py tempat dulu; belum ada nota = kapsyen.py raw sekali, cari klip ikut nota, kemudian semak frame klip yang dipilih). "
         "{extra}TIADA Editor, TIADA draf: terus final. Lapor langkah: python3 ~/MiracikcitTranscribe/pov.py pct {id} <0-99> \"<langkah>\". "
         "Selepas semak grid frame + bunyi: salin ke <projek>/final/, tulis caption bukan produk (hook, ayat kedua yang tutup dengan SOALAN kepada penonton, 2 hashtag, skill caption-mira; emoji muka gelak / muka berkaitan sahaja, ikut 'Caption POV' dalam CLAUDE.md) ke fail teks, kemudian "
         "python3 ~/MiracikcitTranscribe/pov.py semak {id} \"<mp4>\" \"<fail caption>\". JANGAN salin ke 00. SIAP POST atau tulis Sheet: itu jalan bila Mira tekan Lulus dalam Studio." + TAMBAH)
QUICK = ("POV CEPAT (rekod Studio: pov/{id}), Mira minta dibuat HARI INI. Baca CLAUDE.md folder ni bahagian 'Mod Klip POV mingguan' dan 'POV Cepat', ikut semuanya. "
         "Footage yang Mira hantar untuk video ni: {src} (guna fail dalam folder ni sahaja; tapis sendiri, semak blur / tudung / lengan / muka setiap klip). "
         "Nota Mira: <<{note}>>. "
         "{lines}"
         "{song}"
         "Kotak teks TETAP (x 166-876, y 352-673 dalam 1080x1920, Mira Berus 6.6cqw, garis .45cqw, contoh `POV Tanam Pokok/bina.py`); muka dalam kotak = turunkan teks ke ruang kosong terdekat dan sebut dalam caption fail. "
         "Footage cukup untuk video kedua dengan aksi + hasil lain = JANGAN buat sekarang: python3 ~/MiracikcitTranscribe/pov.py idea "
         "'{\"f\":\"<nama>\",\"t\":\"<ayat>\",\"src\":\"{src}\"}' (masuk Ideas, Mira lulus, jadual Isnin). "
         "Projek dalam 05. CREATIVE/POV <nama>/ (folder footage sama). TIADA Editor, TIADA draf: terus final. Lapor langkah: python3 ~/MiracikcitTranscribe/pov.py pct {id} <0-99> \"<langkah>\". "
         "Selepas semak grid frame + bunyi: salin ke <projek>/final/, tulis caption bukan produk (ikut 'Caption POV' dalam CLAUDE.md, skill caption-mira) ke fail teks, kemudian "
         "python3 ~/MiracikcitTranscribe/pov.py semak {id} \"<mp4>\" \"<fail caption>\". JANGAN salin ke 00. SIAP POST atau tulis Sheet.")
Q_LINES = ("Ayat POV (Mira tulis, JANGAN ubah satu huruf pun): <<{t}>>. ")
Q_OPTS = ("Mira belum tulis ayat. Tengok footage dulu, kemudian cadang TIGA ayat POV ikut 'Ayat POV' dalam CLAUDE.md (mak-mak Malaysia nak komen, kena dengan footage) "
          "dan hantar: python3 ~/MiracikcitTranscribe/pov.py opts {id} '[\"ayat 1\",\"ayat 2\",\"ayat 3\"]'. Kemudian BERHENTI: JANGAN potong atau render. "
          "Mira pilih satu dalam Studio dan sesi baru akan dibuka. ")
Q_SONG = ("Lagu trending Mira: {song}. Jalankan python3 ~/MiracikcitTranscribe/pov.py lagu {id} \"{song}\" \"<projek>/build\" (audio untuk cari beat sahaja). "
          "Gagal muat turun = beritahu dalam status (pct) dan potong ikut gaya biasa. Ada beat = setiap potongan mula TEPAT pada beat (beats.json, mula saat 0 lagu; babak aksi 1 beat atau 2 beat, hasil 4+ beat). "
          "Lagu TAK dimasukkan dalam video (suara asal rendah kekal; Mira tambah lagu sama dalam IG). Cari link lagu yang sama di Instagram (WebSearch 'instagram reels audio <tajuk> <artis>', link instagram.com/reels/audio/...): "
          "jumpa = python3 ~/MiracikcitTranscribe/pov.py ig {id} \"<link>\"; tak jumpa (contoh original sound TikTok) = tulis nama lagu + 'tiada di IG' dalam baris pertama fail caption. ")
IDEA = "IDEA KLIP POV untuk tab POV Studio. Baca CLAUDE.md folder ni bahagian 'Mod Klip POV mingguan'. JANGAN buat video." + TAMBAH


def _get(sheet, pid):
    if not re.match(r"^pov-[a-z0-9-]{1,50}$", str(pid or "")):
        raise RuntimeError("id POV tak sah")
    d = sheet.call("dget", path="pov/" + pid).get("doc")
    if not d:
        raise RuntimeError("Kad POV tak dijumpai")
    return d


def _merge(sheet, pid, f):
    d = _get(sheet, pid)
    d.update(f)
    d["updated"] = now()
    sheet.call("dset", path="pov/" + pid, data=d)
    return d


def _watch_put(sheet, pid, f):
    try:
        d = _get(sheet, pid)
        if d.get("st") != "buat":
            f.pop("status", None)
        d.update(f)
        sheet.call("dset", path="pov/" + pid, data=dict(d, updated=now()))
    except Exception:
        pass


def job_pov_go(inp, sheet, cfg, W):
    mode, pid = str(inp.get("mode") or "build"), str(inp.get("id") or "")
    if mode not in ("build", "fix", "idea", "quick"):
        raise RuntimeError("mode tak sah")
    note = ""
    if mode == "idea":
        prompt, slug, title = IDEA, "pov-idea-baru", "POV · idea baru"
    elif mode == "quick":
        d = _quick_doc(sheet, pid, inp)
        key = "t:" + str(d.get("t") or "") if d.get("t") else "opts"
        if d.get("sessionKey") == key and now() - (d.get("sessionAt") or 0) < 10 * 60000:
            return {"dup": 1}
        _merge(sheet, pid, {"sessionKey": key})
        src = _quick_src(sheet, pid, d)
        t, song = str(d.get("t") or "").strip(), str(d.get("song") or "").strip()
        prompt = (QUICK.replace("{src}", src).replace("{note}", str(d.get("note") or "tiada")[:600])
                  .replace("{lines}", Q_LINES.replace("{t}", t) if t else Q_OPTS)
                  .replace("{song}", Q_SONG.replace("{song}", song) if (t and re.match(r"^https?://", song)) else "")
                  .replace("{id}", pid))
        slug, title = pid, "POV Cepat · " + str(d.get("f") or pid)
    else:
        d = _get(sheet, pid)
        st = d.get("st")
        if st not in (("giliran", "buat") if mode == "build" else ("semak", "buat")):
            raise RuntimeError("Kad ni bukan dalam giliran (" + str(st) + ")")
        if st == "buat" and now() - (d.get("sessionAt") or 0) < 10 * 60000:
            return {"dup": 1}
        note = str(inp.get("note") or d.get("note") or "").strip()[:800]
        extra = ""
        if note and (mode == "fix" or d.get("file")):
            extra = ("Video dah ada (" + str(d.get("file") or "") + "), Mira minta BAIKI: <<" + note + ">>. Ubah itu sahaja, render final semula. ")
        prompt, slug, title = BUILD.replace("{id}", pid).replace("{extra}", extra), pid, "POV · " + str(d.get("f") or pid)
    cli = W.find_tool("claude", [cfg.get("claude_cli")])
    if not cli:
        raise RuntimeError("Claude Code tak dijumpai dalam Mac mini.")
    W.ensure_edit_settings(MAIN)
    q = lambda x: "'" + str(x).replace("'", "'\\''") + "'"
    dd = os.path.join(HOME, "edit-now")
    os.makedirs(dd, exist_ok=True)
    cmdf, logf = os.path.join(dd, slug + ".command"), os.path.join(dd, slug + ".log")
    if os.path.exists(logf):
        os.remove(logf)
    with open(cmdf, "w", encoding="utf-8") as fh:
        fh.write("#!/bin/zsh -l\n# Dibuat oleh tab POV dalam Miracikcit Studio\n" f"cd {q(MAIN)} || exit 1\n"
                 f"exec /usr/bin/script -q {q(logf)} {q(W.rc_cli(cli))} --model {W.EDIT_MODEL} --effort {W.EDIT_EFFORT} -n {q(title)} --no-chrome --remote-control {q(title)} {q(prompt)}\n")
    os.chmod(cmdf, 0o755)
    r = subprocess.run(["/usr/bin/open", "-a", "Terminal", cmdf], capture_output=True, text=True, timeout=30)
    if r.returncode != 0:
        raise RuntimeError("Tak dapat buka Terminal: " + (r.stderr or "")[-200:])
    if mode != "idea":
        _merge(sheet, pid, {"st": "buat", "pct": 2, "status": "Sesi dibuka" if mode != "quick" or d.get("t") else "Claude tengok footage, cadang 3 ayat", "note": note, "sessionAt": now(), "goAt": d.get("goAt") or now(), "chat": ""})
        threading.Thread(target=W._watch_session, args=(sheet, pid, logf), kwargs={"put": lambda f: _watch_put(sheet, pid, f)}, daemon=True).start()
    return {"pov": pid}


def _quick_doc(sheet, pid, inp):
    """Doc POV Cepat. Phone hantar medan sekali (doc mungkin belum sampai Sheet); ayat yang Mira pilih (inp t) menang."""
    if not re.match(r"^pov-[a-z0-9-]{1,50}$", pid):
        raise RuntimeError("id POV tak sah")
    d = sheet.call("dget", path="pov/" + pid).get("doc") or {}
    x = inp.get("doc") if isinstance(inp.get("doc"), dict) else {}
    for k in ("f", "t", "song", "note", "src"):
        if not str(d.get(k) or "").strip() and str(x.get(k) or "").strip():
            d[k] = str(x[k]).strip()[:800]
    if str(inp.get("t") or "").strip():
        d["t"] = str(inp["t"]).strip()[:300]
    if not d.get("f"):
        raise RuntimeError("Kad POV Cepat tak dijumpai")
    if d.get("st") not in (None, "", "footage", "pilih", "buat"):
        raise RuntimeError("POV ni dah " + str(d.get("st")))
    d.update({"quick": 1, "created": d.get("created") or now(), "updated": now()})
    if d.get("t"):
        d.pop("opts", None)
    sheet.call("dset", path="pov/" + pid, data=d)
    return d


def _quick_src(sheet, pid, d):
    """Folder footage: folder yang Mira pilih (src), atau folder AirDrop (footin/<id>). Mesti dalam CLAUDE EDITS dan ada video."""
    rel = str(d.get("src") or "")
    if not rel:
        fi = sheet.call("dget", path="footin/" + pid).get("doc") or {}
        rel = str(fi.get("folder") or "")
    p = rel if os.path.isabs(rel) else os.path.join(ROOT, rel)
    p = os.path.realpath(p)
    if not p.startswith(os.path.realpath(ROOT) + os.sep) or not os.path.isdir(p):
        raise RuntimeError("Footage belum sampai. AirDrop dulu, tunggu Diterima")
    if not any(n.lower().endswith((".mov", ".mp4", ".m4v")) for n in os.listdir(p)):
        raise RuntimeError("Folder footage tiada video lagi")
    return p


def _beats(wav_s16, sr):
    """Cari beat tanpa numpy: tenaga setiap 10 ms -> onset (naik sahaja) -> tempo ikut autokorelasi 70-180 BPM -> fasa terbaik."""
    import array
    a = array.array("h", wav_s16)
    hop = sr // 100
    env, prev = [], 0.0
    for i in range(0, len(a) - hop, hop):
        e = sum(v * v for v in a[i:i + hop:4]) ** .5
        env.append(max(0.0, e - prev))
        prev = e
    n = len(env)
    if n < 300:
        raise RuntimeError("Audio terlalu pendek")
    m = sum(env) / n
    env = [max(0.0, v - m) for v in env]
    best, lag = -1, 50
    for L in range(33, 86):   # 180 .. 70 BPM (frame 10 ms)
        sc = sum(env[i] * env[i + L] for i in range(0, n - L, 2))
        if 100 <= 6000 / L <= 140:
            sc *= 1.1   # utamakan tempo biasa lagu TikTok
        if sc > best:
            best, lag = sc, L
    ph = max(range(lag), key=lambda o: sum(env[j] for j in range(o, n, lag)))
    beats, j = [], ph
    while j < n:   # ikut pukulan: beat seterusnya = beat sebelum + tempo, dirapatkan ke onset terkuat dalam +-60 ms (tak hanyut)
        w = range(max(0, j - 6), min(n, j + 7))
        k = max(w, key=lambda i: env[i])
        k = k if env[k] > 0 else j
        beats.append(round(k / 100, 2))
        j = k + lag
    return round(6000 / lag, 1), beats


def lagu(sheet, pid, url, outdir):
    if not re.match(r"^https?://", url or ""):
        raise SystemExit("Link lagu tak sah")
    os.makedirs(outdir, exist_ok=True)
    yt = shutil.which("yt-dlp") or "/opt/homebrew/bin/yt-dlp"
    meta = {}
    try:
        r = subprocess.run([yt, "-J", "--no-playlist", url], capture_output=True, text=True, timeout=120)
        meta = json.loads(r.stdout or "{}")
    except Exception:
        pass
    au = os.path.join(outdir, "lagu.m4a")
    r = subprocess.run([yt, "-f", "ba/b", "-x", "--audio-format", "m4a", "--no-playlist", "-o", os.path.join(outdir, "lagu.%(ext)s"), url], capture_output=True, text=True, timeout=300)
    if r.returncode != 0 or not os.path.isfile(au):
        _merge(sheet, pid, {"status": "Lagu tak dapat diambil dari link, potong ikut gaya biasa"})
        raise SystemExit("Gagal ambil audio: " + (r.stderr or "")[-300:])
    sr = 11025
    raw = subprocess.run(["ffmpeg", "-v", "error", "-i", au, "-t", "90", "-ac", "1", "-ar", str(sr), "-af", "lowpass=f=1800", "-f", "s16le", "-"], capture_output=True, timeout=120).stdout
    bpm, beats = _beats(raw, sr)
    title = str(meta.get("track") or meta.get("title") or "")[:120]
    artist = str(meta.get("artist") or meta.get("creator") or meta.get("uploader") or "")[:80]
    json.dump({"bpm": bpm, "beats": beats, "title": title, "artist": artist, "url": url}, open(os.path.join(outdir, "beats.json"), "w"), ensure_ascii=False)
    d = _get(sheet, pid)
    _merge(sheet, pid, {"songInfo": dict(d.get("songInfo") or {}, t=title, a=artist, bpm=bpm)})
    print(f"{bpm} BPM, {len(beats)} beat, {title} · {artist} -> {os.path.join(outdir, 'beats.json')}")


def job_pov_ok(inp, sheet, cfg=None, W=None):
    """Mira tekan Lulus: final ke 00. SIAP POST + baris NON PRODUCT. Ditekan dua kali = satu baris sahaja."""
    import final_pwa
    with _ok_lock:
        pid = str(inp.get("id") or "")
        d = _get(sheet, pid)
        if d.get("st") == "siap" and d.get("final"):
            return {"final": d["final"], "dup": 1}
        if d.get("st") != "semak":
            raise RuntimeError("Video ni belum sedia untuk diluluskan")
        src = os.path.realpath(str(d.get("file") or ""))
        if not src.startswith(os.path.realpath(MAIN) + os.sep) or not os.path.isfile(src):
            raise RuntimeError("Fail final tak dijumpai dalam 05. CREATIVE")
        fn = d.get("final") or os.path.basename(src)
        stem, ext = os.path.splitext(fn)
        base, n = re.sub(r"_\d+$", "", stem), 1
        dst = os.path.join(TOPOST, fn)
        while not d.get("final") and os.path.exists(dst):
            n += 1
            fn = f"{base}_{n}{ext}"
            dst = os.path.join(TOPOST, fn)
        # 13 Dis 2026: setiap POV dapat baris SENDIRI. Dulu dua POV dari folder sama dapat nama sama, jadi kongsi satu baris dan video kedua hilang dari Studio.
        # rname disimpan dulu: kalau terputus di tengah jalan, tekan Lulus sekali lagi jumpa baris yang sama (uniq), bukan baris baru.
        name = d.get("rname")
        if not name:
            first = ("POV " + str(d.get("f") or base)).upper() + (f" {n}" if n > 1 else "")
            vals = sheet.call("get_values", range="'NON PRODUCT'!A1:C")["payload"]["values"]
            have = {str(r[1]).strip().upper() for r in vals if len(r) > 1}
            name, m = first, max(n, 1)
            while name in have:
                m += 1
                name = re.sub(r" \d+$", "", first) + f" {m}" if n > 1 else first + f" {m}"
        _merge(sheet, pid, {"final": fn, "rname": name})
        row = int(sheet.call("row_new", tab="NON PRODUCT", no=1, uniq={"2": name},
                             list=[[[2, [name, str(d.get("caption") or d.get("t") or "")]]]])["row"])
        # baris Sheet direkod sebelum fail muncul, supaya kad dan video berpadan tepat
        final_pwa._final_rows({fn: {"tab": "NON", "row": row}})
        if not os.path.exists(dst):
            shutil.copy2(src, dst + ".part")
            os.replace(dst + ".part", dst)
        if os.path.getsize(dst) != os.path.getsize(src):
            raise RuntimeError("Salinan ke 00. SIAP POST tak lengkap")
        _merge(sheet, pid, {"st": "siap", "final": fn, "row": row, "okAt": now(), "pct": 100})
        if W:
            W._scan_last["t"] = 0
        return {"final": fn, "row": row}


def week(ts=None):
    return "%d-%02d" % (datetime.datetime.fromtimestamp(ts) if ts else datetime.datetime.now()).isocalendar()[:2]


def pilih(docs, wk):
    """Idea untuk minggu ni, atau None: dah ada yang mula minggu ni / masih dibuat / tunggu Mira semak."""
    docs = [d for d in docs if not d.get("quick")]   # POV Cepat = tambahan, tak sekat klip mingguan
    if any(d.get("st") in ("buat", "semak") or (d.get("goAt") and week(d["goAt"] / 1000) == wk) for d in docs):
        return None
    g = sorted((d for d in docs if d.get("st") == "giliran"), key=lambda d: d.get("ideaOk") or 0)
    return g[0] if g else None


def quick(sheet, cfg, W):
    if datetime.datetime.now().hour not in range(9, 21) or time.time() - _q["t"] < 3 * 3600:
        return
    _q["t"] = time.time()
    pulled = sheet.call("pull", since=0).get("docs", [])
    if any(x["p"] == "tpbank/on" and (x.get("d") or {}).get("pv") is False for x in pulled):
        return   # 10 Dis 2026 (Mira): Bank › POV OFF = tiada klip mingguan baru
    docs = [dict(x["d"], id=x["p"][4:]) for x in pulled if x["p"].startswith("pov/") and x.get("d")]
    d = pilih(docs, week())
    if d:
        W.log.info("POV mingguan: %s", d["id"])
        job_pov_go({"id": d["id"], "mode": "build"}, sheet, cfg, W)


def semak(sheet, W, pid, mp4, capf):
    mp4 = os.path.realpath(mp4)
    if not mp4.startswith(os.path.realpath(MAIN) + os.sep) or not os.path.isfile(mp4):
        raise SystemExit("Final mesti dalam 05. CREATIVE/<projek>/final/")
    cap = open(capf, encoding="utf-8").read().strip()
    old = _get(sheet, pid).get("drive")
    parent = sheet.call("dpath", base="studio", path=["POV SEMAK"], share=True)["id"]
    fid = W.drive_upload(sheet, mp4, parent)
    _merge(sheet, pid, {"st": "semak", "file": mp4, "drive": fid, "caption": cap, "pct": 100, "status": "", "note": "", "readyAt": now()})
    if old and old != fid:
        try:
            sheet.call("dtrash", id=old)
        except Exception:
            pass


def main():
    sys.path.insert(0, HOME)
    import worker as W
    sheet = W.Sheet(W.load_cfg())
    a = sys.argv[1:]
    if a[:1] == ["pct"] and len(a) == 4:
        _merge(sheet, a[1], {"pct": max(0, min(99, int(a[2]))), "status": a[3][:80]})
    elif a[:1] == ["semak"] and len(a) == 4:
        semak(sheet, W, *a[1:])
    elif a[:1] == ["opts"] and len(a) == 3:
        L = [str(x).strip()[:300] for x in json.loads(a[2]) if str(x).strip()][:3]
        if not L:
            raise SystemExit("Perlu senarai ayat")
        _merge(sheet, a[1], {"opts": L, "st": "pilih", "pct": 0, "status": ""})
    elif a[:1] == ["lagu"] and len(a) == 4:
        lagu(sheet, *a[1:])
        return
    elif a[:1] == ["ig"] and len(a) == 3:
        if not re.match(r"^https://(www\.)?instagram\.com/", a[2]):
            raise SystemExit("Mesti link instagram.com")
        d = _get(sheet, a[1])
        _merge(sheet, a[1], {"songInfo": dict(d.get("songInfo") or {}, ig=a[2])})
    elif a[:1] == ["idea"] and len(a) == 2:
        x = json.loads(a[1])
        if not x.get("f") or not x.get("t"):
            raise SystemExit("Perlu f (footage) dan t (ayat)")
        pid = "pov-" + (re.sub(r"[^a-z0-9]+", "", x["f"].lower())[:24] or "idea") + "-" + format(now(), "x")[-6:]
        sheet.call("dset", path="pov/" + pid, data={"f": x["f"], "t": x["t"], "src": x.get("src", ""), "q": x.get("q", ""), "st": "idea", "created": now(), "updated": now()})
        print(pid)
        return
    else:
        raise SystemExit(__doc__)
    print("OK")


if __name__ == "__main__":
    main()
