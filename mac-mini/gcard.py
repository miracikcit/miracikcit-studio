#!/usr/bin/env python3
"""Kad gaya (Studio > Gaya > Rujukan), 11 Dis 2026. Koleksi `gcard`.

Doc: {id, name, src, o, r, t, s, e, status, vid, file, pct, err, created, updated}
  o = Opening, r = Rentak, t = Teks atas skrin, s = Set (gsets: '' / '*' = set bintang settings/main.gsStar,
  id bina dalam cth 'krim', atau 'u-<docid>'), e = Ending. status: queued | run | semak | aktif | error.
  Kad lalai setiap jenis video: settings/main.gcDef = {hs, cr, pov, ai}. Kad dipakai hanya bila status 'aktif'.
  Jenis ikut folder: CLAUDE EDITS/01. = hs, 06. = ai, projek bermula "POV " = pov, folder CLAUDE EDITS lain = cr.

Job Studio `gc_teach` {id, file, title} ("Ajar gaya dari video"): cari video final (00. SIAP POST, kemudian
  PERTAMA kalau disambung, baca sahaja), ambil 3 grid gambar + kira shot + transkrip (local, 0 token), buka SATU
  sesi Claude (Opus M). Sesi isi 5 baris + nama, kemudian `gcard.py save`. Hasil: status 'semak' (Mira semak dalam
  Studio) atau 'error' + err. Doc dibuang di tengah jalan = kerja berhenti senyap.

CLI:
  python3 gcard.py lalai "<folder projek>"          kad lalai jenis folder tu (Director baca sebelum storyboard, 0 token)
  python3 gcard.py save <id> '<json name,o,r,t,s,e>' (dipanggil sesi Claude)
  python3 gcard.py err <id> '<sebab>'                (dipanggil sesi Claude)
  python3 gcard.py pct <id> <0-99>
  python3 gcard.py --dry <fail final> [--tx]        uji: cari fail, buat gambar, cetak prompt (tiada sesi, tiada Sheet)
"""
import json, os, re, shutil, subprocess, sys, tempfile, threading, time, urllib.request

HOME = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.expanduser("~/Desktop/WORK 2026/CLAUDE EDITS")
TOPOST = os.path.join(ROOT, "00. SIAP POST")
DISK = "/Volumes/PERTAMA"
PROOT = os.path.join(DISK, "WORK 2026", "CLAUDE EDITS")
ARCH = os.path.join(HOME, "posted_archive.json")   # posted.py: {nama fail: laluan PERTAMA}
WORK = os.path.join(HOME, "gcard-work")
ROWS = ("o", "r", "t", "s", "e")
LABEL = {"o": "Opening", "r": "Rentak", "t": "Teks", "s": "Set", "e": "Ending"}
JENIS = {"hs": "Hard Sell", "cr": "Creative", "pov": "POV", "ai": "Video AI"}
SET_BUILT = {"halus": "Halus + Tebal", "krim": "Tangan + Krim", "pastel": "Italic + Pastel", "tinggi": "Huruf Tinggi",
             "butter": "Butter + Italic", "campur": "Pastel Campur", "sign": "Sans + Tandatangan", "lilac": "Lilac 3D"}  # = GS_BUILT gsets.js
LIMIT_MIN = 45     # sesi tak simpan dalam 45 minit = error, Mira tekan Cuba lagi
now = lambda: int(time.time() * 1000)

