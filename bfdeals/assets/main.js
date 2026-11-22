// "Don't buy a GPU this Black Friday": the 3D world, animation and camera, a pure function of t (seconds). Timing: window.BEATS (assets/beats.js).
import * as THREE from "three";
import { createStage, W, H } from "./stage.js";
import { buildWorld } from "./world.js";
import { drawOn, rng } from "./lib.js";

const B = window.BEATS, host = window.__world || (window.__world = { clock: { t: 0 } });
const realRandom = Math.random; Math.random = rng(1234);       // deterministic GTAO noise etc.
await document.fonts.ready;
const S = await createStage(document.getElementById("world-canvas") || document.getElementById("c"), host.base || "");
const { scene, camera, L } = S;
const { P, A, spin, M } = buildWorld(scene);
const GL = { o: M.glass.opacity, e: M.glass.envMapIntensity };
P.case.traverse((o) => { if (o.isMesh) o.castShadow = false; });     // the shell must not darken what is inside it
Math.random = realRandom;

// ---------- easing ----------
const clamp01 = (x) => Math.max(0, Math.min(1, x)), seg = (t, a, b) => clamp01((t - a) / (b - a));
const eInOut = (x) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2), eOut = (x) => 1 - Math.pow(1 - x, 3);
const lerp3 = (a, b, k) => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
const click = (t, t0) => { const u = seg(t, t0, t0 + 0.16); return u > 0 && u < 1 ? Math.sin(u * Math.PI) * Math.exp(-u * 2) : 0; };   // recoil when a part seats
const bez = (a, b, c, u) => a.map((v, j) => (1 - u) * (1 - u) * v + 2 * u * (1 - u) * b[j] + u * u * c[j]);

