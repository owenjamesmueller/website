#!/usr/bin/env python3
"""Clicky/mechanical SFX track for only-2000s-kids-know-5 (duration from assets/beats.js). Every cue is hand-placed from the animation code (assets/main.js,
index.html, compositions/*). 'at' = when the sound's first hit (clicks) or loudest point (whooshes) lands.
Writes only-2000s-kids-know-5_sfx.wav (24-bit, ducked under the voice) + _preview.wav (voice + sfx)."""
import subprocess, json, sys, numpy as np, pathlib
SR = 48000
import os
_here = pathlib.Path(__file__).resolve()
LIB = pathlib.Path(os.environ['SFX_LIB']) if os.environ.get('SFX_LIB') else next((p for p in [_here.parents[2] / 'sfx', *pathlib.Path('/root/.claude/skills').glob('**/3dpeachworld/sfx')] if (p / 'palette.json').exists()), _here.parents[2] / 'sfx')   # the skill's bundled palette
OUT = pathlib.Path(__file__).parent
VOICE = str(pathlib.Path(__file__).resolve().parents[1] / 'assets/voice.wav')   # copy this file into <project>/sfx/
import json as _j, re as _r
B = _j.loads(_r.search(r'window.BEATS = (\{.*?\});', (pathlib.Path(__file__).resolve().parents[1] / 'assets/beats.js').read_text(), _r.S).group(1))   # always the current timing table
DUR = B['DUR']

# SFX_OPENVERSE=<dir> (built by tools/openverse_sfx.py): every cue keeps its folder (snap, swish, whoosh...) but plays an Openverse file
# from that folder instead of the bundled one, picked deterministically per original name (so the same cue always gets the same sound,
# and different cues rotate through the folder). Folders with no Openverse files fall back to the bundled palette.
import zlib
OV = pathlib.Path(os.environ['SFX_OPENVERSE']) if os.environ.get('SFX_OPENVERSE') else None
USED_OV = {}
def resolve(f):
    if OV:
        folder = f.split('/')[0]; pool = sorted((OV / folder).glob('*.wav')) if (OV / folder).is_dir() else []
        if pool:
            pick = pool[zlib.crc32(f.encode()) % len(pool)]; USED_OV[str(pick.relative_to(OV))] = f; return pick
    return LIB / f
def load(f):
    a = np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', str(resolve(f)), '-ac', '2', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True, check=True).stdout, dtype=np.float32).reshape(-1, 2).copy()
    return a / (np.abs(a).max() + 1e-9) * 0.7          # every source normalised to the same peak; gains below set the balance
CACHE = {}
def snd(f):
    if f not in CACHE: CACHE[f] = load(f)
    return CACHE[f].copy()
def env(a, w=240): m = np.abs(a).max(1); n = len(m) // w; return m[:n * w].reshape(n, w).max(1)
def first_hit(a):  # sample index of the first transient
    e = env(a); pk = e.max(); i = int(np.argmax(e > pk * 0.3)); return i * 240
def loudest(a): return int(np.argmax(env(a, 480))) * 480 + 240
def pitch(a, semis):  # resample (speed + pitch together, fine for clicks and ticks)
    if not semis: return a
    r = 2 ** (semis / 12); idx = np.arange(0, len(a) - 1, r); i0 = idx.astype(int); fr = (idx - i0)[:, None]
    return (a[i0] * (1 - fr) + a[np.minimum(i0 + 1, len(a) - 1)] * fr).astype(np.float32)
def onepole_hp(a, fc):
    k = np.exp(-2 * np.pi * fc / SR); y = np.zeros_like(a); px = np.zeros(2); py = np.zeros(2)
    for i in range(len(a)): py = k * (py + a[i] - px); px = a[i]; y[i] = py
    return y
def fade(a, ms_in=1, ms_out=25):
    n_in, n_out = int(SR * ms_in / 1000), int(SR * ms_out / 1000)
    if n_in: a[:n_in] *= np.linspace(0, 1, n_in)[:, None]
    if n_out and len(a) > n_out: a[-n_out:] *= np.linspace(1, 0, n_out)[:, None]
    return a

mix = np.zeros((int(SR * (DUR + 3)), 2), np.float32); LOG = []; USE = {}
def put(at, f, g=0.0, anchor='hit', semis=0, keep=None, skip=0.0, hp=None, note='', pan=0.0):
    a = snd(f)
    if skip: a = a[int(skip * SR):]
    a = pitch(a, semis)
    ref = first_hit(a) if anchor == 'hit' else (loudest(a) if anchor == 'peak' else 0)
    if keep: a = fade(a[:ref + int(keep * SR)].copy(), 0, 20)          # 'slice first': keep only the first hit
    if hp: a = onepole_hp(a, hp)
    a = a * (10 ** (g / 20)); a[:, 0] *= (1 - pan) ** 0.5 * 2 ** 0.5 / 2 ** 0.5; a[:, 1] *= (1 + pan) ** 0.5 if pan else 1
    st = int(round(at * SR)) - ref
    if st < 0: a = a[-st:]; st = 0
    mix[st:st + len(a)] += a[:len(mix) - st]
    USE[f] = USE.get(f, 0) + 1; LOG.append(dict(t=round(at, 3), file=f, gain=g, note=note))

