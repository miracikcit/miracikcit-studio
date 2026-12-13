#!/bin/bash
# Tutup semua app sebelum restart 6 pagi (7 Dis 2026, Mira). Restart Isnin 7 Dis 8:00 tak jadi, kerja launchd tertahan.
#   tutup_app.sh             tutup semua app (launchd com.miracikcit.tutupapp, Isnin 5:55; restart dibuat pmset 6:00)
#   tutup_app.sh --restart   tutup app lain, minta restart, kemudian tutup Claude
#   tutup_app.sh --uji <bundle id>   tutup satu app sahaja
# Quit biasa dulu. Selepas 60 s hanya Claude dan Terminal dipaksa (tiada dokumen belum simpan). App lain TAK dipaksa.
LOG="$HOME/MiracikcitTranscribe/logs/tutup_app.log"
q() { /usr/bin/osascript -l JavaScript - "$@" <<'J'
ObjC.import('AppKit');
function run(a){const mode=a[0],only=a.slice(1),out=[],L=$.NSWorkspace.sharedWorkspace.runningApplications;
for(let i=0;i<L.count;i++){const p=L.objectAtIndex(i),id=ObjC.unwrap(p.bundleIdentifier)||'';
if(p.activationPolicy!=0||id==='com.apple.finder')continue;
if(mode==='quit-lain'?id==='com.anthropic.claudefordesktop':only.length&&!only.includes(id))continue;
if(mode==='senarai'){out.push(id);continue}
out.push(id+':'+(mode==='paksa'?p.forceTerminate:p.terminate))}
return out.join(' ')}
J
}
log() { echo "$(date '+%d/%m %H:%M:%S') $*" | tee -a "$LOG"; }
C=com.anthropic.claudefordesktop; T=com.apple.Terminal
case "$1" in
  --uji) log "uji: $(q quit "$2")";;
  --restart)
    log "quit: $(q quit-lain)"; sleep 60; log "paksa: $(q paksa $T)"; sleep 3; log "masih buka: $(q senarai)"
    log "restart: $(/usr/bin/osascript -e 'tell application "System Events" to restart' 2>&1)"
    sleep 20; log "paksa: $(q paksa $C)";;
  "") log "quit: $(q quit)"; sleep 60; log "paksa: $(q paksa $C $T)"; sleep 3; log "masih buka: $(q senarai)"
      # 10 Dis 2026 (Mira): app dah tutup = buang cache Chrome / WhatsApp sebelum restart
      pgrep -xq "Google Chrome" || rm -rf "$HOME/Library/Caches/Google/Chrome/"*/Cache "$HOME/Library/Caches/Google/Chrome/"*/"Code Cache"
      pgrep -xq WhatsApp || rm -rf "$HOME/Library/Caches/net.whatsapp.WhatsApp/"*
      log "cache Chrome / WhatsApp dibuang";;
  *) echo "arahan tak dikenali"; exit 2;;
esac
