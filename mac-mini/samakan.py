"""Simpanan kod Mac mini (13 Dis 2026, Mira). Kod biasa, 0 token.

Kod yang JALAN = ~/MiracikcitTranscribe. Salinan simpanan = STUDIO-PWA/app/mac-mini (dalam git). Arah biasa SATU sahaja: jalan -> simpanan.
  python3 samakan.py            salin yang berubah ke simpanan dan commit fail tu sahaja (TIADA push; ikut deploy seterusnya). Dipanggil kemas_malam.
  python3 samakan.py --semak    senarai yang berbeza, tiada apa diubah
  python3 samakan.py --pasang worker.py pov.py    simpanan -> jalan. DITOLAK kalau fail yang jalan berubah sejak kali terakhir disamakan
                                (dia lebih baru; itu yang hampir memadam pembaikan 10 Dis). Worker masih perlu direstart dengan izin Mira.
Repo ini AWAM: hanya .py .sh .swift; fail yang nampak macam ada kunci / kata laluan tak disalin.
"""
import hashlib, json, os, re, shutil, subprocess, sys, time

HOME = os.path.dirname(os.path.abspath(__file__))
REPO = os.path.expanduser("~/Desktop/WORK 2026/CLAUDE WORK FOLDERS/STUDIO-PWA/app")
STATE = os.path.join(HOME, "cache", "samakan.json")
JENIS = (".py", ".sh", ".swift")
RAHSIA = re.compile(r"AKfycb[\w-]{20}|sk-[\w-]{20}|AIza[\w-]{30}|gh[pousr]_\w{30}|-----BEGIN [A-Z ]*PRIVATE KEY|(?:password|secret|api_?key|token)\s*=\s*[\"'][^\"'\s]{12,}", re.I)


def _h(p):
    try:
        return hashlib.sha1(open(p, "rb").read()).hexdigest()
    except OSError:
        return ""


def _st():
    try:
        return json.load(open(STATE))
    except Exception:
        return {}


def _simpan(st):
    os.makedirs(os.path.dirname(STATE), exist_ok=True)
    tmp = STATE + ".%d" % os.getpid()
    json.dump(st, open(tmp, "w"), indent=0)
    os.replace(tmp, STATE)


def semak():
    """Pulang (salin, simpanan_berubah, rahsia): fail yang jalan lebih baru / salinan simpanan diubah sendiri / tak boleh masuk repo."""
    st, salin, ubah, rahsia = _st(), [], [], []
    for f in sorted(os.listdir(HOME)):
        a, b = os.path.join(HOME, f), os.path.join(REPO, "mac-mini", f)
        if not f.endswith(JENIS) or f.startswith(".") or not os.path.isfile(a):
            continue
        ha, hb = _h(a), _h(b)
        if ha == hb:
            continue
        if RAHSIA.search(open(a, encoding="utf-8", errors="replace").read()):
            rahsia.append(f)
        elif hb and st.get(f) and hb != st[f]:
            ubah.append(f)          # ada orang ubah salinan simpanan selepas disamakan: jangan timpa kerja dia
        else:
            salin.append(f)
    return salin, ubah, rahsia


def _git(*a):
    return subprocess.run(["git", "-C", REPO] + list(a), capture_output=True, text=True, timeout=120)


def jalan(say=print):
    salin, ubah, rahsia = semak()
    st = _st()
    if os.path.exists(os.path.join(REPO, ".git", "index.lock")):
        say("Simpanan kod: git sedang dipakai, tunggu malam esok")
        return salin, ubah, rahsia
    for f in salin:
        shutil.copy2(os.path.join(HOME, f), os.path.join(REPO, "mac-mini", f))
    for f in os.listdir(HOME):
        if f.endswith(JENIS) and f not in ubah and f not in rahsia and os.path.isfile(os.path.join(HOME, f)):
            st[f] = _h(os.path.join(HOME, f))
    _simpan(st)
    kotor = [x[3:].strip('"') for x in _git("status", "--porcelain", "--", "mac-mini").stdout.splitlines()]
    mahu = [x for x in kotor if os.path.basename(x) in st and os.path.basename(x) not in ubah and os.path.dirname(x) == "mac-mini"
            and _h(os.path.join(REPO, x)) == st[os.path.basename(x)]]
    if mahu:
        _git("add", "--", *mahu)
        r = _git("commit", "-q", "-m", "Simpanan kod Mac mini: " + ", ".join(os.path.basename(x) for x in mahu)[:150], "--", *mahu)
        say("Simpanan kod: %d fail" % len(mahu), "" if r.returncode == 0 else "commit gagal " + r.stderr[-120:])
    if ubah:
        say("Simpanan kod: salinan simpanan diubah sendiri, TAK ditimpa:", ", ".join(ubah))
    if rahsia:
        say("Simpanan kod: nampak macam ada kunci, tak disalin:", ", ".join(rahsia))
    return [], ubah, rahsia


def pasang(fails):
    st, tolak = _st(), []
    for f in fails:
        f = os.path.basename(f)
        a, b = os.path.join(HOME, f), os.path.join(REPO, "mac-mini", f)
        if not os.path.isfile(b):
            tolak.append(f + ": tiada dalam simpanan")
        elif os.path.isfile(a) and _h(a) != _h(b) and _h(a) != st.get(f):
            tolak.append(f + ": yang jalan LEBIH BARU daripada simpanan. Jalankan samakan.py dulu, kemudian ubah semula")
    if tolak:
        print("TAK dipasang (tiada satu pun disalin):\n  " + "\n  ".join(tolak))
        return 1
    for f in map(os.path.basename, fails):
        a, b = os.path.join(HOME, f), os.path.join(REPO, "mac-mini", f)
        if f.endswith(".py"):
            compile(open(b, encoding="utf-8").read(), f, "exec")
        tmp = a + ".baru"
        shutil.copy2(b, tmp)
        os.replace(tmp, a)
        st[f] = _h(a)
        print("Dipasang:", f)
    _simpan(st)
    return 0


if __name__ == "__main__":
    if "--pasang" in sys.argv:
        sys.exit(pasang([x for x in sys.argv[1:] if not x.startswith("--")]))
    if "--semak" in sys.argv:
        for t, l in zip(("Perlu disalin ke simpanan", "Simpanan diubah sendiri", "Nampak ada kunci"), semak()):
            print(t + ":", ", ".join(l) or "tiada")
    else:
        jalan()