def ticks(t0, dur, files=('counter/sw-type-key.wav', 'counter/sw-tap-ui-tick.wav'), g=-6, semis_to=5, gap0=0.03, mul=1.09, note='roll'):
    t, gap, k, ts = t0, gap0, 0, []
    while t < t0 + dur - 0.02: ts.append(t); t += gap; gap *= mul
    for i, tt in enumerate(ts):
        put(tt, files[i % len(files)], g - 2 * (i / max(1, len(ts) - 1)), anchor='start', semis=semis_to * i / max(1, len(ts) - 1), note=f'{note} tick {i + 1}/{len(ts)}')

# ---------------- frame 0: the claim card is already up over the floating build; one crisp clack so the first frame lands ----------------
# ================= "Only 2000s kids know #5": cues from assets/main.js, index.html and compositions/* =================
# Recorded sounds only (sfx/lib): Openverse scroll/winding clicks (CC0 / CC BY), Mixkit foley (free licence), Karabiner click (Wikimedia, CC0).
SN = 'snap/'; KEY1, KEY2 = SN + 'single_key_press_in_a_laptop_mixkit-2541.wav', SN + 'hard_single_key_press_in_a_laptop_mixkit-2542.wav'
LIGHT, BUBBLE, KARA = SN + 'light_switch_tap_click_mixkit-2585.wav', SN + 'plastic_bubble_click_mixkit-1124.wav', SN + 'karabiner_click_wikimedia-cc0.wav'
SW = ['swish/short_wind_swoosh_mixkit-1461.wav', 'swish/quick_swoosh_accent_mixkit-1464.wav', 'swish/fast_small_sweep_transition_mixkit-166.wav', 'swish/air_woosh_mixkit-1489.wav']
put(0.05, KEY1, -16, note='hook card')
ITEMS = [('ipod', B['i1']), ('razr', B['i2']), ('ds', B['i3']), ('psp', B['i4'])]
OUTD, BACKD = 0.55, 0.5
for i, (k, b) in enumerate(ITEMS):
    put(b - 0.2, LIGHT, -7, keep=0.1, semis=i * 0.5, note=f'{k}: its cubby light clicks on')
    put(b, KEY1, -15, keep=0.06, semis=3 + i, note=f'tracker 0{i + 1}/05')
    put(b + 0.35, SW[i % 4], -15, anchor='peak', note=f'{k} slides out of the cubby')
    put(b + 0.6, 'impact/wood_hard_hit_thump_mixkit-2182.wav', -20, hp=200, note=f'{k} stops in its hero spot')
    put(b + 1.0, KEY2, -15, keep=0.06, semis=5, note=f'{k} year plate')
    put(b + 1.7, SW[(i + 2) % 4], -19, anchor='peak', semis=2, note=f'{k} turns')
    put(b + 2.82 + BACKD, 'impact/wood_hard_hit_thump_mixkit-2182.wav', -17, hp=200, semis=2, note=f'{k} back on its easel')
# each item's own sound
put(B['i1'] + 0.9, 'wheel/ov-256457-mouse_scrolling_slow.wav', -4, note='iPod: click wheel scroll (recorded scroll-wheel clicks)')
WT = ['wheel/ov-96149-singlewind1_wav.wav', 'wheel/ov-96150-singlewind2_wav.wav', 'wheel/ov-96151-singlewind3_wav.wav']
for j in range(4): put(B['i1'] + 2.0 + j * 0.09, WT[j % 3], -9, semis=j * 0.4, note=f'iPod: wheel tick {j + 1}')
put(B['i2'] + 0.74, SN + 'old_camera_shutter_click_mixkit-1137.wav', -2, keep=0.25, note='Razr flips open')
put(B['i2'] + 0.76, SN + 'quick_lock_sound_mixkit-2854.wav', -8, keep=0.12, semis=3, note='Razr hinge detent')
put(B['i2'] + 2.6, SN + 'shut_and_lock_mixkit-2849.wav', -2, keep=0.16, note='Razr snaps shut')
put(B['i3'] + 0.5, KARA, -4, keep=0.1, note='DS Lite: hinge click')
put(B['i3'] + 0.62, BUBBLE, -7, keep=0.1, semis=2, note='DS Lite: power slider, screens flicker on')
put(B['i4'] + 0.45, LIGHT, -3, keep=0.12, semis=-2, note='PSP: power switch, screen flickers on')
put(B['i4'] + 1.2, KEY2, -9, keep=0.08, semis=1, note='PSP: a button press')
# #5: the cloth drop, the reveal, the warm glow
CDROP = B['i5'] + 0.12
put(B['i5'] - 0.2, LIGHT, -6, keep=0.1, semis=-1, note='zune: cubby light on under the cloth')
put(B['i5'], KEY1, -15, keep=0.06, semis=8, note='tracker 05/05 (???)')
put(CDROP + 0.45, 'whoosh/swoosh_wind_passing_mixkit-1167.wav', -5, anchor='peak', note='cloth slides off and falls') if (OUT.parent / 'sfx/lib/whoosh/swoosh_wind_passing_mixkit-1167.wav').exists() else put(CDROP + 0.45, 'swish/air_woosh_mixkit-1489.wav', -4, anchor='peak', note='cloth slides off and falls')
put(CDROP + 1.0, 'impact/short_bass_hit_mixkit-2299.wav', -18, hp=120, note='cloth lands on the bench')
put(B['i5'] + 1.0, BUBBLE, -9, keep=0.1, semis=-2, note='Zune screen on')
put(B['zune'] - 0.2, SW[1], -13, anchor='peak', note='Zune slides out')
put(B['zune'] + 0.05, 'power/engine_slow_spinning_whoosh_mixkit-1721.wav', -14, anchor='start', semis=3, note='"the Zune": warm glow swells')
put(B['zune'] + 0.05, 'snap/gear_lock_sound_mixkit-2856.wav', -6, keep=0.3, note='"the Zune": name locks in')
put(B['zune'] + 0.3, KEY2, -15, keep=0.06, semis=5, note='Zune year plate')
# CTA: every cubby lights up, the subscribe press, then everything dims back to frame 0
for i, k in enumerate(['ipod', 'razr', 'ds', 'psp', 'zune']):
    put(B['cta'] + i * 0.06, LIGHT, -9, keep=0.08, semis=i * 0.7, note=f'all five lit ({k})')