PROMPT = (
    "KAD GAYA gcard/{id} (Studio > Gaya > Rujukan). Mira nak Claude belajar GAYA dari video final \"{title}\". "
    "SATU pusingan sahaja. JANGAN ubah, potong atau render apa-apa video, JANGAN tulis Sheet selain arahan save / err di bawah, "
    "JANGAN baca peraturan edit atau buka footage lain.\n"
    "1. Baca {wd}/info.txt (durasi, bilangan shot, transkrip bertanda masa).\n"
    "2. Tengok 3 gambar: {wd}/buka.jpg (3 saat pertama, setiap 0.5 s), {wd}/seluruh.jpg (12 frame sepanjang video), "
    "{wd}/akhir.jpg (3 saat terakhir, setiap 0.5 s).\n"
    "3. Isi 5 baris dalam Bahasa Melayu mudah, SETIAP SATU ayat pendek (paling banyak 14 patah perkataan), tiada istilah teknikal, "
    "tiada nama fail. Tulis sebagai cara yang boleh diikut untuk video LAIN (gaya, bukan cerita video ni):\n"
    "   o = Opening: cara video buka (shot pertama, ayat / teks pertama, berapa cepat masuk isi)\n"
    "   r = Rentak: laju atau tenang, panjang shot biasa, suara / VO / muzik\n"
    "   t = Teks: tulisan atas skrin (besar atau kecil, di mana, bila keluar, banyak atau sikit)\n"
    "   s = \"*\" (set bintang Mira). Tukar hanya kalau tulisan video JELAS sama dengan satu set bina dalam: "
    "halus, krim, pastel, tinggi, butter, campur, sign, lilac\n"
    "   e = Ending: cara video tutup (ayat penutup, ajakan, shot terakhir)\n"
    "   name = nama kad pendek, 2 hingga 4 patah perkataan (cth \"Vlog Tenang Hotel\")\n"
    "4. Simpan: python3 ~/MiracikcitTranscribe/gcard.py save {id} '{{\"name\":\"...\",\"o\":\"...\",\"r\":\"...\",\"t\":\"...\",\"s\":\"*\",\"e\":\"...\"}}'\n"
    "   Tak dapat baca video atau gagal: python3 ~/MiracikcitTranscribe/gcard.py err {id} '<sebab dalam ayat mudah>'\n"
    "5. Selepas save (atau err), BERHENTI. Jangan tanya soalan susulan, Mira semak kad dalam Studio.")


# ---------------------------------------------------------------- Sheet (tanpa import worker)
class _Sheet:
    def __init__(self):
        cfg = json.load(open(os.path.join(HOME, "config.json"), encoding="utf-8"))
        self.url, self.key = cfg["sheet_url"].strip(), cfg["key"].strip()

    def call(self, action, **kw):
        body = json.dumps(dict(kw, key=self.key, action=action)).encode("utf-8")
        req = urllib.request.Request(self.url, data=body, headers={"Content-Type": "application/json"})
        with urllib.request.urlopen(req, timeout=60) as r:
            out = json.loads(r.read().decode("utf-8"))
        if not out.get("ok"):
            raise RuntimeError(out.get("error") or "Apps Script tolak permintaan")
        return out


def _sid(x):
    x = str(x or "")
    if not re.fullmatch(r"[A-Za-z0-9_-]{2,90}", x):
        raise RuntimeError("id kad tak sah")
    return x


def _get(sheet, cid):
    return sheet.call("dget", path="gcard/" + _sid(cid)).get("doc")


def _merge(sheet, cid, f, only=None):
    """Tulis medan ke kad. Kad dah dibuang = None (tiada apa ditulis). only = status yang dibenarkan."""
    d = _get(sheet, cid)
    if not d:
        return None
    if only and d.get("status") not in only:
        return None
    d.update(f)
    d["updated"] = now()
    sheet.call("dset", path="gcard/" + cid, data=d)
    return d


# ---------------------------------------------------------------- cari fail final (baca sahaja)
def find_final(name):
    base = os.path.basename(str(name or "")).strip()
    if not base or not re.search(r"\.(mp4|mov|m4v)$", base, re.I):
        return None
    low = base.lower()
    for top, dirs, files in os.walk(TOPOST):
        dirs[:] = [d for d in dirs if not d.startswith(".")]
        for f in files:
            if f.lower() == low:
                return os.path.join(top, f)
    if not os.path.ismount(DISK):
        return None
    try:
        p = (json.load(open(ARCH, encoding="utf-8")) or {}).get(base)
        if p and os.path.isfile(p):
            return p
    except Exception:
        pass
    t_end = time.time() + 90
    for top, dirs, files in os.walk(PROOT):
        if time.time() > t_end:
            break
        depth = top[len(PROOT):].count(os.sep)
        dirs[:] = [d for d in dirs if not d.startswith(".")] if depth < 4 else []
        for f in files:
            if f.lower() == low:
                return os.path.join(top, f)
    return None


