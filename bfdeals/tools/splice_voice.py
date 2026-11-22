#!/usr/bin/env python3
"""Splice silences into the raw take between sentences, at the quietest 10 ms found in the waveform.
Usage: python3 tools/splice_voice.py raw.mp3 words_raw.json  -> voice_raw/spliced.wav + docs/words.json (shifted)"""
import sys, json, subprocess, numpy as np
SR = 48000
raw, wj = sys.argv[1], sys.argv[2]
a = np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i',raw,'-ac','1','-ar',str(SR),'-f','f32le','-'],capture_output=True,check=True).stdout,dtype=np.float32).copy()
W = json.load(open(wj))
words = [w for w in W if not w['text'].startswith('[')]
# pauses to insert BEFORE these word indices (spoken-word index) : seconds
PAUSE = {44: 0.35, 52: 0.35, 56: 0.4, 62: 0.6, 68: 0.4}
cuts = []
for i, p in sorted(PAUSE.items()):
    lo, hi = words[i-1]['end'] - 0.3, words[i]['start']
    best, bt = 9, None
    for t in np.arange(lo, hi - 0.01, 0.002):
        s = int(t*SR); r = np.sqrt(np.mean(a[s:s+480]**2)) + 1e-12
        if r < best: best, bt = r, t
    db = 20*np.log10(best); cuts.append((bt + 0.005, p, i, db))
    print(f'cut before "{words[i]["text"]}" at {bt+0.005:.3f}s  ({db:.1f} dB)  +{p}s')
out = []; prev = 0; F = int(0.008*SR)
for t, p, i, db in cuts:
    s = int(t*SR); seg = a[prev:s].copy()
    if prev: seg[:F] *= np.linspace(0,1,F)
    seg[-F:] *= np.linspace(1,0,F); out += [seg, np.zeros(int(p*SR), np.float32)]; prev = s
seg = a[prev:].copy(); seg[:F] *= np.linspace(0,1,F); out.append(seg)
y = np.concatenate(out)
subprocess.run(['ffmpeg','-v','error','-y','-f','f32le','-ar',str(SR),'-ac','1','-i','-','voice_raw/spliced.wav'],input=y.tobytes(),check=True)
for w in W:
    sh = sum(p for t, p, i, db in cuts if w['start'] >= t)
    w['start'] = round(w['start'] + sh, 3); w['end'] = round(w['end'] + sh, 3)
json.dump(W, open('docs/words.json','w'), indent=0)