put(B['cta'] + 0.85, SN + 'camera_shutter_click_mixkit-1133.wav', -3, keep=0.1, note='subscribe button pressed')
put(B['cta'] + 0.95, KEY1, -12, keep=0.06, semis=6, note='flips to SUBSCRIBED')
put(DUR - 0.45, SW[3], -15, anchor='start', note='cloth slides back on (loop)')
put(DUR - 0.33, KEY1, -16, keep=0.06, note='hook card back (loop)')
# ---------------- duck under the voice (light), limit, write ----------------
v = np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', VOICE, '-ac', '2', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True, check=True).stdout, dtype=np.float32).reshape(-1, 2)
N = int(DUR * SR); mix = mix[:N]; vv = np.zeros((N, 2), np.float32); vv[:min(N, len(v))] = v[:N]
w = 480; rms = np.sqrt((vv.mean(1)[:N // w * w].reshape(-1, w) ** 2).mean(1)); act = np.clip((20 * np.log10(rms + 1e-9) + 42) / 12, 0, 1)
sm = np.zeros_like(act)
for i in range(len(act)): p = sm[i - 1] if i else 0; sm[i] = p + (act[i] - p) * (0.5 if act[i] > p else 0.06)
gain = 10 ** (-3.0 * np.repeat(sm, w)[:N] / 20); gain = np.pad(gain, (0, N - len(gain)), constant_values=1)
mix *= gain[:, None] * 10 ** (1.2 / 20)   # SFX bus ≈ −25.5 LUFS against the −17.5 LUFS voice (8 LU under)
pk = np.abs(mix).max(); lim = 0.63                                            # sfx bus peaks at about -4 dBFS
if pk > lim: mix = np.tanh(mix / lim * 0.9) * lim / np.tanh(0.9)
def write(path, a, bits=24):
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', '2', '-i', '-', '-c:a', f'pcm_s{bits}le', str(path)], input=a.astype(np.float32).tobytes(), check=True)
write(OUT / 'only-2000s-kids-know-5_sfx.wav', mix)
pre = vv + mix; pre = np.clip(pre, -0.95, 0.95); write(OUT / 'only-2000s-kids-know-5_preview.wav', pre, 16)
json.dump(LOG, open(OUT / 'cue_sheet.json', 'w'), indent=1)
print(len(LOG), 'sounds placed;', 'max file reuse:', sorted(USE.items(), key=lambda x: -x[1])[:6])
if OV:   # the Openverse files this mix used, with their licences: the CC BY ones go in the video description
    cr = {c['file']: c for c in json.load(open(OV / 'credits.json'))}
    used = [cr[k] for k in sorted(USED_OV) if k in cr]; json.dump(used, open(OUT / 'sfx_credits.json', 'w'), indent=1)
    by = [c for c in used if c['license'] == 'by']
    open(OUT / 'SFX_CREDITS.md', 'w').write("# Sounds used (Openverse)\n\n" + f"{len(used)} files, {len(by)} need credit (CC BY). Paste these lines into the description:\n\n"
        + "\n".join(f"- \"{c['title']}\" by {c['creator']} ({c['source']}), CC BY {c['license_version']}" for c in by) + "\n\nAll used:\n\n"
        + "\n".join(f"- {c['file']}: \"{c['title']}\" by {c['creator']}, {c['license'].upper()} {c['license_version']}, {c['source']}" for c in used) + "\n")
    print('openverse files used:', len(used), '| CC BY to credit:', len(by))
