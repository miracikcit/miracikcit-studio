#!/usr/bin/env python3
"""Tab POV dalam Studio (7 Dis 2026, Mira lulus lakaran https://claude.ai/artifact/VPWeKwF1x3RJt5QQy7rms4).

Koleksi `pov`, st: idea -> giliran (Mira lulus idea) -> buat (sesi Claude) -> semak (final siap) -> siap (To Publish) | buang.
TIADA Editor: sesi terus render final, Mira semak hasil akhir dalam tab POV.

Job Studio:  pov_go {id, mode: build|fix|idea} = buka sesi Claude (Opus M); mode lagu = pilih lagu trending (lagu.py, Low);  pov_ok {id} = final ke 00. SIAP POST + Sheet NON PRODUCT (0 token)
Dalam sesi:  python3 pov.py pct <id> <0-99> "<langkah>"
             python3 pov.py semak <id> "<mp4 final>" "<fail teks caption>"
             python3 pov.py idea '<json {"f","t","src","q"}>'
Mingguan:    quick() dalam worker: Isnin 9 pagi ke atas, satu idea giliran terawal setiap minggu.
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
         "python3 ~/MiracikcitTranscribe/pov.py semak {id} \"<mp4>\" \"<fail caption>\". Lagu trending dipilih sendiri oleh arahan semak (lagu.py). JANGAN salin ke 00. SIAP POST atau tulis Sheet: itu jalan bila Mira tekan Lulus dalam Studio." + TAMBAH)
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


def _docs(sheet):
    return [dict(x["d"], id=x["p"][4:]) for x in sheet.call("pull", since=0).get("docs", []) if x["p"].startswith("pov/") and x.get("d")]


def lagu_simpan(sheet, cfg, W, pid):
    """Pilih lagu trending untuk satu kad (lagu.py, Sonnet, usage Low)."""
    import lagu
    L = lagu.pilih(dict(_get(sheet, pid), id=pid), _docs(sheet), cfg, W)
    _merge(sheet, pid, {"songs": L, "songI": 0, "songT": 0, "songAt": now()})
    return L


def job_pov_go(inp, sheet, cfg, W):
    mode, pid = str(inp.get("mode") or "build"), str(inp.get("id") or "")
    if mode == "lagu":   # butang Cari lagu baru
        return {"lagu": len(lagu_simpan(sheet, cfg, W, pid))}
    if mode not in ("build", "fix", "idea"):
        raise RuntimeError("mode tak sah")
    if mode == "idea":
        prompt, slug, title = IDEA, "pov-idea-baru", "POV · idea baru"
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
                 f"exec /usr/bin/script -q {q(logf)} {q(W.rc_cli(cli))} --model {W.EDIT_MODEL} --effort {W.EDIT_EFFORT} -n {q(title)} --remote-control {q(title)} {q(prompt)}\n")
    os.chmod(cmdf, 0o755)
    r = subprocess.run(["/usr/bin/open", "-a", "Terminal", cmdf], capture_output=True, text=True, timeout=30)
    if r.returncode != 0:
        raise RuntimeError("Tak dapat buka Terminal: " + (r.stderr or "")[-200:])
    if mode != "idea":
        _merge(sheet, pid, {"st": "buat", "pct": 2, "status": "Sesi dibuka", "note": note, "sessionAt": now(), "goAt": d.get("goAt") or now(), "chat": ""})
        threading.Thread(target=W._watch_session, args=(sheet, pid, logf), kwargs={"put": lambda f: _watch_put(sheet, pid, f)}, daemon=True).start()
    return {"pov": pid}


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
        name = ("POV " + str(d.get("f") or base)).upper() + (f" {n}" if n > 1 else "")
        vals = sheet.call("get_values", range="'NON PRODUCT'!A1:C300")["payload"]["values"]
        row, last, no = 0, 4, 0
        for i, r in enumerate(vals):
            if i >= 4 and len(r) > 1 and str(r[1]).strip():
                last = i + 1
                no = int(r[0]) if str(r[0]).strip().isdigit() else no
                if str(r[1]).strip() == name:
                    row = i + 1
        new = not row
        row = row or last + 1
        # baris Sheet direkod sebelum fail muncul, supaya kad dan video berpadan tepat
        final_pwa._final_rows({fn: {"tab": "NON", "row": row}})
        _merge(sheet, pid, {"final": fn})
        if not os.path.exists(dst):
            shutil.copy2(src, dst + ".part")
            os.replace(dst + ".part", dst)
        if os.path.getsize(dst) != os.path.getsize(src):
            raise RuntimeError("Salinan ke 00. SIAP POST tak lengkap")
        if new:
            sheet.call("update_values", range=f"'NON PRODUCT'!A{row}:C{row}", values=[[str(no + 1), name, str(d.get("caption") or d.get("t") or "")]])
        _merge(sheet, pid, {"st": "siap", "final": fn, "row": row, "okAt": now(), "pct": 100})
        if W:
            W._scan_last["t"] = 0
            import lagu
            if now() - (d.get("songAt") or 0) > lagu.BASI:   # lagu dah lama dipilih = cari yang trending sekarang; gagal tak ganggu Lulus
                try:
                    lagu_simpan(sheet, cfg, W, pid)
                except Exception as e:
                    W.log.warning("lagu POV %s: %s", pid, e)
        return {"final": fn, "row": row}


def week(ts=None):
    return "%d-%02d" % (datetime.datetime.fromtimestamp(ts) if ts else datetime.datetime.now()).isocalendar()[:2]


def pilih(docs, wk):
    """Idea untuk minggu ni, atau None: dah ada yang mula minggu ni / masih dibuat / tunggu Mira semak."""
    if any(d.get("st") in ("buat", "semak") or (d.get("goAt") and week(d["goAt"] / 1000) == wk) for d in docs):
        return None
    g = sorted((d for d in docs if d.get("st") == "giliran"), key=lambda d: d.get("ideaOk") or 0)
    return g[0] if g else None


def quick(sheet, cfg, W):
    if datetime.datetime.now().hour not in range(9, 21) or time.time() - _q["t"] < 3 * 3600:
        return
    _q["t"] = time.time()
    docs = _docs(sheet)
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
    if not _get(sheet, pid).get("songs"):
        try:
            print("Lagu:", ", ".join(x["t"] + " - " + x["a"] for x in lagu_simpan(sheet, W.load_cfg(), W, pid)))
        except Exception as e:
            print("Lagu belum dipilih (%s). Video tetap dihantar; cuba: python3 lagu.py %s" % (e, pid))


def main():
    sys.path.insert(0, HOME)
    import worker as W
    sheet = W.Sheet(W.load_cfg())
    a = sys.argv[1:]
    if a[:1] == ["pct"] and len(a) == 4:
        _merge(sheet, a[1], {"pct": max(0, min(99, int(a[2]))), "status": a[3][:80]})
    elif a[:1] == ["semak"] and len(a) == 4:
        semak(sheet, W, *a[1:])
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
