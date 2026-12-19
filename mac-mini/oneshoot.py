#!/usr/bin/env python3
"""One Shoot dalam Studio (8 Dis 2026, Mira lulus lakaran v3 https://claude.ai/artifact/YPacNn5SFiEsmTiaFZHJvy).

Satu footage jadi banyak video. Koleksi `oneshoot`, id = ed-f-<folder> (sama macam sbIdOf dalam app).
st: scan (Claude tengok footage sekali) -> ask (Mira jawab dalam Studio) -> run (video dibuat) | style (Copy New Style).
Baris status dalam Studio dikira dari data sedia ada: tracker editor (parts id = vlog / vo), kad pov (os, osk), set stories (os).

Job Studio:  os_start {id}                 = sesi Claude tengok footage sekali, hantar soalan (Opus medium)
             os_go    {id, ks, model, add} = sesi Claude buat bahagian ks (model m = Opus medium, h = Opus high)
             os_style {id}                 = Copy New Style: muat turun rujukan, buka chat Claude dengan footage projek
Dalam sesi:  python3 oneshoot.py pct <id> <0-99> "<langkah>"
             python3 oneshoot.py ask <id> '<json {"povs":[...],"must":[...],"warn":""}>'
             python3 oneshoot.py part <id> <k> "<status pendek>"
             python3 oneshoot.py story <id> '<json {"photos":[{"f","t","line"}],"clips":[{"f","t","len"}]}>'
18 Dis 2026 (Mira lulus lakaran CpJhL7pDUp3Q5tqo9LAc9n): Stories dibuat SEKALI masa Start. Sesi START pilih momen (fail + saat) dan satu ayat
setiap gambar (suara Mira), simpan dalam doc `stp`; `ask` / `story` lancar `storyrun` (Mac mini, 0 token) yang buat set guna stories.py auto.
Tiada pilihan Claude (sesi terlupa) = Mac mini pilih sendiri, gambar tanpa ayat. Mira ubah ayat / gambar dalam Photo Editor.
19 Dis 2026 (Mira setuju cadangan henti, pelan aliran v5 https://claude.ai/artifact/7v72gNxXzoeuVX2bdixzmV): langkah Answer Claude DIBUANG.
Sesi START yang dibuka job_os_start (doc auto=1) panggil `ask`, `ask` terus tulis parts + ans (ayat POV Claude, semua momen, note Mira)
dan cetak LANGKAH 2: sesi yang sama terus buat video (tiada sesi kedua, nota footage dah dalam sesi). Doc tanpa auto (sesi lama) = cara lama.
st `wait` = kad pakej dihantar sebelum Filter siap: ftapis._run panggil kick_wait bila Filter siap, kemudian job_os_start.
"""
import base64, json, os, re, subprocess, sys, threading, time

HOME = os.path.dirname(os.path.abspath(__file__))
now = lambda: int(time.time() * 1000)
MT = "python3 ~/MiracikcitTranscribe/"

ASAS = ("ONE SHOOT (rekod Studio: oneshoot/{id}) untuk {no}/{name}: satu footage jadi banyak video. "
        "Baca dulu: jadual ~/.claude/skills/edit-reel/PERATURAN-EDIT.md (ALL FOOTAGE, dan VO kalau ada VO) dan CLAUDE.md folder ni, bahagian 'VLOG ORIGINAL AUDIO + Satu Shoot'. "
        "Pilihan Mira: `" + MT + "studio.py get oneshoot/{id}` (pick: vlog, sty = gaya vlog, pov = bilangan POV, vo + vom now / later, long, short, clip / photo = bilangan Stories, col = warna asal / cerah / hidup; "
        "note = arahan Mira untuk projek ni, UTAMAKAN). "
        "Lapor langkah supaya Mira nampak dalam Studio: " + MT + "oneshoot.py pct {id} <0-99> \"<langkah>\". ")
