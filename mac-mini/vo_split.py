"""Tab VO: Upload Voice Memo + Pecahan VO (29 Nov 2026, Mira).

Aliran (doc `vosplit/<id vo>`, id sama dengan kad VO):
  job vo_memo  : Voice Memo dari phone (Drive _UPLOAD) atau VO yang dah dirakam (fromN) -> sambung ikut urutan,
                 transkrip whisper local (kamus ejaan sebagai petunjuk), pecah ikut ayat, tanda emm / ayat diulang,
                 audio pratonton kecil ke Drive EDITOR PWA/_vo/<id> (phone dengar ayat). 0 token.
                 VO bersih > 120 s -> terus cadang pecahan (vo_plan).
  job vo_plan  : Claude (Sonnet, Mac mini) baca ayat bernombor sahaja dan jawab nombor ayat setiap video
                 (40-120 s, satu topik yang faham sendiri, boleh ambil ayat dari minit lain, ayat boleh diguna semula,
                 ayat pertama dan terakhir setiap video berbeza) + cadangan ejaan. Satu-satunya langkah guna token.
  job vo_cut   : Mira tekan LULUS. Potong setiap video dari audio asal, bersihkan bunyi, VO-NN-<tajuk>.wav dalam
                 <projek>/VO, PECAHAN.json (teks yang dah dibetulkan, untuk caption), memo asal ke VO/raw,
                 belajar kamus dari pembetulan Mira, 41 dipindah ke 28. 0 token.
  job vo_sdel  : batal pecahan (buang audio cache + pratonton Drive).
Format doc: S = [[mula, akhir, teks, tanda]] (tanda '' / 'emm' / 'ulang'), V = [{k, title, ids, why}],
fx = {indeks: teks dibetulkan Mira}, hooks = [indeks], sug = [{i, from, to}] cadangan ejaan Claude.
Kamus: doc `vosplit/_kamus` {pairs: [[salah, betul], ...]}.
"""
import base64, difflib, json, logging, os, re, shutil, subprocess, tempfile, threading, time

import vo

log = logging.getLogger("worker")
HOME = os.path.dirname(os.path.abspath(__file__))
CACHE = os.path.join(HOME, "vo_cache")
FFMPEG = vo.FFMPEG
FFPROBE = os.path.join(os.path.dirname(FFMPEG), "ffprobe")
MIN_S, MAX_S, GAP = 40.0, 120.0, 0.12
MAX_MEMO = 40 * 60          # had jumlah memo (doc Sheet maks ~49k aksara)
SCOLS = ["#2A9D8F", "#E07A3F", "#3D7FC4", "#4E9B63", "#C95A7C", "#C9A227", "#8A6A4F", "#5F7A8A"]


# ---------------------------------------------------------------- doc
def _path(vid):
    return "vosplit/" + vid


def _get(sheet, vid):
    return sheet.call("dget", path=_path(vid)).get("doc") or {}


def _put(sheet, vid, doc):
    doc["id"] = vid
    doc["updated"] = int(time.time() * 1000)
    doc.setdefault("created", doc["updated"])
    sheet.call("dset", path=_path(vid), data=doc)
    return doc


def _merge(sheet, vid, **f):
    d = _get(sheet, vid)
    d.update(f)
    return _put(sheet, vid, d)


def _cdir(vid):
    return os.path.join(CACHE, "split-" + vid)


def _ok_id(vid):
    if not re.match(r"^[\w-]+$", vid or ""):
        raise RuntimeError("id VO salah")
    return vid


def _dur(path):
    out = subprocess.run([FFPROBE, "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", path],
                         capture_output=True, text=True, timeout=60).stdout.strip()
    try:
        return float(out)
    except ValueError:
        return 0.0


def _ff(args, what, timeout=900):
    r = subprocess.run([FFMPEG, "-y", "-loglevel", "error"] + args, capture_output=True, text=True, timeout=timeout)
    if r.returncode:
        raise RuntimeError(what + " gagal: " + (r.stderr or "")[-200:])


# ---------------------------------------------------------------- kamus ejaan
def kamus(sheet):
    return [p for p in ((sheet.call("dget", path="vosplit/_kamus").get("doc") or {}).get("pairs") or [])
            if isinstance(p, list) and len(p) == 2 and p[0] and p[1]]


def apply_kamus(t, pairs):
    for a, b in pairs:
        t = re.sub(r"(?<!\w)" + re.escape(a) + r"(?!\w)", b, t, flags=re.I)
    return t


