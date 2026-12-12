#!/usr/bin/env python3
"""Simpan dokumen HTML yang Claude buat ke Library Studio (tab Reference). 0 token.

    python3 ~/MiracikcitTranscribe/library.py add <id> "<fail.html>" --t "Tajuk" [--d "satu baris"] [--k Research] [--date YYYY-MM-DD] [--url "<link artifact>"]
    python3 ~/MiracikcitTranscribe/library.py list

- Gambar tempatan dalam HTML (src, termasuk src="img/${...}.jpg" yang dibina skrip) ditanam terus, jadi satu fail lengkap.
- Fail ke Drive EDITOR PWA/_library (TIDAK dikongsi; Studio baca melalui ed_chunk dengan kod Mira). JANGAN letak dokumen dalam repo: repo umum.
- Doc Studio library/<id> {t, d, k jenis, date, url, fid}. `add` dengan id sama = ganti dengan versi baru.
"""
import argparse, base64, json, mimetypes, os, re, sys, tempfile, time

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import edpwa


def data_uri(p):
    return "data:%s;base64,%s" % (mimetypes.guess_type(p)[0] or "application/octet-stream", base64.b64encode(open(p, "rb").read()).decode())


def inline(path):
    root = os.path.dirname(os.path.abspath(path))
    html = open(path, encoding="utf-8").read()
    files = {}
    for d, _, fs in os.walk(root):
        for f in fs:
            if re.search(r"\.(jpe?g|png|webp|gif|svg)$", f, re.I):
                files[os.path.relpath(os.path.join(d, f), root)] = os.path.join(d, f)
    used = {}
    for rel, p in files.items():   # src tetap
        html, n = re.subn(r'(src=["\'])(?:\./)?' + re.escape(rel) + r'(["\'])', lambda m: m.group(1) + data_uri(p) + m.group(2), html)
    # src dibina skrip: peta laluan -> data, ditukar masa elemen img muncul
    # (hanya gambar yang bermula dengan bahagian tetap laluan tu, cth img/; gambar lain dalam folder tak ikut)
    pre = {m for m in re.findall(r'src=\\?["\'](?:\./)?([^"\'$]*)\$\{', html) if m}
    if pre:
        used = {rel: data_uri(p) for rel, p in files.items() if rel.startswith(tuple(pre))}
    if used:
        js = ("<script>(()=>{const M=%s;const f=i=>{const s=(i.getAttribute('src')||'').replace(/^\\.\\//,'');if(M[s])i.src=M[s]};"
              "new MutationObserver(L=>L.forEach(m=>m.addedNodes.forEach(n=>{if(n.nodeType!==1)return;if(n.tagName==='IMG')f(n);"
              "n.querySelectorAll('img').forEach(f)}))).observe(document,{childList:true,subtree:true})})()</script>" % json.dumps(used))
        html = re.sub(r"(<head[^>]*>)", lambda m: m.group(1) + js, html, count=1, flags=re.I)
    return html


def main():
    ap = argparse.ArgumentParser()
    sp = ap.add_subparsers(dest="cmd", required=True)
    sp.add_parser("list")
    a = sp.add_parser("add")
    a.add_argument("id"); a.add_argument("file"); a.add_argument("--t", required=True)
    for k in ("--d", "--k", "--url", "--date"):
        a.add_argument(k, default="")
    o = ap.parse_args()
    if o.cmd == "list":
        for x in edpwa.call("pull", since=0)["docs"]:
            if x["p"].startswith("library/") and x.get("d"):
                print(x["p"][8:], "|", x["d"]["t"], "|", x["d"].get("date", ""))
        return
    if not re.fullmatch(r"[a-z0-9-]+", o.id):
        sys.exit("id: huruf kecil, nombor dan - sahaja")
    old = edpwa.call("dget", path="library/" + o.id).get("doc") or {}
    with tempfile.TemporaryDirectory() as td:
        p = os.path.join(td, o.id + ".html")
        open(p, "w", encoding="utf-8").write(inline(o.file))
        parent = edpwa.call("dpath", base="studio", path=["EDITOR PWA", "_library"])["id"]
        fid = edpwa.upload(p, parent, o.id + ".html")
        mb = os.path.getsize(p) / 1e6
    now = int(time.time() * 1000)
    doc = {"t": o.t, "d": o.d, "k": o.k, "url": o.url, "date": o.date or time.strftime("%Y-%m-%d"), "fid": fid,
           "created": old.get("created") or now, "updated": now}
    edpwa.call("dset", path="library/" + o.id, data=doc)
    if old.get("fid"):
        edpwa.call("dtrash", id=old["fid"])
    print("OK library/%s %.1f MB fid %s" % (o.id, mb, fid))


if __name__ == "__main__":
    main()
