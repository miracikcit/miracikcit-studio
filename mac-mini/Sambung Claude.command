#!/bin/bash
# Sambung Claude untuk worker Mac mini (token 1 tahun). Double-click fail ni dalam Finder.
cd "$HOME/MiracikcitTranscribe" || exit 1
T="$HOME/MiracikcitTranscribe/.claude_token"
LOG="$(mktemp -t claude-token)"
echo "== Sambung Claude untuk Mac mini =="
echo "Browser akan terbuka. Login (kalau diminta) dan tekan Authorize."
echo
script -q "$LOG" "$HOME/.local/bin/claude" setup-token
TOK="$(LC_ALL=C grep -aoE 'sk-ant-oat[0-9A-Za-z_-]{20,}' "$LOG" | tail -1)"
rm -f "$LOG"
if [ -z "$TOK" ]; then
  echo
  echo "Token tak dijumpai secara automatik. Copy token yang bermula sk-ant-oat di atas,"
  printf "kemudian tampal di sini (tak nampak bila ditampal) dan tekan Return: "
  read -rs TOK; echo
fi
TOK="$(printf '%s' "$TOK" | tr -d '[:space:]')"
case "$TOK" in sk-ant-*) ;; *) echo "Token tak sah. Cuba sekali lagi."; read -r -p "Tekan Return untuk tutup"; exit 1;; esac
umask 077; printf '%s' "$TOK" > "$T"; chmod 600 "$T"
OUT="$(cd /tmp && echo 'Balas OK sahaja' | "$HOME/MiracikcitTranscribe/bin/claude" -p --model haiku --tools "" --no-session-persistence --setting-sources "" 2>&1 | tail -1)"
echo
if printf '%s' "$OUT" | grep -qi "ok"; then echo "SIAP. Claude Mac mini dah bersambung (sah 1 tahun)."; else echo "Ujian gagal: $OUT"; fi
read -r -p "Tekan Return untuk tutup"
