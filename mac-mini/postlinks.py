#!/usr/bin/env python3
"""Link post sebenar ke Sheet sendiri (16 Dis 2026, Mira: tak nak tampal link manual). 0 token, tiada login.

TikTok = yt-dlp, Instagram = halaman awam /embed/ (6 terbaru), Facebook = halaman reels awam (10 terbaru).
Padan ikut 34 aksara pertama caption. Dua video / dua baris caption sama = langkau, jangan teka.
Hanya isi ruang KOSONG dalam LINK SUBBMISSION (PRODUCTS Q, NON PRODUCT N); link yang Mira tampal tak disentuh.
launchd com.miracikcit.postlinks 1:20 petang + 9:40 malam, keutamaan rendah (Nice 15, Background). Render / ffmpeg jalan = tunggu (maks 45 min), kemudian langkau.
Juga: senarai Add bag dalam Studio (addbag.js) baca link IG yang ditulis di sini.   python3 postlinks.py [--dry] [--semua] [--ig fail.json]
"""
import base64, html, resource, json, os, re, subprocess, sys, tempfile, time, urllib.parse, shutil
os.chdir(os.path.dirname(os.path.abspath(__file__)))
CHROME = "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"
AKAUN = ("miracikcit", "miracikcitjuga")
FB = ("miracikcitjuga", "miracikcitt")   # 16 Dis: page FB @miracikcit = facebook.com/miracikcitt (link dari blog miracikcit.com)
TT_BONDA = ("bondamira.cikcit",)   # 17 Dis: TikTok Bonda sebenar (Studio label BONDA = bondamiracikcit, nama paparan sahaja)
YT = "miracikcits"                  # 16 Dis: saluran YouTube Mira @miracikcits (Shorts sahaja); TikTok Bonda dibiar kosong (Mira belum login)
TABS = (("PRODUCTS", 5, 16), ("NON PRODUCT", 2, 13))     # tab, lajur caption, lajur link (mula 0)
PL = ("TT", "IG", "FB", "SV", "YT")
N = 34


def norm(t):
    return re.sub(r"[\W_]+", " ", re.sub(r"[#@]\S+", "", t or "").lower()).strip()


def dom(url):
    d = tempfile.mkdtemp(prefix="plink-")
    try:
        return subprocess.run([CHROME, "--headless=new", "--user-data-dir=" + d, "--virtual-time-budget=20000", "--dump-dom", url],
                              capture_output=True, text=True, errors="replace", timeout=90).stdout
    finally:
        shutil.rmtree(d, ignore_errors=True)


def tiktok(a, n):
    o = subprocess.run(["/opt/homebrew/bin/yt-dlp", "--flat-playlist", "-I", "1:%d" % n, "--print", "%(id)s\t%(description)j",
                        "https://www.tiktok.com/@" + a], capture_output=True, text=True, timeout=400).stdout
    out = []
    for l in o.splitlines():
        i, _, c = l.partition("\t")
        if i.isdigit() and c.startswith('"'):
            out.append(("https://www.tiktok.com/@%s/video/%s" % (a, i), json.loads(c)))
    return out


def instagram(a):
    A = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_"
    out = []
    for t in re.findall(r"<img[^>]+>", dom("https://www.instagram.com/%s/embed/" % a)):
        t = html.unescape(t)
        k, c = re.search(r"ig_cache_key=([^&\"]+)", t), re.search(r'alt="([^"]*)"', t)
        if not (k and c):
            continue
        try:
            n = int(re.match(r"\d{19}", base64.b64decode(urllib.parse.unquote(k[1]).split(".")[0] + "==").decode())[0])
        except (ValueError, TypeError):      # gambar profil
            continue
        s = ""
        while n:
            s, n = A[n % 64] + s, n // 64
        out.append(("https://www.instagram.com/reel/%s/" % s, c[1]))
    return out


def facebook(a):
    out = []
    for b in dom("https://www.facebook.com/%s/reels" % a).split('"profile_reel_node":')[1:]:
        i = re.search(r'top_level_post_id\\+":\\+"(\d+)', b)
        m = re.search(r'"message":\{"text":("(?:[^"\\]|\\.)*")', b)
        if i and m:
            out.append(("https://www.facebook.com/reel/" + i[1], json.loads(m[1])))
    return out


def youtube(a, n=40):
    """Shorts terbaru: (url, tajuk). Tajuk = ytTitle Studio (caption baris pertama atau tajuk ytplan), jadi padan juga dengan tajuk ytplan."""
    o = subprocess.run(["/opt/homebrew/bin/yt-dlp", "--flat-playlist", "-I", "1:%d" % n, "--print", "%(id)s\t%(title)j",
                        "https://www.youtube.com/@%s/shorts" % a], capture_output=True, text=True, timeout=300).stdout
    out = []
    for l in o.splitlines():
        i, _, c = l.partition("\t")
        if i and c.startswith('"'):
            out.append(("https://www.youtube.com/shorts/" + i, json.loads(c)))
    return out


def yt_titles(sh):
    """tajuk ytplan (doc id = nama fail final) -> baris Sheet melalui cache/final_rows.json. Gagal = kosong."""
    try:
        fr = json.load(open("cache/final_rows.json"))
        out = []
        for x in sh.call("pull", since=0).get("docs", []):
            c, _, i = str(x.get("p") or "").partition("/")
            d, m = x.get("d") or {}, fr.get(i)
            if c == "ytplan" and isinstance(d, dict) and d.get("title") and m:
                out.append((({"PRODUCTS": "PRODUCTS", "NON": "NON PRODUCT"}.get(m["tab"], m["tab"]), int(m["row"])), d["title"]))
        return out
    except Exception:
        return []


