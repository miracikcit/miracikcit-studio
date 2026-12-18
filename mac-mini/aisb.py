#!/usr/bin/env python3
"""aisb.py (5 Dis 2026, Mira): storyboard VIDEO AI dibuat Mac mini sendiri (macam sbhs.py untuk reels), tanpa sesi Claude.

  venv/bin/python aisb.py <bank id> [--model sonnet|opus] [--no-seed]

1. Audio video asal (produk.json `src`, PERTAMA) -> suara-raw.mp3 + transkrip ayat (MLX whisper, percuma).
2. SATU panggilan Claude (pembalut bin/claude, --strict-mcp-config, tanpa alat): peraturan "Mod AI"
   dari 06. AI/CLAUDE.md + contoh plan Pressure Wok (Selang-seli, 18 Dis) -> lines.off + vids + SENARAI SHOOT + skrip VO VID 5.
   18 Dis 2026 petang (Mira): TIADA senarai shoot ikut scene lagi. Mira shoot TEMPLATE 8 shot sama semua produk (T1-T8, tangan
   sahaja, tiada masak; guides/ai-shoot bergambar). vis guna kod T1-T8 + khas K1-K2 (maks 2, hanya ciri yang T tak boleh tunjuk).
3. Tulis `06. AI/AI <nama>/plan.json` (gambar = gambar yang Mira ✓ dalam Bank) dan aied_seed.py -> Studio › AI EDITOR.
Tracker: aibank/<id>.tr.sb = {"st":"tunggu"} bila siap.
"""
import json, os, re, subprocess, sys, tempfile, time

HOME = os.path.dirname(os.path.abspath(__file__))
WORK = "/Users/miracikcit/Desktop/WORK 2026"
BANK = os.path.join(WORK, "CODEX GAMBAR/AI FOOTAGE BANK")
HS = os.path.join(WORK, "CLAUDE EDITS/06. AI")   # 6 Dis: projek AI dipindah
EX = os.path.join(HS, "AI Pressure Wok Ecowin 28Cm/plan.json")   # 18 Dis: contoh Selang-seli + senarai shoot (ditulis Claude, Mira minta)
sys.path.insert(0, HOME)
sys.path.insert(0, os.path.join(BANK, "_bulk"))


def log(*a):
    print(time.strftime("%H:%M:%S"), *a, flush=True)


def transcribe(src, out_mp3):
    import mlx_whisper
    tmp = tempfile.mkdtemp(prefix="aisb-")
    wav = os.path.join(tmp, "a.wav")
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", src, "-vn", "-ac", "1", "-ar", "16000", wav], check=True)
    if not os.path.exists(out_mp3):
        subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", src, "-vn", "-ac", "1", "-b:a", "96k", out_mp3], check=True)
    r = mlx_whisper.transcribe(wav, path_or_hf_repo="mlx-community/whisper-large-v3-turbo", language="ms", task="transcribe")
    bad = re.compile(r"^(selamat menikmati|terima kasih.*menonton|sampai jumpa.*|sekian)[.! ]*$", re.I)
    return [[round(s["start"], 1), round(s["end"], 1), s["text"].strip()] for s in r.get("segments", [])
            if s.get("text", "").strip() and not bad.match(s["text"].strip())]


def rules():
    t = open(os.path.join(HS, "CLAUDE.md")).read()   # 06. AI/CLAUDE.md = peraturan Mod AI penuh
    b = t.find("\n## Gaya & pembelajaran")
    return t[:b if b > 0 else None]


def ask(model, prompt):
    exe = os.path.join(HOME, "bin", "claude")
    r = subprocess.run([exe, "-p", "--model", model, "--strict-mcp-config", "--output-format", "json", "--max-turns", "1"],
                       input=prompt, capture_output=True, text=True, timeout=900)
    out = json.loads(r.stdout)
    txt = out.get("result") or ""
    m = re.search(r"\{.*\}", txt, re.S)
    return json.loads(m.group(0)), out.get("usage") or {}


