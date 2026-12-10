#!/usr/bin/env python3
"""Insert pauses between sentences at the quietest 10 ms of the waveform (never at the word-gap midpoint), 8 ms fades,
shift the word times, loudnorm -16 LUFS, 48 kHz mono -> assets/voice.wav + docs/words.json.
usage: python3 tools/splice_voice.py docs/voice/take1.mp3 docs/voice/words_raw.json"""
import json, sys, subprocess, numpy as np, wave
src, wj = sys.argv[1], sys.argv[2]
PAUSE = {13: 0.3, 22: 0.6, 29: 0.3, 31: 0.5, 41: 0.4, 46: 0.5, 51: 0.6}   # spoken-word index -> seconds inserted before it
SR = 48000
raw = subprocess.run(["ffmpeg", "-v", "error", "-i", src, "-ac", "1", "-ar", str(SR), "-f", "s16le", "-"], capture_output=True).stdout
x = np.frombuffer(raw, np.int16).astype(np.float32) / 32768
W = [w for w in json.load(open(wj)) if not w["text"].startswith("[")]
cuts = []
for i, p in sorted(PAUSE.items()):
    a, b = W[i - 1]["end"] - 0.3, W[i]["start"]; a = max(a, W[i - 1]["start"])
    best, bt = 9, a
    for t in np.arange(a, b - 0.01, 0.002):
        s = int(t * SR); r = np.sqrt(np.mean(x[s:s + 480] ** 2) + 1e-12)
        if r < best: best, bt = r, t
    cuts.append((bt + 0.005, p, i, 20 * np.log10(best)))
out, last, f = [], 0, int(0.008 * SR)
for t, p, i, db in cuts:
    s = int(t * SR); seg = x[last:s].copy(); seg[-f:] *= np.linspace(1, 0, f)
    if last: seg[:f] *= np.linspace(0, 1, f)
    out += [seg, np.zeros(int(p * SR), np.float32)]; last = s
    print(f"cut before '{W[i]['text']}' at {t:.3f}s ({db:.1f} dB), +{p}s")
seg = x[last:].copy(); seg[:f] *= np.linspace(0, 1, f); out.append(seg)
y = np.concatenate(out)
with wave.open("/tmp/claude-0/s/267246784494/scratchpad/spliced.wav", "wb") as w:
    w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((np.clip(y, -1, 1) * 32767).astype(np.int16).tobytes())
subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", "/tmp/claude-0/s/267246784494/scratchpad/spliced.wav", "-af", "loudnorm=I=-16:TP=-1.5:LRA=11", "-ar", str(SR), "-ac", "1", "assets/voice.wav"], check=True)
sh = []
for k, w in enumerate(W):
    d = sum(p for t, p, i, db in cuts if w["start"] >= t)
    sh.append({"text": w["text"], "type": "word", "start": round(w["start"] + d, 3), "end": round(w["end"] + d, 3)})
json.dump(sh, open("docs/words.json", "w"), indent=0)
print("duration", len(y) / SR)
