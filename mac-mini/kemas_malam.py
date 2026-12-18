"""Kemas malam Cleaner (10 Dis 2026, Mira). Kod biasa, 0 token. launchd com.miracikcit.kemasmalam, 23:30 setiap malam.

1. Final dah post (Settled dalam Studio) -> PERTAMA malam tu juga, Mac ke Trash (posted.run tanpa tunggu 7 hari).
2. Raw Hard Sell produk "Tak best" (Studio: Barang best? > Tak best = items.listingGone) -> terus ke Trash Mac,
   tak disalin ke PERTAMA. Hanya bila tracker Editor projek dah Siap dan tiada proses guna folder tu.
   Produk Best: rawfoot.py yang salin ke PERTAMA macam biasa (tiada perubahan).
   SEKALI = senarai yang Mira sahkan 10 Dis (tracker HairDryer lapuk "Draf" walau 3 final dah Settled).
3. Gambar Codex sekali guna (folder bertarikh > 7 hari) -> PERTAMA/WORK 2026/CODEX GAMBAR.
4. Projek siap (raw dah keluar, tinggal fail kerja Claude, tiada kerja Studio) -> seluruh folder ke PERTAMA.
5. Sorok fail kerja Claude projek AKTIF (masih perlu untuk render) (skrip, json, build, sb, editor ...) dalam CLAUDE EDITS supaya Finder Mira bersih.
   Guna flag macOS `hidden` sahaja: laluan tak berubah, skrip tetap jalan.
6. Simpanan kod Mac mini (samakan.py) dan penjaga malam (penjaga.py -> Studio sync/penjaga), 13 Dis.
7. Footage › Best clips Studio (footlib.py build), 18 Dis.
`python3 kemas_malam.py --lihat` = tunjuk apa akan dibuat, tanpa ubah apa-apa.
"""
import json, os, re, shutil, subprocess, sys, time, urllib.request

HOME = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HOME)
BASE = os.path.expanduser("~/Desktop/WORK 2026/CLAUDE EDITS")
HS = "01. HARD SELL"
SEKALI = ["ABIG Perfume Drawer Trash Bag", "HairDryer", "Joybos Mop Berputar Self-Wringing"]
DONE = os.path.join(HOME, "kemas_malam_state.json")
LIHAT = "--lihat" in sys.argv

SOROK_DIR = re.compile(r"^(build|editor|page|pages|render|renders|draft|drafts|tmp|br|cut|sb|tx|hf_draft|hf_final|cache|videos|frames|grid)$|-(edit|build|draft)$", re.I)
SOROK_EXT = (".py", ".sh", ".mjs", ".js", ".json", ".log", ".html", ".css", ".tmp", ".part", ".pyc")
SKIP_TOP = ("00. SIAP POST",)


def say(*a):
    print(time.strftime("%Y-%m-%d %H:%M"), *a, flush=True)


def norm(t):
    return re.sub(r"[^a-z0-9]", "", str(t or "").lower())


def pull():
    cfg = json.load(open(os.path.join(HOME, "config.json")))
    body = json.dumps({"key": cfg["key"], "action": "pull", "since": 0}).encode()
    req = urllib.request.Request(cfg["sheet_url"], data=body, headers={"Content-Type": "application/json"})
    with urllib.request.urlopen(req, timeout=120) as r:
        return json.loads(r.read().decode()).get("docs", [])


def trash(p):
    t = os.path.join(os.path.expanduser("~/.Trash"), os.path.basename(p) + " (tak best)")
    if os.path.exists(t):
        t += time.strftime(" %H.%M.%S")
    shutil.move(p, t)


def finals():
    import posted
    posted.WAIT_DAYS = 0
    q = len((posted._load(posted.STATE).get("queue")) or [])
    if LIHAT:
        say("final Settled menunggu:", q, "| PERTAMA disambung:", os.path.ismount(posted.DISK))
        return
    import worker          # 13 Dis: semak masih Settled dalam Studio dulu, baru Drive dibuang dan fail ke PERTAMA
    n = posted.malam(worker.Sheet(worker.load_cfg()), worker)
    say("salinan Drive dibuang:", n)
    if not os.path.ismount(posted.DISK):
        say("PERTAMA tak disambung, fail Mac tunggu malam lain:", q)
        return
    left = len((posted._load(posted.STATE).get("queue")) or [])
    say("final dah post ke PERTAMA:", q - left, "| tinggal:", left)