// ---------- installs: waypoints W (offsets from home, last = seated), F = share of the flight per leg, R = small rotation that settles early ----------
const PART = {
  board: { W: [[0.03, 0.0, 0.38], [0.014, 0, 0.03], [0.014, 0, 0.006], [0, 0, 0]], F: [0.64, 0.17, 0.19], R: [0, -0.12, 0.05], ts: B.board + 0.15, d: 1.1 },   // I/O slides into the rear cut-out last
  cpu:   { W: [[0, 0.26, 0.4], [0, 0.04, 0.24], [0, 0, 0.012], [0, 0, 0]], F: [0.36, 0.42, 0.22], R: [0, 0, 0.4], ts: B.cpu + 0.75, d: 0.75 },                  // waits for the load plate
  aio:   { W: [[0.05, 0.3, 0.5], [0.0, 0.0, 0.3], [0, 0, 0.03], [0, 0, 0]], F: [0.36, 0.4, 0.24], R: [0.1, -0.16, 0], ts: B.aio + 0.15, d: 1.2 },               // waits for the lever to lock
  ram1:  { W: [[0, 0.28, 0.42], [0, 0.015, 0.3], [0, 0, 0.03], [0, 0, 0]], F: [0.36, 0.38, 0.26], R: [0, 0, 0], ts: B.ram + 0.15, d: 0.6 },
  ram2:  { W: [[0, 0.28, 0.42], [0, 0.015, 0.3], [0, 0, 0.03], [0, 0, 0]], F: [0.36, 0.38, 0.26], R: [0, 0, 0], ts: B.ram + 0.75, d: 0.6 },
  psu:   { W: [[-0.42, 0, 0], [-0.17, 0, 0], [0, 0, 0]], F: [0.55, 0.45], R: [0, 0, 0], ts: B.psu + 0.45, d: 1.0 },                                              // in through the rear PSU opening
  gpu:   { W: [[0.78, 0.02, 0.3], [0.15, 0.03, 0.42], [0.012, 0.03, 0.2], [0.012, 0.03, 0.004], [0, 0, 0]], F: [0.3, 0.3, 0.26, 0.14], R: [0, 0.42, 0], RH: 0.32, RK: 0.62, ts: B.gpu + 0.6, d: 1.75, ease: "reveal" },
};
const keys = Object.keys(PART);
// exploded view (frame 0 and the end): every part fully outside the case, spread in the screen plane
const EXPL = { board: [0.0, 0.03, 0.26], cpu: [-0.03, 0.2, 0.3], aio: [0.02, 0.26, 0.44], ram1: [0.21, 0.05, 0.58], ram2: [0.235, 0.07, 0.62], gpu: [0.07, 0.02, 0.5], psu: [-0.17, 0.4, 0.1] };
const EXR = { psu: [-Math.PI / 2, 0, 0] };          // floating, the PSU turns its RM850x label to the camera   // pump stays ahead of the CPU along z
const ESC = { psu: [0], gpu: [1, 2] };                 // PSU out the rear; GPU lifts its fingers out of the riser connector first
const BD = { gpu: 0, ram2: 0.03, ram1: 0.05, aio: 0.08, psu: 0.1, cpu: 0.16, board: 0.3 };   // burst order: whatever is in front leaves first                           // the axis a part clears the case along first in the burst (default z, out of the open side)
const OUT = ["gpu", "psu", "ram2", "ram1", "aio", "cpu", "board"];        // reverse build order
const OUT0 = B.build + 0.2, OUT_GAP = 0.11, OUT_T = 0.9, BURST = B.DUR - 1.05;
const EXIT = { psu: [-0.9, 0.5, 0.3], gpu: [0.9, -0.15, 0.5], board: [-0.3, 1.2, 0.3], aio: [0.2, 1.3, 0.3], ram1: [0.9, 0.15, 0.4], ram2: [0.9, 0.2, 0.4] };
function along(s, k) { let acc = 0; for (let i = 0; i < s.F.length; i++) { const f = s.F[i]; if (k <= acc + f || i === s.F.length - 1) return lerp3(s.W[i], s.W[i + 1], clamp01((k - acc) / f)); acc += f; } return [0, 0, 0]; }
const bob = (k, t) => { const i = keys.indexOf(k) + 1.7; return [0.004 * Math.sin(t * 0.9 + i), 0.006 * Math.sin(t * 1.1 + i * 2.1), 0.004 * Math.cos(t * 0.7 + i)]; };
const exploded = (k, t) => { const e = EXPL[k], b = bob(k, t); return [e[0] + b[0], e[1] + b[1], e[2] + b[2]]; };
function burstOff(k, t) { const T0 = BURST + (BD[k] || 0), ax = ESC[k] || [2], a1 = eOut(seg(t, T0, T0 + 0.45)), a2 = eInOut(seg(t, T0 + 0.25, T0 + 0.75)), e = EXPL[k], b = bob(k, t);
  return e.map((v, j) => (v + b[j] * a2) * (ax.includes(j) ? a1 : a2)); }
const reveal = (u) => (u < 0.26 ? 0.3 * eOut(u / 0.26) : u < 0.44 ? 0.3 + 0.012 * (u - 0.26) / 0.18 : 0.312 + 0.688 * eInOut((u - 0.44) / 0.56));   // glide in, hold the hero angle, then install
const tmpQ = new THREE.Quaternion(), tmpE = new THREE.Euler();