# ---------------------------------------------------------------- gambar + shot + transkrip (0 token)
def _tool(name):
    for c in (os.path.join(HOME, "bin", name), "/opt/homebrew/bin/" + name, "/usr/local/bin/" + name):
        if os.path.isfile(c) and os.access(c, os.X_OK):
            return c
    return shutil.which(name) or name


def _dur(path):
    r = subprocess.run([_tool("ffprobe"), "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", path],
                       capture_output=True, text=True, timeout=60)
    try:
        return float((r.stdout or "0").strip() or 0)
    except ValueError:
        return 0.0


def _grid(path, out, pre, vf):
    cmd = [_tool("ffmpeg"), "-y", "-v", "error"] + pre + ["-i", path, "-vf", vf, "-frames:v", "1", "-q:v", "4", out]
    r = subprocess.run(cmd, capture_output=True, text=True, timeout=300)
    if r.returncode != 0 or not os.path.isfile(out):
        raise RuntimeError("Gambar dari video tak dapat dibuat")


def _shots(path):
    r = subprocess.run([_tool("ffmpeg"), "-v", "info", "-i", path, "-an", "-vf", "scale=240:-2,select='gt(scene,0.3)',showinfo",
                        "-f", "null", "-"], capture_output=True, text=True, timeout=600)
    return 1 + len(re.findall(r"pts_time:[\d.]+", r.stderr or ""))


def prep(path, wd, tx=None):
    """Buat buka.jpg / seluruh.jpg / akhir.jpg + info.txt dalam wd. tx(path) -> [(mula, akhir, teks)] atau None."""
    os.makedirs(wd, exist_ok=True)
    dur = _dur(path)
    if dur <= 0.5:
        raise RuntimeError("Video tak dapat dibaca (panjang 0)")
    cell = "scale=300:-2"
    _grid(path, os.path.join(wd, "buka.jpg"), ["-t", "3"], f"fps=2,{cell},tile=3x2")
    _grid(path, os.path.join(wd, "seluruh.jpg"), [], f"fps={12 / dur:.5f},{cell},tile=4x3")
    _grid(path, os.path.join(wd, "akhir.jpg"), ["-sseof", "-3"], f"fps=2,{cell},tile=3x2")
    n = _shots(path)
    segs = None
    if tx:
        try:
            segs = tx(path)
        except Exception:
            segs = None
    lines = [f"Durasi: {dur:.1f} s", f"Bilangan shot (anggaran): {n}", f"Purata panjang shot: {dur / max(1, n):.1f} s", "", "Transkrip:"]
    if segs:
        lines += [f"[{a:5.1f}-{b:5.1f}] {t}" for a, b, t in segs]
    else:
        lines.append("(tiada transkrip; mungkin tiada suara, atau tak dapat dibuat)")
    with open(os.path.join(wd, "info.txt"), "w", encoding="utf-8") as fh:
        fh.write("\n".join(lines) + "\n")
    return dur, n


def _tx_worker(W, cfg):
    def tx(path):
        with tempfile.TemporaryDirectory(prefix="gcard-") as tmp:
            _, segs = W.transcribe(W.to_wav(path, tmp), cfg)
        return [(float(a), float(b), str(t)) for a, b, t in segs]
    return tx


def _trash(p):
    try:
        if os.path.isdir(p):
            shutil.move(p, os.path.expanduser("~/.Trash/gcard-%s-%s" % (os.path.basename(p)[:40], time.strftime("%m%d%H%M%S"))))
    except Exception:
        pass


# ---------------------------------------------------------------- job worker
def job_gc_teach(inp, sheet, cfg, W):
    cid = _sid(inp.get("id"))
    d = _get(sheet, cid)
    if not d:
        return {"gone": 1}
    st = d.get("status")
    if st == "run" and now() - int(d.get("updated") or 0) < LIMIT_MIN * 60000:
        return {"dup": 1}
    if st not in ("queued", "error", "run"):
        return {"skip": st}
    fname = str(inp.get("file") or d.get("file") or "")
    title = str(inp.get("title") or d.get("name") or fname)[:80]
    if not _merge(sheet, cid, {"status": "run", "pct": 3, "err": ""}):
        return {"gone": 1}
    threading.Thread(target=_teach, args=(cid, fname, title, sheet, cfg, W), daemon=True).start()
    return {"gcard": cid}