def sub(t):
    o = dict.fromkeys(PL, "")
    for l in str(t or "").split("\n"):
        m = re.match(r"\s*(TT|IG|FB|YT|SV)\s*:\s*(.*)$", l, re.I)
        if m:
            o[m[1].upper()] = m[2].strip()
    return o


def padan(rows, posts):
    """rows [(kunci, caption)], posts [(url, caption)] -> {kunci: url}, yang tepat satu lawan satu sahaja."""
    R, P = {}, {}
    for k, c in rows:
        L = R.setdefault(norm(c)[:N].strip(), [])
        if k not in L:                      # baris sama dari caption + tajuk ytplan = satu
            L.append(k)
    for u, c in posts:
        P.setdefault(norm(c)[:N].strip(), set()).add(u)
    return {R[c][0]: next(iter(P[c])) for c in R if len(c) >= 15 and len(R[c]) == 1 and len(P.get(c, ())) == 1}


SIBUK = ("render_draft.py", "final_pwa", "hyperframes", "lipsync.py", "flowbot.py", "ffmpeg")


def tunggu():
    """Mac sedang render = tunggu, semak setiap 3 min, maks 45 min. Pulang True kalau boleh jalan."""
    for _ in range(16):
        if not any(subprocess.run(["/usr/bin/pgrep", "-f", p], capture_output=True).returncode == 0 for p in SIBUK):
            return True
        time.sleep(180)
    return False


def main():
    import worker
    dry, sh = "--dry" in sys.argv, worker.Sheet(worker.load_cfg())
    if time.localtime().tm_hour in (5, 6):      # Mac mini restart Isnin 6 pagi
        return
    if "--terus" not in sys.argv and not tunggu():
        print(time.strftime("%Y-%m-%d %H:%M"), "langkau: Mac sibuk render 45 min", flush=True)
        return
    t0 = time.time()
    read = lambda: {t: sh.call("get_values", range="'%s'!A1:Z" % t)["payload"]["values"] for t, _, _ in TABS}
    posts, st = {"TT": [], "IG": [], "FB": [], "YT": []}, {}
    for p, f, acc in (("TT", lambda a: tiktok(a, 1200 if "--semua" in sys.argv else 40), AKAUN + TT_BONDA), ("IG", instagram, AKAUN), ("FB", facebook, FB), ("YT", youtube, (YT,))):
        for a in acc:
            try:
                got = f(a)
            except Exception as e:
                got, st[p + "_" + a + "_err"] = [], type(e).__name__
            posts[p] += got
            st[p + "_" + a] = len(got)
    if "--ig" in sys.argv:
        posts["IG"] += [tuple(x) for x in json.load(open(sys.argv[sys.argv.index("--ig") + 1]))]
    V = read()
    rows = [((t, i), str(r[c])) for t, c, _ in TABS for i, r in enumerate(V[t], 1) if i > 4 and len(r) > c and str(r[c]).strip()]
    cap, new = dict(rows), {}
    ytr = rows + [x for x in yt_titles(sh) if x[0] in cap]       # YouTube: caption ATAU tajuk ytplan
    for p in posts:
        for k, u in padan(ytr if p == "YT" else rows, posts[p]).items():
            new.setdefault(k, {})[p] = u
    V, n, W = read(), dict.fromkeys(posts, 0), {}      # baca semula: baris boleh beralih sementara page dibaca
    for (t, i), L in new.items():
        c, lk = next((c, l) for x, c, l in TABS if x == t)
        r = V[t][i - 1] if len(V[t]) >= i else []
        if len(r) <= c or str(r[c]) != cap[(t, i)]:
            continue
        o = sub(r[lk] if len(r) > lk else "")
        add = [p for p in L if not o[p]]
        if not add:
            continue
        for p in add:
            o[p] = L[p]
            n[p] += 1
        W.setdefault(t, []).append({"row": i, "id": {str(c + 1): cap[(t, i)]}, "was": {str(lk + 1): r[lk] if len(r) > lk else ""},
                                    "sets": [[lk + 1, ["\n\n".join("%s: %s" % (p, o[p]) for p in PL if p != "YT" or o[p])]]]})   # YT hanya bila ada (sama subText Studio)
    if not dry:                                 # Sheet semak caption + isi lama dalam satu kunci; berubah = tak ditulis
        for t, L in W.items():
            for x in sh.call("row_write", tab=t, list=L).get("res") or []:
                if x.get("e"):
                    st["langkau"] = st.get("langkau", 0) + 1
    ru = [resource.getrusage(x) for x in (resource.RUSAGE_SELF, resource.RUSAGE_CHILDREN)]
    st.update(at=time.strftime("%Y-%m-%d %H:%M"), isi=n, saat=round(time.time() - t0),
              cpu=round(sum(r.ru_utime + r.ru_stime for r in ru)))      # cpu = saat CPU (termasuk Chrome + yt-dlp)
    print(("DRY " if dry else "") + json.dumps(st), flush=True)
    if not dry:
        sh.call("dset", path="sync/postlinks", data=st)


if __name__ == "__main__":
    main()
