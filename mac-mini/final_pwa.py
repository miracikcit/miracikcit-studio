#!/usr/bin/env python3
"""FINAL PWA tanpa sesi Claude (26 Nov 2026): butang UPLOAD / RENDER ALL final dalam Editor PWA.

Langkah sama macam prompt FINAL PWA lama dalam worker.run_ed_send, tapi dibuat oleh skrip (deterministik):
  1. baca edit setiap part dari Studio (edx/...~edits~current atau ~pN, cantum _c)          finPct 15
  2. render_draft.py <project> edits.json <build> --final <Nama>.mp4, satu demi satu         15 -> 70
  3. salin ke 00. SIAP POST (nama baru, tak tindih) + sahkan dengan ffprobe               75
  4. caption: Claude Opus 5.5 effort low, sekali setiap video, JSON {"caption"}; format disemak 80
  5. Sheet CONTENT 2026 (PALING AKHIR selepas fail disahkan): PRODUCTS melalui product_add
     (logik Apps Script sedia ada), NON PRODUCT B nama + C caption                            88
  6. Studio: edpwa/<id> final siap + scan; pindah fail asal (mv, tak tindih, tambah " 2");
     folder 28: scan B-roll Picker                                                            95
  7. kemas: build ke Trash; finStatus siap                                                    100
Gagal di mana-mana langkah: finStatus error + sebab, BERHENTI (Sheet tak ditulis separuh).
Storyboard artifact tak boleh dipadam oleh skrip (tiada API): diberitahu dalam finStep / log.

Dipanggil worker.run_ed_send bila cfg "final_mode" = "script". Uji:
  python3 final_pwa.py <vid> --dry-run --payload '<json>' [--project <salinan project.json>] --out <folder scratchpad>
Dry-run: render sebenar ke --out, tapi Sheet / Studio / pindah fail hanya DICETAK.
"""
import threading, argparse, json, os, re, shutil, subprocess, sys, time, urllib.request

HOME = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.expanduser("~/Desktop/WORK 2026/CLAUDE EDITS")
TOPOST = os.path.join(ROOT, "00. SIAP POST")


def _final_rows(m):
    """cache/final_rows.json {nama fail: {tab, row, vid?}}; worker letak dalam sync/topost (medan sr)."""
    if not m:
        return
    with _reserve():
        p = os.path.join(HOME, "cache", "final_rows.json")
        try:
            d = json.load(open(p))
        except Exception:
            d = {}
        d.update(m)
        json.dump(d, open(p + ".tmp", "w")); os.replace(p + ".tmp", p)


def _pwa_final(nm):
    """5 Dis 2026: final dari butang Editor (doc edpwa sendiri dah ditanda siap). worker.editor_autosync abaikan fail ni
    supaya tak tanda projek LAIN dalam folder sama sebagai siap."""
    with _reserve():
        p = os.path.join(HOME, "cache", "pwa_finals.json")
        try:
            L = json.load(open(p))
        except Exception:
            L = []
        L = (L + [nm])[-500:]
        json.dump(L, open(p + ".tmp", "w")); os.replace(p + ".tmp", p)


def _edits_sig(p):
    import hashlib
    return hashlib.sha1(json.dumps(p.get("edits"), sort_keys=True, ensure_ascii=False).encode()).hexdigest()


def _done_path():
    return os.path.join(HOME, "cache", "final_done.json")


def _done_check(p):
    """6 Dis 2026: AI Periuk Labu dirender final dua kali tanpa perubahan (AIPeriuk_1/2 = PeriukLabuAI_1/2), jadi dua set
    masuk To Publish. Edit SAMA dengan final yang failnya masih dalam 00. SIAP POST = tolak. Edit berubah = render macam biasa."""
    try:
        d = json.load(open(_done_path())).get("%s|%s" % (os.path.abspath(str(p.get("project"))), p.get("vid")))
    except Exception:
        d = None
    try:
        rows = json.load(open(os.path.join(HOME, "cache", "final_rows.json")))
    except Exception:
        rows = {}
    if d and d.get("sig") == _edits_sig(p) and os.path.exists(os.path.join(TOPOST, d.get("name") or "-")) and d.get("name") in rows:
        raise Stop("Dah final: %s (edit tak berubah). Ubah edit dulu kalau nak render semula." % d["name"])


def _done_mark(p, nm):
    with _reserve():
        try:
            d = json.load(open(_done_path()))
        except Exception:
            d = {}
        d["%s|%s" % (os.path.abspath(str(p.get("project"))), p.get("vid"))] = {"sig": _edits_sig(p), "name": nm, "at": int(time.time())}
        json.dump(d, open(_done_path() + ".tmp", "w")); os.replace(_done_path() + ".tmp", _done_path())