def tak_best(docs):
    import senyap
    st = {}
    try:
        st = json.load(open(DONE))
    except Exception:
        pass
    bad = [norm(x["d"].get("title")) for x in docs
           if x["p"].startswith("items/") and isinstance(x.get("d"), dict) and x["d"].get("listingGone")]
    hs = os.path.join(BASE, HS)
    for name in sorted(os.listdir(hs)) if os.path.isdir(hs) else []:
        p = os.path.join(hs, name)
        n = norm(name)
        if name.startswith(".") or not os.path.isdir(p) or os.path.islink(p) or len(n) < 5 or name == "videos":
            continue
        sekali = name in SEKALI and name not in st.get("sekali", [])
        if not sekali and not any(n in b or (len(b) >= 5 and b in n) for b in bad):
            continue
        why = senyap.proses_reasons(name)
        if not sekali:
            why += senyap.studio_reasons(docs, HS, name)
        if why:
            say("tak best TAHAN:", name, "|", "; ".join(why))
            continue
        say(("akan buang" if LIHAT else "tak best ke Trash:"), name)
        if not LIHAT:
            trash(p)
            if sekali:
                st.setdefault("sekali", []).append(name)
    if not LIHAT:
        json.dump(st, open(DONE, "w"))


def sorok():
    n = 0
    for top in sorted(os.listdir(BASE)):
        tp = os.path.join(BASE, top)
        if top.startswith(".") or top in SKIP_TOP or not os.path.isdir(tp):
            continue
        for root, dirs, files in os.walk(tp):
            depth = root[len(tp):].count(os.sep)
            for d in list(dirs):
                if SOROK_DIR.search(d):
                    n += _hide(os.path.join(root, d))
                    dirs.remove(d)           # isi folder tersorok tak perlu disentuh
                elif d.startswith(".") or depth >= 2:
                    dirs.remove(d)
            for f in files:
                if f.lower().endswith(SOROK_EXT):
                    n += _hide(os.path.join(root, f))
    for f in os.listdir(BASE):     # akar CLAUDE EDITS (STATUS.md, CLAUDE.md kekal nampak: nota, bukan skrip)
        p = os.path.join(BASE, f)
        if os.path.isfile(p) and f.lower().endswith(SOROK_EXT):
            n += _hide(p)
    say("fail kerja Claude disorok:", n)


PERTAMA = "/Volumes/PERTAMA"
CODEX = os.path.expanduser("~/Desktop/WORK 2026/CLAUDE WORK FOLDERS/CODEX GAMBAR")
CODEX_DAYS = 7
MEDIA = (".mov", ".mp4", ".m4a", ".mp3", ".wav", ".jpg", ".jpeg", ".png", ".heic")
KERJA = re.compile(r"^(build|editor|sb|tx|klip|page|render|hf_draft|hf_final|cache|frames|grid)$", re.I)


def pindah(src, dst):
    """Salin ke PERTAMA, semak setiap fail sama isi, baru src ke Trash Mac. Satu beza = src kekal."""
    import filecmp
    bad = 0
    for root, dirs, files in os.walk(src):
        for f in files:
            s = os.path.join(root, f)
            if f == ".DS_Store" or os.path.islink(s):
                continue
            d = os.path.join(dst, os.path.relpath(s, src))
            if not os.path.exists(d) or os.path.getsize(d) != os.path.getsize(s):
                os.makedirs(os.path.dirname(d), exist_ok=True)
                shutil.copyfile(s, d + ".part")
                os.replace(d + ".part", d)
            if os.path.getsize(d) != os.path.getsize(s) or not filecmp.cmp(s, d, shallow=False):
                bad += 1
    if bad:
        say("TAK dipindah (salinan beza):", src)
        return False
    t = os.path.join(os.path.expanduser("~/.Trash"), os.path.basename(src) + " (dah di PERTAMA)")
    if os.path.exists(t):
        t += time.strftime(" %H.%M.%S")
    shutil.move(src, t)
    return True


def codex_lama():
    """Gambar Codex sekali guna (folder bertarikh, lebih 7 hari) -> PERTAMA. Kit berulang (AI FOOTAGE BANK, KIT MIRA,
    EMOJI DOODLE, folder tanpa tarikh) kekal di Mac."""
    if not os.path.ismount(PERTAMA) or not os.path.isdir(CODEX):
        return
    now = time.time()
    for d in sorted(os.listdir(CODEX)):
        p = os.path.join(CODEX, d)
        m = re.match(r"^(\d{4}-\d{2}-\d{2}) ", d)
        if not m or not os.path.isdir(p):
            continue
        if now - time.mktime(time.strptime(m.group(1), "%Y-%m-%d")) < CODEX_DAYS * 86400:
            continue
        say(("akan pindah" if LIHAT else "Codex ke PERTAMA:"), d)
        if not LIHAT:
            pindah(p, os.path.join(PERTAMA, "WORK 2026", "CODEX GAMBAR", d))


