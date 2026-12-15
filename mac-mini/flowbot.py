#!/usr/bin/env python3
"""flowbot.py (5 Dis 2026, Mira): jana klip Google Flow TANPA Claude (0 token). Playwright + Chrome profil sendiri.

  venv/bin/python flowbot.py login          # sekali: buka Chrome bot, Mira log masuk miracikcitglobal sendiri
  venv/bin/python flowbot.py run [--dry]    # giliran harian: produk 3 ✓ -> klip -> muat turun -> tracker

Peraturan: kredit PERCUMA sahaja. Bila Flow kata kredit habis / butang Upgrade muncul -> berhenti. Tak pernah klik Upgrade.
Gambar Flow = gambar yang Mira ✓ (2 pertama ikut nombor; Mod B 3, Mira 6 Dis). Satu klip setiap gambar. Klip ke <bank>/<id>/flow/<id>-<k>.mp4.
Log: ~/MiracikcitTranscribe/logs/flowbot.log. Gagal = tracker flow.st "gagal" + sebab, supaya nampak dalam Studio.
"""
import json, os, re, sys, time

HOME = os.path.dirname(os.path.abspath(__file__))
BANK = "/Users/miracikcit/Desktop/WORK 2026/CODEX GAMBAR/AI FOOTAGE BANK"
PROFILE = os.path.join(HOME, "flowbot-profile")
LOG = os.path.join(HOME, "logs", "flowbot.log")
URL = "https://flow.google.com/"
sys.path.insert(0, os.path.join(BANK, "_bulk"))

PA = ("Malay woman in hijab holding the product in a Malaysian home, small natural movement, warm closed-mouth smile, "
      "mouth relaxed, slow gentle camera push-in, product fully visible and centred, natural daylight, no text")
PC = ("The hands in the image use the product with small natural movement, keep the framing and the person exactly as in the image, "
      "do not add any new person or face, product fully visible and centred, soft natural light, no text")
PB = "Slow cinematic camera move around the product, soft natural light, product fully visible and centred, no people, no text"


def log(*a):
    os.makedirs(os.path.dirname(LOG), exist_ok=True)
    line = time.strftime("%d/%m %H:%M:%S ") + " ".join(str(x) for x in a)
    print(line, flush=True)
    open(LOG, "a").write(line + "\n")


CHROME = "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"
PORT = 9333