function animateParts(t) {
  keys.forEach((k) => {
    const g = P[k], home = g.userData.home, s = PART[k];
    let off = [0, 0, 0], rot = [0, 0, 0], vis = true;
    if (t < s.ts) {                                   // exploded hook, then the take-apart sweep
      const oi = OUT.indexOf(k), t0 = OUT0 + oi * OUT_GAP, u = seg(t, t0, t0 + OUT_T);
      const E = exploded(k, t), X = EXIT[k] || [0.15 * Math.sin(oi * 2.3), 1.3, 0.25], dir = EXPL[k], dn = Math.hypot(...dir) || 1;
      const Cp = E.map((v, j) => v + dir[j] / dn * 0.18), Z = E.map((v, j) => v + X[j]);
      const p = u * u * u * (u * (6 * u - 15) + 10) * 0.4 + u * u * 0.6;         // smooth start, accelerating exit
      const xr = EXR[k] || [0, 0, 0]; off = bez(E, Cp, Z, p); rot = [xr[0] + 0.3 * p * Math.sin(oi * 1.7 + 0.4), xr[1] + 0.3 * p * Math.cos(oi * 1.1), xr[2] + 0.12 * p * Math.sin(oi * 2.9)];
      vis = u < 1;
    } else {
      const u = seg(t, s.ts, s.ts + s.d), e = s.ease === "reveal" ? reveal(u) : eOut(u);
      off = along(s, e); const r1 = s.RK ? clamp01((e - s.RH) / (s.RK - s.RH)) : clamp01(e / s.F[0]); rot = s.R.map((v) => v * (1 - eInOut(r1)));
      const last = s.W[s.W.length - 2], n = Math.hypot(...last) || 1, c = click(t, s.ts + s.d) * 0.0012; off = off.map((v, j) => v + last[j] / n * c);
      if (t > BURST) { const E = burstOff(k, t); off = off.map((v, j) => v + E[j]); const xr = EXR[k], a = eInOut(seg(t, BURST + (BD[k] || 0) + 0.25, BURST + (BD[k] || 0) + 0.75)); if (xr) rot = rot.map((v, j) => v + xr[j] * a); }
    }
    g.visible = vis; g.position.set(home.x + off[0], home.y + off[1], home.z + off[2]);
    tmpQ.setFromEuler(tmpE.set(rot[0], rot[1], rot[2])); g.quaternion.copy(tmpQ).multiply(g.userData.q);
  });
  // glass: on for the case beat (the panoramic corner), off before the board, back on before power-on, off first in the burst
  { const g = P.glass, inA = eInOut(seg(t, B.case - 0.5, B.case + 0.2)), outA = eInOut(seg(t, B.board - 0.35, B.board + 0.25));
    const inB = eInOut(seg(t, B.launch + 0.1, B.launch + 0.7)), outB = eInOut(seg(t, BURST - 0.42, BURST - 0.02));     // the glass is off before any part moves
    let off; if (t < B.launch) { const on = inA * (1 - outA); off = [0, 0.42 * outA * outA, 0.5 * (1 - on)]; g.visible = on > 0.001; }
    else { off = [0, 0.62 * outB * outB, 0.5 * (1 - inB)]; g.visible = inB > 0.001 && outB < 0.999; }     // lifts straight up, never toward the lens
    const fade = t < B.launch ? inA * (1 - outA) : inB * (1 - outB);     // the glass fades as it slides, so it never reads as a grey slab
    M.glass.opacity = GL.o * fade; M.glass.envMapIntensity = GL.e * fade; M.glassEdge.opacity = 0.55 * fade;
    g.position.set(...off); }
  // AM5: lever out, load plate up, CPU drops in, plate down, lever locks (done before the AIO arrives)
  { const c = B.cpu, pre = t < B.build + 0.3 ? 0 : 1;
    const open = eInOut(seg(t, c + 0.1, c + 0.5)) * (1 - eInOut(seg(t, c + 1.65, c + 2.0)));
    const lev = eInOut(seg(t, c + 0.05, c + 0.35)) * (1 - eInOut(seg(t, c + 2.05, c + 2.35)));
    A.board.loadPlate.rotation.x = -1.9 * open * pre; A.board.lever.rotation.x = 1.05 * lev * pre; }     // lever tip swings out (+z), never into the board
  // cables: hidden in the exploded hook, routed after the PSU lands (GPU power after the GPU), pulled in the burst
  const out = 1 - eInOut(seg(t, BURST - 0.25, BURST));
  A.cab.forEach((bd, i) => { const a = i === 2 ? B.gpu + 2.45 : B.psu + 1.1 + i * 0.2, p = t < B.build ? 0 : eInOut(seg(t, a, a + 0.7)) * out;
    for (const w of bd.userData.wires) drawOn(w, p); });
  // riser: routed from the board's x16 slot to the floor connector just before the GPU arrives
  { const p = t < B.build ? 0 : eInOut(seg(t, B.gpu - 0.6, B.gpu + 0.1)) * (1 - eInOut(seg(t, BURST - 0.3, BURST)));
    for (const m of A.riser.userData.ribbons) drawOn(m, p);
    const pl = A.riser.userData.plug; pl.visible = p > 0.001; pl.position.z = 0.019 + 0.12 * (1 - eOut(clamp01(p * 1.6))); }
}

