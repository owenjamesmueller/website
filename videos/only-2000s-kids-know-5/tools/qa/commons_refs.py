#!/usr/bin/env python3
"""Reference photos from Wikimedia Commons (free licences, served to scripts):
  python3 -I tools/qa/commons_refs.py <part> <max> "Category:A" ["Category:B" ...]   -> refs/<part>/cm_<n>.jpg + refs/<part>/SOURCES.md
Searches each category and its direct subcategories; 1280 px thumbs; polite (1 req/s, honest user agent)."""
import json, os, subprocess, sys, time, urllib.parse
UA = 'peachworld-refs/1.0 (reference photo research; one-off script)'
def api(**q):
    q.update(format='json'); u = 'https://commons.wikimedia.org/w/api.php?' + urllib.parse.urlencode(q)
    for i in range(5):
        r = subprocess.run(['curl', '-s', '-m', '40', '-A', UA, u], capture_output=True); time.sleep(1.2)
        try: return json.loads(r.stdout)
        except Exception: time.sleep(4 * (i + 1))
    return {}
def members(cat, typ):
    out, cont = [], {}
    while True:
        d = api(action='query', list='categorymembers', cmtitle=cat, cmtype=typ, cmlimit=500, **cont)
        out += [m['title'] for m in d.get('query', {}).get('categorymembers', [])]
        if 'continue' not in d: return out
        cont = {'cmcontinue': d['continue']['cmcontinue']}
part, mx, cats = sys.argv[1], int(sys.argv[2]), sys.argv[3:]
root = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'refs', part); os.makedirs(root, exist_ok=True)
files = []
for c in cats:
    files += members(c, 'file')
    for s in members(c, 'subcat')[:12]: files += members(s, 'file')
files = [f for f in dict.fromkeys(files) if f.lower().endswith(('.jpg', '.jpeg', '.png'))]
print(part, len(files), 'files'); n = 0; src = open(os.path.join(root, 'SOURCES.md'), 'a')
for i in range(0, len(files), 40):
    if n >= mx: break
    d = api(action='query', titles='|'.join(files[i:i + 40]), prop='imageinfo', iiprop='url|extmetadata', iiurlwidth=1280)
    for p in d.get('query', {}).get('pages', {}).values():
        if n >= mx: break
        ii = (p.get('imageinfo') or [{}])[0]; u = ii.get('thumburl') or ii.get('url')
        if not u: continue
        lic = ii.get('extmetadata', {}).get('LicenseShortName', {}).get('value', '?')
        f = os.path.join(root, f'cm_{n:02d}.jpg'); subprocess.run(['curl', '-s', '-m', '60', '-A', UA, '-o', f, u]); time.sleep(1)
        if os.path.getsize(f) < 8000: os.remove(f); continue
        src.write(f'- cm_{n:02d}.jpg: {p["title"]} ({lic}) {ii.get("descriptionurl", "")}\n'); n += 1
print(part, 'saved', n)
