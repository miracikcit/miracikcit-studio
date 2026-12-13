#!/usr/bin/env python3
"""Cleaner (7 Dis 2026, Mira): kemas sisa kerja, 0 token. Nota: ~/.claude/nota/CLEANER.md

  cleaner.py --senarai   tunjuk folder render yang akan dibuang (tiada apa diubah)
  cleaner.py --render    folder render (hf_draft / hf_final) video yang DAH FINAL -> padam KEKAL
  cleaner.py --nota      saiz setiap nota; keluar 1 kalau ada yang lebih had
  cleaner.py --lapuk     SEMINGGU SEKALI: tanda arahan edit yang lapuk (laluan tiada, nombor folder lama, tarikh tamat, baris pendua)
                         + senarai fail yang berubah sejak semakan lepas. "BELUM MASA" = berhenti. --lapuk-paksa = abaikan masa
  cleaner.py --lapuk-siap  catat semakan mingguan dah selesai

Dibuang: folder hf_draft / hf_final SAHAJA (boleh dibina semula oleh render_draft.py), dan hanya bila
doc Studio edpwa/<id> ada final "siap" dan tiada final sedang proses. Footage, project.json, edit, draf mp4, final TAK disentuh.
worker.ed_clean panggil buang_render() sebaik final siap; --render ialah sapuan sandaran.
"""
import datetime, glob, json, os, re, shutil, subprocess, sys, time

H = os.path.expanduser("~")
ROOT = os.path.realpath(os.path.join(H, "Desktop/WORK 2026/CLAUDE EDITS"))
HF = ("hf_draft", "hf_final")
KB = 1024
D = H + "/Desktop/"
NOTA = [  # (nama, fail, had KB)
    ("Claude umum", H + "/.claude/CLAUDE.md", 12),
    ("Studio", D + "WORK 2026/STUDIO-PWA/CLAUDE.md", 14),
    ("Editor", D + "WORK 2026/STUDIO-PWA/app/editor/CLAUDE.md", 14),
    ("Nur", D + "PERSONAL/JOURNAL-IBADAH/CLAUDE.md", 14),
    ("Homey", D + "HOMESYAFIQ/CLAUDE.md", 14),
    ("Cikgu Hero", D + "HOMESYAFIQ/CIKGU-HERO/CLAUDE.md", 14),
    ("Video AI", D + "WORK 2026/CLAUDE EDITS/06. AI/CLAUDE.md", 14),
    ("Vlog", D + "WORK 2026/CLAUDE EDITS/03. VLOG & RUMAH/CLAUDE.md", 14),
    ("Posto", H + "/.claude/nota/TRIAL-STORAN.md", 14),
    ("Codex", H + "/.claude/nota/CODEX.md", 14),
    ("Cleaner", H + "/.claude/nota/CLEANER.md", 14),
] + [  # Director: dipecah ikut jenis video 7 Dis 2026 (Mira)
    ("Director · " + n, H + "/.claude/skills/edit-reel/" + f, had) for n, f, had in (
        ("jadual", "PERATURAN-EDIT.md", 3), ("ALL FOOTAGE", "peraturan/ALL FOOTAGE.md", 23), ("SELL", "peraturan/SELL.md", 12),
        ("VO", "peraturan/VO.md", 9), ("RENDER", "peraturan/RENDER.md", 9), ("edit-reel", "SKILL.md", 8))
]
STAMP = H + "/.claude/nota/.lapuk-semak"
LAMA = (  # perkataan yang dah tak wujud dalam aliran Mira; tambah di sini bila sesuatu diganti
    (r"(?<![\w/.-])(2[1-9]|3[12]|4[12])\. [A-Z]{3,}", "nombor folder lama"), (r"00\. TO POST FINAL", "nama folder final lama"),
    (r"OPUS-PLAYBOOK|STYLE-REFERENCE|style-preferences", "fail yang dah tiada"), (r"18.40 s|20.30 s, 5 ayat", "panjang Hard Sell lama"),
    (r"take C8|C8 \(tangan", "cara HS4 lama"), (r"[Tt]ekan beg kuning", "beg kuning"))
DULU = re.compile(r"dulu |lama|tiada|dibuang|diganti|ganti |JANGAN|jangan|tak dipakai|gabung", re.I)   # baris sejarah / larangan: bukan lapuk


def cari(page):
    """Folder hf_* milik satu video; page = medan `dir` doc edpwa (<projek>/page)."""
    page = str(page or "").rstrip("/")
    if os.path.basename(page) != "page":
        return []
    base = os.path.realpath(os.path.dirname(page))
    if not base.startswith(ROOT + os.sep) or len(os.path.relpath(base, ROOT).split(os.sep)) < 2 or not os.path.isdir(base):
        return []
    out = []
    for r, ds, _ in os.walk(base):
        if r != base and os.path.isfile(os.path.join(r, "project.json")):
            ds[:] = []          # projek video lain dalam folder ni: bukan milik video ni
            continue
        for n in list(ds):
            if n in HF:
                ds.remove(n)
                if not os.path.islink(os.path.join(r, n)):
                    out.append(os.path.join(r, n))
    return out