// ---------- camera: one key per beat, eased; subtle drift ----------
const k = (t, p, l) => ({ t, p, l }), SK = [-0.076, 0.283, 0.004], DM = [-0.003, 0.285, 0.02];
const F0 = [0.36, 0.6, 2.45], F0L = [-0.03, 0.44, 0.14];
const CAM = [
  k(0, F0, F0L), k(B.build + 0.4, [0.34, 0.5, 2.2], [-0.02, 0.36, 0.08]),
  k(B.case - 0.2, [1.3, 0.44, 1.45], [0.02, 0.23, 0.0]), k(B.board - 0.25, [1.08, 0.46, 1.6], [0.0, 0.24, 0.0]),
  k(B.board + 0.55, [0.36, 0.38, 1.08], [-0.08, 0.24, 0.0]), k(B.cpu - 0.15, [0.33, 0.39, 1.03], [-0.08, 0.24, 0.0]),
  k(B.cpu + 0.55, [SK[0] + 0.07, SK[1] + 0.05, 0.36], [SK[0], SK[1] - 0.004, SK[2]]), k(B.cta - 0.1, [SK[0] + 0.06, SK[1] + 0.05, 0.34], [SK[0], SK[1] - 0.004, SK[2]]),
  k(B.cta + 0.9, [SK[0] + 0.15, SK[1] + 0.09, 0.66], [SK[0] + 0.02, SK[1] - 0.02, SK[2]]), k(B.aio - 0.2, [SK[0] + 0.16, SK[1] + 0.09, 0.7], [SK[0] + 0.02, SK[1] - 0.02, SK[2]]),
  k(B.aio + 0.5, [0.62, 0.42, 1.25], [0.0, 0.3, 0.0]), k(B.ram - 0.3, [0.56, 0.43, 1.17], [0.0, 0.3, 0.0]),
  k(B.ram + 0.45, [0.24, 0.42, 0.36], DM), k(B.psu - 0.25, [0.25, 0.43, 0.38], DM),
  k(B.psu + 0.4, [-1.12, 0.42, 0.72], [-0.2, 0.17, -0.06]), k(B.gpu - 0.6, [-1.04, 0.44, 0.8], [-0.17, 0.18, -0.04]),
  k(B.gpu + 0.55, [0.4, 0.3, 1.95], [0.03, 0.17, 0.42]), k(B.total - 0.05, [0.4, 0.28, 1.52], [-0.03, 0.19, 0.12]),
  k(B.total + 0.9, [1.0, 0.5, 1.9], [0.02, 0.27, 0.03]), k(B.loop, [0.95, 0.5, 1.82], [0.02, 0.27, 0.04]),
  k(B.DUR, F0, F0L),
];
function camAt(t) { let i = 0; while (i < CAM.length - 2 && t > CAM[i + 1].t) i++; const a = CAM[i], b = CAM[i + 1], u = eInOut(seg(t, a.t, b.t)); return [lerp3(a.p, b.p, u), lerp3(a.l, b.l, u)]; }

// ---------- the PC's own lights: on in the hook, off for the build, snap on at power-on ----------
const ON = B.loop + 0.2;
function lightsAt(t) { const on = host.__forceOn ? 1 : Math.max(seg(t, ON, ON + 0.35), 1 - seg(t, B.build, B.build + 0.3));
  const flick = !host.__forceOn && t > ON && t < ON + 0.35 ? (Math.sin((t - ON) * 60) > 0 ? 1 : 0.4) : 1;
  for (const m of A.rgb) m.emissiveIntensity = m.userData.k * on * flick;
  S.grade.uniforms.uLift.value = 0.5 * seg(t, ON, ON + 0.2) * (1 - seg(t, ON + 0.3, ON + 1.2)); }