START = (ASAS + "LANGKAH 1, TENGOK FOOTAGE SEKALI SAHAJA. JANGAN buat video, storyboard atau draf lagi. "
         "Ikut ALL FOOTAGE.md 'Nota footage' (kapsyen.py tempat dulu; belum ada nota = kapsyen.py raw sekali) dan transkrip sekali. Raw dah dipindah ke PERTAMA = baca dari sana, jangan salin balik kalau tak perlu. "
         "Kemudian hantar SEMUA soalan untuk Mira dalam satu panggilan: " + MT + "oneshoot.py ask {id} '<json>' dengan "
         "{{\"povs\":[pick.pov ayat POV berlainan (kurang dari tu HANYA kalau footage tak cukup, dan terangkan dalam warn), setiap satu idea lain dan guna klip lain, ikut 'Ayat POV' dalam 05. CREATIVE/CLAUDE.md], "
         "\"must\":[3 hingga 6 momen berimpak yang patut masuk vlog, frasa pendek macam 'Api menyala'; kosong kalau pick.vlog tiada], "
         "\"warn\":\"<kosong; atau SATU ayat pendek kalau footage tak cukup untuk bilangan POV / Stories yang diminta, sebut berapa yang cukup>\"}}. "
         "{stories}"
         "{after}")
# 19 Dis 2026 (Mira setuju): tiada skrin Answer Claude. Sesi auto teruskan sendiri ikut arahan yang `ask` cetak.
AFTER_OLD = "Lepas tu BERHENTI: beritahu Mira jawab dalam Studio > Edit > kad projek > Answer Claude. Jangan tanya soalan lain dalam chat."
AFTER_AUTO = ("Mira TAK jawab soalan lagi (dia setuju 19 Dis): ayat POV dan momen kau sendiri yang dipakai, jadi tulis yang terbaik dan ikut note Mira. "
              "Lepas `ask`, BACA output arahan tu dan TERUSKAN dalam sesi ni juga (LANGKAH 2, buat video). Jangan tanya Mira apa-apa dalam chat.")
# 18 Dis 2026 (Mira): Stories dipilih dalam langkah tengok footage yang sama (tiada sesi Claude baru). Ditambah ke START hanya bila pick.clip / pick.photo ada.
STORY_PICK = ("STORIES (SEBELUM ask): Mira minta {clip} klip dan {photo} gambar Story. Dari footage yang kau baru tengok, pilih momen paling menarik dan BERLAINAN "
              "(permulaan, momen berimpak, hasil; aksi jelas, anak main, shot paling cantik). Setiap momen: frame TAJAM, Mira bertudung + lengan panjang, muka tak terpotong, "
              "tiada plat kereta / maklumat sensitif, tiada tulisan atas skrin. Gambar: f = fail raw penuh, t = saat, line = SATU ayat pendek suara Mira (rojak santai, "
              "ikut ~/.claude/skills/caption-mira/voice.md + kata ganti dalam platform.md (BM = 'Mira', bukan aku / saya), max 9 patah perkataan, setiap gambar ayat lain, buat orang nak tahu / rasa sama; tiada hashtag, emoji, harga, "
              "'beg kuning', 'link', ajakan beli). Klip: f, t = saat mula, len = 10 hingga 15 saat, mula dan habis pada sempadan aksi / ayat, TANPA ayat. "
              "Simpan: " + MT + "oneshoot.py story {id} '{{\"photos\":[{{\"f\":\"<raw>\",\"t\":12.4,\"line\":\"...\"}}],\"clips\":[{{\"f\":\"<raw>\",\"t\":30,\"len\":12}}]}}' "
              "(Mac mini terus buat set, 0 token; JANGAN guna stories.py sendiri). ")
