#!/usr/bin/env python3
"""AI EDITOR (Studio, 4 Dis 2026): hantar rancangan satu produk ke Studio.

  python3 ~/MiracikcitTranscribe/aied_seed.py "<folder projek AI>"     # cth .../06. AI/AI Ecowin Seashell

Folder projek mesti ada plan.json (lines, vids, imgs, bank) dan suara-raw.mp3.
Gambar AI (dari folder bank) dikecilkan ke JPEG 1280 px, dimuat naik bersama mp3 ke Drive
"AI EDITOR/<nama>", kemudian doc aied/<id> ditulis. Pilihan Mira (aisel/<id>) TAK disentuh.
Muat naik semula hanya fail yang berubah (cache drive.json dalam folder projek).
"""
import hashlib, json, os, subprocess, sys, tempfile, time

HOME = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HOME)
import worker  # noqa: E402

cfg = json.load(open(os.path.join(HOME, "config.json")))


class Sheet:
    def call(self, action, **kw):
        import urllib.request
        body = json.dumps(dict(kw, key=cfg["key"], action=action)).encode()
        req = urllib.request.Request(cfg["sheet_url"], data=body, headers={"Content-Type": "application/json"})
        with urllib.request.urlopen(req, timeout=120) as r:
            out = json.loads(r.read().decode())
        if not out.get("ok"):
            raise RuntimeError(str(out.get("error")))
        return out


def md5(p):
    h = hashlib.md5()
    with open(p, "rb") as f:
        for b in iter(lambda: f.read(1 << 20), b""):
            h.update(b)
    return h.hexdigest()


def main(proj):
    plan = json.load(open(os.path.join(proj, "plan.json")))
    sheet = Sheet()
    cache_p = os.path.join(proj, "drive.json")
    cache = json.load(open(cache_p)) if os.path.exists(cache_p) else {}
    folder = cache.get("_folder") or sheet.call("dpath", base="studio", path=["AI EDITOR", plan["name"]], share=True)["id"]
    cache["_folder"] = folder

    def up(path, name, kind, dest=None):
        h = md5(path)
        c = cache.get(name)
        if c and c.get("md5") == h:
            return c["id"]
        fid = worker.drive_upload(sheet, path, dest or folder, name) + "~" + kind
        cache[name] = {"id": fid, "md5": h}
        json.dump(cache, open(cache_p, "w"), indent=1)
        print("naik", name)
        return fid

    tmp = tempfile.mkdtemp(prefix="aied-")
    imgs = []
    for im in plan["imgs"]:
        src = os.path.join(plan["bank"], im["file"])
        jpg = os.path.join(tmp, os.path.splitext(im["file"])[0] + ".jpg")
        subprocess.run(["sips", "-s", "format", "jpeg", "-s", "formatOptions", "82", "-Z", "1280", src, "--out", jpg],
                       check=True, capture_output=True)
        imgs.append(dict({k: v for k, v in im.items() if k != "file"}, id=up(jpg, os.path.basename(jpg), "i"), file=im["file"]))
    # 19 Dis 2026 (Mira: storyboard AI semua tiada suara): Drive tolak (403) <audio> terus dari link uc?export=download,
    # jadi mp3 kini dalam EDITOR PWA/_ai dan app ambil melalui Apps Script ed_chunk (cara sama tab VO, _vo).
    if "_aifolder" not in cache:
        cache["_aifolder"] = sheet.call("dpath", base="studio", path=["EDITOR PWA", "_ai"])["id"]
    audio = up(os.path.join(proj, "suara-raw.mp3"), "pwa-" + plan["id"] + "-suara.mp3", "a", cache["_aifolder"])
    doc = {k: plan[k] for k in ("name", "src", "dur", "lines", "vids")}
    for k in ("shots", "khas", "vo5", "sbNote", "short", "foot"):   # 18 Dis 2026: senarai shoot + skrip VO VID 5 dalam storyboard
        if plan.get(k):
            doc[k] = plan[k]
    doc.update(imgs=imgs, audio=audio, proj=proj, status=plan.get("status", "semak"), updated=int(time.time() * 1000))
    sheet.call("dset", path="aied/" + plan["id"], data=doc)
    json.dump(cache, open(cache_p, "w"), indent=1)
    print("OK aied/" + plan["id"], len(imgs), "gambar,", len(doc["lines"]), "ayat,", len(doc["vids"]), "video")


if __name__ == "__main__":
    if len(sys.argv) < 2:
        sys.exit(__doc__)
    main(sys.argv[1])
