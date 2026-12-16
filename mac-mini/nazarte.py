"""Nazarte API (Director). Kunci dalam Keychain: akaun miracikcit, servis nazarte-api.
Guna: python3 nazarte.py balance | models | tools
Dalam kod: from nazarte import call; call("get_balance")"""
import json, subprocess, sys, urllib.request

def key():
    return subprocess.check_output(["security", "find-generic-password", "-a", "miracikcit", "-s", "nazarte-api", "-w"], text=True).strip()

def rpc(method, params=None, timeout=90):
    body = json.dumps({"jsonrpc": "2.0", "id": 1, "method": method, "params": params or {}}).encode()
    req = urllib.request.Request("https://nazarte.my/mcp", body, {"Authorization": "Bearer " + key(), "Content-Type": "application/json"})
    return json.load(urllib.request.urlopen(req, timeout=timeout))

def call(name, **args):
    res = rpc("tools/call", {"name": name, "arguments": args})["result"]
    data = json.loads(res["content"][0]["text"])
    if res.get("isError"):
        raise RuntimeError(data.get("error") if isinstance(data, dict) else data)
    return data

if __name__ == "__main__":
    a = sys.argv[1] if len(sys.argv) > 1 else "balance"
    if a == "balance": print(call("get_balance"))
    elif a == "models": print(json.dumps(call("list_models"), indent=1, ensure_ascii=False))
    elif a == "tools": print(json.dumps([(t["name"], t.get("description","")[:160]) for t in rpc("tools/list")["result"]["tools"]], indent=1, ensure_ascii=False))