GO_BODY = ("LANGKAH 2, BUAT VIDEO. Doc tu juga ada ans (povs = ayat POV yang dipakai, jangan ubah; must = momen WAJIB dalam vlog; note = arahan Mira, utamakan) dan parts. "
      "Buat bahagian ni SAHAJA: {ks}. Guna nota footage yang dah ada (padan.py senarai \"<projek>\"); JANGAN tengok semua footage semula, semak frame klip yang dipilih sahaja. "
      "Opening dan ending setiap video mesti berbeza. Terus draf / final ikut jenis, TIADA storyboard (Mira dah pilih dalam Studio). "
      "Tracker: {trk} Daftar setiap video vlog / vo sebagai parts dengan id TEPAT 'vlog' / 'vo' (medan id, name, file, url, status); "
      "GABUNG dengan parts sedia ada, JANGAN buang parts lain atau medan folder (raw projek bergantung padanya). "
      "Status satu bahagian: " + MT + "oneshoot.py part {id} <k> \"<status pendek>\". "
      # 11 Dis 2026 (Mira): pembuka Trial B dipilih di sini, footage dah ditengok (Low), Mac render sendiri lepas Mira approve hook
      "TRIAL B (setiap bahagian vlog / vo / pov yang kau siapkan): pilih 2 pembuka trial LAIN dari pembuka video tu. Setiap satu: h = hook atas skrin max 7 perkataan "
      "(dari apa Mira sebut / buat, bukan reka), say = ayat Mira dalam video tu yang paling kuat untuk dijadikan suara pembuka (kosong kalau tiada), "
      "shots = 2-3 shot raw 9:16 yang TAJAM dan bersih [fail raw penuh, saat mula, panjang 1-1.6 s]: tiada tulisan, muka Mira tak tertutup, tiada plat kereta / maklumat sensitif, "
      "Mira bertudung. Simpan: " + MT + "trial.py buka {id} <k> '[{{\"h\":\"...\",\"say\":\"...\",\"shots\":[[\"<raw>\",12.4,1.3]]}}]'. "
      "Cara setiap jenis: {how}")
