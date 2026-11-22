#!/usr/bin/env python3
"""Clicky, mechanical SFX track for bfdeals (written fresh for this video). Cues are placed by hand from the animation code
(assets/main.js, index.html, compositions/*) and written relative to the beat table (assets/beats.js), so tools/retime.py re-mixes them.
'at' = first transient for clicks (anchor 'hit'), loudest point for whooshes (anchor 'peak'), sample 0 for 'start'.
Writes bfdeals_sfx.wav (24-bit, ducked under the voice, ~7 LU below it), bfdeals_preview.wav (voice + SFX) and cue_sheet.json."""
import subprocess, json, re, os, pathlib, numpy as np
SR = 48000
HERE = pathlib.Path(__file__).resolve().parent; ROOT = HERE.parent
LIB = pathlib.Path(os.environ['SFX_LIB']) if os.environ.get('SFX_LIB') else next(p for p in [*pathlib.Path('/root/.claude/skills').glob('**/3dpeachworld/sfx'), ROOT / 'sfx_lib'] if (p / 'palette.json').exists())
B = json.loads(re.search(r'window.BEATS = (\{.*?\});', (ROOT / 'assets/beats.js').read_text(), re.S).group(1)); DUR = B['DUR']
TARGET_LU_BELOW = 7.5

def decode(path, ch=2):
    a = np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', str(path), '-ac', str(ch), '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True, check=True).stdout, dtype=np.float32)
    return a.reshape(-1, ch).copy()
_cache = {}
def snd(f):
    if f not in _cache: a = decode(LIB / f); _cache[f] = a / (np.abs(a).max() + 1e-9) * 0.7
    return _cache[f].copy()
def env(a, w=240): m = np.abs(a).max(1); n = len(m) // w; return m[:n * w].reshape(n, w).max(1)
def first_hit(a): e = env(a); return int(np.argmax(e > e.max() * 0.3)) * 240
def loudest(a): return int(np.argmax(env(a, 480))) * 480 + 240
def pitch(a, semis):
    if not semis: return a
    r = 2 ** (semis / 12); idx = np.arange(0, len(a) - 1, r); i0 = idx.astype(int); fr = (idx - i0)[:, None]
    return (a[i0] * (1 - fr) + a[np.minimum(i0 + 1, len(a) - 1)] * fr).astype(np.float32)
def highpass(a, fc):
    k = np.exp(-2 * np.pi * fc / SR); y = np.empty_like(a); px = np.zeros(2); py = np.zeros(2)
    for i in range(len(a)): py = k * (py + a[i] - px); px = a[i]; y[i] = py
    return y

mix = np.zeros((int(SR * (DUR + 3)), 2), np.float32); LOG = []; USE = {}
def put(at, f, g=0.0, anchor='hit', semis=0, keep=None, hp=None, pan=0.0, note=''):
    a = pitch(snd(f), semis)
    ref = first_hit(a) if anchor == 'hit' else loudest(a) if anchor == 'peak' else 0
    if keep: a = a[:ref + int(keep * SR)].copy(); n = int(0.02 * SR); a[-n:] *= np.linspace(1, 0, n)[:, None]   # slice to the first hit
    if hp: a = highpass(a, hp)
    a = a * 10 ** (g / 20); a[:, 0] *= np.sqrt(1 - pan) if pan > 0 else 1; a[:, 1] *= np.sqrt(1 + pan) if pan < 0 else 1
    st = int(round(at * SR)) - ref
    if st < 0: a = a[-st:]; st = 0
    n = min(len(a), len(mix) - st); mix[st:st + n] += a[:n]
    USE[f] = USE.get(f, 0) + 1; LOG.append(dict(t=round(at, 3), file=f, gain=g, note=note))
def ticks(t0, dur, g=-5, note='counter'):           # fast -> slow, pitch rising 0 -> +5 st, hard stop click on the last frame
    t, gap, ts = t0, 0.03, []
    while t < t0 + dur - 0.03: ts.append(t); t += gap; gap *= 1.09
    for i, tt in enumerate(ts): put(tt, ['counter/sw-tap-ui-tick.wav', 'counter/sw-type-key.wav'][i % 2], g - 2 * i / max(1, len(ts) - 1), 'start', 5 * i / max(1, len(ts) - 1), note=f'{note} tick')
    put(t0 + dur, 'snap/sw-click-crisp-primary.wav', g + 1, 'hit', 2, keep=0.12, note=f'{note} stop')