PROMPT = """Kau editor video Hard Sell untuk Mira (@miracikcit), guna SUARA ASAL dari video lama + klip muka AI. Ikut peraturan ini dengan tepat:

{rules}

Produk: {name}
Transkrip video lama (indeks: [mula, tamat, ayat]):
{lines}

Contoh output yang Mira dah lulus (produk lain, format sama):
{example}

Tugas: pulangkan SATU objek JSON sahaja, tanpa teks lain:
{{"off": {{"<indeks>": "<sebab ringkas: Lapuk: dah tak baru | Promosi lama | CTA lama | Tak jelas / bunyi sahaja>"}},
  "fix": {{"<indeks>": "<ayat dengan ejaan betul, cth nama jenama>"}},
  "vids": [{{"k":"V1","name":"<topik pendek>","hooks":[i,i,i],"body":[i,... ikut susunan main],"end":[i,...],"q":"<soalan penutup>","vis":{{"<i>":"<SETIAP ayat hook+body+end: 'AI hook bercakap (MuseTalk, muka maks 3 s)' | 'AI situasi: ...' | 'Raw: ..., crop 1.35' | 'T4 ...' (kod template) | 'K1 ...' (kod khas)>"}}}}],
  "khas": [["K1","<shot khas, tangan sahaja>","<ciri yang shot ni buktikan>"]],
  "vo5": [["<ayat VO VID 5, suara Mira, pendek>","T4"]],
  "note": "<satu ayat Melayu: berapa video AI + panjang lebih kurang + apa perlu disediakan masa shoot>"}}
Ejaan: transkrip ni dari whisper dan BANYAK salah dengar (cth "perut"/"perot" = periuk, "berpulat" = berkulat, "spine"/"spain" = sponge, "EcoWing" = Ecowin). Masukkan SETIAP ayat yang ada salah dengar ke dalam "fix" dengan ejaan betul, ikut maksud dan nama produk.
Penutup ("end") mesti ayat yang TAK ada dalam body, sebaik-baiknya ayat kesimpulan / sebab beli; kalau tiada, guna ayat kuat lain yang tak dipakai dalam body video tu.
Setiap video mesti nampak lain: paling banyak sepertiga ayat body dikongsi dengan video lain dari produk sama.
Susunan Selang-seli WAJIB (lihat peraturan): ayat pertama = AI hook bercakap, kemudian pusingan video asal (Raw) -> shot baru -> AI situasi -> shot baru. Nisbah setiap video: AI ~30%, Raw <= 20%, shot baru ~50%; Raw tak pernah dua berturut; tiada lebih 3 jenis sama berturut. Ciri produk (bahan, saiz, berat, tapak, isi set, handle) = shot baru (bukti), cara guna / suasana = AI situasi. Ayat panjang (> 5 s) boleh pecah dua visual dalam satu nilai vis.
Shot baru = TEMPLATE yang Mira shoot untuk SEMUA produk (tangan sahaja, satu meja, TIADA masak / dapur / hidang; itu AI situasi). Pilih kod ikut jenis ayat:
T1 hero produk tengah serong 45 (rupa / design / penutup) · T2 pusing perlahan (warna, corak, kilat) · T3 dari atas angkat penutup (bahagian dalam, penutup) · T4 jari sapu coating (bahan, coating, tak melekat, senang cuci) · T5 close-up pemegang digenggam (pemegang, tahan panas) · T6 terbalikkan tunjuk tapak (tapak, gas / induksi, saiz) · T7 angkat sebelah tangan (ringan / berat) · T8 set penuh / sebelah periuk lain (isi set, pieces, banding saiz).
Kod sama boleh dipakai banyak kali (Claude tukar bahagian / zoom masa edit). "khas" = senarai KOSONG kecuali ada ciri penting yang T1-T8 dan AI tak boleh buktikan (cth injap / steamer / handle boleh tanggal): maks 2, kod K1, K2. Contoh di atas guna kod lama ({pf}1 / W1 dll) dan senarai "shots": ABAIKAN format tu, guna T / K sahaja. Skrip VO VID 5: 10-13 ayat, fakta dari transkrip SAHAJA, ayat terakhir = soalan penutup.
Peraturan output: 3 atau 4 video ikut panjang rakaman (rakaman pendek bawah 90 s = 2 video). Setiap video 25-60 s. Hook 3 pilihan, ayat paling kuat; hook tiada dua video sama. Jangan guna ayat yang ada dalam "off". Ikut susunan cerita asal dalam body. Hanya indeks yang wujud. Gambar AI yang ada: {imgs}."""