GO = ASAS + GO_BODY
HOW = {
    "vlog": "VLOG: gaya ikut pick.sty ('voa' = Vlog Original Audio dalam CLAUDE.md folder; 'new:<nama>' = gaya baru, ikut nota gaya dalam <projek>/build/gaya-baru/GAYA.md), warna pick.col, momen ans.must wajib masuk. Draf ke Editor PWA (make_page.py), tunggu Mira lulus di Editor.",
    "pov": ("POV: ikut 'Mod Klip POV mingguan' dalam 05. CREATIVE/CLAUDE.md, terus final, tiada Editor, final dalam 05. CREATIVE/<projek POV>/final/. Setiap bahagian pov<N>: ayat = parts[k].line. "
            "Daftar kad dulu: " + MT + "pov.py idea '{{\"f\":\"<nama footage>\",\"t\":\"<ayat>\",\"src\":\"<path footage>\"}}' (cetak pid), kemudian "
            + MT + "studio.py merge pov/<pid> '{{\"st\":\"buat\",\"os\":\"{id}\",\"osk\":\"<k>\"}}'. Siap: " + MT + "pov.py semak <pid> \"<mp4>\" \"<fail caption>\". "
            "Bahagian pov TANPA line (ditambah kemudian): cadang SATU ayat baru yang lain dari semua POV projek ni, daftar dengan pov.py idea, merge '{{\"os\":\"{id}\",\"osk\":\"<k>\"}}' sahaja (st kekal idea) dan JANGAN buat video; Mira lulus dalam tab POV."),
    "vo": "VO: Mira cakap bebas, TIADA skrip atau point. VO ada dalam folder projek (atau Studio > VO). Pecahkan video ikut VO Mira, ikut peraturan/VO.md (VO tak dipotong, senyap sahaja dibuang; padan B-roll ikut ayat). Draf ke Editor PWA.",
    "short": "YOUTUBE SHORTS: versi tulisan English dari video VO yang dah final, ikut ~/.claude/assets/cut-tools/youtube/README.md dan RENDER.md. Siap = " + MT + "studio.py merge oneshoot/{id} dengan parts PENUH, bahagian short ph 'done'.",
    "story": ("STORIES: parts[story].clip klip dan .photo gambar, dari footage projek. Perlukan satu video final projek ni dalam 00. SIAP POST. "
              "Klip: " + MT + "stories.py start \"<final>\" creative klip (cetak sid), stories.py clip <sid> \"<mp4 footage>\" <mula s> <panjang s> (>= 10 s, tanpa tulisan), kemudian stories.py semak <sid>. "
              "Gambar TANPA ayat (permulaan, momen menarik, hasil; guna gambar sebenar dalam folder dulu kalau ada, kalau tiada frame paling tajam): stories.py start \"<final>\" creative gambar, "
              "stories.py photo <sid> \"<mp4>\" <saat> - (tanda sempang = tiada ayat), stories.py semak <sid>. Setiap set: " + MT + "studio.py merge stories/<sid> '{{\"os\":\"{id}\"}}'."),
}
STYLE = ("COPY NEW STYLE dari Studio (rekod: oneshoot/{id}) untuk {no}/{name}. Mira nak gaya edit BARU bernama \"{sname}\", macam belajar style edit video baru. "
         "Rujukan dari Mira ada dalam {ref} ({n} fail: klip contoh atau screenshot gaya). Baca jadual ~/.claude/skills/edit-reel/PERATURAN-EDIT.md dan CLAUDE.md folder ni dulu. "
         "1) Tengok rujukan (video: grid frame + transkrip; gambar: baca terus). Tulis nota gaya ke {ref}/GAYA.md: susunan, panjang shot, tulisan, warna, bunyi, opening, ending. Tiru gaya dan susunan sahaja, JANGAN salin ayat, muzik atau footage rujukan. "
         "2) Tanya Mira dalam chat ni apa-apa yang tak jelas tentang gaya tu, kemudian buat video PERTAMA gaya ni dengan footage projek {name} (nota footage: ALL FOOTAGE.md; draf ke Editor PWA). "
         "Tracker: {trk} Daftar video ni sebagai parts id 'vlog'; GABUNG dengan parts sedia ada, jangan buang parts lain atau medan folder. "
         "3) Gaya ni disimpan sebagai gaya tetap HANYA selepas Mira lulus video pertama: masa tu tambah bahagian gaya \"{sname}\" dalam CLAUDE.md folder ni. "
         "Lapor: " + MT + "oneshoot.py pct {id} <0-99> \"<langkah>\".")


def _get(sheet, oid):
    if not re.match(r"^ed-f-[a-z0-9]{1,40}$", str(oid or "")):
        raise RuntimeError("id One Shoot tak sah")
    d = sheet.call("dget", path="oneshoot/" + oid).get("doc")
    if not d:
        raise RuntimeError("Rekod One Shoot tak dijumpai. Tekan One Shoot semula")
    return d


def _merge(sheet, oid, f):
    d = _get(sheet, oid)
    d.update(f)
    d["updated"] = now()
    sheet.call("dset", path="oneshoot/" + oid, data=d)
    return d


def _watch_put(sheet, oid, f):
    try:
        _merge(sheet, oid, f)
    except Exception:
        pass


def _proj(W, d):
    main, no = W._edit_main(d.get("stage"))
    name = W._safe_name(d.get("name"))
    if not os.path.isdir(os.path.join(main, name)):
        raise RuntimeError("Folder projek tak dijumpai: " + name)
    return main, no, name


def _trk(d, oid):
    ed = str(d.get("ed") or "")
    if re.match(r"^ed-[A-Za-z0-9-]{3,60}$", ed):
        return "editor/" + ed + " (tracker sedia ada projek ni, guna yang ni)."
    return "editor/" + oid + " (medan folder = \"" + str(d.get("key") or "") + "\")."


def _open(W, sheet, cfg, oid, main, title, prompt, slug, effort="medium"):
    logf = W.open_claude_session(main, title, prompt, slug, cfg, effort=effort)
    threading.Thread(target=W._watch_session, args=(sheet, oid, logf), kwargs={"put": lambda f: _watch_put(sheet, oid, f)}, daemon=True).start()


