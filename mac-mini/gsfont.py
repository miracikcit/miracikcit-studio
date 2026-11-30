#!/usr/bin/env python3
"""Fon Set Gaya untuk kerja Mac mini yang lukis dengan PIL (cover reel, teks hook Trial B). 30 Nov 2026.
Editor dan render video guna woff2 / Google Fonts terus; PIL perlukan TTF. `ttf(f, w, i)` muat turun TTF dari Google Fonts
sekali dan simpan dalam ~/MiracikcitTranscribe/fonts/gs/. Gagal (tiada internet, fon tak wujud) = None, pemanggil guna fon lalai."""
import os
import re
import urllib.parse
import urllib.request

DIR = os.path.join(os.path.expanduser("~/MiracikcitTranscribe"), "fonts", "gs")
REG = os.path.join(os.path.expanduser("~/MiracikcitTranscribe"), "final_sets.json")


def ttf(f, w=400, i=0):
    f = re.sub(r"[^A-Za-z0-9 ]", "", str(f or "")).strip()
    if not f:
        return None
    w, i = int(w or 400), 1 if i else 0
    p = os.path.join(DIR, f"{f.replace(' ', '')}-{w}{'i' if i else ''}.ttf")
    if os.path.exists(p) and os.path.getsize(p) > 1000:
        return p
    fam = urllib.parse.quote_plus(f)
    for q in (f"family={fam}:ital,wght@{i},{w}", f"family={fam}"):
        try:
            css = urllib.request.urlopen(urllib.request.Request(f"https://fonts.googleapis.com/css2?{q}", headers={"User-Agent": "Wget/1.21"}), timeout=20).read().decode()
            m = re.search(r"url\((https://[^)]+\.ttf)\)", css)
            if not m:
                continue
            data = urllib.request.urlopen(m.group(1), timeout=30).read()
            os.makedirs(DIR, exist_ok=True)
            with open(p, "wb") as fh:
                fh.write(data)
            return p
        except Exception:
            continue
    return None


def final_set(name):
    """Set Gaya yang dipakai satu video final (ditulis oleh render_draft.py --final, p45). Pulang {f, w, i, c} atau None."""
    import json
    try:
        reg = json.load(open(REG))
    except Exception:
        return None
    k = re.sub(r"[^a-z0-9]+", "", os.path.splitext(os.path.basename(str(name)))[0].lower())
    if k in reg:
        return reg[k]
    hit = [v for kk, v in reg.items() if len(kk) >= 6 and (k.startswith(kk) or kk.startswith(k))]
    return hit[0] if len(hit) == 1 else None
