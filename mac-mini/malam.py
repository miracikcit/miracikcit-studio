"""Tetingkap malam untuk kerja hard disk PERTAMA (6 Dis 2026, Mira setuju).

Kerja LATAR worker yang sentuh PERTAMA (posted.run, rawfoot.quick, pertama.quick, gambar.quick,
salinan brlib.disk_run) hanya jalan 2:00-4:00 pagi, supaya cakera boleh tidur siang.
Butang yang Mira tekan dalam Studio (salin balik raw, Simpan ke PERTAMA sekarang, peta PERTAMA,
pindah fail) TAK terkesan: kerja job tu jalan serta-merta macam biasa.
MALAM_SEMUA=1 (env) = sentiasa benar, untuk ujian sahaja."""
import os
import time

MULA, TAMAT = 2, 4      # jam tempatan [MULA, TAMAT)


def ok(now=None):
    if os.environ.get("MALAM_SEMUA"):
        return True
    h = time.localtime(now).tm_hour
    return MULA <= h < TAMAT