def saiz(p):
    return sum(os.lstat(os.path.join(r, f)).st_size for r, _, fs in os.walk(p) for f in fs)


def buang_render(doc, dry=False):
    """Pulang [(laluan, bait)] yang dibuang. Doc yang belum final = kosong."""
    if doc.get("final") != "siap" or doc.get("finStatus") == "proses":
        return []
    out = []
    for p in cari(doc.get("dir")):
        b = saiz(p)
        if not dry:
            shutil.rmtree(p)    # 7 Dis 2026 (Mira sahkan): padam KEKAL, bukan Trash
        out.append((p, b))
    return out


def sapu(dry):
    if not dry and subprocess.run(["/usr/bin/pgrep", "-f", "render_draft.py|final_pwa|hyperframes"], capture_output=True).returncode == 0:
        print("Render sedang jalan, tangguh."); return
    r = subprocess.run([sys.executable, os.path.join(H, "MiracikcitTranscribe/studio.py"), "list", "edpwa"], capture_output=True, text=True, timeout=120)
    if r.returncode:
        sys.exit("Tak dapat baca Studio: " + (r.stderr or r.stdout)[-200:])
    n = b = 0
    for d in json.loads(r.stdout):
        for p, s in buang_render(d, dry):
            n += 1; b += s
            print("%6.0f MB  %s" % (s / 1e6, os.path.relpath(p, ROOT)))
    print("%s: %d folder, %.2f GB" % ("Akan dibuang" if dry else "Dipadam kekal", n, b / 1e9))


def nota():
    lebih = 0
    for n, f, had in NOTA:
        try:
            k = os.path.getsize(f) / KB
        except OSError:
            print("TIADA  %s  %s" % (n, f)); continue
        lebih += k > had
        print("%s %5.1f / %d KB  %s  %s" % ("LEBIH" if k > had else "ok   ", k, had, n, f))
    return 1 if lebih else 0


def fail_edit():
    k = H + "/.claude/skills/edit-reel/"
    return [k + "PERATURAN-EDIT.md", k + "SKILL.md"] + sorted(glob.glob(k + "peraturan/*.md")) + \
        [H + "/.claude/skills/pilih-broll/SKILL.md"] + sorted(glob.glob(glob.escape(ROOT) + "/0*/CLAUDE.md"))


def lapuk(paksa):
    """Semakan arahan edit lapuk, 0 token. Claude baca hanya fail yang ditanda atau berubah."""
    last = os.path.getmtime(STAMP) if os.path.exists(STAMP) else 0
    if not paksa and time.time() - last < 6.5 * 86400:
        print("BELUM MASA (semakan terakhir %s)" % time.strftime("%d/%m", time.localtime(last))); return
    today, n, seen = datetime.date.today().isoformat(), 0, {}
    for f in fail_edit():
        nm = os.path.relpath(f, H)
        for i, l in enumerate(open(f, encoding="utf-8"), 1):
            why = [w for r, w in LAMA if re.search(r, l) and not DULU.search(l)]
            for p in re.findall(r"`(?:python3 )?(~/[^`]+?)(?: [-'<\[\"{][^`]*)?`", l):
                if not re.search(r"[<>*\[…]|\.\.\.", p) and not any(os.path.exists(os.path.expanduser(q)) for q in (p, p.split(" ")[0])) and not re.search(r"dah tiada|TIADA|tak wujud", l):
                    why.append("laluan tiada: " + p)
            why += ["tarikh tamat dah lepas: " + d for d in re.findall(r"tamat (20\d\d-\d\d-\d\d)", l) if d < today]
            t = re.sub(r"\W+", "", l).lower()
            if len(t) > 90 and not l.startswith("(Claude tambah"):
                if t in seen: why.append("sama dengan " + seen[t])
                seen.setdefault(t, "%s:%d" % (nm, i))
            for w in why:
                n += 1; print("LAPUK  %s:%d  %s" % (nm, i, w))
    ub = [os.path.relpath(f, H) for f in fail_edit() if os.path.getmtime(f) > last]
    print("%d baris ditanda. Fail berubah sejak semakan lepas: %s" % (n, ", ".join(ub) or "tiada"))


if __name__ == "__main__":
    a = sys.argv[1] if len(sys.argv) > 1 else ""
    if a == "--senarai": sapu(True)
    elif a == "--render": sapu(False)
    elif a == "--nota": sys.exit(nota())
    elif a in ("--lapuk", "--lapuk-paksa"): lapuk(a.endswith("paksa"))
    elif a == "--lapuk-siap": open(STAMP, "w").write(time.strftime("%Y-%m-%d")); print("Dicatat")
    else: print(__doc__)