LABEL = ['ui/sw-select-item.wav', 'ui/sw-checkbox-check.wav']; _li = [0]
def label(at, note): put(at, LABEL[_li[0] % 2], -4, 'hit', note=note + ' label'); _li[0] += 1
WH = sorted(p.name for p in (LIB / 'whoosh').iterdir()); SW = sorted(p.name for p in (LIB / 'swish').iterdir()); _w = [0, 0]
def whoosh(at, g=-12, note='camera'): put(at, 'whoosh/' + WH[_w[0] % len(WH)], g, 'peak', note=note); _w[0] += 1
def swish(at, g=-7, note='flight'): put(at, 'swish/' + SW[_w[1] % len(SW)], g, 'peak', note=note); _w[1] += 1

b = B; OUT0, BURST, ON = b['build'] + 0.2, DUR - 1.05, b['loop'] + 0.2
# ---- hook -> take-apart: lights off, hook card leaves, 7 parts sweep out (reverse build order), the deal meter appears ----
put(b['build'] + 0.02, 'snap/sw-switch-hard-off.wav', -3, note='RGB off')
put(b['build'] + 0.45, 'ui/sw-modal-close-fall.wav', -9, note='hook card leaves')
for i in range(7): swish(OUT0 + i * 0.11 + 0.62, -9 - (i % 2), note=f'part {i + 1} sweeps out')
put(b['guess'] + 0.05, 'ui/sw-popover-pop.wav', -9, note='savings meter')
# ---- case: camera glides, glass slides on and seats, steps appear, verdict label ----
whoosh((b['build'] + 0.4 + b['case'] - 0.2) / 2, -12, 'camera to case')
put(b['case'] - 0.1, 'ui/sw-tab-switch.wav', -10, note='tracker steps')
swish(b['case'] - 0.1, -8, 'glass slides on'); put(b['case'] + 0.2, 'snap/safe_lock_mixkit-2853.wav', -5, keep=0.25, note='glass seats')
label(b['case'] + 0.3, 'case')
# ---- board: glass off, board flies in, I/O slides into the rear, seats; label + $50 ----
swish(b['board'] - 0.05, -9, 'glass off'); whoosh(b['board'] + 0.15, -13, 'camera to board')
swish(b['board'] + 0.23, -6, 'board in'); put(b['board'] + 1.1, 'snap/single_key_press_in_a_laptop_mixkit-2541.wav', -6, keep=0.1, note='I/O into the rear cut-out')
put(b['board'] + 1.25, 'snap/gear_lock_sound_mixkit-2856.wav', -1, keep=0.3, note='board seats'); put(b['board'] + 1.41, 'tap/sw-tap-light.wav', -8, note='settle')
label(b['board'] + 1.1, 'board'); ticks(b['board'] + 1.1, 0.6, note='saved +$50')
# ---- CPU: push in, lever out, plate up, CPU drops in, plate down, lever locks; label + $70 ----
whoosh(b['cpu'] + 0.2, -13, 'push in to socket')
put(b['cpu'] + 0.1, 'snap/camera_shutter_click_mixkit-1133.wav', -3, keep=0.12, note='lever out'); put(b['cpu'] + 0.45, 'snap/plastic_bubble_click_mixkit-1124.wav', -4, keep=0.12, note='load plate up')
swish(b['cpu'] + 0.83, -10, 'CPU drops'); put(b['cpu'] + 1.5, 'snap/quick_lock_sound_mixkit-2854.wav', -1, keep=0.18, note='CPU seats'); put(b['cpu'] + 1.66, 'tap/sw-click-soft-tap.wav', -9, note='settle')
put(b['cpu'] + 2.0, 'snap/sw-click-deep.wav', -2, keep=0.15, note='load plate down'); put(b['cpu'] + 2.35, 'snap/karabiner_click_wikimedia-cc0.wav', 0, keep=0.15, note='lever locks')
label(b['cpu'] + 1.5, 'cpu'); ticks(b['cpu'] + 1.5, 0.6, note='saved +$70')
# ---- CTA: card, subscribe press, flips to SUBSCRIBED ----
put(b['cta'] + 0.05, 'ui/sw-dropdown-open.wav', -9, note='CTA card'); whoosh(b['cta'] + 0.4, -15, 'pull back')
P0 = b['cta'] + 1.25; put(P0, 'snap/sw-click-crisp-primary.wav', 0, keep=0.15, note='subscribe pressed'); put(P0 + 0.1, 'ui/sw-toggle-switch-on.wav', -7, note='SUBSCRIBED')
swish(b['aio'] + 0.1, -11, 'CTA card leaves')
# ---- AIO: flies in, pump onto the CPU, radiator up top; label + $60 ----
whoosh(b['aio'] + 0.15, -12, 'camera wide'); swish(b['aio'] + 0.23, -6, 'AIO in')
put(b['aio'] + 1.35, 'snap/shut_and_lock_mixkit-2849.wav', -2, keep=0.3, note='pump + radiator seat'); put(b['aio'] + 1.51, 'tap/sw-tap-light.wav', -8, note='settle')
label(b['aio'] + 1.3, 'aio'); ticks(b['aio'] + 1.3, 0.6, note='saved +$60')
# ---- RAM: two sticks drop in, latches click; SKIP ----
whoosh(b['ram'] + 0.1, -13, 'push in to DIMMs'); swish(b['ram'] + 0.22, -10, 'stick 1'); put(b['ram'] + 0.75, 'snap/quick_lock_sound_mixkit-2854.wav', -1, keep=0.18, note='stick 1 latches')
swish(b['ram'] + 0.82, -11, 'stick 2'); put(b['ram'] + 1.35, 'snap/sw-click-deep.wav', -1, semis=2, keep=0.15, note='stick 2 latches')
label(b['ram'] + 1.3, 'ram'); put(b['ram'] + 1.45, 'tap/sw-nav-back.wav', -7, note='SKIP')
# ---- PSU: swing round the back, slides in, locks, cables route and plug in; label + $40 ----
whoosh(b['psu'] + 0.08, -10, 'camera round the back'); swish(b['psu'] + 0.55, -6, 'PSU slides in')
put(b['psu'] + 1.45, 'snap/shut_and_lock_mixkit-2849.wav', -1, semis=-1.5, keep=0.3, note='PSU locks')
for i, t in enumerate([b['psu'] + 1.1, b['psu'] + 1.3]): swish(t + 0.2, -14, 'cable routes'); put(t + 0.7, 'snap/hard_single_key_press_in_a_laptop_mixkit-2542.wav', -4, keep=0.1, note='cable plugs in')
label(b['psu'] + 1.4, 'psu'); ticks(b['psu'] + 1.4, 0.6, note='saved +$40')
# ---- GPU: camera swings to the front, riser routes and clicks, hero glide, hold, turn, seat ----
whoosh(b['gpu'], -10, 'camera to front'); swish(b['gpu'] - 0.3, -13, 'riser routes'); put(b['gpu'] + 0.1, 'snap/single_key_press_in_a_laptop_mixkit-2541.wav', -5, keep=0.1, note='riser plugs in')
put(b['gpu'] + 0.75, 'whoosh/' + WH[_w[0] % len(WH)], -8, 'peak', note='GPU hero glide'); _w[0] += 1
swish(b['gpu'] + 1.6, -9, 'GPU turns in')
put(b['gpu'] + 2.35, 'impact/short_bass_hit_mixkit-2299.wav', -9, hp=140, note='GPU seats (weight)'); put(b['gpu'] + 2.35, 'snap/gear_lock_sound_mixkit-2856.wav', -2, keep=0.3, note='bracket locks')
put(b['gpu'] + 3.15, 'snap/old_camera_shutter_click_mixkit-1137.wav', -6, keep=0.1, note='GPU power plugs in')
# ---- payoff: card, $2,199 lands hard, sheet rows tick, launch price, footer ----
put(b['total'] - 0.12, 'ui/sw-pop-bubble.wav', -9, note='payoff card'); whoosh(b['total'] + 0.4, -15, 'camera pulls back')
put(b['total'] + 0.02, 'impact/fast_impact_blow_mixkit-2655.wav', -7, hp=140, note='$2,199 lands'); put(b['total'] + 0.02, 'snap/karabiner_click_wikimedia-cc0.wav', -2, keep=0.12, note='$2,199 click')
for i in range(7): put(b['total'] + 0.45 + i * 0.07, 'counter/sw-tap-ui-tick.wav', -9, 'start', semis=i * 0.6, note=f'sheet row {i + 1}')
put(b['launch'] + 0.6, 'ui/sw-mention-pop.wav', -7, note='launch $999'); put(b['launch'] + 0.95, 'payoff/sw-success-subtle-ping.wav', -12, note='footer')
swish(b['launch'] + 0.35, -11, 'glass back on'); put(b['launch'] + 0.7, 'snap/safe_lock_mixkit-2853.wav', -5, keep=0.25, note='glass seats')
# ---- loop: card out, end card, power on, fans spin up, glass off, burst back into the exploded view, hook card ----
put(b['loop'] + 0.1, 'ui/sw-modal-close-fall.wav', -10, note='payoff card leaves'); put(b['loop'] + 0.3, 'ui/sw-message-incoming-pop.wav', -10, note='end card')
put(ON, 'snap/sw-switch-hard-on.wav', 0, keep=0.2, note='power on'); put(ON + 0.02, 'snap/light_switch_tap_click_mixkit-2585.wav', -9, keep=0.12, note='RGB snaps on')
put(ON, 'power/engine_slow_spinning_whoosh_mixkit-1721.wav', -14, 'start', note='fans spin up')
swish(BURST - 0.2, -10, 'glass lifts off'); put(BURST + 0.38, 'whoosh/' + WH[_w[0] % len(WH)], -9, 'peak', note='burst'); _w[0] += 1
put(DUR - 0.34, 'ui/sw-popover-pop.wav', -11, note='hook card back')