def _fail(sheet, cid, msg):
    try:
        _merge(sheet, cid, {"status": "error", "err": str(msg)[:200]}, only=("run", "queued"))
    except Exception:
        pass


def _teach(cid, fname, title, sheet, cfg, W):
    wd = os.path.join(WORK, cid)
    try:
        path = find_final(fname)
        if not path:
            return _fail(sheet, cid, "Video final tak jumpa dalam 00. SIAP POST" + ("" if os.path.ismount(DISK) else " (PERTAMA tak disambung)") + ": " + fname)
        if not _merge(sheet, cid, {"pct": 15}, only=("run",)):
            return
        prep(path, wd, _tx_worker(W, cfg))
        prompt = PROMPT.format(id=cid, title=title.replace('"', "'"), wd=wd)
        if not _merge(sheet, cid, {"pct": 45}, only=("run",)):
            return _trash(wd)
        logf = W.open_claude_session(HOME, ("Kad gaya · " + title)[:60], prompt, "gcard-" + cid, cfg)
        _merge(sheet, cid, {"pct": 55, "chat": ""}, only=("run",))
    except Exception as e:
        return _fail(sheet, cid, "Tak dapat mula: " + str(e)[:160])

    def put(f):
        if f.get("chat"):
            try:
                _merge(sheet, cid, {"chat": f["chat"]}, only=("run",))
            except Exception:
                pass
    try:
        W._watch_session(sheet, cid, logf, put=put)
    except Exception:
        pass
    end = time.time() + LIMIT_MIN * 60
    while time.time() < end:   # sesi tak simpan dalam masa = error (Cuba lagi), supaya kad tak tersangkut
        time.sleep(60)
        try:
            d = _get(sheet, cid)
        except Exception:
            continue
        if not d or d.get("status") != "run":
            return
    _fail(sheet, cid, "Claude tak siap dalam %d minit. Tekan Cuba lagi." % LIMIT_MIN)


# ---------------------------------------------------------------- dipanggil sesi Claude
def save(sheet, cid, raw):
    try:
        j = json.loads(raw)
    except Exception:
        raise SystemExit("JSON tak sah")
    f = {k: re.sub(r"\s+", " ", str(j.get(k) or "")).strip()[:160] for k in ("o", "r", "t", "e")}
    if not all(f.values()):
        raise SystemExit("Keempat-empat baris o, r, t, e mesti diisi")
    s = str(j.get("s") or "*").strip()
    f["s"] = s if (s in ("", "*") or s in SET_BUILT or re.fullmatch(r"u-[A-Za-z0-9_-]{1,60}", s)) else "*"
    name = re.sub(r"\s+", " ", str(j.get("name") or "")).strip()[:40]
    d = _get(sheet, cid)
    if not d:
        print("Kad dah dibuang dalam Studio, tiada apa disimpan.")
        return
    if d.get("status") == "aktif":
        print("Kad dah aktif (Mira dah lulus), tiada apa diubah.")
        return
    if name:
        f["name"] = name
    if not d.get("src"):
        f["src"] = "Diajar dari: video " + str(d.get("name") or d.get("file") or "")[:60]
    f.update({"status": "semak", "pct": 100, "err": ""})
    _merge(sheet, cid, f)
    _trash(os.path.join(WORK, cid))
    print("OK: kad disimpan, tunggu Mira semak dalam Studio.")


def err(sheet, cid, msg):
    if _merge(sheet, cid, {"status": "error", "err": str(msg).strip()[:200] or "Gagal"}, only=("run", "queued")) is None:
        print("Kad dah dibuang atau bukan sedang jalan, tiada apa ditulis.")
    else:
        print("OK: error dicatat.")
    _trash(os.path.join(WORK, cid))


