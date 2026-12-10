#!/usr/bin/env python3
"""Free 3D models from Sketchfab for one video (models are sourced fresh per video, never saved into the skill).
Needs: the user's Sketchfab API token saved as a network secret for api.sketchfab.com (the proxy injects it), and the hosts
sketchfab.com, media.sketchfab.com, static.sketchfab.com, sketchfab-prod-media.s3.amazonaws.com allowed.

  python3 tools/qa/sketchfab_fetch.py search "<exact model name>" [more queries...]   -> candidates with licence, faces, uid, thumbnail
  python3 tools/qa/sketchfab_fetch.py get <part> <uid> [<uid> ...]                     -> models/<part>/<uid>.glb + thumb, credit added to models/CREDITS.md

Only licences usable in a monetised video are offered: CC Attribution (credit in the description) and CC0.
NonCommercial, NoDerivatives, ShareAlike and "Standard"/editorial licences are filtered out."""
import json, os, subprocess, sys, urllib.parse
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..'); OUT = os.path.join(ROOT, 'models')
OK = {'cc-by', 'cc0', 'by', 'cc by', 'cc attribution', 'cc0 public domain'}
def get(url):
    r = subprocess.run(['curl', '-s', '-m', '60', url], capture_output=True); return json.loads(r.stdout or b'{}')
def lic(r):
    L = r.get('license') or {}; return (L.get('label') or L.get('slug') or '') if isinstance(L, dict) else str(L)
def usable(r):
    l = lic(r).lower(); return ('attribution' in l or 'cc0' in l or 'public domain' in l) and not any(x in l for x in ('noncommercial', 'non-commercial', 'noderiv', 'sharealike', 'standard', 'editorial'))
def search(qs):
    for q in qs:
        d = get('https://api.sketchfab.com/v3/search?type=models&downloadable=true&count=24&q=' + urllib.parse.quote(q))
        rows = [r for r in d.get('results', []) if usable(r)]
        print(f'== {q}: {len(rows)} usable of {len(d.get("results", []))}')
        for r in rows[:12]:
            th = max((r.get('thumbnails') or {}).get('images', [{}]), key=lambda i: i.get('width', 0)).get('url', '')
            print(f"  {r['uid']}  {r['name'][:56]:56}  {lic(r)[:22]:22}  faces {r.get('faceCount')}  by {r.get('user', {}).get('username')}  {th}")
def fetch(part, uids):
    d0 = os.path.join(OUT, part); os.makedirs(d0, exist_ok=True); cred = []
    for uid in uids:
        m = get(f'https://api.sketchfab.com/v3/models/{uid}')
        if not usable(m): print(uid, 'skipped: licence', lic(m)); continue
        dl = get(f'https://api.sketchfab.com/v3/models/{uid}/download'); g = dl.get('glb') or dl.get('gltf')
        if not g: print(uid, 'no download:', str(dl)[:120]); continue
        ext = 'glb' if dl.get('glb') else 'zip'; f = os.path.join(d0, f'{uid}.{ext}')
        subprocess.run(['curl', '-s', '-m', '600', '-o', f, g['url']], check=True)
        th = max((m.get('thumbnails') or {}).get('images', [{}]), key=lambda i: i.get('width', 0)).get('url')
        if th: subprocess.run(['curl', '-s', '-m', '60', '-o', os.path.join(d0, f'{uid}_thumb.jpg'), th])
        user = m.get('user', {}); c = f'"{m["name"]}" by {user.get("displayName") or user.get("username")} ({m.get("viewerUrl")}), {lic(m)}'
        cred.append(c); print('got', f, os.path.getsize(f) // 1024, 'KB |', c)
    if cred:
        with open(os.path.join(OUT, 'CREDITS.md'), 'a') as fh: fh.write(''.join(f'- {c}\n' for c in cred))
if __name__ == '__main__':
    a = sys.argv[1:]
    if not a: print(__doc__); sys.exit(1)
    search(a[1:]) if a[0] == 'search' else fetch(a[1], a[2:])