function fanAngle(t, sp) { const dn = 0.8, a = Math.min(t, B.build) + (t > B.build ? Math.min(t - B.build, dn) - Math.pow(Math.min(t - B.build, dn), 2) / (2 * dn) : 0);
  const u = t - ON, ramp = 1.0, b = u <= 0 ? 0 : (u < ramp ? u * u / (2 * ramp) : u - ramp / 2); return sp * Math.PI * 2 * (a + b); }

// ---------- world-anchored labels (ring + leader + plate) ----------
const v = new THREE.Vector3();
function project(p) { v.copy(p).project(camera); return [(v.x + 1) * 0.5 * W, (1 - v.y) * 0.5 * H]; }
const $ = (id) => document.getElementById(id);
function placeLabel(id, p, dx, dy) {
  const ring = $(id + "-ring"); if (!ring) return; const g = project(p), line = $(id + "-line"), plate = $(id + "-plate");
  ring.setAttribute("cx", g[0].toFixed(1)); ring.setAttribute("cy", g[1].toFixed(1));
  const px = Math.min(940 - plate.offsetWidth, Math.max(70, g[0] + dx)), py = Math.min(1060, Math.max(440, g[1] + dy));
  plate.style.left = px + "px"; plate.style.top = py + "px";
  const ex = g[0] < px ? px : g[0] > px + plate.offsetWidth ? px + plate.offsetWidth : g[0];
  const ey = g[1] < py ? py : g[1] > py + plate.offsetHeight ? py + plate.offsetHeight : py + plate.offsetHeight / 2;
  line.setAttribute("x1", ex.toFixed(1)); line.setAttribute("y1", ey.toFixed(1)); line.setAttribute("x2", g[0].toFixed(1)); line.setAttribute("y2", g[1].toFixed(1));
}
const LAB = {
  case: [() => new THREE.Vector3(0.2, 0.33, 0.13), -560, -300],
  board: [() => P.board.localToWorld(A.board.boardLabel.clone()), 110, -380],
  cpu: [() => P.cpu.localToWorld(new THREE.Vector3(0, 0, 0.0045)), 110, -360],
  aio: [() => P.aio.localToWorld(new THREE.Vector3(0.0, 0.03, 0.05)), 120, -400],
  ram: [() => P.ram2.localToWorld(new THREE.Vector3(0, 0.03, 0.004)), 100, 230],
  psu: [() => P.psu.localToWorld(new THREE.Vector3(-0.07, 0.02, 0.02)), 80, -420],
  gpu: [() => P.gpu.localToWorld(new THREE.Vector3(0.1, 0.05, 0.025)), -440, 200],
};

host.__dbg = { scene, camera, THREE, P, A, B, anim: (t) => animateParts(t), PART, EXPL };
host.render = (t) => {
  animateParts(t); lightsAt(t);
  for (const [r, sp] of spin) r.rotation.z = fanAngle(t, sp);
  S.grade.uniforms.uSeed.value = Math.round(t * 60) * 0.618;
  const [cp, cl] = camAt(t), shot = host.__shot ? host.__shot(t) : null;          // tools can pin a camera
  if (shot) S.frame(shot[0], shot[1]); else S.frame([cp[0] + Math.sin(t * 0.9 + 1.3) * 0.003, cp[1] + Math.sin(t * 1.3 + 0.4) * 0.002, cp[2]], cl);
  for (const [id, [fn, dx, dy]] of Object.entries(LAB)) placeLabel("lb-" + id, fn(), dx, dy);
};
await S.renderer.compileAsync(scene, camera);
host.render(host.clock?.t || 0); host.ready?.();