# ---------------------------------------------------------------- kad lalai ikut folder (Director, 0 token)
def gc_type(folder):
    """Jenis video dari laluan folder projek: hs | ai | pov | cr, atau None (bukan dalam CLAUDE EDITS)."""
    p = str(folder or "").replace("\\", "/")
    m = re.search(r"CLAUDE EDITS/(\d\d)\.[^/]*(?:/([^/]+))?", p)
    if not m:
        return None
    if m.group(1) == "01":
        return "hs"
    if m.group(1) == "06":
        return "ai"
    if (m.group(2) or "").startswith("POV "):
        return "pov"
    return "cr"


def set_name(sheet, sid):
    if sid in SET_BUILT:
        return SET_BUILT[sid]
    if sid.startswith("u-"):
        g = sheet.call("dget", path="gsets/" + sid[2:]).get("doc") or {}
        return g.get("name") or "Set saya"
    return ""


def lalai(folder, sheet=None):
    typ = gc_type(os.path.abspath(os.path.expanduser(folder)) if folder else "")
    if not typ:
        print("Tiada kad: folder ni bukan dalam CLAUDE EDITS. Ikut peraturan biasa.")
        return
    try:
        sheet = sheet or _Sheet()
        st = sheet.call("dget", path="settings/main").get("doc") or {}
        cid = str((st.get("gcDef") or {}).get(typ) or "")
        c = _get(sheet, cid) if cid else None
        if not c or c.get("status") != "aktif":
            print(f"Tiada kad lalai untuk {JENIS[typ]}. Ikut peraturan biasa.")
            return
        s = str(c.get("s") or "").strip()
        m = re.search(r"CLAUDE EDITS/(\d\d)\.", os.path.abspath(folder))
        sid = (s if s not in ("", "*") else "") or st.get("gsStar") or ((st.get("gsFold") or {}).get(m.group(1)) if m else "") or ""
        nm = set_name(sheet, sid) if sid else ""
        sline = (nm + (" (set bintang)" if s in ("", "*") else "")) if nm else "set bintang belum dipilih, guna gaya biasa"
        print(f"Kad lalai {JENIS[typ]}: {c.get('name') or cid}")
        for k in ROWS:
            print(f"  {LABEL[k]}: {sline if k == 's' else str(c.get(k) or '-')}")
        print(f"Tulis dalam storyboard: Ikut kad {c.get('name') or cid}")
    except Exception as e:
        print("Kad tak dapat dibaca (" + str(e)[:80] + "). Ikut peraturan biasa.")


# ---------------------------------------------------------------- uji kering
def dry(fname, tx=False):
    path = find_final(fname)
    if not path:
        raise SystemExit("Tak jumpa: " + fname)
    wd = tempfile.mkdtemp(prefix="gcard-dry-", dir=os.environ.get("TMPDIR") or None)
    txf = None
    if tx:
        sys.path.insert(0, HOME)
        import worker as W
        txf = _tx_worker(W, W.load_cfg())
    dur, n = prep(path, wd, txf)
    print("Fail:", path)
    print("Gambar + info:", wd)
    print("---- info.txt ----")
    print(open(os.path.join(wd, "info.txt"), encoding="utf-8").read())
    print("---- prompt ----")
    print(PROMPT.format(id="zz-test-dry", title=os.path.splitext(os.path.basename(path))[0], wd=wd))


def main():
    a = sys.argv[1:]
    if not a:
        raise SystemExit(__doc__)
    c = a[0]
    if c == "--dry" and len(a) >= 2:
        dry(a[1], "--tx" in a)
    elif c == "lalai" and len(a) >= 2:
        lalai(a[1])
    elif c == "save" and len(a) >= 3:
        save(_Sheet(), _sid(a[1]), a[2])
    elif c == "err" and len(a) >= 3:
        err(_Sheet(), _sid(a[1]), a[2])
    elif c == "pct" and len(a) >= 3:
        _merge(_Sheet(), _sid(a[1]), {"pct": max(0, min(99, int(a[2])))}, only=("run",))
    else:
        raise SystemExit(__doc__)


if __name__ == "__main__":
    main()
