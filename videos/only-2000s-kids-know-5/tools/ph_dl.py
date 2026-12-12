# Poly Haven (CC0) downloader: python3 tools/ph_dl.py models=a,b textures=c hdris=d  -> assets/env/...
import json, os, sys, subprocess
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "assets", "env")
def get(u, p):
    if os.path.exists(p): return
    os.makedirs(os.path.dirname(p), exist_ok=True); subprocess.run(["curl", "-sfL", "-o", p, u], check=True)
def files(n): return json.loads(subprocess.run(["curl", "-sfL", f"https://api.polyhaven.com/files/{n}"], check=True, capture_output=True).stdout)
a = dict(x.split("=", 1) for x in sys.argv[1:]); RES = a.get("res", "1k")
for n in filter(None, a.get("models", "").split(",")):
    g = files(n)["gltf"]["1k"]["gltf"]; d = f"{OUT}/models/{n}"; get(g["url"], f"{d}/{n}.gltf")
    for rel, inc in g.get("include", {}).items(): get(inc["url"], f"{d}/{rel}")
    print("model", n, flush=True)
for n in filter(None, a.get("textures", "").split(",")):
    f = files(n)
    for m in ("Diffuse", "nor_gl", "Rough", "arm"):
        if m in f and RES in f[m]: get(f[m][RES]["jpg"]["url"], f"{OUT}/textures/{n}/{m}.jpg")
    print("tex", n, flush=True)
for n in filter(None, a.get("hdris", "").split(",")):
    get(files(n)["hdri"]["1k"]["hdr"]["url"], f"{OUT}/hdri/{n}_1k.hdr"); print("hdri", n, flush=True)