def job_os_start(inp, sheet, cfg, W):
    oid = str(inp.get("id") or "")
    d = _get(sheet, oid)
    if d.get("st") == "scan" and d.get("goAt") and now() - d["goAt"] < 10 * 60000:
        return {"dup": 1}
    main, no, name = _proj(W, d)
    pk = d.get("pick") or {}
    sp = STORY_PICK.format(id=oid, clip=int(pk.get("clip") or 0), photo=int(pk.get("photo") or 0)) if (pk.get("clip") or pk.get("photo")) and not _story_sets(sheet, oid) else ""
    _open(W, sheet, cfg, oid, main, "One Shoot · " + name, START.format(id=oid, no=no, name=name, stories=sp, after=AFTER_AUTO), "os-" + oid)
    _merge(sheet, oid, {"st": "scan", "pct": 2, "status": "Sesi dibuka", "goAt": now(), "sessionAt": now(), "chat": "", "stp": None, "stErr": "", "stRun": 0, "auto": 1})
    return {"oneshoot": oid}


def job_os_go(inp, sheet, cfg, W):
    oid = str(inp.get("id") or "")
    d = _get(sheet, oid)
    ks = [str(k) for k in (inp.get("ks") or []) if re.match(r"^(vlog|vo|short|story|pov\d{1,2})$", str(k))]
    have = {p.get("k") for p in (d.get("parts") or [])}
    ks = [k for k in ks if k in have]
    if not ks:
        raise RuntimeError("Tiada video untuk dibuat")
    key = ",".join(ks)
    if d.get("lastGo") == key and now() - (d.get("lastGoAt") or 0) < 10 * 60000:
        return {"dup": 1}
    bad = []
    if "story" in ks and (_story_sets(sheet, oid) or d.get("stp") or d.get("stRun")):   # 18 Dis: Stories dah dibuat masa Start
        ks = [k for k in ks if k != "story"]
        if not ks:
            return {"oneshoot": oid, "ks": []}
    if "story" in ks:   # 12 Dis 2026 (Mira): Stories = Mac mini pilih sendiri dari footage (0 token), bukan sesi Claude dan tak tunggu video final
        pk = d.get("pick") or {}

        import stories
        for sort, n in (("klip", pk.get("clip")), ("gambar", pk.get("photo"))):
            if n:
                try:
                    stories.job_story_auto({"key": d.get("key"), "kind": "creative", "sort": sort, "os": oid}, sheet, cfg, W)
                except Exception as e:
                    bad.append(sort + ": " + str(e)[:120])
                    W.log.warning("One Shoot Stories (%s) tak jadi: %s", sort, str(e)[:160])
        ks = [k for k in ks if k != "story"]
        if not ks:
            if bad:                                    # Studio tunjuk sebab dan butang Make Stories keluar semula
                raise RuntimeError("Stories tak jadi. " + "; ".join(bad))
            _merge(sheet, oid, {"st": "run", "status": "Stories siap, tunggu Mira semak", "lastGo": key, "lastGoAt": now()})
            return {"oneshoot": oid, "ks": ["story"]}
    main, no, name = _proj(W, d)
    kinds = []
    for k in ks:
        t = "pov" if k.startswith("pov") else k
        if t not in kinds:
            kinds.append(t)
    how = " ".join(HOW[t].format(id=oid) for t in kinds)
    prompt = GO.format(id=oid, no=no, name=name, ks=", ".join(ks), trk=_trk(d, oid), how=how)
    hi = str(inp.get("model") or d.get("model") or "m") == "h"
    _open(W, sheet, cfg, oid, main, "One Shoot · " + name, prompt, "os-" + oid + "-" + re.sub(r"[^a-z0-9]", "", ks[0]), effort="high" if hi else "medium")
    _merge(sheet, oid, {"st": "run", "status": "Sesi dibuka", "lastGo": key, "lastGoAt": now(), "sessionAt": now(), "chat": ""})
    # 13 Dis: sesi lain dah dibuka tapi Stories gagal = beritahu Studio, supaya butang Make Stories keluar semula
    return dict({"oneshoot": oid, "ks": ks}, **({"bad": "; ".join(bad)} if bad else {}))


