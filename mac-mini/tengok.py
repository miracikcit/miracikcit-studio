#!/usr/bin/env python3
"""Salinan TENGOK untuk setiap video final (17 Dis 2026, Mira: "masukkan klip setiap video dalam Published supaya aku boleh tengok").

720x1280 H.264 ~1.4 Mbps (~8 MB), Drive TO POST FINAL/TENGOK, KEKAL (tak dibuang bila Settled). Bukan untuk post.
Sumber: 00. SIAP POST, kemudian posted_archive.json (PERTAMA). 0 token.
tengok.json {fail: {id, z, src, k}}; doc Studio sync/tengok {files: {<metaKey kad>: {d, z, n}}} dibaca published.js.
  python3 tengok.py            semua yang belum ada
  python3 tengok.py --senarai  tunjuk padanan fail -> kad sahaja
Worker: final_pwa.py (sebaik render siap) dan _finals_run panggil satu().
"""
import fcntl, json, os, re, subprocess, sys, tempfile, threading, time

HOME = os.path.dirname(os.path.abspath(__file__))
STATE = os.path.join(HOME, "tengok.json")
SRC = os.path.expanduser("~/Desktop/WORK 2026/CLAUDE EDITS/00. SIAP POST")
FF = next((p for p in ("/opt/homebrew/opt/ffmpeg-full/bin/ffmpeg", "/opt/homebrew/bin/ffmpeg") if os.path.exists(p)), "ffmpeg")
# fail lama yang namanya tak sama dengan kad (disemak sekali 17 Dis)
LAMA = {"Surprise-Untuk-Nenek-9x16.mp4": "surpriseuntuknenek-0", "Vlog Family Day.mp4": "vlogfamilyday-0",
        "PantaiMelaka_JomPetangPetangKeKlebang_FINAL.mp4": "pantaimelakaklebang-0", "VLOG9_MuziumKapalSelam_FINAL.mp4": "vlog9muziumkapalselam-0",
        "KekPisang_ScooperableKek_FINAL.mp4": "kekpisangscooperable-0", "BakedOat_TakJadi_FINAL.mp4": "bakedoatstrawberrytakjadi-0",
        "Anniversary15_1.mp4": "anniversary15tahun-0", "JisuLife_HandheldFan_Ultra1_FINAL.mp4": "jisulifehandheldfanultra1-1",
        "JisuLife_Life9_Fan_FINAL.mp4": "jisulifelife9fan-1", "Kobeni_SeluarKorsetHighWaist_2_KorsetYangAdaZip_FINAL.mp4": "kobeniseluarkorsethighwaist-1",
        "MoomBloat_DigestiveRelief_Unboxing_FINAL.mp4": "moombloatdigestiverelief-1",
        # Oraimo: nombor fail tersasar satu daripada VID Sheet (padan ikut caption)
        "Oraimo_BoomPopPro_4_Connect2DeviceSerentak_FINAL.mp4": "oraimoboompoppro-3", "Oraimo_BoomPopPro_5_DengarSendiriBassDia_FINAL.mp4": "oraimoboompoppro-4",
        "Oraimo_BoomPopPro_Faceless_DuniaTibaTibaSenyap_FINAL.mp4": "oraimoboompoppro-5"}
_kunci = threading.Lock()
nrm = lambda t: re.sub(r"[^a-z0-9]", "", str(t or "").lower())


def _load(n):
    try:
        return json.load(open(n if os.path.isabs(n) else os.path.join(HOME, n)))
    except Exception:
        return {}


def _edit(fn):
    with open(STATE + ".lock", "w") as lk:
        fcntl.flock(lk, fcntl.LOCK_EX)
        d = _load(STATE)
        fn(d)
        with open(STATE + ".tmp", "w") as fh:
            json.dump(d, fh)
        os.replace(STATE + ".tmp", STATE)
        return d


def kad(sheet):
    g = lambda rg: sheet.call("get_values", range=rg)["payload"]["values"]
    return kad_nilai(g("PRODUCTS!A1:E"), g("'NON PRODUCT'!A1:B"))


def kad_nilai(prod, non):
    """[(metaKey, tab, baris, nama)] ikut Sheet, kunci sama dengan metaKey Studio (sheet.js)."""
    out, seen = [], set()
    for t, V in (("PRODUCTS", prod), ("NON", non)):
        nm = no = ""
        for i, r in enumerate(V, 1):
            r = [str(x).strip() for x in r] + [""] * 5
            if i < 5:
                continue
            if t == "PRODUCTS":
                if r[3]:
                    nm, no = r[1], r[0]
                vid = r[4]
                if not nm or not vid:
                    continue
            else:
                nm, no, vid = r[1], r[0], "0"
                if not nm:
                    continue
            k = nrm(nm) + "-" + vid
            k2 = (k + "-b" + nrm(no) if no else "%s-%d-%s" % (t, i, k)) if k in seen else k
            seen.add(k)
            out.append((k2, t, i, nm))
    return out


