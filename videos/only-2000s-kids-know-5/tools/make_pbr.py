#!/usr/bin/env python3
"""Procedural, tileable PBR maps (normal + roughness) so materials have real micro-surface: powder-coated steel,
brushed aluminium, textured plastic, plus see-through hex perforation for the case mesh. Writes assets/tex/pbr_*.png."""
import numpy as np
from PIL import Image
from scipy import ndimage as ndi
rng = np.random.default_rng(11); N = 1024
def tile_noise(scale, sigma):           # tileable gaussian noise
    a = rng.standard_normal((N, N)); a = ndi.gaussian_filter(a, sigma, mode='wrap'); a = (a - a.mean()) / (a.std() + 1e-9); return a
def normal_from_height(h, strength):
    gx = (np.roll(h, -1, 1) - np.roll(h, 1, 1)) * strength; gy = (np.roll(h, -1, 0) - np.roll(h, 1, 0)) * strength
    n = np.stack([-gx, -gy, np.ones_like(h)], -1); n /= np.linalg.norm(n, axis=-1, keepdims=True); return ((n * 0.5 + 0.5) * 255).astype(np.uint8)
def save(a, f): Image.fromarray(a).save('assets/tex/' + f); print(f)
# powder coat: orange-peel bumps + fine grain
h = tile_noise(1, 6) * 0.7 + tile_noise(1, 1.4) * 0.3
save(normal_from_height(h, 0.9), 'pbr_powder_n.png'); save(np.clip(170 + h * 18, 0, 255).astype(np.uint8), 'pbr_powder_r.png')
# brushed aluminium: long streaks along x
a = rng.standard_normal((N, N)); a = ndi.gaussian_filter1d(a, 60, axis=1, mode='wrap'); a = ndi.gaussian_filter1d(a, 0.7, axis=0, mode='wrap'); a = (a - a.mean()) / a.std()
save(normal_from_height(a, 0.6), 'pbr_brushed_n.png'); save(np.clip(95 + a * 22, 0, 255).astype(np.uint8), 'pbr_brushed_r.png')
# textured (EDM) plastic: fine stipple
p = tile_noise(1, 1.1) * 0.8 + tile_noise(1, 3) * 0.2
save(normal_from_height(p, 1.6), 'pbr_plastic_n.png'); save(np.clip(200 + p * 14, 0, 255).astype(np.uint8), 'pbr_plastic_r.png')
# hex perforation (alpha: white = metal, black = hole) and its normal (rounded hole edges)
yy, xx = np.mgrid[0:N, 0:N].astype(np.float32); cell = N / 32; r = cell * 0.36
d = np.full((N, N), 1e9, np.float32)
for j in range(-1, 34):
    for i in range(-1, 34):
        cx = i * cell + (cell / 2 if j % 2 else 0); cy = j * cell * 0.866
        d = np.minimum(d, np.hypot(((xx - cx + N / 2) % N) - N / 2, ((yy - cy + N / 2) % N) - N / 2))
alpha = np.clip((d - r) / 1.5 + 0.5, 0, 1); save((alpha * 255).astype(np.uint8), 'pbr_perf_a.png')
save(normal_from_height(ndi.gaussian_filter(alpha, 2, mode='wrap') * 3, 1.0), 'pbr_perf_n.png')
