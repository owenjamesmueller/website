#!/usr/bin/env python3
"""Tangent-space normal map from a straight-on product photo (fine relief only: SMDs, traces, prints, fins).
usage: photo_normal.py in.jpg out.png [strength]"""
import sys, numpy as np
from PIL import Image, ImageFilter
src, out = sys.argv[1], sys.argv[2]; k = float(sys.argv[3]) if len(sys.argv) > 3 else 2.5
g = Image.open(src).convert('L'); a = np.asarray(g).astype(float) / 255
lo = np.asarray(g.filter(ImageFilter.GaussianBlur(6))).astype(float) / 255
h = a - lo                                                     # high-pass: keep detail, drop the photo's lighting gradient
dx = np.zeros_like(h); dy = np.zeros_like(h); dx[:, 1:-1] = (h[:, 2:] - h[:, :-2]) / 2; dy[1:-1] = (h[2:] - h[:-2]) / 2
n = np.dstack([-dx * k, dy * k, np.ones_like(h)]); n /= np.linalg.norm(n, axis=2, keepdims=True)
Image.fromarray(((n * 0.5 + 0.5) * 255).astype(np.uint8)).save(out); print(out)