def kunci(fn, K):
    """metaKey kad untuk satu fail final. Tak pasti = kosong (tak diteka)."""
    if fn in LAMA:
        return LAMA[fn]
    ada = {k for k, *_ in K}
    k = (_load("posted_state.json").get("keys") or {}).get(fn)
    if k in ada:
        return k
    r = _load("cache/final_rows.json").get(fn) or {}
    if r.get("tab") == "NON":
        k = next((k for k, t, i, _ in K if t == "NON" and i == r.get("row")), "")
        if k:
            return k
    elif r.get("name") and r.get("vid"):
        k = nrm(r["name"]) + "-" + str(r["vid"])
        if k in ada:
            return k
    m = re.match(r"(.+?)_(?:.*_)?(\d+)(?:_|\.)", fn)
    a = nrm(fn.split("_")[0])
    c = [k for k, t, _, n in K if t == "PRODUCTS" and len(a) >= 4 and (nrm(n).startswith(a) or a.startswith(nrm(n))) and (not m or k.split("-")[1] == m[2])]
    return c[0] if len(c) == 1 else ""


def publish(sheet, st=None):
    """Tulis sync/tengok; medan p = dah sampai Studio (gagal = satu() cuba lagi)."""
    st = st or _load(STATE)
    sheet.call("dset", path="sync/tengok", data={"files": {r["k"]: {"d": r["id"], "z": r["z"], "n": fn} for fn, r in sorted(st.items(), key=lambda x: x[1].get("src", 0)) if r.get("k")}})
    _edit(lambda d: [d[f].update(p=1) for f, r in st.items() if f in d and d[f].get("id") == r["id"]])


def perlu(path):
    """Worker: fail ni belum ada salinan / belum sampai Studio? Tiada kad = cuba lagi 2 hari sahaja."""
    r, m = _load(STATE).get(os.path.basename(path)) or {}, int(os.path.getmtime(path))
    return r.get("src") != m or (not r.get("p") if r.get("k") else time.time() - m < 2 * 86400)


def satu(sheet, path, upload, K=None, fn=None):
    """Buat + naikkan salinan tengok satu fail. Pulang True kalau ada yang baru."""
    with _kunci:
        return _satu(sheet, path, upload, K, fn)


def _satu(sheet, path, upload, K, fn):
    fn = fn or os.path.basename(path)
    src = int(os.path.getmtime(path))
    old = _load(STATE).get(fn) or {}
    if old.get("src") == src and old.get("k"):
        if not old.get("p"):
            publish(sheet)
        return False
    k = kunci(fn, K or kad(sheet))
    if old.get("src") == src:
        if k:
            publish(sheet, _edit(lambda d: d[fn].update(k=k)))
        return bool(k)
    with tempfile.TemporaryDirectory(prefix="tengok-") as d:
        out = os.path.join(d, fn.rsplit(".", 1)[0] + ".mp4")
        subprocess.run([FF, "-v", "error", "-y", "-i", path, "-vf", "scale=720:-2", "-c:v", "h264_videotoolbox", "-b:v", "1400k", "-maxrate", "2200k", "-bufsize", "4000k",
                        "-pix_fmt", "yuv420p", "-c:a", "aac", "-b:a", "96k", "-movflags", "+faststart", out], check=True, timeout=900)
        z = os.path.getsize(out)
        fid = upload(sheet, out, sheet.call("dpath", base="studio", path=["TO POST FINAL", "TENGOK"], share=True)["id"])
    publish(sheet, _edit(lambda s: s.__setitem__(fn, {"id": fid, "z": z, "src": src, "k": k})))
    if old.get("id"):
        try:
            sheet.call("dtrash", id=old["id"])
        except Exception:
            pass
    return True


def main():
    import worker
    sh = worker.Sheet(worker.load_cfg())
    L = {f: p for f, p in _load("posted_archive.json").items() if os.path.exists(p)}
    L.update({f: os.path.join(SRC, f) for f in os.listdir(SRC) if f.lower().endswith((".mp4", ".mov", ".m4v")) and not f.startswith(".")})
    K = kad(sh)
    if "--senarai" in sys.argv:
        for f in sorted(L):
            print(f, "->", kunci(f, K) or "??")
        have = {kunci(f, K) for f in L}
        print("TIADA FAIL:", [k for k, *_ in K if k not in have])
        return
    for f in sorted(L, key=lambda f: -os.path.getmtime(L[f])):
        try:
            if satu(sh, L[f], worker.drive_upload, K, f):
                print("siap", f, flush=True)
        except Exception as e:
            print("gagal", f, type(e).__name__, str(e)[:120], flush=True)


if __name__ == "__main__":
    os.chdir(HOME)
    main()
