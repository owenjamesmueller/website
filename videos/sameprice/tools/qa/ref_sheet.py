#!/usr/bin/env python3
"""Contact sheet of refs/<part>/ (sorted filenames, index-labelled); flags likely charts (flat white/light backgrounds with few colours) by renaming to .chart.
usage: python3 tools/ref_sheet.py <part> [--nochart]"""
import sys, os, glob
from PIL import Image, ImageDraw, ImageStat
part = sys.argv[1]; d = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'refs', part)
import numpy as np
def is_chart(im):   # benchmark charts / screenshots: big pure-white areas + flat runs, or very few colours
    a = np.asarray(im.convert('RGB').resize((128, 128))).astype(int)
    white = (a >= 245).all(2).mean(); flat = (np.abs(np.diff(a, axis=1)).sum(2) == 0).mean(); cols = len(np.unique(a.reshape(-1, 3), axis=0))
    return cols < 1000 or (white > 0.3 and flat > 0.55)
HS = []
def dup(im):        # near-duplicate (same photo at another size/URL)
    h = np.asarray(im.convert('L').resize((16, 16))).astype(int); h = (h > h.mean()).ravel()
    if any((h != g).sum() < 12 for g in HS): return True
    HS.append(h); return False
fs = []
for f in sorted(glob.glob(d + '/*')):
    if f.endswith(('.chart', '_sheet.jpg')): continue
    try: im = Image.open(f); im.load()
    except Exception: os.rename(f, f + '.chart'); continue
    if '--nochart' not in sys.argv and (is_chart(im) or min(im.size) < 360): os.rename(f, f + '.chart'); continue
    if dup(im): os.rename(f, f + '.chart'); continue
    fs.append((f, im))
C, W, H = 8, 240, 170; rows = (len(fs) + C - 1) // C
sheet = Image.new('RGB', (C * W, max(1, rows) * H), (30, 30, 30)); dr = ImageDraw.Draw(sheet)
for i, (f, im) in enumerate(fs):
    t = im.convert('RGB'); t.thumbnail((W - 6, H - 6)); x, y = (i % C) * W, (i // C) * H
    sheet.paste(t, (x + 3, y + 3)); dr.rectangle((x + 3, y + 3, x + 40, y + 24), fill=(0, 0, 0)); dr.text((x + 7, y + 7), str(i), fill=(255, 220, 120))
out = os.path.join(d, '_sheet.jpg'); sheet.save(out, quality=82); print(part, len(fs), 'photos ->', out)