def learn_pairs(orig, new):
    """Perkataan yang Mira tukar (1-3 perkataan) jadi pasangan kamus."""
    a, b = orig.split(), new.split()
    out = []
    for op, i1, i2, j1, j2 in difflib.SequenceMatcher(None, [w.lower() for w in a], [w.lower() for w in b]).get_opcodes():
        if op != "replace" or not (1 <= i2 - i1 <= 3) or not (1 <= j2 - j1 <= 3):
            continue
        x = re.sub(r"^[^\w]+|[^\w]+$", "", " ".join(a[i1:i2]))
        y = re.sub(r"^[^\w]+|[^\w]+$", "", " ".join(b[j1:j2]))
        if x and y and x.lower() != y.lower() and len(x) >= 2:
            out.append([x.lower(), y])
        elif x and y and x != y and x.lower() == y.lower():
            out.append([x.lower(), y])     # huruf besar (cth nama jenama)
    return out


def save_kamus(sheet, new_pairs):
    if not new_pairs:
        return 0
    cur = kamus(sheet)
    m = {a.lower(): [a, b] for a, b in cur}
    for a, b in new_pairs:
        m[a.lower()] = [a.lower(), b]
    pairs = list(m.values())[-300:]
    sheet.call("dset", path="vosplit/_kamus", data={"id": "_kamus", "pairs": pairs, "updated": int(time.time() * 1000)})
    return len(new_pairs)


# ---------------------------------------------------------------- transkrip
def _transcribe(wav, cfg, W, prompt):
    if W.backend(cfg) != "mlx":
        return W.transcribe(wav, cfg)[1]
    with W.TLOCK:
        import mlx_whisper
        r = mlx_whisper.transcribe(wav, path_or_hf_repo=cfg.get("mlx_model") or "mlx-community/whisper-large-v3-turbo",
                                   language=cfg.get("vo_lang", "ms"), task="transcribe", initial_prompt=prompt or None,
                                   condition_on_previous_text=False, word_timestamps=True, verbose=None)
        try:
            import mlx.core as mx
            mx.clear_cache() if hasattr(mx, "clear_cache") else mx.metal.clear_cache()
        except Exception:
            pass
    return W.clean_segments(sentences(r.get("segments", [])))


def sentences(segs, gap=0.6, maxlen=12.0):
    """Ayat dari masa setiap perkataan: putus pada . ? ! atau senyap > gap saat; ayat panjang dipecah pada koma."""
    words = [w for s in segs for w in (s.get("words") or [])]
    if not words:
        return [(s["start"], s["end"], s["text"].strip()) for s in segs if s["text"].strip()]
    out, cur = [], []

    def flush():
        if cur:
            t = re.sub(r"\s+", " ", "".join(w["word"] for w in cur)).strip()
            if t:
                out.append((cur[0]["start"], cur[-1]["end"], t))
        cur.clear()

    for k, w in enumerate(words):
        if cur and w["start"] - cur[-1]["end"] > gap:
            flush()
        cur.append(w)
        tw = w["word"].strip()
        nxt = words[k + 1] if k + 1 < len(words) else None
        if re.search(r"[.?!]$", tw) and not re.match(r"^\d+\.$", tw):
            flush()
        elif cur[-1]["end"] - cur[0]["start"] > maxlen and re.search(r",$", tw) and nxt:
            flush()
    flush()
    return out


FILL = re.compile(r"^(e*m+|h*m+|e+h*|a+h*|u+h*m*|e+r+|o+h+)[\s.,!?]*$", re.I)


def _same(a, b):
    """b = Mira ulang ayat a (lebih ketat dari vo._same: ayat lain yang kebetulan mirip tak dibuang)."""
    wa, wb = vo._norm(a), vo._norm(b)
    if len(wa) < 2 or len(wb) < 2:
        return False
    if len(wa) >= 3 and wa[:3] == wb[:3]:
        return True
    return difflib.SequenceMatcher(None, " ".join(wa), " ".join(wb)).ratio() >= 0.78


def group(segs):
    """Mira 1 Dis 2026: "aku tak nak VO aku kena cut langsung", hanya senyap dibuang. Ayat diulang TIDAK dibuang lagi
    (dulu: simpan yang terakhir). Semua ayat kekal keep."""
    return [{"s": s, "e": e, "t": t, "keep": True, "why": ""} for s, e, t in segs]


def tidy(t):
    t = re.sub(r"^[^\w\"'(]+", "", (t or "").strip())
    t = re.sub(r"([.?,])[!.]+$", r"\1", t)
    return t[:1].upper() + t[1:] if t else t


def _ticker(sheet, vid, lo, hi, est, stop):
    t0 = time.time()
    while not stop.wait(6):
        f = min(0.95, (time.time() - t0) / max(est, 1))
        try:
            _merge(sheet, vid, pct=int(lo + (hi - lo) * f))
        except Exception:
            pass