def _mk(p, cur):
    """Sama dengan osMk dalam oneshoot.js: senarai bahagian dari pilihan Mira (cur = bahagian sedia ada)."""
    has = {x.get("k") for x in cur}
    n0 = sum(1 for x in cur if x.get("t") == "pov")
    P = []
    if p.get("vlog") and "vlog" not in has:
        P.append({"k": "vlog", "t": "vlog", "name": "Vlog"})
    for i in range(1, int(p.get("pov") or 0) + 1):
        P.append({"k": "pov%d" % (n0 + i), "t": "pov", "name": "POV %d" % (n0 + i)})
    if p.get("vo") and "vo" not in has:
        P.append({"k": "vo", "t": "vo", "name": "VO", "later": 1 if p.get("vom") == "later" else 0})
    if p.get("long") and "long" not in has:
        P.append({"k": "long", "t": "long", "name": "YouTube Long"})
    if p.get("short") and "short" not in has:
        P.append({"k": "short", "t": "short", "name": "YouTube Shorts"})
    if (int(p.get("clip") or 0) + int(p.get("photo") or 0)) and "story" not in has:
        P.append({"k": "story", "t": "story", "name": "Stories", "clip": int(p.get("clip") or 0), "photo": int(p.get("photo") or 0)})
    return P


def _now_part(p):
    return p["t"] in ("vlog", "pov") or (p["t"] == "vo" and not p.get("later"))


def auto_go(sheet, W, oid):
    """19 Dis 2026: ganti skrin Answer Claude + Send All. Pulang teks LANGKAH 2 untuk sesi yang sama (kosong = tiada video sekarang)."""
    d = _get(sheet, oid)
    q = d.get("q") or {}
    pk = dict(d.get("pick") or {})
    povs = [str(x).strip() for x in (q.get("povs") or []) if str(x).strip()]
    pk["pov"] = len(povs)                       # footage tak cukup = kurang POV (warn dah ditulis)
    keep = [p for p in (d.get("parts") or []) if p.get("sty")]
    add = _mk(pk, keep)
    for p in add:
        if _now_part(p):
            p["ph"] = "q"
        if p["t"] == "pov":
            p["line"] = povs[int(p["k"][3:]) - 1]
    note = str(d.get("note") or "").strip()[:800]
    ks = [p["k"] for p in add if p.get("ph") == "q"]
    _merge(sheet, oid, {"pick": pk, "ans": {"povs": povs, "must": list(q.get("must") or []), "note": note, "auto": 1},
                        "model": d.get("model") or "m", "parts": keep + add, "st": "run", "status": "Claude is making the videos" if ks else "",
                        "lastGo": ",".join(ks), "lastGoAt": now()})
    if not ks:
        return ""
    main, no, name = _proj(W, d)
    kinds = []
    for k in ks:
        t = "pov" if k.startswith("pov") else k
        if t not in kinds:
            kinds.append(t)
    return ("TERUSKAN DALAM SESI NI (Mira tak jawab soalan, 19 Dis). " + GO_BODY.format(
        id=oid, no=no, name=name, ks=", ".join(ks), trk=_trk(d, oid), how=" ".join(HOW[t].format(id=oid) for t in kinds)))


def kick_wait(sheet, W, key):
    """Filter siap (ftapis._run): kad pakej yang menunggu Filter (st wait) terus mula One Shoot."""
    oid = "ed-f-" + re.sub(r"[^a-z0-9]+", "", str(key).lower())[:40]
    d = sheet.call("dget", path="oneshoot/" + oid).get("doc") or {}
    if d.get("st") != "wait" or d.get("closed"):
        return False
    job_os_start({"id": oid}, sheet, W.load_cfg(), W)
    W.log.info("One Shoot %s: Filter siap, sesi dibuka sendiri", oid)
    return True


