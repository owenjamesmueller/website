#!/usr/bin/env python3
"""Pull product photos from review pages into refs/<part>/ (public pages that load without a bot wall; no scraping tricks).
usage: python3 tools/harvest_refs.py <part> <page-url> [<page-url> ...]"""
import sys, re, os, subprocess, hashlib, html
part, pages = sys.argv[1], sys.argv[2:]
out = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'refs', part); os.makedirs(out, exist_ok=True)
seen = set()
def get(u):
    r = subprocess.run(['curl', '-s', '-L', '-m', '30', '-A', 'Mozilla/5.0', u], capture_output=True); return r.stdout
for p in pages:
    h = get(p).decode('utf8', 'ignore')
    urls = set()
    for m in re.finditer(r'https?://[^"\'\s<>()]+?\.(?:jpe?g|png|webp)', h, re.I): urls.add(html.unescape(m.group(0)))
    for u in sorted(urls):
        if 'futurecdn' in u: u = re.sub(r'-\d+-\d+\.(jpg|png|webp)$', r'.\1', u)                  # Tom's: full-size original
        u = re.sub(r'-\d{2,4}x\d{2,4}(\.\w+)$', r'\1', u)                                          # WordPress: strip the -WxH size suffix (gallery thumbs -> originals)
        if any(k in u.lower() for k in ('logo', 'avatar', 'icon', 'banner', 'sprite', '/ads', 'award', 'badge', 'author', 'gravatar', 'black-friday', 'sidebar', 'worth-buying', 'featured', 'thumb')): continue
        if u in seen: continue
        seen.add(u); b = get(u)
        if len(b) < 25000: continue                                                                 # skip tiny UI images
        ext = u.rsplit('.', 1)[-1].split('?')[0].lower(); fn = os.path.join(out, hashlib.md5(u.encode()).hexdigest()[:10] + '.' + ext)
        open(fn, 'wb').write(b)
print(part, len(os.listdir(out)), 'files')