class _Ctx:
    """Chrome BIASA (tanpa tanda automasi, supaya Google benarkan log masuk) + Playwright sambung melalui CDP."""
    def __init__(self, pw):
        import subprocess, urllib.request
        self.proc = subprocess.Popen([CHROME, f"--user-data-dir={PROFILE}", f"--remote-debugging-port={PORT}",
                                      "--no-first-run", "--window-position=40,40", "--window-size=1400,900", URL],
                                     stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
        for _ in range(60):
            try:
                urllib.request.urlopen(f"http://127.0.0.1:{PORT}/json/version", timeout=1)
                break
            except Exception:
                time.sleep(0.5)
        time.sleep(3)
        for k in range(6):   # 6 Dis: Chrome belum sedia = "Browser context management is not supported"
            try:
                self.b = pw.chromium.connect_over_cdp(f"http://127.0.0.1:{PORT}")
                self.c = self.b.contexts[0]
                break
            except Exception:
                if k == 5:
                    self.proc.terminate()
                    raise
                time.sleep(5)

    @property
    def pages(self):
        return self.c.pages

    def new_page(self):
        return self.c.new_page()

    def close(self):
        try:
            self.b.close()
        finally:
            self.proc.terminate()


def browser(pw):
    return _Ctx(pw)


def signed_in(page):
    page.goto(URL, wait_until="domcontentloaded")
    page.wait_for_timeout(4000)
    return page.locator("text=New project").count() > 0


def out_of_credits(page):
    return page.locator("text=/out of Google Flow credits|Not enough credits/i").count() > 0


def queue(sheet):
    import bulk
    pulled = sheet.call("pull", since=0).get("docs", [])
    bank = {x["p"][7:]: x["d"] for x in pulled if x["p"].startswith("aibank/") and x.get("d")}
    sel = {x["p"][10:]: x["d"] for x in pulled if x["p"].startswith("aibanksel/") and x.get("d")}
    if any(x["p"] == "tpbank/on" and (x.get("d") or {}).get("ai") is False for x in pulled):
        return []   # 10 Dis 2026 (Mira): Bank › Video AI OFF = Flow tak jalan
    ab = next((x.get("d") for x in pulled if x["p"] == "sync/aiboard"), None) or {}
    act = set(ab.get("act") or []) if time.time() * 1000 - (ab.get("at") or 0) < 2 * 864e5 else None   # 15 Dis (Mira D): had 3 produk serentak (aiauto.py)
    P = {p["id"]: p for p in json.load(open(os.path.join(BANK, "_bulk/produk.json")))}
    out = []
    for pid, d in sorted(bank.items(), key=lambda kv: kv[1].get("ord", 0)):
        s = sel.get(pid) or {}
        if s.get("drop") or pid not in P or (act is not None and pid not in act):
            continue
        nd = bulk.need(P[pid])   # Mira 6 Dis: 2 gambar (Mod B = 3)
        ok = sorted([im for im in d.get("imgs", []) if (s.get("img") or {}).get(im["k"]) == "ok"], key=lambda im: int(im["k"]))[:nd]
        fl = (d.get("tr") or {}).get("flow") or {}
        if len(ok) < nd or fl.get("st") == "siap":
            continue
        out.append((pid, d, P[pid], ok, fl))
    return out


def dismiss(page):
    for t in ("Get started", "Got it", "Dismiss banner"):
        b = page.get_by_role("button", name=t)
        if b.count() and b.first.is_visible():
            try:
                b.first.click(timeout=2000)
            except Exception:
                pass
    page.keyboard.press("Escape")


def open_project(page, name, url):
    if url:
        page.goto(url, wait_until="domcontentloaded")
        page.wait_for_timeout(4000)
        dismiss(page)
        return page.url
    page.goto(URL, wait_until="domcontentloaded")
    page.wait_for_timeout(3000)
    dismiss(page)
    page.get_by_role("button", name=re.compile("New project")).first.click()
    page.wait_for_url(re.compile(r"/project/"), timeout=30000)
    page.wait_for_timeout(3000)
    dismiss(page)
    t = page.get_by_role("textbox", name="Editable text").first
    t.click()
    page.keyboard.press("Meta+A")
    page.keyboard.type(name)
    page.keyboard.press("Enter")
    return page.url.split("/edit/")[0]


def settings_ok(page):
    """Tetapkan + semak: Video, 9:16, Veo 3.1 - Lite, x1 = 10 kredit (lalai Flow ialah Gambar / 16:9 / x2)."""
    page.get_by_role("button", name="Settings trigger").first.click()
    page.wait_for_timeout(800)
    page.get_by_role("radio", name="Video", exact=True).click()
    page.wait_for_timeout(600)
    page.get_by_role("radio", name="9:16", exact=True).click()
    m = page.get_by_role("button", name="Select model family").first
    if "Veo 3.1 - Lite" not in m.inner_text():
        m.click()
        page.wait_for_timeout(600)
        page.get_by_role("menuitem", name=re.compile(r"^Veo 3\.1 - Lite")).first.click()
        page.wait_for_timeout(600)
    page.get_by_role("radio", name="x1", exact=True).click()
    page.wait_for_timeout(600)
    txt = page.locator("body").inner_text()
    good = "Veo 3.1 - Lite" in m.inner_text() and re.search(r"use\s+10\s+credits", txt)
    page.keyboard.press("Escape")
    return bool(good)


def make_clip(page, img_path, prompt, dry=False):
    if not settings_ok(page):   # tetapkan dulu (tukar mod boleh kosongkan gambar)
        raise RuntimeError("Tetapan Flow bukan Veo 3.1 Lite / 10 kredit: berhenti (elak guna kredit lebih)")
    page.get_by_role("button", name="Add ingredients to the prompt box").first.click()   # mod Video › Ingredients
    page.wait_for_timeout(1500)
    with page.expect_file_chooser() as fc:
        page.get_by_role("button", name="Upload media").first.click()
    fc.value.set_files(img_path)
    name = os.path.basename(img_path)
    opt = page.get_by_role("option", name=re.compile(re.escape(name)))
    opt.first.wait_for(timeout=90000)
    page.wait_for_timeout(5000)   # tunggu muat naik siap
    opt.first.click()
    page.wait_for_timeout(800)
    page.get_by_role("button", name="Add to prompt").first.click()
    page.wait_for_timeout(1000)
    box = page.get_by_role("textbox", name="What do you want to create?").first
    box.click()
    box.fill(prompt)
    if page.get_by_role("button", name="Insufficient credits warning").count():
        return "habis"   # butang jana jadi merah bila kredit tak cukup: jangan tekan apa-apa
    if dry:
        return "dry"
    page.get_by_role("button", name=re.compile(r"^(Start generation|Create|Generate)$")).first.click()
    page.wait_for_timeout(3000)
    if out_of_credits(page):
        page.keyboard.press("Escape")
        return "habis"
    return "hantar"


def wait_and_download(page, n_before, dest_files, timeout=900):
    """Tunggu semua klip baru siap (butang Download muncul pada kad video), muat turun ikut susunan (terbaru dulu dalam grid)."""
    t0 = time.time()
    while time.time() - t0 < timeout:
        cards = page.locator("button[aria-label='Download'], button:has-text('Download')")
        vids = page.get_by_role("img", name="Generated video thumbnail")
        busy = page.locator("text=/\\d+%/").count()
        if vids.count() >= n_before + len(dest_files) and not busy:
            break
        page.wait_for_timeout(10000)
    else:
        log("tamat masa tunggu klip: tiada muat turun (elak simpan klip lama dengan nama baru)")
        return []
    got = []
    groups = page.get_by_role("img", name="Generated video thumbnail")
    k = min(len(dest_files), groups.count())
    for i in range(k):   # grid: terbaru di atas -> klip terakhir dihantar = indeks 0
        dest = dest_files[len(dest_files) - 1 - i]
        btn = page.get_by_role("button", name="Download").nth(i)
        for cuba in range(3):
            try:
                with page.expect_download(timeout=120000) as dl:
                    btn.click()
                os.makedirs(os.path.dirname(dest), exist_ok=True)
                dl.value.save_as(dest)
                got.append(dest)
                log("muat turun", dest)
                break
            except Exception as e:
                log("muat turun gagal cubaan", cuba + 1, os.path.basename(dest), repr(e)[:120])
                page.wait_for_timeout(5000)
    return got


def run(dry=False):
    import bulk
    from playwright.sync_api import sync_playwright
    sheet = bulk._sheet()
    Q = queue(sheet)
    log("giliran", len(Q), "produk:", ", ".join(q[0] for q in Q[:6]))
    if dry or not Q:
        return
    with sync_playwright() as pw:
        ctx = browser(pw)
        page = ctx.pages[0] if ctx.pages else ctx.new_page()
        if not signed_in(page):
            log("BELUM LOG MASUK: jalankan `flowbot.py login` dan Mira log masuk sekali")
            ctx.close()
            return 1
        stop = False
        gagal = berturut = 0
        for pid, d, p, ok, fl in Q:
            if stop:
                break
            folder = os.path.join(BANK, pid, "flow")
            ada = lambda im: os.path.exists(os.path.join(folder, f"{pid}-{im['k']}.mp4"))
            # dl = gambar yang klipnya DAH dijana (kredit dah dipotong) tapi belum dapat dimuat turun: jangan jana semula
            dl = [k for k in (fl.get("dl") or []) if not os.path.exists(os.path.join(folder, f"{pid}-{k}.mp4"))]
            todo = [im for im in ok if not ada(im) and im["k"] not in dl]
            if not todo:
                if dl:
                    bulk.tr_set(sheet, pid, "flow", dict(fl, st="gagal", dl=dl, n=len(ok) - len(dl), of=len(ok), at=int(time.time() * 1000),
                                err="Klip gambar %s dah dijana dalam Flow tapi tak dapat dimuat turun. Muat turun sendiri ke folder flow/ sebagai %s-<no>.mp4" % (", ".join(dl), pid)))
                    gagal += 1
                else:
                    bulk.tr_set(sheet, pid, "flow", dict(fl, st="siap", dl=[], n=len(ok), of=len(ok), at=int(time.time() * 1000)))
                continue
            sent = []
            try:
                proj = open_project(page, "AI " + p["name"].title(), fl.get("proj"))
                bulk.tr_set(sheet, pid, "flow", dict(fl, st="jalan", proj=proj, n=len(ok) - len(todo), of=len(ok), at=int(time.time() * 1000)))
                n0 = page.get_by_role("img", name="Generated video thumbnail").count()
                sent = []
                for im in todo:
                    src = os.path.join(BANK, pid, im["file"])
                    # Mod B: gambar 1, 2, 4 produk sahaja; gambar 3 = tangan guna produk (tiada muka): jangan minta "woman in hijab"
                    prompt = (PC if im["k"] == "3" else PB) if p.get("mode") == "B" else PA
                    r = make_clip(page, src, prompt)
                    if r == "habis":
                        log("kredit habis")
                        stop = True
                        break
                    sent.append(os.path.join(folder, f"{pid}-{im['k']}.mp4"))
                    log("hantar", pid, im["k"])
                if sent:
                    wait_and_download(page, n0, sent)
                have = len([im for im in ok if ada(im)])
                dl = sorted(set(dl) | {os.path.basename(x)[len(pid) + 1:-4] for x in sent if not os.path.exists(x)})
                bulk.tr_set(sheet, pid, "flow", {"st": "siap" if have >= len(ok) else "jalan", "n": have, "of": len(ok), "proj": proj, "dl": dl, "at": int(time.time() * 1000)})
                if have < len(ok) and not stop:     # klip dihantar tapi tak semua dapat dimuat turun: kira gagal supaya dicuba lagi
                    gagal += 1
                else:
                    berturut = 0
            except Exception as e:
                log("GAGAL", pid, repr(e)[:300])
                try:
                    page.screenshot(path=os.path.join(HOME, "logs", f"flowbot-{pid}.png"))
                except Exception:
                    pass
                dl = sorted(set(dl) | {os.path.basename(x)[len(pid) + 1:-4] for x in sent if not os.path.exists(x)})   # dah dihantar (kredit dipotong): jangan jana semula
                bulk.tr_set(sheet, pid, "flow", dict(fl, st="gagal", dl=dl, err=repr(e)[:200], at=int(time.time() * 1000)))
                gagal += 1
                berturut += 1
                if berturut >= 2:      # dua produk berturut gagal = masalah Flow sendiri, berhenti; satu sahaja = langkau ke produk seterusnya
                    stop = True
        ctx.close()
    return 1 if gagal else 0


def login():
    """Chrome biasa dengan profil bot, TANPA sambungan skrip langsung: Mira log masuk macam biasa, kemudian tutup."""
    import subprocess
    subprocess.Popen([CHROME, f"--user-data-dir={PROFILE}", "--no-first-run", URL])
    log("Chrome bot dibuka untuk log masuk.")


if __name__ == "__main__":
    a = sys.argv[1:] or ["run"]
    if a[0] == "login":
        login()
    elif a[0] == "run":
        sys.exit(run(dry="--dry" in a) or 0)