def _story_sets(sheet, oid):
    """Set Stories One Shoot ni (semua status, termasuk buang: Mira Discard = tiada ganti)."""
    return [x["d"] for x in sheet.call("pull", since=0).get("docs", []) if x["p"].startswith("stories/") and (x.get("d") or {}).get("os") == oid]


def _story_kick(oid):
    """Lancar storyrun di belakang (sesi Claude tak tunggu ffmpeg / Drive)."""
    log = os.path.join(HOME, "stories-work", "os-" + oid + ".log")
    os.makedirs(os.path.dirname(log), exist_ok=True)
    with open(log, "a") as fh:
        subprocess.Popen([sys.executable, os.path.abspath(__file__), "storyrun", oid], stdout=fh, stderr=subprocess.STDOUT, start_new_session=True, cwd=HOME)


def _clean_line(t):
    t = re.sub(r"\s+", " ", str(t or "")).strip().strip('"\u201c\u201d\'')
    if not t or len(t.split()) > 12 or re.search(r"beg kuning|RM\s?\d|beli sekarang|link|#", t, re.I):
        return ""
    return t[:90]


def story_run(sheet, cfg, W, oid):
    d = _get(sheet, oid)
    pk = d.get("pick") or {}
    if d.get("stRun") and now() - d["stRun"] < 15 * 60000 or _story_sets(sheet, oid):
        return
    _merge(sheet, oid, {"stRun": now(), "stErr": ""})
    import stories
    bad = []
    for sort, n in (("gambar", pk.get("photo")), ("klip", pk.get("clip"))):
        if n:
            try:
                stories.job_story_auto({"key": d.get("key"), "kind": "creative", "sort": sort, "os": oid}, sheet, cfg, W)
            except Exception as e:
                bad.append(("Photos" if sort == "gambar" else "Clips") + ": " + str(e)[:120])
    _merge(sheet, oid, {"stRun": 0, "stErr": "; ".join(bad)[:240]})


def _fetch(W, sheet, f, dst):
    """Rujukan dari Drive (diupload dari Studio). Gambar: file_get. Video: yt-dlp pada link Drive (fail besar)."""
    fid = str(f.get("id") or "")
    if not re.match(r"^[A-Za-z0-9_-]{20,}$", fid):
        raise RuntimeError("id fail rujukan tak sah")
    nm = re.sub(r"[^\w .-]", "_", os.path.basename(str(f.get("name") or fid)))[:80] or fid
    out = os.path.join(dst, nm)
    if f.get("kind") == "vid":
        b = W.ytdlp_bin()
        if not b:
            raise RuntimeError("yt-dlp tak dijumpai untuk muat turun klip rujukan")
        r = subprocess.run([b, "--no-playlist", "--no-warnings", "-o", out, "https://drive.google.com/file/d/" + fid + "/view"], capture_output=True, text=True, timeout=1800)
        if r.returncode != 0 or not os.path.isfile(out):
            raise RuntimeError("Klip rujukan tak dapat dimuat turun dari Drive: " + (r.stderr or "")[-160:])
    else:
        x = sheet.call("file_get", id=fid)
        with open(out, "wb") as fh:
            fh.write(base64.b64decode(x["b64"]))
    return out


def job_os_style(inp, sheet, cfg, W):
    oid = str(inp.get("id") or "")
    d = _get(sheet, oid)
    main, no, name = _proj(W, d)
    sname = re.sub(r"[^\w .&+-]", "", str(d.get("sname") or ""))[:40].strip()
    refs = [f for f in (d.get("refs") or []) if isinstance(f, dict)][:20]
    if not sname or not refs:
        raise RuntimeError("Perlu nama gaya dan sekurang-kurangnya satu rujukan")
    dst = os.path.join(main, name, "build", "gaya-baru")
    os.makedirs(dst, exist_ok=True)
    for f in refs:
        _fetch(W, sheet, f, dst)
    prompt = STYLE.format(id=oid, no=no, name=name, sname=sname, ref=dst, n=len(refs), trk=_trk(d, oid))
    _open(W, sheet, cfg, oid, main, "Gaya baru · " + name, prompt, "os-" + oid + "-gaya")
    _merge(sheet, oid, {"st": "style", "status": "Sesi dibuka", "sessionAt": now(), "chat": ""})
    return {"oneshoot": oid, "refs": len(refs)}


