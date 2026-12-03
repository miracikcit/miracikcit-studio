"""Semak login Claude Mac mini (29 Nov 2026). Setiap 3 jam, 0 token (guna `claude auth status`).
Terlog keluar -> push ke phone Mira (maksimum sekali setiap 20 jam). Token 1 tahun hampir tamat -> peringatan."""
import json, logging, os, subprocess, threading, time

log = logging.getLogger("worker")
HOME = os.path.dirname(os.path.abspath(__file__))
TOKEN = os.path.join(HOME, ".claude_token")
EVERY, NAG = 3 * 3600, 20 * 3600
ST = {"at": 0, "push": 0, "busy": False}
FIX = "Di Mac mini, double-click 'Sambung Claude' dalam folder MiracikcitTranscribe"


def logged_in(W):
    cli = W.find_tool("claude", [])
    r = subprocess.run([cli, "auth", "status"], capture_output=True, text=True, timeout=60, cwd="/tmp")
    try:
        if json.loads(r.stdout or "{}").get("loggedIn"):
            return True
    except Exception:
        pass
    if os.path.isfile(TOKEN):   # token 1 tahun: pastikan dengan panggilan kecil (haiku, beberapa ratus token)
        r = subprocess.run([cli, "-p", "Balas OK", "--model", "haiku", "--tools", "", "--no-session-persistence",
                            "--setting-sources", "", "--output-format", "json", "--strict-mcp-config"], capture_output=True, text=True, timeout=120, cwd="/tmp")  # 3 Dis: hadkan MCP.
        try:
            return not json.loads(r.stdout).get("is_error")
        except Exception:
            return False
    return False


def _run(sheet, W):
    try:
        ok = logged_in(W)
        now = time.time()
        if not ok and now - ST["push"] > NAG:
            ST["push"] = now
            log.warning("Claude Mac mini terlog keluar")
            W.push_send(sheet, "Claude Mac mini terlog keluar", FIX + ". Tanpa ni, cadangan Claude (pecahan VO, hook trial) tak jalan.")
        elif ok and os.path.isfile(TOKEN):
            days = (now - os.path.getmtime(TOKEN)) / 86400
            if days > 335 and now - ST["push"] > 7 * 86400:
                ST["push"] = now
                W.push_send(sheet, "Token Claude Mac mini hampir tamat", "Tinggal %d hari. %s." % (max(0, 365 - int(days)), FIX))
    except Exception as e:
        log.warning("semak login Claude gagal: %s", e)
    finally:
        ST["busy"] = False


def quick(sheet, W):
    if ST["busy"] or time.time() - ST["at"] < EVERY:
        return
    ST.update(at=time.time(), busy=True)
    threading.Thread(target=_run, args=(sheet, W), daemon=True).start()
