#!/usr/bin/env python3
"""Perspective-rectify a region of a reference photo into a straight-on texture.
usage: rectify.py SRC OUT W H x0,y0 x1,y1 x2,y2 x3,y3 [--flat]   (corners TL TR BR BL in source pixels)
--flat divides out the photo's broad lighting gradient (keeps markings and fine texture)."""
import sys, numpy as np
from PIL import Image, ImageFilter
def homog(src, dst):
    A = []
    for (x, y), (u, v) in zip(src, dst):
        A.append([x, y, 1, 0, 0, 0, -u * x, -u * y, -u]); A.append([0, 0, 0, x, y, 1, -v * x, -v * y, -v])
    _, _, V = np.linalg.svd(np.array(A, float)); H = V[-1].reshape(3, 3); return H / H[2, 2]
src, out, W, H = sys.argv[1], sys.argv[2], int(sys.argv[3]), int(sys.argv[4])
C = [tuple(map(float, p.split(','))) for p in sys.argv[5:9]]
im = Image.open(src).convert('RGB'); a = np.asarray(im).astype(float)
Hm = homog([(0, 0), (W, 0), (W, H), (0, H)], C)
ys, xs = np.mgrid[0:H, 0:W]; m = Hm @ np.stack([xs.ravel() + .5, ys.ravel() + .5, np.ones(W * H)])
u = m[0] / m[2]; v = m[1] / m[2]
u0 = np.clip(np.floor(u).astype(int), 0, a.shape[1] - 2); v0 = np.clip(np.floor(v).astype(int), 0, a.shape[0] - 2)
du = np.clip(u - u0, 0, 1)[:, None]; dv = np.clip(v - v0, 0, 1)[:, None]
c = a[v0, u0] * (1 - du) * (1 - dv) + a[v0, u0 + 1] * du * (1 - dv) + a[v0 + 1, u0] * (1 - du) * dv + a[v0 + 1, u0 + 1] * du * dv
img = Image.fromarray(c.reshape(H, W, 3).clip(0, 255).astype(np.uint8))
if '--flat' in sys.argv:
    b = np.asarray(img.filter(ImageFilter.GaussianBlur(max(W, H) / 10))).astype(float) + 1
    f = np.asarray(img).astype(float) / b * b.reshape(-1, 3).mean(0)
    img = Image.fromarray(f.clip(0, 255).astype(np.uint8))
img.save(out); print(out, img.size)