def _ai_token(p):
    """Video AI (projek dalam 06. AI/AI <produk>/): nama final MESTI <Produk>AI_<n>.mp4 supaya Studio / trial kenal akaun @miracikcitjuga."""
    m = re.search(r"/06\. AI/AI\s+([^/]+)/", str(p.get("project") or "") + "/")
    return (token(m.group(1)) + "AI") if m else ""


class _reserve:
    """5 Dis 2026: tempahan nama final (cache/final_names.json, kunci fcntl) supaya final serentak tak dapat nama sama. Luput 6 jam."""
    def __enter__(self):
        import fcntl
        os.makedirs(os.path.join(HOME, "cache"), exist_ok=True)
        self.p = os.path.join(HOME, "cache", "final_names.json")
        self.fh = open(self.p + ".lock", "w")
        fcntl.flock(self.fh, fcntl.LOCK_EX)
        try:
            self.d = {k: v for k, v in json.load(open(self.p)).items() if time.time() - v < 6 * 3600}
        except Exception:
            self.d = {}
        return self.d

    def __exit__(self, *a):
        import fcntl
        try:
            tmp = self.p + ".tmp"
            json.dump(self.d, open(tmp, "w"))
            os.replace(tmp, self.p)
        finally:
            fcntl.flock(self.fh, fcntl.LOCK_UN)
            self.fh.close()
RENDER = os.path.expanduser("~/.claude/assets/reel-page-template/render_draft.py")
_FULL = "/opt/homebrew/opt/ffmpeg-full/bin/ffprobe"
FFPROBE = _FULL if os.path.exists(_FULL) else (shutil.which("ffprobe") or "ffprobe")
CAP_MODEL, CAP_EFFORT = "claude-opus-5-5", "low"
SHOP_TAGS = ["#shopeemy", "#shopeeaffiliatesmy", "#shopeelagimurah", "@shopee_my", "@shopeeaffiliates_my"]
BROLL = "http://127.0.0.1:8787/api/scan"

CAP_PROMPT = """Tulis CAPTION media sosial (TikTok / IG / FB) untuk satu video @miracikcit. Balas JSON sahaja: {{"caption":"..."}}

Jenis: {jenis}
{prod}Tajuk video: {title}
Hook dalam video: {hook}
Transkrip ringkas: {trans}

FORMAT (wajib tepat, guna \\n untuk baris baru):
baris 1: ayat hook santai dengan 1 emoji
baris 2: ayat kedua (cerita / sebab, konkrit)
baris 3: kosong
baris 4 (TERAKHIR): {tagline}
Tiada hashtag lain dalam badan. Tiada baris lain.

SUARA Mira: rojak Melayu-English santai, cerita diri sendiri ("aku" untuk gadget / tech; "I" / "saya" / "Mira" untuk rumah, keluarga, kesihatan).
Tiada "anda", tiada "kita" gaya penceramah, tiada Melayu formal (sememangnya, justeru), tiada English AI (unlock, game-changer, must-have),
tiada moral atau soalan penutup, tiada em dash, tak salesy.
PERATURAN TIKTOK SHOP: tiada tuntutan perubatan / kesihatan (sembuh, rawat, ubat, kurus), tiada harga, diskaun atau "percuma",
tiada perbandingan dengan jenama lain, tiada kata mutlak (terbaik, paling, 100%, dijamin), jangan salin ayat transkrip bulat-bulat.
{banned}"""


class Stop(Exception):
    """Berhenti dengan sebab ringkas (masuk finStep)."""


def nrm(x):
    return re.sub(r"[^a-z0-9]", "", str(x or "").lower())


def short_title(t):
    """'Edit TANAM POKOK PART 1 · JOM TANAM...' -> 'TANAM POKOK PART 1'"""
    t = re.sub(r"^\s*edit\s+", "", str(t or ""), flags=re.I).split("·")[0].strip()
    t = re.sub(r"\s*\((?:[^()]*\b(?:padan|pecah|baru|draf|draft|v\d+|versi|test|ujian)\b[^()]*)\)", "", t, flags=re.I)   # 5 Dis: label kerja "(padan baru)" bukan nama video
    return re.sub(r"\s+", " ", t).strip().upper()


def token(name):
    """Perkataan pertama nama fail final: dua perkataan pertama, CamelCase (singkatan kekal huruf besar)."""
    ws = [w for w in re.split(r"[^A-Za-z0-9]+", str(name or "")) if w][:2]
    return "".join(w if (len(w) <= 3 and w.isupper()) else w[:1].upper() + w[1:].lower() for w in ws) or "Video"


