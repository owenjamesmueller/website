#!/usr/bin/env python3
"""Clicky/mechanical SFX track for sameprice (duration from assets/beats.js). Every cue is hand-placed from the animation code (assets/main.js,
index.html, compositions/*). 'at' = when the sound's first hit (clicks) or loudest point (whooshes) lands.
Writes sameprice_sfx.wav (24-bit, ducked under the voice) + sameprice_preview.wav (voice + sfx)."""
import subprocess, json, sys, numpy as np, pathlib
SR = 48000
import os
_here = pathlib.Path(__file__).resolve()
LIB = pathlib.Path(os.environ['SFX_LIB']) if os.environ.get('SFX_LIB') else next((p for p in [_here.parents[2] / 'sfx', *pathlib.Path('/root/.claude/skills').glob('**/3dpeachworld/sfx'), *pathlib.Path('/root/.claude/plugins').glob('**/3dpeachworld/skills/3dpeachworld/sfx')] if (p / 'palette.json').exists()), _here.parents[2] / 'sfx')   # the skill's bundled palette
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

# ---------------- frame 0: the two price tags are already falling; they slam onto the mat at 0.2 s ----------------
put(0.14, 'swish/sw-whoosh-short.wav', -15, anchor='peak', note='tags falling (frame 0)')
put(0.2, 'snap/hard_single_key_press_in_a_laptop_mixkit-2542.wav', -2, keep=0.1, note='price tags slam onto the mat')
put(0.205, 'impact/wood_hard_hit_thump_mixkit-2182.wav', -11, hp=140, note='slam weight')
put(0.215, 'tap/sw-click-soft-tap.wav', -9, anchor='start', semis=2, note='second tag')
# ---------------- names, scoreboard ----------------
put(B['age'] - 0.12, 'swish/sw-swipe.wav', -12, anchor='start', note='hook card slides out')
put(B['age'], 'ui/sw-dropdown-open.wav', -7, anchor='start', note='scoreboard: names + years')
put(B['ask'] + 0.1, 'ui/sw-popover-pop.wav', -7, anchor='start', note='score 0-0')
# ---------------- round 1: speed (app-launch race) ----------------
R1TAP = B['r1'] + 0.55; DONE_N = B['r1res'] - 0.02; DONE_O = DONE_N + (DONE_N - R1TAP) * 0.53
put(B['r1'], 'ui/sw-tab-switch.wav', -9, anchor='start', note='tracker: round 1/3 speed')
put(B['r1'] + 0.28, 'swish/sw-hover-soft.wav', -12, anchor='peak', note='both phones lift off the stands')
put(R1TAP, 'tap/sw-tap-light.wav', -5, anchor='start', note='tap the app (13 Pro Max)')
put(R1TAP + 0.015, 'tap/sw-tap-light.wav', -6, anchor='start', semis=2, note='tap the app (17e)')
put(DONE_N, 'ui/sw-checkbox-check.wav', -5, anchor='start', note='17e: app loaded, 1ST')
put(DONE_N + 0.05, 'tap/sw-click-soft-tap.wav', -10, anchor='start', semis=3, note='17e hops')
put(DONE_O, 'ui/sw-select-item.wav', -9, anchor='start', semis=-2, note='13 Pro Max: app loaded, 2ND')
put(B['r1num'] - 0.05, 'ui/sw-message-incoming-pop.wav', -8, anchor='start', note='card: ~50% faster')
put(B['r1num'] + 0.45, 'snap/sw-click-crisp-primary.wav', -3, note='score 0-1')
put(B['r1num'] + 0.5, 'payoff/sw-success-subtle-ping.wav', -13, anchor='start', note='score ping')
put(B['r1num'] + 1.58, 'snap/shut_and_lock_mixkit-2849.wav', -5, keep=0.12, note='phones settle back on the stands')
# ---------------- round 2: zoom (backs, the telephoto up to the lens, back to the screens) ----------------
put(B['r2'] - 0.25, 'swish/sw-swipe.wav', -13, anchor='start', semis=-1, note='card out')
put(B['r2'], 'ui/sw-tab-switch.wav', -9, anchor='start', semis=0.5, note='tracker: round 2/3 zoom')
put(B['r2'] + 0.6, 'swish/sw-transition-glide.wav', -11, anchor='peak', note='both phones lift and turn to the backs')
put(B['r2'] + 1.05, 'ui/sw-select-item.wav', -6, anchor='start', note='label: 17e one camera')
put(B['r2res'] - 0.05, 'ui/sw-message-incoming-pop.wav', -9, anchor='start', semis=1, note='card: zoom 3x')
put(B['r2res'] + 0.15, 'swish/sw-whoosh-short.wav', -10, anchor='peak', semis=-2, note='13 Pro Max comes up to the lens')
put(B['r2res'] + 0.35, 'ui/sw-checkbox-check.wav', -6, anchor='start', note='label: 77 mm telephoto')
put(B['r2res'] + 0.55, 'snap/camera_shutter_click_mixkit-1133.wav', -6, keep=0.09, note='shutter')
put(B['r2res'] + 1.6, 'swish/fast_small_sweep_transition_mixkit-166.wav', -12, anchor='peak', note='back into line')
put((B['r2res'] + 1.45 + B['r2score'] - 0.1) / 2, 'swish/sw-message-sent-swish.wav', -11, anchor='peak', note='turn back to the screens (3x shots)')
put(B['r2score'] - 0.05, 'snap/sw-click-crisp-primary.wav', -3, semis=-1, note='score 1-1')
put(B['r2score'], 'payoff/sw-success-subtle-ping.wav', -13, anchor='start', semis=-2, note='score ping')
put(B['r2score'] + 0.43, 'snap/quick_lock_sound_mixkit-2854.wav', -5, keep=0.12, note='phones seat on the stands')
# ---------------- round 3: battery decides it ----------------
put(B['r3'] - 0.25, 'swish/quick_swoosh_accent_mixkit-1464.wav', -13, anchor='start', note='card out')
put(B['r3'], 'ui/sw-tab-switch.wav', -9, anchor='start', semis=1, note='tracker: round 3/3 battery, decider')
put(B['r3'] + 0.02, 'impact/short_bass_hit_mixkit-2299.wav', -15, hp=140, note='decider weight')
put(B['bat'] + 0.1, 'ui/sw-message-incoming-pop.wav', -8, anchor='start', semis=-1, note='card: battery, Apple rated')
ticks(B['bat'] + 0.05, 0.95, g=-9, note='battery bars fill')
put(B['bat'] + 1.0, 'snap/sw-click-deep.wav', -7, note='bars stop: 28 H vs 26 H')
put(B['newwins'] + 0.55, 'tap/sw-tap-light.wav', -8, anchor='start', semis=-2, note='13 Pro Max hops: old one wins (new)')
ticks(B['twist'] + 0.1, B['health'] + 0.3 - B['twist'] - 0.1, g=-10, semis_to=-6, gap0=0.05, mul=1.05, note='13 Pro Max drains to 80% health')
put(B['health'] + 0.15, 'ui/sw-select-item.wav', -7, anchor='start', note='row: used, ~22 H est.')
put(B['health'] + 0.42, 'snap/sw-click-deep.wav', -6, semis=-2, note='drain stops')
# ---------------- payoff: the 17e lifts and spins, the 13 Pro Max dims ----------------
put(B['payoff'] - 0.15, 'swish/sw-transition-smooth-whoosh.wav', -13, anchor='start', note='card out')
put(B['payoff'] + 0.25, 'swish/sw-hover-soft.wav', -10, anchor='peak', semis=-1, note='17e lifts')
put(B['payoff'] + 0.3, 'snap/sw-switch-hard-off.wav', -7, note='13 Pro Max dims')
put(B['payoff'] + 0.35, 'snap/sw-switch-hard-on.wav', -3, note='score 1-2, winner card')
put(B['payoff'] + 0.37, 'payoff/sw-coin-collect.wav', -8, anchor='start', note='payoff')
put(B['payoff'] + 1.05, 'whoosh/technology_transition_slide_mixkit-3120.wav', -12, anchor='peak', note='17e spins')
# ---------------- CTA: talk to the viewer, press subscribe ----------------
put(B['cta'] - 0.15, 'swish/sw-delete-soft-swipe.wav', -13, anchor='start', semis=1, note='winner card out')
put(B['cta'], 'ui/sw-message-incoming-pop.wav', -8, anchor='start', note='CTA card: old or new?')
P0 = B['ctaOld'] + 0.35
put(P0, 'snap/sw-click-crisp-primary.wav', -3, note='subscribe button pressed')
put(P0 + 0.08, 'ui/sw-toggle-switch-on.wav', -8, anchor='start', note='flips to SUBSCRIBED')
put(B['ctaOld'] + 0.1, 'ui/sw-nav-forward.wav', -11, anchor='start', note='end card: part 2 = your matchup')
put(B['ctaOld'] + 0.74, 'snap/shut_and_lock_mixkit-2849.wav', -6, keep=0.12, semis=1, note='17e back on its stand')
put(DUR - 1.15, 'snap/light_switch_tap_click_mixkit-2585.wav', -10, keep=0.1, note='13 Pro Max screen back on')
put(DUR - 0.33, 'ui/sw-pop-bubble.wav', -12, anchor='start', note='hook card back (loop)')
put(DUR - 0.12, 'swish/sw-delete-soft-swipe.wav', -15, anchor='start', note='tags lift (loop into the slam)')