# ---- duck under the voice (-3 dB), soft limit, set the bus ~7.5 LU under the voice ----
voice = decode(ROOT / 'assets/voice.wav', 1)[:, 0]; n = int(SR * DUR); mix = mix[:n]
v = np.zeros(n, np.float32); v[:min(n, len(voice))] = voice[:n]
w = int(0.05 * SR); e = np.sqrt(np.convolve(v ** 2, np.ones(w) / w, 'same')); e = np.convolve(e, np.ones(w * 4) / (w * 4), 'same')
duck = 1 - (1 - 10 ** (-3 / 20)) * np.clip(e / (e.max() * 0.25 + 1e-9), 0, 1); mix *= duck[:, None]
def lufs(path):
    o = subprocess.run(['ffmpeg', '-nostats', '-i', str(path), '-af', 'ebur128=peak=true', '-f', 'null', '-'], capture_output=True, text=True).stderr
    return float(re.findall(r'I:\s+(-?[\d.]+) LUFS', o)[-1]), float(re.findall(r'Peak:\s+(-?[\d.]+) dBFS', o)[-1])
def write(a, path, bits=24):
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', '2', '-i', '-', '-c:a', f'pcm_s{bits}le', str(path)], input=a.astype(np.float32).tobytes(), check=True)
vl, _ = lufs(ROOT / 'assets/voice.wav'); gain = 0.0; out = HERE / 'bfdeals_sfx.wav'
for it in range(4):
    a = mix * 10 ** (gain / 20); a = np.tanh(a / 0.6) * 0.6                     # soft limiter (peaks stay under ~ -4.4 dBFS)
    write(a, out); l, pk = lufs(out); err = (vl - TARGET_LU_BELOW) - l
    if abs(err) < 0.3: break
    gain += err
prev = a + np.stack([v, v], 1) * 1.0; prev = np.tanh(prev / 0.95) * 0.95; write(prev, HERE / 'bfdeals_preview.wav', 16)
(HERE / 'cue_sheet.json').write_text(json.dumps(LOG, indent=1))
over = {k: c for k, c in USE.items() if c >= 3 and not k.startswith('counter/') and k not in LABEL and k != 'snap/sw-click-crisp-primary.wav'}   # crisp-primary = the counter-stop click
print(f'voice {vl:.1f} LUFS | sfx {l:.1f} LUFS ({vl - l:.1f} LU under), peak {pk:.1f} dBFS | {len(LOG)} cues | bus gain {gain:+.1f} dB')
if over: print('files used 3+ times (not counters/labels):', over)