class Final:
    def __init__(self, sheet, cfg, worker, vid, inp, dry=False, project=None, out=None):
        self.sheet, self.cfg, self.w, self.vid, self.inp, self.dry = sheet, cfg, worker, vid, inp, dry
        self.pay = inp.get("payload") or {}
        self.project_override = project
        self.out = out or os.path.join(HOME, "ed_final", vid)
        self.usage = []
        self.res, self.fails, self.nums = [], [], {}
        self.plan = []          # dry-run: apa yang akan ditulis

    # ------------------------------------------------------------ utiliti
    def say(self, *a):
        print(*a, flush=True)
        self.w.log.info("FINAL %s: %s", self.vid, " ".join(str(x) for x in a))

    def step(self, pct, msg, **kw):
        self.say(f"[{pct}%] {msg}")
        if self.dry:
            return
        self.w._fin(self.sheet, self.vid, finPct=int(pct), finStep=msg, **kw)

    def res_all(self):
        return sorted(self.res + [{"n": f["n"], "ok": 0, "err": f["err"]} for f in self.fails], key=lambda r: r["n"])

    def get(self, path):
        return self.sheet.call("dget", path=path).get("doc")

    # ------------------------------------------------------------ 1. edit
    def parts(self):
        multi = self.pay.get("action") == "render-all"
        total = int(self.pay.get("total") or 1)
        me = self.get("edpwa/" + self.vid) or {}
        if not multi:
            out = [(self.vid, me.get("project"), "edx/%s~edits~current" % self.vid)]
        elif self.pay.get("combined"):
            out = [(self.vid, me.get("project"), "edx/%s~edits~p%d" % (self.vid, k)) for k in range(1, total + 1)]
        else:
            out = []
            for j, e in enumerate(self.pay.get("editors") or [], 1):
                eid = re.sub(r"[^a-z0-9-]", "", str(e.get("vid") if isinstance(e, dict) else e).split("/")[-1].lower())
                n = int(e.get("n") or j) if isinstance(e, dict) else j
                d = self.get("edpwa/" + eid) if eid else None
                self.nums[eid] = n
                if not d or not d.get("project"):
                    self.fails.append({"n": n, "vid": eid, "err": "Video tak dikenali dalam Studio"})
                    continue
                out.append((eid, d["project"], "edx/%s~edits~current" % eid))
        if len(out) + len(self.fails) != total:
            raise Stop("Bilangan part %d, dijangka %d" % (len(out), total))
        res = []
        for k, (pv, proj, ep) in enumerate(out, 1):
            n = self.nums.get(pv, k)
            if not proj or not os.path.isfile(proj):
                self.fails.append({"n": n, "vid": pv, "err": "project.json tiada"}); continue
            try:
                ed = self.get(ep)
                if ed and ed.get("_c"):
                    ed = json.loads("".join((self.get("%s~c%d" % (ep, i)) or {}).get("s", "") for i in range(int(ed["_c"]))))
            except Exception:
                ed = None
            if not ed:
                self.fails.append({"n": n, "vid": pv, "err": "Edit tiada dalam Studio"}); continue
            title = (self.get("edpwa/" + pv) or {}).get("title") or self.inp.get("title") or pv
            res.append({"k": len(res) + 1, "n": n, "vid": pv, "project": proj, "edits": ed, "title": title})
        if not res:
            raise Stop("; ".join("Video %d: %s" % (f["n"], f["err"]) for f in self.fails)[:160] or "Tiada video")
        if self.dry and self.project_override:
            if len(res) != 1:
                raise Stop("--project hanya untuk satu part")
            res[0]["render_project"] = self.project_override
        return res

    # ------------------------------------------------------------ nama fail
    def names(self, parts, product):
        os.makedirs(TOPOST, exist_ok=True)
        if self.dry:
            return self._names(parts, product, {f.lower() for f in os.listdir(TOPOST)})
        with _reserve() as rsv:   # 5 Dis 2026: 4 final Awana serentak semua dapat GentingAwana_1 (fail belum wujud masa nama dipilih)
            taken = {f.lower() for f in os.listdir(TOPOST)} | set(rsv)
            out = self._names(parts, product, taken)
            now = time.time()
            for nm in out:
                rsv[nm.lower()] = now
        return out

    def _names(self, parts, product, taken):
        out = []
        for p in parts:
            tok = _ai_token(p) or token(product if product else short_title(p["title"]))
            n = p.get("n") or p["k"] if self.pay.get("action") == "render-all" else 1
            while f"{tok}_{n}.mp4".lower() in taken:
                n += 1
            nm = f"{tok}_{n}.mp4"
            taken.add(nm.lower())
            out.append(nm)
        return out

    def _free(self, d, nm):
        b = re.sub(r"_\d+\.mp4$", "", nm, flags=re.I)
        with _reserve() as rsv:
            n = 1
            while os.path.exists(os.path.join(d, "%s_%d.mp4" % (b, n))) or ("%s_%d.mp4" % (b, n)).lower() in rsv:
                n += 1
            nm = "%s_%d.mp4" % (b, n)
            rsv[nm.lower()] = time.time()
        return nm

    # ------------------------------------------------------------ 2-3. render + sahkan
    def probe(self, path):
        r = subprocess.run([FFPROBE, "-v", "error", "-print_format", "json", "-show_streams", "-show_format", path],
                           capture_output=True, text=True, timeout=60)
        try:
            j = json.loads(r.stdout or "{}")
        except Exception:
            j = {}
        v = next((s for s in j.get("streams", []) if s.get("codec_type") == "video"), None)
        dur = float((j.get("format") or {}).get("duration") or 0)
        if r.returncode or not v or dur < 1:
            raise Stop("Fail final rosak: %s" % os.path.basename(path))
        return {"dur": round(dur, 1), "w": v.get("width"), "h": v.get("height"),
                "audio": any(s.get("codec_type") == "audio" for s in j.get("streams", [])), "mb": round(os.path.getsize(path) / 1e6, 1)}

    def render(self, p, name, k, T):
        build = os.path.join(self.out, "p%d" % p["k"])
        shutil.rmtree(build, ignore_errors=True)
        os.makedirs(build, exist_ok=True)
        ef = os.path.join(build, "edits.json")
        json.dump(p["edits"], open(ef, "w"), ensure_ascii=False)
        # 5 Dis 2026: ffmpeg-full dulu (zscale untuk footage HDR iPhone); ffmpeg biasa homebrew tiada zscale -> Awana 3 gagal
        env = dict(os.environ, PATH="/opt/homebrew/opt/ffmpeg-full/bin:/opt/homebrew/bin:/usr/local/bin:" + os.environ.get("PATH", ""))
        self.step(15 + 55 * (k - 1) / T, "Render part %d daripada %d: %s" % (k, T, name))
        r = subprocess.run([sys.executable, RENDER, p.get("render_project") or p["project"], ef, build, "--final", name],
                           capture_output=True, text=True, timeout=5400, env=env)
        mp4 = os.path.join(build, "hf_final", "renders", name)
        open(os.path.join(build, "render.log"), "w").write((r.stdout or "") + "\n--- stderr\n" + (r.stderr or ""))
        if r.returncode != 0 or not os.path.isfile(mp4):
            last = ((r.stderr or r.stdout or "").strip().splitlines() or ["?"])[-1][:120]
            raise Stop("Render part %d gagal: %s" % (k, last))
        if not self.dry:   # belajar gaya edit akhir Mira (27 Nov 2026, 0 token)
            try:
                subprocess.run([sys.executable, os.path.join(os.path.dirname(os.path.abspath(__file__)), "learn_edits.py"), p["project"], ef,
                                "--kind", "final", "--vid", p["vid"]], capture_output=True, timeout=60)
            except Exception:
                pass
        return mp4

    # ------------------------------------------------------------ 4. caption
    def transcript(self, proj):
        try:
            P = json.load(open(proj))
            w = P.get("words")
            if isinstance(w, str):
                w = json.load(open(os.path.join(os.path.dirname(proj), w)))
            if isinstance(w, dict):
                w = w.get("words")
            txt = " ".join(str(x.get("t", "")) for x in (w or []) if isinstance(x, dict) and not x.get("cut"))
            return re.sub(r"\s+(-)", r"\1", txt)[:700], P.get("hook") or ""
        except Exception:
            return "", ""

    def banned(self, proj):
        d = os.path.dirname(proj)
        for _ in range(3):
            f = os.path.join(d, "sb.json")
            if os.path.isfile(f):
                try:
                    return [str(x) for x in (json.load(open(f)).get("banned") or []) if str(x).strip()]
                except Exception:
                    return []
            d = os.path.dirname(d)
        return []

    def check_caption(self, cap, product, ban):
        lines = cap.strip("\n").split("\n")
        tags = lines[-1].split() if lines else []
        if len(lines) < 4 or lines[-2].strip() != "" or not tags:
            return "mesti 4 baris: hook, ayat kedua, baris kosong, baris hashtag"
        if any("#" in l for l in lines[:-1]):
            return "hashtag hanya pada baris terakhir"
        if product:
            if len(tags) != 7 or not all(t.startswith("#") for t in tags[:2]) or tags[2:] != SHOP_TAGS:
                return "baris terakhir mesti #Produk #Kategori " + " ".join(SHOP_TAGS)
        elif len(tags) != 2 or not all(t.startswith("#") for t in tags):
            return "baris terakhir mesti 2 hashtag sahaja"
        low = cap.lower()
        hit = [b for b in ban if b.lower() in low]
        if hit:
            return "ada perkataan JANGAN SEBUT: " + ", ".join(hit)
        return ""

    def caption(self, p, product):
        import gaya
        trans, hook = self.transcript(p["project"])
        ban = self.banned(p["project"])
        tagline = ("#<Produk tanpa jarak> #<Kategori> " + " ".join(SHOP_TAGS)) if product else "#<Topik> #<Topik2> (2 hashtag sahaja)"
        prompt = CAP_PROMPT.format(jenis="produk (affiliate)" if product else "bukan produk (creative / vlog)",
                                   prod=f"Produk: {product}\n" if product else "", title=short_title(p["title"]), hook=hook or "-",
                                   trans=trans or "-", tagline=tagline,
                                   banned=("JANGAN SEBUT: " + ", ".join(ban)) if ban else "")
        why = ""
        for _ in range(2):
            q = prompt + (f"\n\nCubaan tadi ditolak: {why}. Betulkan." if why else "")
            card, usage = gaya._ask(self.cfg, self.w, self.out, q, read=False, model=self.cfg.get("caption_model", CAP_MODEL),
                                    effort=self.cfg.get("caption_effort", CAP_EFFORT))
            self.usage.append(usage)
            cap = str(card.get("caption") or "").replace("\r", "").strip()
            why = self.check_caption(cap, bool(product), ban)
            if not why:
                return cap
        raise Stop("Caption tak lulus semakan: " + why)

    # ------------------------------------------------------------ 5. Sheet
    def sheet_plan(self, product, rows):
        """rows: [(nama video, caption)]. Pulang senarai tindakan; tiada tulis di sini."""
        if product:
            vals = self.sheet.call("get_values", range="PRODUCTS!A1:T")["payload"]["values"]
            groups = [(i + 1, str(r[1]).strip()) for i, r in enumerate(vals) if i >= 4 and len(r) > 3 and str(r[3]).strip() != ""]
            exact = [g for g in groups if nrm(g[1]) == nrm(product)]
            near = exact or [g for g in groups if nrm(g[1]) and (nrm(g[1]).startswith(nrm(product)) or nrm(product).startswith(nrm(g[1])))]
            if len(near) > 1:
                raise Stop("Nama produk samar dalam Sheet: " + ", ".join(g[1] for g in near[:3]))
            start = near[0][0] if near else None
            acts = []
            for i, (_, cap) in enumerate(rows):
                acts.append({"op": "product_add", "start": start, "name": product, "caption": cap,
                             "info": (f"tambah VID di bawah produk baris {start} ({near[0][1]})" if start else
                                      "produk BARU di hujung tab (2 baris, format disalin)" if i == 0 else "tambah VID di bawah produk baru")})
            return acts
        # 13 Dis 2026: baris kosong dipilih oleh Sheet sendiri (row_new, satu kunci), jadi tak bertindih dengan POV atau kad baru dari phone
        return [{"op": "row_new", "name": nm, "caption": cap, "info": "NON PRODUCT, baris baru"} for nm, cap in rows]

    def sheet_write(self, acts):
        done = []
        new_start = None
        for a in acts:
            if a["op"] == "product_add":
                kw = {"caption": a["caption"]}
                st = a["start"] or new_start
                if st:
                    kw["start"] = st
                else:
                    kw["name"] = a["name"]
                r = self.sheet.call("product_add", **kw)
                if not r.get("ok"):
                    raise Stop("Sheet PRODUCTS gagal: " + str(r.get("error"))[:80])
                if not st:
                    new_start = r.get("row")
                done.append("PRODUCTS baris %s (VID %s)" % (r.get("row"), r.get("vid")))
                getattr(self, "rowkeys", []).append({"tab": "PRODUCTS", "row": r.get("row"), "vid": str(r.get("vid") or "")})
            else:
                r = self.sheet.call("row_new", tab="NON PRODUCT", no=1, list=[[[2, [a["name"], a["caption"]]]]])
                done.append("NON PRODUCT baris %s" % r.get("row"))
                getattr(self, "rowkeys", []).append({"tab": "NON", "row": int(r["row"])})
        return done

    # ------------------------------------------------------------ 6. fail asal
    def src_folder(self, proj):
        rel = os.path.relpath(proj, ROOT)
        bits = rel.split(os.sep)
        if rel.startswith("..") or len(bits) < 3:
            return None
        return os.path.join(ROOT, bits[0], bits[1])

    def move_plan(self, parts):
        if not str(self.pay.get("failAsal") or "").startswith("pindah") or not self.pay.get("srcTo"):
            return []
        to = os.path.join(ROOT, os.path.basename(str(self.pay["srcTo"])))
        if not os.path.isdir(to):
            raise Stop("Folder pindah tiada: " + os.path.basename(to))
        out = []
        for f in dict.fromkeys(self.src_folder(p["project"]) for p in parts):
            if not f or not os.path.isdir(f) or os.path.dirname(f) == to:
                continue
            dest, n = os.path.join(to, os.path.basename(f)), 2
            while os.path.exists(dest):
                dest = os.path.join(to, "%s %d" % (os.path.basename(f), n)); n += 1
            out.append((f, dest))
        return out

    def masih_guna(self, folder, okv):
        """Sebab folder footage belum boleh dipindah ('' = boleh): part dalam butang ni gagal, atau draf lain folder sama belum final."""
        bad = [r for r in self.res_all() if not r.get("ok")]
        if bad:
            return "%d video belum berjaya" % len(bad)
        try:
            docs = self.sheet.call("pull", since=0, only="edpwa/").get("docs", [])
        except Exception as e:
            return "draf lain tak dapat disemak (%s)" % str(e)[:60]
        left = [x["p"][6:] for x in docs if isinstance(x.get("d"), dict) and x["p"][6:] not in okv and x["d"].get("final") != "siap"
                and x["d"].get("files") and str(x["d"].get("project") or "").startswith(folder + os.sep)]
        return "%d draf lain dalam folder ni belum final" % len(left) if left else ""

    # ------------------------------------------------------------ jalan
    def run(self):
        T0 = time.time()
        try:
            if not self.dry:
                self.w._fin(self.sheet, self.vid, finAt=int(time.time() * 1000), finStatus="proses", finChat="", finPct=3, finRes=[],
                            finStep="Mac mini mula final (skrip)")
            parts = self.parts()
            T = len(parts)
            prod_tab = self.pay.get("sheet") == "product"
            # 9 Dis 2026 (Mira): folder projek yang tentukan tab Sheet, bukan pilihan Editor (ANAK AKU dari 05. CREATIVE masuk PRODUCTS).
            # 01. HARD SELL / 06. AI = PRODUCTS; 02 / 03 / 04 / 05 = NON PRODUCT. Folder lain = ikut pilihan Editor.
            fm = re.search(r"/CLAUDE EDITS/(\d\d)\.", str(parts[0].get("project") or "")) if parts else None
            if fm and fm.group(1) in ("01", "06"):
                prod_tab = True
            elif fm and fm.group(1) in ("02", "03", "04", "05"):
                prod_tab = False
            product = ""
            if prod_tab:
                product = str(self.pay.get("product") or "").strip().upper() or re.sub(r"\s+(PART|VIDEO|VID)\s*\d+$", "", short_title(parts[0]["title"]))
            names = self.names(parts, product)
            self.step(15, "Edit dibaca: %d video" % T)
            dest_dir = os.path.join(self.out, "00. SIAP POST (dry-run)") if self.dry else TOPOST
            os.makedirs(dest_dir, exist_ok=True)
            # 5 Dis 2026 (Mira): satu video gagal = yang lain tetap jalan; Sheet hanya untuk yang berjaya
            infos, placed, okp, okn = [], [], [], []
            for k, (p, nm) in enumerate(zip(parts, names), 1):
                try:
                    if not self.dry:
                        _done_check(p)
                    src = self.render(p, nm, k, T)
                    dst = os.path.join(dest_dir, nm)
                    while True:   # 5 Dis: nama dah dipakai video lain = nombor kosong seterusnya; O_EXCL supaya tiada final ditimpa
                        try:
                            os.close(os.open(dst, os.O_CREAT | os.O_EXCL | os.O_WRONLY))
                            break
                        except FileExistsError:
                            nm = self._free(dest_dir, nm)
                            dst = os.path.join(dest_dir, nm)
                    try:
                        shutil.copy2(src, dst)
                        infos.append(self.probe(dst))
                    except Exception:
                        if os.path.exists(dst):
                            os.remove(dst)
                        raise
                    placed.append(dst); okp.append(p); okn.append(nm)
                    if not self.dry:
                        _pwa_final(nm)
                        _done_mark(p, nm)
                    self.res.append({"n": p["n"], "ok": 1, "name": nm})
                except Exception as e:
                    self.w.log.exception("FINAL part %s gagal", p["vid"]) if not isinstance(e, Stop) else None
                    self.res.append({"n": p["n"], "ok": 0, "err": str(e)[:120]})
                if not self.dry:
                    self.w._fin(self.sheet, self.vid, finRes=self.res_all())
            if not okp:
                raise Stop("Semua video gagal: " + "; ".join(r.get("err", "") for r in self.res if not r["ok"])[:140])
            parts, names = okp, okn
            self.step(75, "Fail final disahkan (ffprobe)")
            if not self.dry:
                try:   # 4 Dis 2026: ingat projek asal setiap final, supaya posted.py simpan dalam folder sama di PERTAMA
                    import posted
                    for p, nm in zip(parts, names):
                        posted.remember_src([nm], posted.proj_of_project(p["project"]) or posted.proj_guess(nm))
                except Exception as e:
                    self.say("Projek final tak dapat diingat: %s" % e)
            rows, keep = [], []
            for p, nm, dst in zip(parts, names, placed):
                self.step(78, "Tulis caption video %d" % p["n"])
                try:
                    rows.append((product or short_title(p["title"]), self.caption(p, product))); keep.append((p, nm))
                except Exception as e:   # caption gagal = video tu dikira gagal, fail final ke Trash supaya Cuba lagi bersih
                    for r in self.res:
                        if r["n"] == p["n"]:
                            r.update(ok=0, err=("Caption gagal: " + str(e))[:120]); r.pop("name", None)
                    try:
                        shutil.move(dst, os.path.expanduser("~/.Trash/" + os.path.basename(dst)))
                    except Exception:
                        pass
            if not keep:
                raise Stop("Caption semua video gagal")
            parts, names = [k[0] for k in keep], [k[1] for k in keep]
            if not self.dry:   # 12 Dis 2026 (Mira): cover reel auto, 0 token. Gambar diambil SEKARANG (sebelum fail asal dipindah); gagal = final tetap siap
                for p, nm in zip(parts, names):
                    try:
                        import edcover
                        edcover.auto(self.sheet, self.cfg, self.w, p, nm, say=self.say)
                    except Exception as e:
                        self.say("Cover auto gagal (tak kritikal): %s" % e)
            acts = self.sheet_plan(prod_tab and product, rows)
            moves = self.move_plan(parts)
            if self.dry:
                self.plan = {"finals": [dict(i, path=x) for i, x in zip(infos, placed)], "sheet": acts,
                             "studio": ["edpwa/%s merge {\"final\":\"siap\"}" % v for v in dict.fromkeys(p["vid"] for p in parts)] + ["studio.py scan"],
                             "pindah": moves, "usage": self.usage}
                self.say("DRY-RUN: tiada tulis Sheet / Studio / pindah fail")
                return self.plan
            self.step(85, "Tulis Sheet " + ("PRODUCTS" if prod_tab else "NON PRODUCT"))
            self.rowkeys = []
            try:
                with _reserve():   # 5 Dis 2026: final serentak tak boleh tulis baris Sheet yang sama; rancang semula dalam kunci
                    acts = self.sheet_plan(prod_tab and product, rows)
                    done = self.sheet_write(acts)
            finally:
                try:   # 5 Dis 2026 (Mira: Awana / Skytropolis tak masuk jadual): ingat baris Sheet sebenar setiap fail (walaupun separuh gagal)
                    _final_rows({nm: dict(rk, size=os.path.getsize(os.path.join(dest_dir, nm)), name=(product or None))
                                 for nm, rk in zip(names, self.rowkeys) if rk and os.path.exists(os.path.join(dest_dir, nm))})
                except Exception as e:
                    self.say("Baris Sheet final tak dapat diingat: %s" % e)
            self.step(88, "Sheet siap: " + "; ".join(done)[:120])
            for v in dict.fromkeys(p["vid"] for p in parts):
                cur = self.get("edpwa/" + v) or {}
                cur["final"] = "siap"
                self.sheet.call("dset", path="edpwa/" + v, data=cur)
            try:
                self.w.push_scan(self.sheet, force=True)
            except Exception as e:
                self.say("scan Studio gagal (tak kritikal):", e)
            for nm in names:   # 17 Dis 2026 (Mira): salinan tengok kecil terus naik, tak tunggu upload penuh (~8 min)
                try:
                    import tengok
                    tengok.satu(self.sheet, os.path.join(TOPOST, nm), self.w.drive_upload)
                except Exception as e:
                    self.say("Salinan tengok gagal (tak kritikal, _finals_run cuba lagi):", e)
            for a, b in moves:
                why = self.masih_guna(a, [p["vid"] for p in parts])   # 13 Dis: pindah hanya bila SEMUA video folder tu dah final
                if why:
                    self.say("Fail asal TAK dipindah:", a, "|", why)
                    continue
                shutil.move(a, b)
                self.say("Fail asal dipindah:", a, "->", b)
            # 3 Dis 2026 (Mira): tiada lagi hantar folder VO ke B-Roll Picker selepas final (Picker dibuang)
            self.step(95, "Studio dikemas kini, kemas fail sementara")
            for v in dict.fromkeys(p["vid"] for p in parts):   # 1 Dis 2026 (Mira): salinan kerja Editor dibuang ke Trash sebaik final siap
                try:
                    if v != self.vid:
                        self.w.ed_clean(self.sheet, v, None)
                except Exception as e:
                    self.say("Buang salinan kerja Editor gagal (tak kritikal):", v, e)
            trash = os.path.expanduser("~/.Trash/final-%s-%s" % (self.vid[:40], time.strftime("%H%M%S")))
            shutil.move(self.out, trash)
            tok = {k: sum(u.get(k, 0) for u in self.usage) for k in ("in", "cache", "out")}
            mine = any(p["vid"] == self.vid for p in parts)
            self.w._fin(self.sheet, self.vid, finPct=100, finStatus="siap", finStep=", ".join(names), finTok=tok, finRes=self.res_all(),
                        finNote="Storyboard artifact (kalau ada) belum dipadam: skrip tak boleh padam artifact.")
            try:   # video yang menjalankan final dibuang paling akhir (finStatus dah siap); gagal = salinan kerja kekal untuk Cuba lagi
                if mine:
                    self.w.ed_clean(self.sheet, self.vid, None)
            except Exception as e:
                self.say("Buang salinan kerja Editor gagal (tak kritikal):", self.vid, e)
            self.say("SIAP dalam %d s: %s | token caption %s" % (time.time() - T0, ", ".join(names), tok))
            return {"names": names, "sheet": done, "usage": self.usage}
        except Stop as e:
            self.say("BERHENTI:", e)
            if not self.dry:
                self.w._fin(self.sheet, self.vid, finStatus="error", finStep=str(e)[:160], finRes=self.res_all())
            raise
        except Exception as e:
            self.w.log.exception("FINAL %s gagal", self.vid)
            if not self.dry:
                self.w._fin(self.sheet, self.vid, finStatus="error", finStep=("Ralat: " + str(e))[:160])
            raise