def main():
    sys.path.insert(0, HOME)
    import worker as W
    sheet = W.Sheet(W.load_cfg())
    a = sys.argv[1:]
    if a[:1] == ["pct"] and len(a) == 4:
        _merge(sheet, a[1], {"pct": max(0, min(99, int(a[2]))), "status": a[3][:80]})
    elif a[:1] == ["ask"] and len(a) == 3:
        q = json.loads(a[2])
        d = _get(sheet, a[1])
        want = int((d.get("pick") or {}).get("pov") or 0)
        povs = [str(x).strip()[:200] for x in (q.get("povs") or []) if str(x).strip()]
        if len(povs) < want and not str(q.get("warn") or "").strip():
            raise SystemExit("Perlu %d ayat POV, dapat %d. Footage tak cukup = hantar yang cukup sahaja DAN terangkan dalam warn" % (want, len(povs)))
        must = [str(x).strip()[:80] for x in (q.get("must") or []) if str(x).strip()][:6]
        _merge(sheet, a[1], {"st": "ask", "pct": 100, "status": "", "q": {"povs": povs[:want], "must": must, "warn": str(q.get("warn") or "").strip()[:240]}, "askAt": now()})
        pk = d.get("pick") or {}
        if (pk.get("clip") or pk.get("photo")) and not _story_sets(sheet, a[1]):
            _story_kick(a[1])            # 18 Dis: Stories dibuat sendiri lepas langkah tengok footage (dengan pilihan Claude kalau ada)
        if d.get("auto"):                # 19 Dis: tiada Answer Claude, sesi ni terus buat video
            txt = auto_go(sheet, W, a[1])
            print(txt or "Tiada video untuk dibuat sekarang (contoh VO direkam kemudian). BERHENTI di sini.")
            return
    elif a[:1] == ["story"] and len(a) == 3:
        q = json.loads(a[2])
        d = _get(sheet, a[1])
        pk = d.get("pick") or {}
        ph = [{"f": str(x.get("f") or "")[:400], "t": round(float(x.get("t") or 0), 2), "line": _clean_line(x.get("line"))}
              for x in (q.get("photos") or []) if isinstance(x, dict) and x.get("f")][:int(pk.get("photo") or 0)]
        cl = [{"f": str(x.get("f") or "")[:400], "t": round(float(x.get("t") or 0), 2), "len": max(10.0, min(15.0, float(x.get("len") or 12)))}
              for x in (q.get("clips") or []) if isinstance(x, dict) and x.get("f")][:int(pk.get("clip") or 0)]
        miss = [p["f"] for p in ph + cl if not os.path.isfile(p["f"])]
        if miss:
            raise SystemExit("Fail tak dijumpai (guna path penuh): " + ", ".join(miss[:3]))
        _merge(sheet, a[1], {"stp": {"photos": ph, "clips": cl, "at": now()}})
        if d.get("st") == "ask" and not _story_sets(sheet, a[1]):
            _story_kick(a[1])
    elif a[:1] == ["storyrun"] and len(a) == 2:
        story_run(sheet, W.load_cfg(), W, a[1])
    elif a[:1] == ["part"] and len(a) == 4:
        d = _get(sheet, a[1])
        parts = d.get("parts") or []
        if not any(p.get("k") == a[2] for p in parts):
            raise SystemExit("Bahagian tak dijumpai: " + a[2])
        _merge(sheet, a[1], {"parts": [dict(p, st=a[3][:60]) if p.get("k") == a[2] else p for p in parts]})
    else:
        raise SystemExit(__doc__)
    print("OK")


if __name__ == "__main__":
    main()