# ---------------------------------------------------------------- job vo_memo
def job_vo_memo(inp, sheet, cfg, W):
    vid = _ok_id(str(inp.get("id") or ""))
    # 5 Dis: `path` HANYA dalam cache/voair (AirDrop, airdrop._vo_tick); path lain dari app ditolak.
    stage_dir = os.path.realpath(os.path.join(os.path.dirname(os.path.abspath(__file__)), "cache", "voair")) + os.sep
    files = []
    for f in inp.get("files") or []:   # Codex 5 Dis: id (Drive) tak boleh bawa path; path hanya dalam cache/voair
        if f.get("id"):
            files.append({"id": f["id"], "name": f.get("name")})
        elif f.get("path") and os.path.realpath(str(f["path"])).startswith(stage_dir):
            files.append({"path": f["path"], "name": f.get("name")})
    fo = inp.get("folder") or {}
    if fo:   # 5 Dis (Mira: "VO dalam folder tapi kad tak tahu"): VO yang Mira letak terus dalam folder projek; fail asal KEKAL
        stg, nm, fl = str(fo.get("stage") or ""), str(fo.get("name") or ""), str(fo.get("file") or "")
        if not fl or any(x in ("", ".", "..") or "/" in x or "\\" in x for x in (nm, fl)):
            raise RuntimeError("Nama fail VO salah")
        main = W._edit_main(stg)[0]
        p = os.path.realpath(os.path.join(main, nm, fl))
        if not p.startswith(os.path.realpath(os.path.join(main, nm)) + os.sep) or not os.path.isfile(p):
            raise RuntimeError("Fail VO tak jumpa dalam folder: " + fl)
        files = [{"path": p, "name": fl, "keep": 1}]
    from_n = int(inp.get("fromN") or 0)
    if not files and not from_n:
        raise RuntimeError("Tiada Voice Memo")
    old = _get(sheet, vid)
    bank = old.get("bank") or []
    if old.get("prev") and old.get("status") != "siap":
        try:
            sheet.call("dtrash", id=str(old["prev"]).split("~")[0])
        except Exception:
            pass
    q = _GILIRAN.locked()
    _put(sheet, vid, {"status": "dengar", "pct": 1 if q else 2, "msg": "Menunggu giliran" if q else "Muat turun memo", "q": 1 if q else 0,
                      "fromN": from_n, "bank": bank, "memos": [{"name": f.get("name") or "memo"} for f in files]})
    threading.Thread(target=_memo_giliran, args=(vid, files, from_n, sheet, cfg, W), daemon=True).start()
    return {"started": True}


# 17 Dis 2026 (Mira: "Done baru Mac mini dengar"): banyak VO ditekan Done serentak = dengar satu demi satu (status dengar + q:1 = beratur).
_GILIRAN = threading.Lock()


def _memo_giliran(vid, files, from_n, sheet, cfg, W):
    with _GILIRAN:
        try:
            _merge(sheet, vid, q=0, pct=2, msg="Muat turun memo")
        except Exception:
            pass
        _memo_run(vid, files, from_n, sheet, cfg, W)


