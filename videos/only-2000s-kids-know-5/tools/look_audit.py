#!/usr/bin/env python3
"""AI-look audit on rendered 3D frames (SKILL §4b). Usage: python3 tools/look_audit.py tools/shots/f_*.png
Per frame: how much of the height the subject fills, clipped whites (bloom on non-emitters), crushed blacks,
and the light ratio between the subject's bright and dark side (flat frontal light ~1.0). Flags anything outside the limits."""
import sys
import numpy as np
from PIL import Image

LIM = dict(fill=(0.55, 1.0), clip=(0, 0.001), crush=(0, 0.25), ratio=(1.35, 99))
bad_total = 0
for f in sys.argv[1:]:
    a = np.asarray(Image.open(f).convert('RGB').resize((540, 960)), dtype=np.float32)
    y = 0.2126 * a[..., 0] + 0.7152 * a[..., 1] + 0.0722 * a[..., 2]
    # the subject = where there is detail (edges); a smooth lit floor or gradient background is not subject
    gx = np.abs(np.diff(y, axis=1, prepend=y[:, :1])); gy = np.abs(np.diff(y, axis=0, prepend=y[:1]))
    edge = (gx + gy) > 14
    rows = np.where(edge.mean(1) > 0.06)[0]; cols = np.where(edge.mean(0) > 0.06)[0]
    bg = np.percentile(y, 20); subj = y > bg + 18
    fill = (rows[-1] - rows[0] + 1) / y.shape[0] if len(rows) else 0
    hot = np.max(a, axis=2) > 245
    # glow on a non-emitter is a big blown patch; a real specular glint is a thin line or dot: erode 2 px so glints vanish
    er = hot.copy()
    for dy in (-2, -1, 1, 2):
        er &= np.roll(hot, dy, 0)
    for dx in (-2, -1, 1, 2):
        er &= np.roll(hot, dx, 1)
    clip = float(er.mean()); crush = float((y < 3).mean())
    if len(rows) and len(cols):
        box = y[rows[0]:rows[-1] + 1, cols[0]:cols[-1] + 1]; m = subj[rows[0]:rows[-1] + 1, cols[0]:cols[-1] + 1]
        v = box[m]; ratio = float(np.percentile(v, 90) / max(np.percentile(v, 25), 1)) if v.size else 0
    else: ratio = 0
    got = dict(fill=fill, clip=clip, crush=crush, ratio=ratio)
    bad = [k for k, (lo, hi) in LIM.items() if not lo <= got[k] <= hi]; bad_total += len(bad)
    if "clip" in bad:   # save the blown patches in magenta next to the frame: lit RGB, screens and LEDs are real emitters (fine if they keep some colour); a glowing cooler, badge or panel is a bug
        m = np.asarray(Image.open(f).convert('RGB').resize((540, 960))).copy(); m[er] = [255, 0, 255]; Image.fromarray(m).save(f.rsplit('.', 1)[0] + '_hot.png')
    print(f"{f}: fill {fill:.0%}  blown patches {clip:.2%}  crushed {crush:.0%}  light ratio {ratio:.2f}" + ("   FLAG: " + ", ".join(bad) if bad else "   ok"))
print("FLAGS", bad_total)
