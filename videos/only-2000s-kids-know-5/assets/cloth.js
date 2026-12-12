// A real cloth simulation (position-based dynamics) for the dust sheet over #5.
// Run once at load, deterministic: (1) a flat sheet drops onto the Zune in its cubby and settles (frame 0 / rest pose);
// (2) the reveal: a hand grabs the peak, pulls it forward out of the cubby and whips it up out of frame. Recorded at 120 Hz.
// Colliders: the Zune (oriented box), every cabinet board (boxes), the bench top. World units (metres).
import * as THREE from "three";

export function simulateCloth({ size = 0.27, n = 54, center, top, backZ = -1e9, obbs = [], boxes = [], benchY = 0, grabPath, revealT = 0.85, fps = 120 }) {
  const N = n + 1, C = N * N, sp = size / n, P = new Float32Array(C * 3), Q = new Float32Array(C * 3), inv = new Float32Array(C).fill(1);
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const k = (j * N + i) * 3;
    // start: flat, slightly sagging sheet just above the Zune's top, with a tiny deterministic ripple so folds have a seed
    const x = -size / 2 + i * sp, z = -size / 2 + j * sp;
    // the part that would pass the back wall starts as a flap standing up behind the Zune: it falls down the gap
    let wz = center.z + z, wy = top + 0.012 + 0.0015 * Math.sin(i * 0.9 + j * 0.37) + 0.001 * Math.cos(j * 1.3);
    if (wz < backZ) { wy += backZ - wz; wz = backZ + 0.002 * Math.sin(i * 0.7); }
    P[k] = center.x + x; P[k + 1] = wy; P[k + 2] = wz; }
  Q.set(P);
  // constraints: structural, shear, bend (two apart)
  const cons = []; const link = (a, b, s) => { const dx = P[a * 3] - P[b * 3], dy = P[a * 3 + 1] - P[b * 3 + 1], dz = P[a * 3 + 2] - P[b * 3 + 2]; cons.push(a, b, Math.hypot(dx, dy, dz), s); };
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const a = j * N + i;
    if (i + 1 < N) link(a, a + 1, 1); if (j + 1 < N) link(a, a + N, 1);
    if (i + 1 < N && j + 1 < N) { link(a, a + N + 1, 0.6); link(a + 1, a + N, 0.6); }
    if (i + 2 < N) link(a, a + 2, 0.12); if (j + 2 < N) link(a, a + 2 * N, 0.12); }
  const CN = cons.length / 4, M = 0.0024;                                                   // collision margin (cloth half-thickness)
  // oriented boxes: { c: Vector3, ax: [Vector3 x3], h: [hx, hy, hz] }
  function collide(k, fric) {
    let x = P[k], y = P[k + 1], z = P[k + 2], hit = false;
    for (const o of obbs) { const dx = x - o.c.x, dy = y - o.c.y, dz = z - o.c.z, l = [0, 0, 0];
      for (let a = 0; a < 3; a++) l[a] = dx * o.ax[a].x + dy * o.ax[a].y + dz * o.ax[a].z;
      const pen = [0, 1, 2].map(a => o.h[a] + M - Math.abs(l[a])); if (pen[0] <= 0 || pen[1] <= 0 || pen[2] <= 0) continue;
      let a = 0; if (pen[1] < pen[a]) a = 1; if (pen[2] < pen[a]) a = 2; const s = Math.sign(l[a]) || 1;
      x += o.ax[a].x * pen[a] * s; y += o.ax[a].y * pen[a] * s; z += o.ax[a].z * pen[a] * s; hit = true; }
    for (const b of boxes) { if (x < b[0] - M || x > b[3] + M || y < b[1] - M || y > b[4] + M || z < b[2] - M || z > b[5] + M) continue;
      const d = [x - (b[0] - M), (b[3] + M) - x, y - (b[1] - M), (b[4] + M) - y, z - (b[2] - M), (b[5] + M) - z]; let m = 0; for (let q = 1; q < 6; q++) if (d[q] < d[m]) m = q;
      if (m === 0) x = b[0] - M; else if (m === 1) x = b[3] + M; else if (m === 2) y = b[1] - M; else if (m === 3) y = b[4] + M; else if (m === 4) z = b[2] - M; else z = b[5] + M; hit = true; }
    if (y < benchY + M) { y = benchY + M; hit = true; }
    if (hit && fric) { Q[k] = Q[k] + (x - Q[k]) * (1 - fric); Q[k + 2] = Q[k + 2] + (z - Q[k + 2]) * (1 - fric); }   // friction: damp tangential motion on contact
    P[k] = x; P[k + 1] = y; P[k + 2] = z; }
  function step(dt, iters, damp, pins) {
    for (let i = 0; i < C; i++) { if (!inv[i]) continue; const k = i * 3;
      const vx = (P[k] - Q[k]) * damp, vy = (P[k + 1] - Q[k + 1]) * damp, vz = (P[k + 2] - Q[k + 2]) * damp;
      Q[k] = P[k]; Q[k + 1] = P[k + 1]; Q[k + 2] = P[k + 2]; P[k] += vx; P[k + 1] += vy - 9.81 * dt * dt; P[k + 2] += vz; }
    if (pins) for (const [i, x, y, z] of pins) { P[i * 3] = x; P[i * 3 + 1] = y; P[i * 3 + 2] = z; }
    for (let it = 0; it < iters; it++) {
      for (let c = 0; c < CN; c++) { const a = cons[c * 4], b = cons[c * 4 + 1], r = cons[c * 4 + 2], s = cons[c * 4 + 3], wa = inv[a], wb = inv[b], w = wa + wb; if (!w) continue;
        const ka = a * 3, kb = b * 3, dx = P[kb] - P[ka], dy = P[kb + 1] - P[ka + 1], dz = P[kb + 2] - P[ka + 2], d = Math.hypot(dx, dy, dz) || 1e-9, f = (d - r) / d * s / w;
        P[ka] += dx * f * wa; P[ka + 1] += dy * f * wa; P[ka + 2] += dz * f * wa; P[kb] -= dx * f * wb; P[kb + 1] -= dy * f * wb; P[kb + 2] -= dz * f * wb; }
      for (let i = 0; i < C; i++) if (inv[i]) collide(i * 3, it === iters - 1 ? 0.6 : 0); } }
  // 1) drape and settle
  const dt = 1 / 360;
  for (let s = 0; s < 1000; s++) step(dt, 10, s < 700 ? 0.992 : 0.95, null);
  for (let s = 0; s < 120; s++) step(dt, 10, 0.8, null);
  const rest = Float32Array.from(P);
  // 2) the reveal: grab the vertices round the highest point
  let gi = 0; for (let i = 1; i < C; i++) if (P[i * 3 + 1] > P[gi * 3 + 1] - 1e-6 && Math.hypot(P[i * 3] - center.x, P[i * 3 + 2] - center.z) < Math.hypot(P[gi * 3] - center.x, P[gi * 3 + 2] - center.z) + 0.004 && P[i * 3 + 1] > top - 0.01) gi = i;
  const gx = gi % N, gy = (gi / N) | 0, grab = [];
  for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) { const a = (gy + j) * N + (gx + i); if (gx + i < 0 || gx + i >= N || gy + j < 0 || gy + j >= N) continue;
    grab.push([a, P[a * 3] - P[gi * 3], P[a * 3 + 1] - P[gi * 3 + 1], P[a * 3 + 2] - P[gi * 3 + 2]]); inv[a] = 0; }
  const g0 = new THREE.Vector3(P[gi * 3], P[gi * 3 + 1], P[gi * 3 + 2]);
  const frames = [], per = Math.round(360 / fps), total = Math.round(revealT * 360);
  Q.set(P);
  for (let s = 0; s <= total; s++) {
    if (s % per === 0) frames.push(Float32Array.from(P));
    const off = grabPath(s / total); const pins = grab.map(([a, dx, dy, dz]) => [a, g0.x + off.x + dx, g0.y + off.y + dy, g0.z + off.z + dz]);
    step(dt, 14, 0.995, pins); }
  return { N, rest, frames, fps, grabIndex: gi }; }

export function clothMesh(sim, size, mats) {
  const geo = new THREE.PlaneGeometry(size, size, sim.N - 1, sim.N - 1);       // vertex order: row j (top..bottom in the plane), column i; we write positions directly
  const pos = geo.attributes.position; pos.array.set(remap(sim.rest, sim.N)); pos.needsUpdate = true; geo.computeVertexNormals();
  const m = new THREE.Mesh(geo, mats); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; return m; }
// PlaneGeometry rows run from +y to -y; our sim rows run from -z to +z. Same order works (row j = j-th row), so it is a straight copy.
function remap(a) { return a; }
export function setCloth(mesh, sim, t) {                    // t: seconds into the reveal (<0 = rest)
  const pos = mesh.geometry.attributes.position, F = sim.frames;
  if (t <= 0) pos.array.set(sim.rest);
  else { const f = Math.min(F.length - 1.001, t * sim.fps), i = Math.floor(f), u = f - i, A = F[i], Bf = F[i + 1], o = pos.array;
    for (let k = 0; k < o.length; k++) o[k] = A[k] + (Bf[k] - A[k]) * u; }
  pos.needsUpdate = true; mesh.geometry.computeVertexNormals(); mesh.geometry.computeBoundingSphere(); }
