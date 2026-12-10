#!/usr/bin/env python3
"""Splice silence into the voice take between sentences so each beat lands on its target time.
Cuts at the quietest 10 ms window between the previous word's end-0.3 s and the next word's start (skill §6), 8 ms fades.
  python3 tools/splice_voice.py  -> assets/voice.wav, docs/words.json (shifted)"""
import json, subprocess, numpy as np, os
R = 48000; ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
src = os.path.join(ROOT, 'docs/voice/takeB.mp3'); W = json.load(open(os.path.join(ROOT, 'docs/voice/takeB_words.json')))
a = np.frombuffer(subprocess.run(['ffmpeg', '-v', 'quiet', '-i', src, '-ac', '1', '-ar', str(R), '-f', 'f32le', '-'], capture_output=True).stdout, np.float32).copy()
# target start time for the first word of each beat (word index -> seconds)
TARGET = {6: 3.25, 10: 6.65, 14: 10.05, 20: 13.45, 26: 16.85, 29: 18.55, 31: 20.2}
TAIL = 0.95
def quiet(t0, t1):
    i0, i1 = int(t0 * R), int(t1 * R); w = int(0.01 * R); best, bi = 9, i0
    for i in range(i0, max(i0 + 1, i1 - w), int(0.002 * R)):
        e = float(np.sqrt(np.mean(a[i:i + w] ** 2)) + 1e-9)
        if e < best: best, bi = e, i + w // 2
    return bi, 20 * np.log10(best)
out, prev, shift, sh = [], 0, 0.0, [0.0] * len(W)
for wi in sorted(TARGET):
    cut, db = quiet(W[wi - 1][2] - 0.3, W[wi][1]); now = W[wi][1] + shift; add = TARGET[wi] - now
    seg = a[prev:cut].copy(); f = int(0.008 * R); seg[-f:] *= np.linspace(1, 0, f); out.append(seg)
    if add > 0: out.append(np.zeros(int(add * R), np.float32)); shift += add
    else: print('WARN beat', wi, 'late by', -add)
    print(f'beat {W[wi][0]:8} cut {cut / R:6.3f}s ({db:5.1f} dB) +{max(add, 0):.3f}s')
    nxt = a[cut:].copy(); nxt[:f] *= np.linspace(0, 1, f); a = np.concatenate([a[:cut], nxt]); prev = cut
    for j in range(wi, len(W)): sh[j] = shift
out.append(a[prev:]); y = np.concatenate(out); end = W[-1][2] + shift + TAIL; y = np.concatenate([y, np.zeros(max(0, int(end * R) - len(y)), np.float32)])[:int(end * R)]
tmp = '/tmp/vraw.f32'; y.astype(np.float32).tofile(tmp)
subprocess.run(['ffmpeg', '-v', 'quiet', '-y', '-f', 'f32le', '-ar', str(R), '-ac', '1', '-i', tmp, '-af', 'loudnorm=I=-16:TP=-1.5:LRA=11', '-ar', str(R), '-ac', '2', '-c:a', 'pcm_s16le', os.path.join(ROOT, 'assets/voice.wav')], check=True)
json.dump([{'text': w[0], 'start': round(w[1] + sh[i], 3), 'end': round(w[2] + sh[i], 3)} for i, w in enumerate(W)], open(os.path.join(ROOT, 'docs/words.json'), 'w'), indent=0)
print('voice.wav', round(end, 2), 's')
