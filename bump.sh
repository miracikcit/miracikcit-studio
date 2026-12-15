#!/bin/bash
# Naikkan versi supaya phone ambil fail terbaru: ./bump.sh
cd "$(dirname "$0")"
# 15 Dis 2026 (Mira, lakaran missed no. 4): ujian peraturan jadual posting (8 situasi, ../uji-jadual.mjs) WAJIB lulus sebelum versi dinaikkan.
# deploy.sh dan cara commit manual (CLAUDE.md Studio, Cara uji dan deploy no. 4) dua-dua lalu sini. Satu gagal = berhenti, tiada deploy.
[ -f ../uji-jadual.mjs ] || { echo "UJIAN PERATURAN TIADA (../uji-jadual.mjs): versi tak dinaikkan"; exit 1; }
UJI=$(node ../uji-jadual.mjs 2>&1) || { echo "$UJI" | grep -v "  ✓"; echo "UJIAN PERATURAN JADUAL GAGAL: versi tak dinaikkan, deploy berhenti"; exit 1; }
echo "$UJI" | tail -1
OLD=$(grep -o "version: '[^']*'" js/config.js | cut -d"'" -f2)
D=$(date +%Y.%m.%d); N=1
[[ "$OLD" == "$D-"* ]] && N=$(( ${OLD##*-} + 1 ))
NEW="$D-$N"
grep -rl -- "$OLD" index.html sw.js js/config.js | xargs sed -i '' "s/$OLD/$NEW/g"
echo "$OLD -> $NEW"