_NOTA = None


def _dirujuk(name):
    """Projek yang disebut dalam nota (contoh bina.py dsb) kekal di Mac supaya nota tak rosak."""
    global _NOTA
    if _NOTA is None:
        import glob
        fs = glob.glob(os.path.join(BASE, "**", "CLAUDE.md"), recursive=True) + glob.glob(os.path.expanduser("~/.claude/nota/*.md")) \
            + glob.glob(os.path.expanduser("~/.claude/skills/**/*.md"), recursive=True)
        _NOTA = ""
        for f in fs:
            try:
                _NOTA += open(f, errors="ignore").read()
            except OSError:
                pass
    return (name + "/") in _NOTA


def projek_siap(docs):
    """Projek yang raw-nya dah keluar dari Mac (tinggal fail kerja Claude sahaja) dan tiada kerja Studio / proses
    yang masih guna -> seluruh folder ke PERTAMA (simpan, bukan buang), Mac lapang. Projek aktif tak disentuh."""
    import senyap
    if not os.path.ismount(PERTAMA):
        return
    umum = senyap.sibuk_umum()
    for top in sorted(os.listdir(BASE)):
        tp = os.path.join(BASE, top)
        if not re.match(r"^(0[1-6]|R1)\. ", top) or top in SKIP_TOP or not os.path.isdir(tp):
            continue
        for name in sorted(os.listdir(tp)):
            p = os.path.join(tp, name)
            if name.startswith(".") or name == "videos" or not os.path.isdir(p) or os.path.islink(p):
                continue
            raw, newest = 0, 0
            for root, dirs, files in os.walk(p):
                dirs[:] = [x for x in dirs if not KERJA.match(x) and not x.startswith(".")]
                for f in files:
                    fp = os.path.join(root, f)
                    try:
                        newest = max(newest, os.lstat(fp).st_mtime)
                    except OSError:
                        pass
                    if f.lower().endswith(MEDIA) and os.path.basename(root).lower() != "final":
                        raw += 1
            if raw:
                continue                      # raw masih ada = rawfoot / senyap yang urus
            why = senyap.studio_reasons(docs, top, name) + senyap.proses_reasons(name) + umum
            if _dirujuk(name):
                why.append("dirujuk dalam nota sebagai contoh")
            if newest and time.time() - newest < 3 * 86400:
                why.append("diubah dalam 3 hari")
            if why:
                say("projek TAHAN:", top + "/" + name, "|", "; ".join(why[:3]))
                continue
            say(("akan pindah" if LIHAT else "projek siap ke PERTAMA:"), top + "/" + name)
            if not LIHAT:
                pindah(p, os.path.join(PERTAMA, "WORK 2026", "CLAUDE EDITS", top, name))


def _hide(p):
    try:
        if os.lstat(p).st_flags & 0x8000:      # UF_HIDDEN
            return 0
        if not LIHAT:
            subprocess.run(["/usr/bin/chflags", "-h", "hidden", p], check=True)
        return 1
    except Exception:
        return 0


if __name__ == "__main__":
    say("== kemas malam" + (" (lihat sahaja)" if LIHAT else ""))
    docs = []
    try:
        docs = pull()
    except Exception as e:
        say("Studio tak dapat dibaca:", repr(e))
    steps = [finals, codex_lama, sorok]
    if docs:                                   # tanpa data Studio, jangan sentuh projek
        steps[1:1] = [lambda: tak_best(docs), lambda: projek_siap(docs)]
    for step in steps:
        try:
            step()
        except Exception as e:
            say("GAGAL", getattr(step, "__name__", "langkah"), repr(e))
    # 18 Dis 2026 (Pusingan 1 Footage): Best clips Studio dikemas kini (klip cantik 3 baru dari desc.json). Tunjuk sahaja, 0 token
    if not LIHAT:
        try:
            import footlib
            footlib.build()
        except Exception as e:
            say("GAGAL footlib", repr(e))
    # 13 Dis: simpanan kod (jalan -> repo sahaja) dan penjaga malam. Sengaja di hujung: selepas semua kemas siap
    try:
        import samakan
        samakan.jalan(say) if not LIHAT else say("Simpanan kod:", samakan.semak())
    except Exception as e:
        say("GAGAL simpanan kod", repr(e))
    try:
        import penjaga, worker
        penjaga.jalan(worker.Sheet(worker.load_cfg()), say, LIHAT)
    except Exception as e:
        say("GAGAL penjaga", repr(e))
