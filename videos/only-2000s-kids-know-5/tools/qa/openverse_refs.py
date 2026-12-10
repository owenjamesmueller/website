#!/usr/bin/env python3
"""Reference photos via Openverse image search (Flickr/Wikimedia CC images; any licence is fine for *reference only*, never shown in the video):
  python3 -I tools/qa/openverse_refs.py <part> <max> "query 1" ["query 2" ...]  -> refs/<part>/ov_<n>.jpg + SOURCES.md"""
import json, os, subprocess, sys, time, urllib.parse
part, mx, qs = sys.argv[1], int(sys.argv[2]), sys.argv[3:]
root = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'refs', part); os.makedirs(root, exist_ok=True)
seen, n = set(), len([f for f in os.listdir(root) if f.startswith('ov_')]); src = open(os.path.join(root, 'SOURCES.md'), 'a')
for q in qs:
    for page in (1, 2):
        u = 'https://api.openverse.org/v1/images/?' + urllib.parse.urlencode({'q': q, 'page_size': 20, 'page': page})
        r = subprocess.run(['curl', '-sfL', '-m', '40', u], capture_output=True); time.sleep(1.5)
        try: res = json.loads(r.stdout)['results']
        except Exception: print('fail', q, page); continue
        for it in res:
            if n >= mx: break
            if it['id'] in seen: continue
            seen.add(it['id']); f = os.path.join(root, f'ov_{n:02d}.jpg')
            img = it.get('thumbnail') if (it.get('width') or 2000) > 1600 else it['url']
            subprocess.run(['curl', '-sfL', '-m', '40', '-o', f, it['url']]); time.sleep(0.6)
            if not os.path.exists(f) or os.path.getsize(f) < 15000: subprocess.run(['curl', '-sfL', '-m', '40', '-o', f, f"https://api.openverse.org/v1/images/{it['id']}/thumb/?full_size=true"]); time.sleep(0.6)
            if not os.path.exists(f) or os.path.getsize(f) < 9000: 
                if os.path.exists(f): os.remove(f)
                continue
            src.write(f"- ov_{n:02d}.jpg: {it.get('title')} by {it.get('creator')} ({it.get('license')} {it.get('license_version')}) {it.get('foreign_landing_url')}\n"); n += 1
print(part, 'now', n, 'openverse refs')
