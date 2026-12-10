#!/usr/bin/env python3
"""Crop white-background product photos to the object, cut an alpha silhouette, save textures to assets/tex/."""
import numpy as np, sys
from PIL import Image, ImageFilter
from pathlib import Path
REF = Path(__file__).resolve().parent.parent / "refs/hi"; OUT = Path(__file__).resolve().parent.parent / "assets/tex"
def cut(src, out, thr=242, pad=0, maxw=2048):
    im = Image.open(REF / src).convert("RGB"); a = np.asarray(im).astype(int)
    fg = (a.min(2) < thr)
    m = Image.fromarray((fg * 255).astype(np.uint8)).filter(ImageFilter.MaxFilter(3)).filter(ImageFilter.MinFilter(5)).filter(ImageFilter.MaxFilter(3))
    fgm = np.asarray(m) > 0
    ys, xs = np.where(fgm); box = (xs.min() - pad, ys.min() - pad, xs.max() + 1 + pad, ys.max() + 1 + pad)
    rgba = im.convert("RGBA"); rgba.putalpha(m.filter(ImageFilter.GaussianBlur(0.8))); rgba = rgba.crop(box)
    if rgba.width > maxw: rgba = rgba.resize((maxw, round(rgba.height * maxw / rgba.width)), Image.LANCZOS)
    rgba.save(OUT / out); print(out, box, rgba.size)
if __name__ == "__main__":
    cut("nw_20-232-091_01.jpg", "ram_side.png")
    cut("nw_14-930-138_03.jpg", "gpu_fanside.png")
    cut("nw_14-930-138_02.jpg", "gpu_back.png")
    cut("nw_14-930-138_04.jpg", "gpu_bracket.png")
    cut("nw_13-145-434_04.jpg", "io_shield.png")