def main():
    a = sys.argv[1:]
    pid = a[0]
    model = a[a.index("--model") + 1] if "--model" in a else "opus"   # Mira 5 Dis: Sonnet diuji, Opus lebih baik
    P = json.load(open(os.path.join(BANK, "_bulk/produk.json")))
    p = next(x for x in P if x["id"] == pid)
    import bulk
    sh = bulk._sheet()
    sel = (sh.call("dget", path="aibanksel/" + pid) or {}).get("doc") or {}
    bank = (sh.call("dget", path="aibank/" + pid) or {}).get("doc") or {}
    ok = [im for im in bank.get("imgs", []) if (sel.get("img") or {}).get(im["k"]) == "ok"][:bulk.need(p)]
    name = re.sub(r"\s+", " ", p["name"].title()).strip()
    proj = os.path.join(HS, "AI " + name)
    os.makedirs(proj, exist_ok=True)
    tf = os.path.join(proj, "transkrip-raw.json")
    if os.path.exists(tf):
        L = json.load(open(tf))
    else:
        log("transkrip", p["src"])
        L = transcribe(p["src"], os.path.join(proj, "suara-raw.mp3"))
        json.dump(L, open(tf, "w"), ensure_ascii=False)
    ex = json.load(open(EX))
    exs = {"off": {str(i): l["off"] for i, l in enumerate(ex["lines"]) if l.get("off")}, "vids": ex["vids"], "vo5": ex.get("vo5", []), "note": ex.get("sbNote", "")}
    pf = (pid.split("-")[0][:1] + (pid.split("-")[1][:1] if "-" in pid else "x")).upper()   # awalan kod shot, cth periuk-pink = PP
    imgs = [{"k": "A%d" % (n + 1), "file": im["file"]} for n, im in enumerate(ok)]
    prompt = PROMPT.format(rules=rules(), name=p["name"], lines="\n".join(f"{i}: {json.dumps(l, ensure_ascii=False)}" for i, l in enumerate(L)),
                           example=json.dumps(exs, ensure_ascii=False), imgs=", ".join(x["k"] for x in imgs) or "tiada", pf=pf)
    if p.get("mode") == "B":   # 18 Dis 2026 (Mira): produk dah tiada di rumah = tiada shoot; shot produk = Nazarte (MiniMax H3 + 3 gambar produk)
        prompt += ("\nPENTING: Mira TIADA produk ni lagi, jadi TIADA shot baru dan TIADA VID 5. Ganti setiap 'shot baru' dengan "
                   "'AI produk (Nazarte MiniMax H3): ...' (produk sahaja, tanpa muka, 2-3 s). \"khas\" dan \"vo5\" = senarai kosong.")
    log("claude", model, len(prompt), "aksara")
    t0 = time.time()
    res, use = ask(model, prompt)
    log("siap", round(time.time() - t0), "s", "token", use.get("input_tokens"), use.get("cache_read_input_tokens"), use.get("output_tokens"))
    nL = len(L)
    for v in res["vids"]:   # semakan: indeks wujud, tiada ayat off, penutup tak berulang dalam body
        offs = set(int(k) for k in (res.get("off") or {}))
        v["hooks"] = [i for i in v.get("hooks", []) if 0 <= i < nL and i not in offs][:3]
        v["end"] = [i for i in v.get("end", []) if 0 <= i < nL and i not in offs]
        v["body"] = [i for i in v.get("body", []) if 0 <= i < nL and i not in offs and i not in v["end"]]
    codes = {"T%d" % n for n in range(1, 9)} | {x[0] for x in (res.get("khas") or [])[:2] if isinstance(x, list) and x}
    bad = sorted({c for v in res["vids"] for c in re.findall(r"\b[TK]\d+\b", " ".join((v.get("vis") or {}).values())) if c not in codes})
    if bad:
        log("AMARAN kod shot tiada dalam template / khas: " + ", ".join(bad))
    lines = []
    for i, (s, e, t) in enumerate(L):
        d = {"s": s, "e": e, "t": (res.get("fix") or {}).get(str(i)) or t}
        if str(i) in (res.get("off") or {}):
            d["off"] = res["off"][str(i)]
        lines.append(d)
    plan = {"id": pid, "name": name, "src": os.path.basename(p["src"]), "srcPath": p["src"], "dur": p.get("dur", 0), "lines": lines,
            "vids": res["vids"], "imgs": imgs, "bank": os.path.join(BANK, pid), "by": model, "usage": use,
            "shots": [], "khas": (res.get("khas") or [])[:2], "vo5": res.get("vo5") or [], "sbNote": res.get("note") or "",
            "short": name, "foot": name.upper()[:24]}
    json.dump(plan, open(os.path.join(proj, "plan.json"), "w"), ensure_ascii=False, indent=1)
    log("plan", os.path.join(proj, "plan.json"))
    if "--no-seed" not in a:
        subprocess.run([sys.executable, os.path.join(HOME, "aied_seed.py"), proj], check=True)
        bulk.tr_set(sh, pid, "sb", {"st": "tunggu", "by": model, "at": int(time.time() * 1000)})


if __name__ == "__main__":
    main()