_JALAN, _JLOCK = set(), threading.Lock()      # draf yang sedang dirender final


def tempah(vid, pay):
    """Tanda semua draf dalam butang ni sedang final. Ada yang masih jalan = ralat kepada Mira, tiada apa dimulakan."""
    ids = {vid}
    if pay.get("action") == "render-all" and not pay.get("combined"):
        for e in pay.get("editors") or []:
            i = re.sub(r"[^a-z0-9-]", "", str(e.get("vid") if isinstance(e, dict) else e).split("/")[-1].lower())
            if i:
                ids.add(i)
    with _JLOCK:
        if ids & _JALAN:
            raise RuntimeError("Final video ni sedang jalan. Tunggu siap dulu")
        _JALAN.update(ids)
    return ids


def run(sheet, cfg, worker, vid, inp, ids=()):
    """Dipanggil dalam thread oleh worker.run_ed_send (final_mode = script)."""
    try:
        Final(sheet, cfg, worker, vid, inp).run()
    except Exception:
        pass   # status error dah ditulis
    finally:
        with _JLOCK:
            _JALAN.difference_update(ids)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("vid")
    ap.add_argument("--payload", required=True, help="json payload butang (action, sheet, product, failAsal, srcTo, ...)")
    ap.add_argument("--title", default="")
    ap.add_argument("--dry-run", action="store_true")
    ap.add_argument("--project", help="dry-run: salinan project.json untuk render")
    ap.add_argument("--out", help="folder build (dry-run: dalam scratchpad)")
    a = ap.parse_args()
    if not a.dry_run:
        sys.exit("Jalan sebenar hanya melalui worker (butang UPLOAD). Guna --dry-run untuk uji.")
    sys.path.insert(0, HOME)
    import worker
    worker.setup_log()
    cfg = worker.load_cfg()
    plan = Final(worker.Sheet(cfg), cfg, worker, a.vid, {"payload": json.loads(a.payload), "title": a.title},
                 dry=True, project=a.project, out=a.out).run()
    print("=== PLAN ===")
    print(json.dumps(plan, ensure_ascii=False, indent=1))


if __name__ == "__main__":
    main()