# ---------------- duck under the voice (light), limit, write ----------------
v = np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', VOICE, '-ac', '2', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True, check=True).stdout, dtype=np.float32).reshape(-1, 2)
N = int(DUR * SR); mix = mix[:N]; vv = np.zeros((N, 2), np.float32); vv[:min(N, len(v))] = v[:N]
w = 480; rms = np.sqrt((vv.mean(1)[:N // w * w].reshape(-1, w) ** 2).mean(1)); act = np.clip((20 * np.log10(rms + 1e-9) + 42) / 12, 0, 1)
sm = np.zeros_like(act)
for i in range(len(act)): p = sm[i - 1] if i else 0; sm[i] = p + (act[i] - p) * (0.5 if act[i] > p else 0.06)
gain = 10 ** (-3.0 * np.repeat(sm, w)[:N] / 20); gain = np.pad(gain, (0, N - len(gain)), constant_values=1)
mix *= gain[:, None] * 10 ** (-0.2 / 20)   # whole SFX bus 2.5 dB down: clicks stay crisp, the voice stays on top
pk = np.abs(mix).max(); lim = 0.63                                            # sfx bus peaks at about -4 dBFS
if pk > lim: mix = np.tanh(mix / lim * 0.9) * lim / np.tanh(0.9)
def write(path, a, bits=24):
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', '2', '-i', '-', '-c:a', f'pcm_s{bits}le', str(path)], input=a.astype(np.float32).tobytes(), check=True)
write(OUT / 'sameprice_sfx.wav', mix)
pre = vv + mix; pre = np.clip(pre, -0.95, 0.95); write(OUT / 'sameprice_preview.wav', pre, 16)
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