def _memo_run(vid, files, from_n, sheet, cfg, W):
    d = _cdir(vid)
    try:
        shutil.rmtree(d, ignore_errors=True)
        os.makedirs(os.path.join(d, "memo"))
        srcs, memos = [], []
        if from_n:
            vdoc = sheet.call("dget", path="vo/" + vid).get("doc") or {}
            v = next((x for x in vdoc.get("vos") or [] if x.get("n") == from_n), None)
            p = v and v.get("file")
            p = p if p and os.path.isabs(p) else os.path.join(vo.BASE, p or "")
            if not v or not os.path.isfile(p):
                raise RuntimeError("Fail VO %d tak jumpa dalam Mac mini" % from_n)
            dst = os.path.join(d, "memo", os.path.basename(p))
            shutil.copy(p, dst)
            srcs.append(dst)
        for k, f in enumerate(files):
            fn = re.sub(r'[\\/:*?"<>|]+', "_", os.path.basename(str(f.get("name") or "memo.m4a")))
            out = os.path.join(d, "memo", "%02d-%s" % (k + 1, fn))
            if f.get("path"):   # 5 Dis: memo AirDrop dah ada di Mac mini (cache/voair), tiada Drive
                if not os.path.isfile(f["path"]):
                    raise RuntimeError("Memo tak jumpa: " + fn)
                shutil.copy2(f["path"], out)   # Codex 5 Dis: fail asal ke Trash (boleh pulih), bukan hilang bila folder kerja dikosongkan
                b, e = os.path.splitext(fn)
                if f.get("keep"):   # VO dalam folder projek: fail Mira kekal di situ
                    srcs.append(out)
                    continue
                try:
                    shutil.move(f["path"], os.path.join(os.path.expanduser("~/.Trash"), "%s_vo%d%s" % (b, int(time.time() * 1000) % 10000000, e)))
                except OSError:
                    pass
                srcs.append(out)
                continue
            start, total = 0, None
            with open(out, "wb") as fh:
                while total is None or start < total:
                    r = sheet.call("dchunk", id=str(f["id"]).split("~")[0], start=start, len=15000000)
                    total = r["total"]
                    b = base64.b64decode(r.get("b64") or "")
                    if not b:
                        break
                    fh.write(b)
                    start += len(b)
            if start < (total or 1):
                raise RuntimeError("Muat turun memo tak lengkap: " + fn)
            try:
                sheet.call("dtrash", id=str(f["id"]).split("~")[0])
            except Exception:
                pass
            srcs.append(out)
            _merge(sheet, vid, pct=2 + int(13 * (k + 1) / len(files)), msg="Muat turun memo %d/%d" % (k + 1, len(files)))
        # sambung semua jadi satu WAV 48k mono (masa ayat dikira dari sini)
        parts = []
        for k, s in enumerate(srcs):
            w = os.path.join(d, "p%02d.wav" % k)
            _ff(["-i", s, "-ac", "1", "-ar", "48000", w], "Tukar memo")
            dd = _dur(w)
            memos.append({"name": os.path.basename(s)[3:] if not from_n or k else os.path.basename(s), "dur": round(dd, 1)})
            parts.append(w)
        src = os.path.join(d, "src.wav")
        if len(parts) == 1:
            os.replace(parts[0], src)
        else:
            lst = os.path.join(d, "list.txt")
            with open(lst, "w") as fh:
                fh.write("".join("file '%s'\n" % p for p in parts))
            _ff(["-f", "concat", "-safe", "0", "-i", lst, "-c", "copy", src], "Sambung memo")
            for p in parts:
                os.remove(p)
        total = _dur(src)
        if total > MAX_MEMO:
            raise RuntimeError("Memo terlalu panjang (%d minit). Maksimum %d minit sekali upload." % (total // 60, MAX_MEMO // 60))
        _merge(sheet, vid, pct=18, msg="Mac mini sedang dengar", memos=memos, dur=round(total, 1))
        # transkrip (kamus jadi petunjuk ejaan whisper)
        pairs = kamus(sheet)
        prompt = ", ".join(dict.fromkeys(b for _, b in pairs))[:220]
        stop = threading.Event()
        threading.Thread(target=_ticker, args=(sheet, vid, 18, 82, max(20, total / 12), stop), daemon=True).start()
        try:
            with tempfile.TemporaryDirectory(prefix="miracikcit-vos-") as tmp:
                segs = _transcribe(W.to_wav(src, tmp), cfg, W, prompt)
        finally:
            stop.set()
        if not segs:
            raise RuntimeError("Tiada suara dikesan dalam memo")
        segs = vo.snap_segments(src, segs)
        g = group(segs)
        S = [[round(x["s"], 2), round(x["e"], 2), tidy(apply_kamus(x["t"], pairs)),
              "emm" if FILL.match(x["t"].strip()) else ("" if x["keep"] else (x["why"] or "ulang"))] for x in g]
        S = [x for x in S if x[2]]
        # pratonton kecil untuk phone (dengar setiap ayat dalam skrin Pecahan)
        _merge(sheet, vid, pct=86, msg="Sedia audio pratonton")
        prev = os.path.join(d, "prev.mp3")
        _ff(["-i", src, "-ac", "1", "-ar", "24000", "-c:a", "libmp3lame", "-b:a", "48k", prev], "Pratonton")
        pid = sheet.call("dpath", base="studio", path=["EDITOR PWA", "_vo", vid], share=True)["id"]
        prev_id = W.drive_upload(sheet, prev, pid, "prev-%d.mp3" % int(time.time())) + "~a"
        os.remove(prev)
        kept = [i for i, s in enumerate(S) if not s[3]]
        clean = _len(S, kept)
        doc = _get(sheet, vid)
        doc.update({"S": S, "prev": prev_id, "pct": 90, "clean": round(clean, 1), "fx": {}, "hooks": [], "sug": [], "err": ""})
        if clean > MAX_S:
            doc.update({"status": "cadang", "msg": "Claude sedang cadang pecahan"})
            _put(sheet, vid, doc)
            _plan_run(vid, sheet, cfg, W)
        else:
            doc.update({"status": "semak", "pct": 100, "msg": "",
                        "V": [{"k": 1, "title": _title(S[kept[0]][2]) if kept else "Video 1", "ids": kept, "why": "VO pendek, satu video"}]})
            _put(sheet, vid, doc)
            W.push_send(sheet, "VO siap didengar", "Semak ayat dan tekan LULUS dalam tab VO")
    except Exception as e:
        log.exception("vo_memo gagal")
        try:
            _merge(sheet, vid, status="error", err=str(e)[:300], msg="")
        except Exception:
            pass


def _len(S, ids):
    ids = [i for i in ids if 0 <= i < len(S)]
    return sum(S[i][1] - S[i][0] for i in ids) + GAP * max(0, len(ids) - 1)


def _title(t):
    return re.split(r"(?<=[.?!])\s", (t or "").strip())[0][:70]


# ---------------------------------------------------------------- job vo_plan (Claude)
PLAN_RULES = """Kau editor video pendek (Reels / TikTok) untuk @miracikcit. Di bawah ialah transkrip voiceover Mira, dipecah ikut ayat.
Format setiap baris: id|saat|teks.

Tugas: pecahkan voiceover ni jadi beberapa video pendek.
Peraturan:
1. Setiap video = SATU topik yang faham sendiri: pembuka yang tarik perhatian, isi, penutup yang tak tergantung.
2. Panjang setiap video (jumlah saat ayat) MESTI antara 40 dan 120 saat. Panjang ikut topik, tak perlu sama.
3. Boleh ambil ayat dari mana-mana bahagian dan susun semula supaya cerita faham. Ayat yang sama boleh masuk lebih dari satu video,
   TAPI ayat pertama dan ayat terakhir setiap video mesti berbeza dari semua video lain.
4. Ayat pertama setiap video = hook paling kuat untuk topik tu.
5. WAJIB guna SEMUA ayat: setiap id mesti masuk sekurang-kurangnya satu video. Jangan buang apa-apa ayat (Mira tak nak VO dia hilang walau sedikit).
6. Ejaan: senaraikan perkataan yang jelas salah dengar (nama produk, jenama, istilah English). Jangan ubah gaya rojak Mira. Maksimum 25.
Balas JSON sahaja:
{"videos":[{"title":"tajuk pendek","ids":[3,4,17,18],"why":"topik video dalam satu ayat"}],"hooks":[id ayat yang kuat jadi hook],"fix":[{"id":12,"from":"salah","to":"betul"}]}"""


def job_vo_plan(inp, sheet, cfg, W):
    vid = _ok_id(str(inp.get("id") or ""))
    _merge(sheet, vid, status="cadang", pct=90, msg="Claude sedang cadang pecahan", err="")
    threading.Thread(target=_plan_run, args=(vid, sheet, cfg, W, str(inp.get("note") or "")), daemon=True).start()
    return {"started": True}


def _plan_check(S, vids):
    bad, firsts, lasts = [], {}, {}
    used = {i for v in vids for i in v["ids"]}
    miss = [i for i, s in enumerate(S) if not s[3] and i not in used]
    if miss:   # Mira 1 Dis 2026: semua ayat VO mesti dipakai
        bad.append("ayat ni tak masuk mana-mana video: %s (WAJIB guna semua ayat)" % ", ".join(map(str, miss)))
    for v in vids:
        n = _len(S, v["ids"])
        if not (MIN_S <= n <= MAX_S):
            bad.append("video '%s' %d saat (mesti 40-120)" % (v["title"], n))
        if v["ids"]:
            if v["ids"][0] in firsts:
                bad.append("video '%s' dan '%s' mula dengan ayat sama (%d)" % (firsts[v["ids"][0]], v["title"], v["ids"][0]))
            if v["ids"][-1] in lasts:
                bad.append("video '%s' dan '%s' tamat dengan ayat sama (%d)" % (lasts[v["ids"][-1]], v["title"], v["ids"][-1]))
            firsts[v["ids"][0]] = v["title"]
            lasts[v["ids"][-1]] = v["title"]
    return bad


def _auto(S):
    """Pecahan asas tanpa Claude (29 Nov 2026): ikut susunan asal, setiap video 40-120 s, panjang seimbang,
    potong di jeda panjang bila boleh (DP, tiada token)."""
    ids = [i for i, s in enumerate(S) if not s[3]]
    if not ids:
        return []
    tot = _len(S, ids)
    if tot <= MAX_S:
        best = [ids]
    else:
        best, bc = None, None
        lo, hi = int(-(-tot // MAX_S)), int(tot // MIN_S)
        for n in range(max(lo, int(tot // 100)), max(lo, min(hi, int(tot // 60) + 1)) + 1):   # sasaran 60-100 s, cepat walaupun memo 40 min
            tgt, N = tot / n, len(ids)
            INF = float("inf")
            dp = [[INF] * (N + 1) for _ in range(n + 1)]
            bk = [[0] * (N + 1) for _ in range(n + 1)]
            dp[0][0] = 0
            for g in range(1, n + 1):
                for e in range(1, N + 1):
                    for b in range(e - 1, -1, -1):
                        L = _len(S, ids[b:e])
                        if L > MAX_S:
                            break
                        if L < MIN_S or dp[g - 1][b] == INF:
                            continue
                        gap = S[ids[e]][0] - S[ids[e - 1]][1] if e < N else 2
                        c = dp[g - 1][b] + (L - tgt) ** 2 - 40 * min(gap, 2)
                        if c < dp[g][e]:
                            dp[g][e], bk[g][e] = c, b
            if dp[n][N] == INF:
                continue
            c = dp[n][N] / n + abs(tgt - 80) * 2      # suka video sekitar 80 s
            if bc is None or c < bc:
                parts, e = [], N
                for g in range(n, 0, -1):
                    b = bk[g][e]
                    parts.insert(0, ids[b:e])
                    e = b
                best, bc = parts, c
        if not best:   # ayat terlalu panjang untuk dibahagi kemas: bahagi sama rata
            n = int(-(-tot // MAX_S))
            k = -(-len(ids) // n)
            best = [ids[x:x + k] for x in range(0, len(ids), k)]
    return [{"k": k, "title": _title(S[g[0]][2]) or "Video %d" % k, "ids": g, "why": "Pecahan asas ikut jeda (tanpa Claude)"}
            for k, g in enumerate(best, 1)]


def _plan_run(vid, sheet, cfg, W, note=""):
    try:
        doc = _get(sheet, vid)
        S, fx = doc.get("S") or [], doc.get("fx") or {}
        vdoc = sheet.call("dget", path="vo/" + vid).get("doc") or {}
        txt = lambda i: fx.get(str(i)) or S[i][2]
        ids = [i for i, s in enumerate(S) if not s[3]]
        lines = "\n".join("%d|%.1f|%s" % (i, S[i][1] - S[i][0], txt(i)) for i in ids)
        ctx = "Projek: %s / %s" % (vdoc.get("folder") or "", vdoc.get("sub") or vid)
        if vdoc.get("points"):
            ctx += "\nPoint penting: " + "; ".join(vdoc["points"])
        if vdoc.get("banned"):
            ctx += "\nJANGAN guna ayat yang ada perkataan ni: " + ", ".join(vdoc["banned"])
        if note:
            ctx += "\nNota Mira: " + note
        prompt = PLAN_RULES + "\n\n" + ctx + "\n\nJumlah: %d ayat, %.0f saat.\n\n%s" % (len(ids), _len(S, ids), lines)
        use = {"in": 0, "out": 0}
        vids, js = [], {}
        for attempt in range(2):
            r = W.run_claude(prompt, cfg)
            use["in"] += r["usage"]["in"]
            use["out"] += r["usage"]["out"]
            js = r["json"] or {}
            vids = []
            for k, v in enumerate(js.get("videos") or [], 1):
                vi = [int(i) for i in (v.get("ids") or []) if str(i).lstrip("-").isdigit() and 0 <= int(i) < len(S)]
                if vi:
                    vids.append({"k": k, "title": str(v.get("title") or "Video %d" % k)[:70], "ids": vi, "why": str(v.get("why") or "")[:160]})
            use["n"] = attempt + 1
            bad = _plan_check(S, vids)
            if not bad or attempt:
                break
            prompt += "\n\nJawapan tadi ada masalah: " + "; ".join(bad) + ". Betulkan dan balas JSON penuh semula."
        used = {i for v in vids for i in v["ids"]}
        if not vids or any(i not in used for i in ids):   # 1 Dis 2026: masih ada ayat tertinggal, guna pecahan asas yang pakai semua ayat
            vids = _auto(S)
        sug = []
        for f in js.get("fix") or []:
            try:
                i = int(f.get("id"))
            except Exception:
                continue
            a, b = str(f.get("from") or "").strip(), str(f.get("to") or "").strip()
            if 0 <= i < len(S) and a and b and a != b and a.lower() in txt(i).lower():
                sug.append({"i": i, "from": a, "to": b})
        doc = _get(sheet, vid)
        doc.update({"status": "semak", "pct": 100, "msg": "", "V": vids, "sug": sug[:25], "usage": use,
                    "hooks": [int(h) for h in (js.get("hooks") or []) if str(h).isdigit() and int(h) < len(S)][:30]})
        _put(sheet, vid, doc)
        W.push_send(sheet, "Pecahan VO siap", "%d video dicadang. Semak dalam tab VO" % len(vids))
    except Exception as e:
        log.exception("vo_plan gagal")
        try:
            d = _get(sheet, vid)
            d.update({"status": "semak" if d.get("S") else "error", "msg": ""})
            if d.get("S") and not d.get("V"):
                d["V"] = _auto(d["S"])
                d["err"] = str(e)[:200] + " Sementara tu, pecahan asas ikut jeda dah dibuat. Boleh ubah sendiri, atau tekan Cuba lagi bila Claude dah okay."
            else:
                d["err"] = "Claude tak dapat cadang semula: " + str(e)[:200] + " Pecahan sedia ada tak diubah."
            _put(sheet, vid, d)
            W.push_send(sheet, "Pecahan VO: Claude tak dapat", str(e)[:120])
        except Exception:
            pass


# ---------------------------------------------------------------- job vo_cut (LULUS)
def job_vo_cut(inp, sheet, cfg, W):
    vid = _ok_id(str(inp.get("id") or ""))
    if not os.path.isfile(os.path.join(_cdir(vid), "src.wav")):
        raise RuntimeError("Audio asal tiada dalam Mac mini. Upload memo semula.")
    _merge(sheet, vid, status="potong", pct=0, msg="Sedang potong VO", err="")
    threading.Thread(target=_cut_run, args=(vid, sheet, cfg, W), daemon=True).start()
    return {"started": True}


def _piece(src, s, e, out):
    sr = "silenceremove=start_periods=1:start_threshold=-40dB:start_silence=0.03"
    _ff(["-i", src, "-af", "atrim=start=%.3f:end=%.3f,asetpts=PTS-STARTPTS,%s,areverse,%s,areverse,"
         "afade=t=in:d=0.012,areverse,afade=t=in:d=0.02,areverse" % (max(0, s - 0.08), e + 0.15, sr, sr),
         "-ac", "1", "-ar", "48000", out], "Potong ayat", 300)


def _cut_run(vid, sheet, cfg, W):
    d = _cdir(vid)
    src = os.path.join(d, "src.wav")
    try:
        doc = _get(sheet, vid)
        vdoc = sheet.call("dget", path="vo/" + vid).get("doc") or {}
        S, fx = doc.get("S") or [], doc.get("fx") or {}
        txt = lambda i: (fx.get(str(i)) or S[i][2]).strip()
        vids = [v for v in (doc.get("V") or []) if v.get("ids")]
        if not vids:
            raise RuntimeError("Tiada video dalam pecahan")
        for v in vids:
            n = _len(S, v["ids"])
            lo = 15 if vdoc.get("kind") == "faceless" else MIN_S   # HS4: sasaran 45-60 s, tapi VO pendek Mira tetap diterima
            if not (lo - 0.5 <= n <= MAX_S + 0.5):
                raise RuntimeError("'%s' %d saat. Setiap video mesti %d saat hingga 2 minit." % (v.get("title"), n, lo))
        # folder projek (VO kekal dalam folder projek)
        proj = vo._dest_folder(vdoc)
        moved = ""
        vdir = os.path.join(proj, "VO") if proj else os.path.expanduser("~/Downloads/VO-" + vid)
        os.makedirs(os.path.join(vdir, "raw"), exist_ok=True)
        from_n = int(doc.get("fromN") or 0)
        vos = [x for x in (vdoc.get("vos") or []) if x.get("n") != from_n]
        nxt = max([x.get("n", 0) for x in vos] or [0]) + 1
        pid = sheet.call("dpath", base="studio", path=["EDITOR PWA", "_vo", vid], share=True)["id"]
        made, rec = [], []
        with tempfile.TemporaryDirectory(prefix="miracikcit-vos-") as tmp:
            for k, v in enumerate(vids):
                parts = []
                for j, i in enumerate(v["ids"]):
                    p = os.path.join(tmp, "v%d-%03d.wav" % (k, j))
                    _piece(src, float(S[i][0]), float(S[i][1]), p)
                    parts.append(p)
                    _merge(sheet, vid, pct=int(100 * (k + (j + 1) / len(v["ids"]) * 0.8) / len(vids)),
                           msg="Potong video %d/%d" % (k + 1, len(vids))) if j % 8 == 7 else None
                sil = os.path.join(tmp, "gap.wav")
                if not os.path.exists(sil):
                    _ff(["-f", "lavfi", "-i", "anullsrc=r=48000:cl=mono", "-t", str(GAP), sil], "Senyap")
                lst = os.path.join(tmp, "l%d.txt" % k)
                with open(lst, "w") as fh:
                    fh.write("".join(("file '%s'\n" % sil if j else "") + "file '%s'\n" % p for j, p in enumerate(parts)))
                joined = os.path.join(tmp, "j%d.wav" % k)
                _ff(["-f", "concat", "-safe", "0", "-i", lst, "-c", "copy", joined], "Sambung ayat")
                n = nxt + k
                title = (v.get("title") or _title(txt(v["ids"][0])))[:70]
                for old in [x for x in os.listdir(vdir) if re.match(r"VO-%02d-" % n, x)]:
                    W.trash_local(os.path.join(vdir, old))
                outp = os.path.join(vdir, "VO-%02d-%s.wav" % (n, vo._slug(title)))
                _ff(["-i", joined, "-af", "highpass=f=80,afftdn=nf=-25,loudnorm=I=-16:TP=-1.5:LRA=11", "-ar", "48000", "-ac", "1", outp], "Bersihkan VO")
                mp3 = os.path.join(tmp, "VO-%02d.mp3" % n)
                _ff(["-i", outp, "-ac", "1", "-c:a", "libmp3lame", "-b:a", "96k", mp3], "Pratonton VO")
                asset = W.drive_upload(sheet, mp3, pid, "VO-%02d.mp3" % n) + "~a"
                dur = round(_dur(outp), 1)
                rel = os.path.relpath(outp, vo.BASE) if outp.startswith(vo.BASE) else outp
                body = [txt(i) for i in v["ids"]]
                made.append({"n": n, "asset": asset, "status": "siap", "file": rel, "dur": dur, "title": title,
                             "from": "memo", "text": " ".join(body), "at": int(time.time() * 1000)})
                rec.append({"n": n, "file": os.path.basename(outp), "title": title, "dur": dur, "why": v.get("why") or "",
                            "ayat": [{"t": txt(i), "s": S[i][0], "e": S[i][1]} for i in v["ids"]]})
        # memo asal ke VO/raw (rakaman yang dah ada dalam projek tak disalin semula)
        stamp = time.strftime("%Y%m%d-%H%M")
        for f in sorted(os.listdir(os.path.join(d, "memo"))):
            if from_n and f.startswith("VO-"):
                continue
            shutil.copy(os.path.join(d, "memo", f), os.path.join(vdir, "raw", "MEMO-%s-%s" % (stamp, f)))
        # PECAHAN.json: teks yang dah dibetulkan (untuk caption masa edit)
        pj = os.path.join(vdir, "PECAHAN.json")
        try:
            allp = json.load(open(pj))
        except Exception:
            allp = {"nota": "Setiap VO-NN dari Voice Memo yang dipecah (Tab VO Studio). Teks ayat dah dibetulkan Mira: guna untuk caption.", "video": []}
        allp["video"] = [x for x in allp.get("video", []) if x.get("n") not in {r["n"] for r in rec}] + rec
        with open(pj, "w") as fh:
            json.dump(allp, fh, ensure_ascii=False, indent=1)
        # VO asal yang dipecah (fromN) ke Trash
        if from_n:
            ov = next((x for x in (vdoc.get("vos") or []) if x.get("n") == from_n), None)
            op = ov and ov.get("file")
            op = op if op and os.path.isabs(op) else os.path.join(vo.BASE, op or "")
            if moved and op and not os.path.isfile(op):
                op = os.path.join(vdir, os.path.basename(op))
            if op and os.path.isfile(op):
                W.trash_local(op)
        # kamus belajar dari pembetulan Mira
        learned = []
        for i, t in fx.items():
            try:
                learned += learn_pairs(S[int(i)][2], t)
            except Exception:
                pass
        nk = save_kamus(sheet, learned)
        # bank ayat: ayat bersih yang tak masuk mana-mana video
        used = {i for v in vids for i in v["ids"]}
        bank = (doc.get("bank") or []) + [{"t": txt(i), "at": stamp} for i, s in enumerate(S) if not s[3] and i not in used]
        vdoc = sheet.call("dget", path="vo/" + vid).get("doc") or vdoc
        keepv = [x for x in (vdoc.get("vos") or []) if x.get("n") != from_n and x.get("n") not in {m["n"] for m in made}]
        f2 = {"vos": sorted(keepv + made, key=lambda x: x["n"]), "status": "siap", "done": int(time.time() * 1000)}
        if moved:
            f2["folder"] = moved
        vo._merge(sheet, vid, f2)
        try:   # 29 Nov: shot list B-roll ikut ayat VO (thread sendiri). 7 Dis: HS4 tangan = terus masuk storyboard, macam vo.job_vo_final
            if vdoc.get("kind") == "faceless" and vdoc.get("folder") and vdoc.get("sub"):
                import threading, sbhs
                threading.Thread(target=sbhs.vo_attach, args=(sheet, W, cfg, "%s/%s" % (vdoc["folder"], vdoc["sub"])), daemon=True).start()
            else:
                import voshots
                voshots.start(sheet, W, vid, " ".join(str(x.get("text") or "") for x in f2["vos"]), cfg)
        except Exception:
            log.exception("Shot list B-roll VO tak dapat dimulakan")
        try:
            sheet.call("dtrash", id=str(doc.get("prev") or "").split("~")[0])
        except Exception:
            pass
        shutil.rmtree(d, ignore_errors=True)
        _put(sheet, vid, {"status": "siap", "pct": 100, "msg": "", "bank": bank[-400:], "made": [m["n"] for m in made],
                          "learned": nk, "done": int(time.time() * 1000), "memos": doc.get("memos") or [], "usage": doc.get("usage")})
        W._scan_last["t"] = 0
        W.push_send(sheet, "VO siap dipotong", "%d video VO masuk %s" % (len(made), os.path.basename(os.path.dirname(vdir)) if proj else "Downloads"))
    except Exception as e:
        log.exception("vo_cut gagal")
        try:
            _merge(sheet, vid, status="semak", err=str(e)[:300], msg="")
        except Exception:
            pass


# ---------------------------------------------------------------- job vo_sdel
def job_vo_sdel(inp, sheet, cfg, W):
    vid = _ok_id(str(inp.get("id") or ""))
    doc = _get(sheet, vid)
    if doc.get("prev"):
        try:
            sheet.call("dtrash", id=str(doc["prev"]).split("~")[0])
        except Exception:
            pass
    shutil.rmtree(_cdir(vid), ignore_errors=True)
    _put(sheet, vid, {"status": "siap" if doc.get("bank") else "batal", "bank": doc.get("bank") or [], "pct": 0})
    return {"ok": True}
