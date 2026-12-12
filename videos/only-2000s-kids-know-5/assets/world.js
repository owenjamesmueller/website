// "Only 2000s kids know #5": a dusty walnut display cabinet on the workbench, five 2000s gadgets in its cubbies,
// #5 (brown Zune 30) under a dusty linen cloth. Units: metres, y up, bench top at y = 0, camera side = +z, pegboard at z = -0.6.
// Models: four CC-BY Sketchfab models (credits in models/CREDITS.md), normalised to the real sizes in FACTS.md;
// the Zune 30 is modelled here from the straight-on photo refs/zune/cm_09.jpg (measured at 0.083 mm/px).
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { buildRazr } from "./razr.js";
import { simulateCloth, clothMesh } from "./cloth.js";

export function mulberry32(a) { return function () { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

// ---------- helpers ----------
const geoCache = new Map();
function rbox(w, h, d, r, seg = 3) { r = Math.max(0.00005, Math.min(r, w / 2.05, h / 2.05, d / 2.05)); const k = [w, h, d, r, seg].join("|");
  if (!geoCache.has(k)) geoCache.set(k, new RoundedBoxGeometry(w, h, d, seg, r)); return geoCache.get(k); }
function box(parent, w, h, d, mat, x, y, z, r = 0.001, cast = true) {
  const m = new THREE.Mesh(rbox(w, h, d, r), mat); m.position.set(x, y, z); m.castShadow = cast; m.receiveShadow = true; parent.add(m); return m; }
function canvasTex(w, h, draw, srgb = true, repeat) {
  const c = document.createElement("canvas"); c.width = w; c.height = h; const g = c.getContext("2d"); draw(g, w, h);
  const t = new THREE.CanvasTexture(c); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 16;
  if (repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(repeat[0], repeat[1]); } return t; }
function heightNormal(N, seed, blobs, rmin, rmax, strength) {
  const rnd = mulberry32(seed), h = new Float32Array(N * N);
  for (let i = 0; i < blobs; i++) { const cx = rnd() * N, cy = rnd() * N, r = rmin + rnd() * (rmax - rmin), a = (rnd() - 0.5);
    const R = Math.ceil(r); for (let dy = -R; dy <= R; dy++) for (let dx = -R; dx <= R; dx++) { const d = Math.hypot(dx, dy) / r; if (d > 1) continue;
      const x = ((Math.floor(cx) + dx) % N + N) % N, y = ((Math.floor(cy) + dy) % N + N) % N; h[y * N + x] += a * (1 - d * d); } }
  return canvasTex(N, N, (g) => { const im = g.createImageData(N, N);
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const hx = h[y * N + (x + 1) % N] - h[y * N + (x + N - 1) % N], hy = h[((y + 1) % N) * N + x] - h[((y + N - 1) % N) * N + x];
      const nx = -hx * strength, ny = -hy * strength, l = Math.hypot(nx, ny, 1), k = (y * N + x) * 4;
      im.data[k] = (nx / l * 0.5 + 0.5) * 255; im.data[k + 1] = (ny / l * 0.5 + 0.5) * 255; im.data[k + 2] = (1 / l * 0.5 + 0.5) * 255; im.data[k + 3] = 255; }
    g.putImageData(im, 0, 0); }, false, [1, 1]); }
function texSet(dir, rep) {
  const L = new THREE.TextureLoader(), set = (t, srgb) => { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...rep); t.anisotropy = 16; if (srgb) t.colorSpace = THREE.SRGBColorSpace; return t; };
  return Promise.all([L.loadAsync(dir + "/Diffuse.jpg").then(t => set(t, true)).catch(() => null), L.loadAsync(dir + "/nor_gl.jpg").then(t => set(t)).catch(() => null),
    L.loadAsync(dir + "/Rough.jpg").then(t => set(t)).catch(() => null)]); }

// split a mesh's triangles by a plane (local coords): returns [below, above] meshes sharing the material (used to hinge the Razr)
function splitMesh(mesh, axis, value) {
  const g = mesh.geometry.index ? mesh.geometry.toNonIndexed() : mesh.geometry.clone(), pos = g.attributes.position, n = pos.count / 3;
  const keep = [[], []]; for (let i = 0; i < n; i++) { let c = 0; for (let k = 0; k < 3; k++) c += pos.getComponent(i * 3 + k, axis); keep[c / 3 > value ? 1 : 0].push(i); }
  return keep.map(list => { const ng = new THREE.BufferGeometry();
    for (const [name, at] of Object.entries(g.attributes)) { const arr = new at.array.constructor(list.length * 3 * at.itemSize);
      list.forEach((tri, j) => { for (let k = 0; k < 3 * at.itemSize; k++) arr[j * 3 * at.itemSize + k] = at.array[tri * 3 * at.itemSize + k]; });
      ng.setAttribute(name, new THREE.BufferAttribute(arr, at.itemSize, at.normalized)); }
    const m = new THREE.Mesh(ng, mesh.material); m.castShadow = m.receiveShadow = true; return m; }); }

// ---------- downloaded models: load, bake every node transform into one group, normalise to real size ----------
const GL = new GLTFLoader();
async function loadModel(file, o) {
  const g = (await GL.loadAsync(`assets/models/${file}`)).scene; g.updateMatrixWorld(true);
  const out = new THREE.Group(), inner = new THREE.Group(); out.add(inner);
  g.traverse(m => { if (!m.isMesh) return; const c = m.clone(); c.geometry = m.geometry.clone().applyMatrix4(m.matrixWorld); c.position.set(0, 0, 0); c.rotation.set(0, 0, 0); c.scale.set(1, 1, 1);
    c.castShadow = c.receiveShadow = true; inner.add(c); });
  inner.rotation.set(...(o.rot || [0, 0, 0])); inner.updateMatrixWorld(true);
  let bb = new THREE.Box3().setFromObject(inner); const s = bb.getSize(new THREE.Vector3());
  const k = o.width ? o.width / s.x : o.height / s.y; inner.scale.multiplyScalar(k); inner.updateMatrixWorld(true);
  bb = new THREE.Box3().setFromObject(inner); const c = bb.getCenter(new THREE.Vector3());
  inner.position.set(-c.x, -bb.min.y, -c.z); out.userData.size = bb.getSize(new THREE.Vector3()); return out; }

// ---------- build ----------
export async function buildWorld(scene) {
  try { await Promise.all(['800 64px "Manrope"', '700 64px "Manrope"', '500 26px "PW Mono"', '700 26px "PW Mono"'].map(f => document.fonts.load(f))); } catch (e) {}
  const M = {}, P = {}, A = {}, screens = [], pucks = [];
  const peel = heightNormal(256, 11, 2600, 1.5, 4.5, 2.2);

  // ===== the display cabinet: lacquered American walnut (CC0 veneer scan), 3 rows (2 + 2 + 1 wide), stands on the bench against the pegboard =====
  const CW = 0.42, CD = 0.15, T = 0.018, CZ = -0.6 + 0.004 + CD / 2;
  const cab = new THREE.Group(); cab.name = "cabinet"; scene.add(cab); const boards = [];
  { const [map, nor, rough] = await texSet("assets/env/textures/american_walnut_veneer", [1, 1]);
    const mk = (rep, rot = 0, tint = 0xd89a70, cc = 0.45, env = 0.55) => { const m = new THREE.MeshPhysicalMaterial({ color: tint, roughness: 0.6, envMapIntensity: env, clearcoat: cc, clearcoatRoughness: 0.32 });
      if (map) { for (const [key, t] of [["map", map], ["normalMap", nor], ["roughnessMap", rough]]) { if (!t) continue; const c = t.clone(); c.repeat.set(...rep); c.rotation = rot; c.needsUpdate = true; m[key] = c; } m.normalScale = new THREE.Vector2(0.5, 0.5); }
      return m; };
    M.woodH = mk([0.75, 0.22], 0, 0x8f5d40, 0.0, 0.14); M.woodV = mk([0.22, 0.95], Math.PI / 2); M.woodBack = mk([0.7, 0.9], Math.PI / 2, 0xb07c58); M.woodEdge = mk([0.6, 0.05]); }
  // dust: a fine, even film (heavier toward the back, where no hand reaches), soft clean footprints where things stood
  const dustTex = (w, h, clear = []) => canvasTex(1024, Math.round(1024 * h / w), (g, W, H) => {
    const rnd = mulberry32(Math.round(w * 1e4 + h * 1e3)); g.clearRect(0, 0, W, H);
    const grad = g.createLinearGradient(0, 0, 0, H); grad.addColorStop(0, "rgba(140,135,128,0.09)"); grad.addColorStop(0.75, "rgba(140,135,128,0.04)"); grad.addColorStop(1, "rgba(140,135,128,0.015)"); g.fillStyle = grad; g.fillRect(0, 0, W, H);
    for (let i = 0; i < 26000; i++) { const v = 150 + rnd() * 70 | 0; g.fillStyle = `rgba(${v - 20},${v - 24},${v - 30},${0.04 + rnd() * 0.08})`; g.fillRect(rnd() * W, rnd() * H, 1, 1); }
    for (let i = 0; i < 260; i++) { const v = 200 + rnd() * 40 | 0; g.fillStyle = `rgba(${v},${v - 3},${v - 8},${0.25 + rnd() * 0.3})`; g.fillRect(rnd() * W, rnd() * H, 1.6, 1.6); }
    g.globalCompositeOperation = "destination-out";
    for (const [u0, v0, u1, v1] of clear) { g.filter = "blur(10px)"; g.fillStyle = "rgba(0,0,0,0.8)"; g.beginPath(); g.roundRect(u0 * W, v0 * H, (u1 - u0) * W, (v1 - v0) * H, 14); g.fill(); g.filter = "none"; } });
  const dust = (w, d, x, y, z, clear) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), new THREE.MeshStandardMaterial({ map: dustTex(w, d, clear), transparent: true, roughness: 1, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }));
    m.rotation.x = -Math.PI / 2; m.position.set(x, y + 0.0004, z); m.receiveShadow = true; m.renderOrder = 2; cab.add(m); return m; };
  const board = (w, h, d, mat, x, y, z, r = 0.0015) => { const m = box(cab, w, h, d, mat, x, y, z, r); boards.push(m); return m; };
  // carcass
  const X0 = -CW / 2, IW = (CW - 3 * T) / 2;
  const rows = [{ h: 0.175 }, { h: 0.155 }, { h: 0.155 }];   // bottom (Zune, wide) to top
  let y = 0; const floors = [];
  board(CW, T, CD, M.woodH, 0, T / 2, CZ); floors.push(T);
  for (const r of rows) { y += T + r.h; board(CW, T, CD, M.woodH, 0, y + T / 2, CZ); floors.push(y + T); }
  const TOP = y + T;
  // the top overhangs a little with a rounded front edge, like real furniture
  board(CW + 0.016, 0.012, CD + 0.012, M.woodH, 0, TOP + 0.006, CZ + 0.004, 0.004);
  board(T, TOP, CD, M.woodV, X0 + T / 2, TOP / 2, CZ); board(T, TOP, CD, M.woodV, -X0 - T / 2, TOP / 2, CZ);
  board(CW, TOP, 0.008, M.woodBack, 0, TOP / 2, CZ - CD / 2 + 0.004, 0.001);
  const midY0 = floors[1], midTop = floors[3] - T;
  board(T, midTop - midY0, CD - 0.004, M.woodV, 0, (midY0 + midTop) / 2, CZ - 0.002, 0.0012);
  // plinth: a recessed dark kick so the cabinet stands on the bench
  box(cab, CW - 0.02, 0.012, CD - 0.02, new THREE.MeshStandardMaterial({ color: 0x1d1612, roughness: 0.8 }), 0, -0.006, CZ, 0.001);
  cab.position.y = 0.012;
  const cubX = { L: X0 + T + IW / 2, R: -X0 - T - IW / 2, C: 0 };
  const SLOT = { ipod: [cubX.L, floors[2]], razr: [cubX.R, floors[2]], ds: [cubX.L, floors[1]], psp: [cubX.R, floors[1]], zune: [cubX.C, floors[0]] };
  A.cab = { CW, CH: TOP, CD, CZ, front: CZ + CD / 2, floors, cubX, IW, SLOT, y0: 0.012 };

  // ===== puck lights: one warm LED puck under each cubby's ceiling; off until its item is named =====
  const puckM = new THREE.MeshStandardMaterial({ color: 0x8d9096, roughness: 0.35, metalness: 0.9 });
  for (const [k, [x, fy]] of Object.entries(SLOT)) {
    const ceil = k === "zune" ? floors[1] - T : (k === "ipod" || k === "razr") ? floors[3] - T : floors[2] - T;
    const pz = CZ + CD / 2 - 0.045;
    const ring = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.005, 40), puckM); ring.position.set(x, ceil - 0.0025, pz); cab.add(ring);
    const lens = new THREE.Mesh(new THREE.CircleGeometry(0.0125, 40), new THREE.MeshStandardMaterial({ color: 0x111111, emissive: 0xffd0a0, emissiveIntensity: 0 }));
    lens.rotation.x = Math.PI / 2; lens.position.set(x, ceil - 0.0052, pz); cab.add(lens);
    const s = new THREE.SpotLight(0xffd2a6, 0, 0.6, 0.95, 0.8, 1.6); s.position.set(x, ceil - 0.008, pz); s.target.position.set(x, fy, pz - 0.035); cab.add(s, s.target);
    pucks.push({ key: k, lens, light: s, max: { zune: 1.5, ipod: 0.2, razr: 0.6, ds: 2.4, psp: 2.0 }[k] }); }
  dust(CW + 0.012, CD + 0.008, 0, TOP + 0.012, CZ + 0.004, []);
  dust(CW - 2 * T, CD - 0.006, 0, floors[0], CZ, [[0.4, 0.34, 0.6, 0.66]]);
  for (const fi of [1, 2]) { dust(IW, CD - 0.006, cubX.L, floors[fi], CZ, [[0.22, 0.3, 0.78, 0.72]]); dust(IW, CD - 0.006, cubX.R, floors[fi], CZ, [[0.06, 0.3, 0.94, 0.72]]); }

  // ===== the five gadgets =====
  const lean = -0.13;                                                                            // standing items lean back on a black wire display stand
  const wire = new THREE.MeshPhysicalMaterial({ color: 0x18191c, roughness: 0.42, metalness: 0.2, clearcoat: 0.4, clearcoatRoughness: 0.25 });
  const RW = 0.0012;
  function stand(k, zf, zb, w, h) {            // zf/zb: the item's front/back face z (local, before the lean); built in the item's home frame
    const g = new THREE.Group(), tube = (pts, closed = false) => { const m = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(...p)), closed, "catmullrom", 0.02), 64, RW, 10, closed), wire); m.castShadow = m.receiveShadow = true; g.add(m); };
    const back = (yy) => [-Math.sin(-lean) * yy + zb * Math.cos(lean) - RW * 1.6, yy];             // the item's leaned back plane, just behind it
    const zBase = zb - 0.045, hx = w / 2;
    for (const s of [-1, 1]) {
      const [z0, y0] = back(RW), [z1, y1] = back(h);
      // one bent wire per side: front hook -> along the floor -> up the back support -> top
      tube([[s * hx, RW + 0.006, zf + RW * 2.2], [s * hx, RW + 0.0005, zf + RW * 2.6], [s * hx, RW, zf - 0.004], [s * hx, RW, z0 + 0.004], [s * hx, RW + 0.002, z0], [s * hx * 0.96, y1 * 0.5, back(y1 * 0.5)[0]], [s * hx * 0.8, y1, z1]]);
      // rear leg: from the support's middle back down to the floor
      tube([[s * hx * 0.94, y1 * 0.55, back(y1 * 0.55)[0] - 0.001], [s * hx * 0.94, y1 * 0.25, (back(y1 * 0.3)[0] + zBase) / 2], [s * hx * 0.94, RW, zBase]]); }
    tube([[-hx * 0.8, h, back(h)[0]], [0, h + 0.0035, back(h + 0.0035)[0]], [hx * 0.8, h, back(h)[0]]]);              // top bar
    tube([[-hx * 0.94, RW, zBase], [hx * 0.94, RW, zBase]]);                                                          // rear foot bar
    const [x, fy] = SLOT[k]; g.position.set(x, fy + 0.012, CZ + 0.012); cab.parent.add(g); g.userData.k = k; return g; }
  const home = (k) => { const [x, fy] = SLOT[k]; return new THREE.Vector3(x, fy + 0.012 + 2 * RW, CZ + 0.012); };
  function place(k, grp) { grp.userData.home = home(k); grp.userData.homeRot = new THREE.Euler(k === "ds" ? 0 : lean, 0, 0); grp.position.copy(grp.userData.home); grp.rotation.copy(grp.userData.homeRot); scene.add(grp); P[k] = grp; }
  const screenOf = (grp, re, key) => { grp.traverse(m => { if (m.isMesh && re.test((m.material && m.material.name) || "")) { const mats = Array.isArray(m.material) ? m.material : [m.material];
    m.material = mats.map(mt => { const c = mt.clone(); c.emissive = new THREE.Color(0xffffff); c.emissiveMap = c.map; c.emissiveIntensity = 0; c.userData.k = 0.5; c.color = new THREE.Color(0x1a1a1a); c.roughness = 0.12; c.metalness = 0; screens.push({ key, mat: c }); return c; }); if (m.material.length === 1) m.material = m.material[0]; } }); };
  const zr = (g) => { const s = g.userData.size; return [s.z / 2, -s.z / 2]; };

  // #1 iPod 5th generation (video), white, 30 GB: 103.5 x 61.8 x 11 mm
  { const g = await loadModel("ipod.glb", { height: 0.1035 }); place("ipod", g); stand("ipod", ...zr(g), 0.044, 0.058);
    const mats = []; g.traverse(m => { if (!m.isMesh) return; const mt = m.material; mats.push(mt.name);
      if (mt.name === "initialShadingGroup") { m.material = new THREE.MeshPhysicalMaterial({ color: 0xf1f1ef, roughness: 0.16, clearcoat: 1, clearcoatRoughness: 0.04, envMapIntensity: 0.45, sheen: 0 }); return; }   // white polycarbonate front
      if (mt.name === "blinn4SG") { m.material = new THREE.MeshPhysicalMaterial({ color: 0xc9ccd0, metalness: 1, roughness: 0.14, envMapIntensity: 0.9 }); return; }
      if (mt.name === "blinn2SG") return;
      if ("transmission" in mt) mt.transmission = 0; mt.metalnessMap = mt.roughnessMap = null; mt.metalness = 0; mt.roughness = 0.3; mt.envMapIntensity = 0.55; mt.needsUpdate = true; });
    { const sz = g.userData.size, W = sz.x - 0.0016, H = sz.y - 0.0016;
      const tex = canvasTex(512, Math.round(512 * H / W), (c, w, h) => { const r = w * 0.11; c.save(); c.beginPath(); c.roundRect(0, 0, w, h, r); c.clip();
        const gr = c.createLinearGradient(0, 0, w, h); gr.addColorStop(0, "#d9dbde"); gr.addColorStop(0.5, "#c4c7cb"); gr.addColorStop(1, "#d2d4d7"); c.fillStyle = gr; c.fillRect(0, 0, w, h);
        c.fillStyle = "#8d9095"; c.textAlign = "center"; c.font = '600 84px "Manrope", sans-serif'; c.fillText("iPod", w / 2, h * 0.6);
        c.font = '500 13px "Manrope", sans-serif'; c.fillStyle = "#9a9da2"; c.fillText("Designed in California  ·  Assembled in China", w / 2, h * 0.87); c.fillText("Model No: A1136   30GB", w / 2, h * 0.895);
        const rr = mulberry32(5); c.strokeStyle = "rgba(255,255,255,0.05)"; for (let i = 0; i < 400; i++) { c.beginPath(); const x = rr() * w, y = rr() * h; c.moveTo(x, y); c.lineTo(x + (rr() - 0.5) * 40, y + (rr() - 0.5) * 40); c.stroke(); } c.restore(); });
      const plate = new THREE.Mesh(new THREE.PlaneGeometry(W, H), new THREE.MeshPhysicalMaterial({ map: tex, metalness: 1, roughness: 0.1, envMapIntensity: 0.9, alphaTest: 0.5, side: THREE.FrontSide }));
      plate.rotation.y = Math.PI; plate.position.set(0, sz.y / 2, -sz.z / 2 - 0.0003); plate.castShadow = true; g.add(plate); }
    g.userData.mats = mats; A.ipodMats = mats; }
  // #2 Motorola Razr V3, silver: 98 x 53 x 13.9 mm closed; modelled in razr.js, starts closed
  { const g = buildRazr(screens, peel); place("razr", g); g.userData.pivot.rotation.x = Math.PI; stand("razr", 0.0105, -0.0035, 0.04, 0.05); A.razrSize = g.userData.size.toArray(); }
  // #3 Nintendo DS Lite, onyx black: 133 x 73.9 x 21.5 mm closed, sits open like the cartridge's first boot
  { const g = await loadModel("ds.glb", { width: 0.133, rot: [0, 0, 0] }); place("ds", g); g.position.y -= 2 * RW; g.userData.home.y -= 2 * RW; A.dsSize = g.userData.size.toArray();
    screenOf(g, /Screen/i, "ds"); }
  // #4 PSP-1000, piano black: 170 x 74 x 23 mm
  { const g = await loadModel("psp.glb", { height: 0.074, rot: [0, Math.PI / 2, 0] }); place("psp", g); stand("psp", ...zr(g), 0.07, 0.04); A.pspSize = g.userData.size.toArray(); }
  // #5 Zune 30, brown: 112 x 61.5 x 14.6 mm (modelled below)
  { const g = buildZune(M, peel, screens); place("zune", g); stand("zune", 0.0073, -0.0073, 0.044, 0.06); }

  // ===== the dust sheet over #5: simulated cloth (cloth.js), draped in its cubby; whipped off at the payoff =====
  { scene.updateMatrixWorld(true); const z = P.zune, Hz = 0.112, Wz = 0.0615, Dz = 0.0146, m = z.matrixWorld;
    const ax = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()]; m.extractBasis(ax[0], ax[1], ax[2]); ax.forEach(a => a.normalize());
    const boxes0 = [], c = new THREE.Vector3(0, Hz / 2, 0).applyMatrix4(m), topY = new THREE.Vector3(0, Hz, -Dz / 2).applyMatrix4(m).y;
    const obbs = [{ c, ax, h: [Wz / 2 + 0.0008, Hz / 2 + 0.0008, Dz / 2 + 0.0008] }];
    { const h0 = P.zune.userData.home; boxes0.push([h0.x - 0.024, h0.y - 0.004, h0.z - 0.06, h0.x + 0.024, h0.y + 0.008, h0.z + 0.014], [h0.x - 0.024, h0.y, h0.z - 0.03, h0.x + 0.024, h0.y + 0.06, h0.z - 0.008]); }
    const boxes = boxes0.concat(boards.map(b => { const bb = new THREE.Box3().setFromObject(b); return [bb.min.x, bb.min.y, bb.min.z, bb.max.x, bb.max.y, bb.max.z]; }));
    const ease = (a, b, u) => { const x = Math.max(0, Math.min(1, (u - a) / (b - a))); return x * x * (3 - 2 * x); };
    const grabPath = (u) => new THREE.Vector3(0.025 * u, 0.025 * ease(0, 0.4, u) + 1.5 * Math.pow(Math.max(0, (u - 0.2) / 0.8), 2.1), 0.2 * ease(0, 0.42, u) + 0.12 * u);
    const SIZE = 0.36, sim = simulateCloth({ size: SIZE, n: 64, center: new THREE.Vector3(c.x, 0, c.z + 0.035), top: topY, backZ: CZ - CD / 2 + 0.008 + 0.006, obbs, boxes, benchY: 0, grabPath, revealT: 0.85 });
    const [lmap, lnor, lrough] = await texSet("assets/env/textures/rough_linen", [2.4, 2.4]);
    const specks = canvasTex(512, 512, (g, w, h) => { const r = mulberry32(9); g.fillStyle = "#fff"; g.fillRect(0, 0, w, h);
      for (let i = 0; i < 3000; i++) { const v = 205 + r() * 50 | 0; g.fillStyle = `rgba(${v},${v},${v - 6},${r() * 0.5})`; g.fillRect(r() * w, r() * h, 1.5, 1.5); } }, true, [1, 1]);
    const mat = new THREE.MeshPhysicalMaterial({ color: 0x6c6862, map: lmap, normalMap: lnor, normalScale: new THREE.Vector2(0.9, 0.9), roughnessMap: lrough, roughness: 1, sheen: 0.8, sheenRoughness: 0.55,
      sheenColor: new THREE.Color(0xd9d0c2), side: THREE.DoubleSide, envMapIntensity: 0.35 });
    if (lmap) { // the scan is blue: keep its weave, lose its colour (desaturate in the shader)
      mat.onBeforeCompile = (sh) => { sh.fragmentShader = sh.fragmentShader.replace("#include <map_fragment>", "#include <map_fragment>\n diffuseColor.rgb = vec3(dot(sampledDiffuseColor.rgb, vec3(0.30,0.59,0.11))) * 1.25 * diffuse;"); };
      mat.customProgramCacheKey = () => "linen-grey"; }
    const mesh = clothMesh(sim, SIZE, mat); scene.add(mesh);
    A.cloth = { mesh, sim }; }
  return { M, P, A, screens, pucks, cab };
}

// ---------- the Zune 30 (brown) from refs/zune/cm_09.jpg, straight-on, 0.083 mm/px; origin bottom centre, front +z ----------
function buildZune(M, peel, screens) {
  const g = new THREE.Group(), W = 0.0615, H = 0.112, D = 0.0146, k = 0.083 / 1000;    // metres per photo px (display scale)
  const px = (u, v) => [(u - 135 - 367.5) * k, H - (v - 5) * k];                         // photo px -> local (x, y), device spans u 135..870, v 5..1365
  // body: soft-rounded brown polycarbonate over a lime-green inner shell (the green shows as a thin band round every edge)
  const brown = new THREE.MeshPhysicalMaterial({ color: 0x31221e, roughness: 0.32, clearcoat: 0.8, clearcoatRoughness: 0.18, sheen: 0.2, sheenColor: new THREE.Color(0x8a6a50),
    normalMap: peel, normalScale: new THREE.Vector2(0.02, 0.02), envMapIntensity: 0.7 });
  const green = new THREE.MeshStandardMaterial({ color: 0x6d7a2a, roughness: 0.45, envMapIntensity: 0.6 });
  const blackGl = new THREE.MeshPhysicalMaterial({ color: 0x0d0d0f, roughness: 0.12, clearcoat: 1, clearcoatRoughness: 0.05, envMapIntensity: 1.0 });
  const greyFrame = new THREE.MeshStandardMaterial({ color: 0x3a3b3f, roughness: 0.45, metalness: 0.3 });
  const silver = new THREE.MeshStandardMaterial({ color: 0xb9bbbf, roughness: 0.28, metalness: 1, envMapIntensity: 0.8 });
  const padBlack = new THREE.MeshPhysicalMaterial({ color: 0x141416, roughness: 0.4, clearcoat: 0.6, clearcoatRoughness: 0.3 });
  // shell: the green core is slightly smaller; the brown front and back shells sit on it leaving a 0.7 mm green band at the seam
  const core = new THREE.Mesh(rbox(W - 0.0004, H - 0.0004, D * 0.5, 0.0035, 5), green); core.position.set(0, H / 2, 0); g.add(core);
  const front = new THREE.Mesh(rbox(W, H, D * 0.42, 0.0042, 5), brown); front.position.set(0, H / 2, D * 0.29); g.add(front);
  const back = new THREE.Mesh(rbox(W, H, D * 0.42, 0.0042, 5), brown); back.position.set(0, H / 2, -D * 0.29); g.add(back);
  const zf = D / 2;                                                                       // front face plane
  // screen bezel: black glass panel with a tab that runs down into the pad ring (photo u 185..830, v 60..890; tab u 415..600 to v 930)
  { const s = new THREE.Shape(), [x0, y1] = px(185, 60), [x1, y0] = px(830, 888), r = 0.0026, [tx0] = px(418, 0), [tx1] = px(598, 0), [, ty] = px(0, 935);
    s.moveTo(x0 + r, y0); s.lineTo(tx0 - 0.002, y0); s.quadraticCurveTo(tx0, y0, tx0, y0 - 0.0015); s.lineTo(tx0 + 0.0005, ty); s.lineTo(tx1 - 0.0005, ty); s.lineTo(tx1, y0 - 0.0015); s.quadraticCurveTo(tx1, y0, tx1 + 0.002, y0);
    s.lineTo(x1 - r, y0); s.quadraticCurveTo(x1, y0, x1, y0 + r); s.lineTo(x1, y1 - r); s.quadraticCurveTo(x1, y1, x1 - r, y1); s.lineTo(x0 + r, y1); s.quadraticCurveTo(x0, y1, x0, y1 - r); s.lineTo(x0, y0 + r); s.quadraticCurveTo(x0, y0, x0 + r, y0);
    const m = new THREE.Mesh(new THREE.ExtrudeGeometry(s, { depth: 0.0005, bevelEnabled: true, bevelThickness: 0.0002, bevelSize: 0.0003, bevelSegments: 2 }), blackGl); m.position.z = zf - 0.0002; g.add(m); }
  // thin grey frame round the LCD (u 215..795, v 95..852) and the LCD itself (u 222..790, v 100..848) with the Zune menu
  { const [x0, y1] = px(213, 93), [x1, y0] = px(797, 853); const fr = new THREE.Mesh(rbox(x1 - x0, y1 - y0, 0.0004, 0.0008), greyFrame); fr.position.set((x0 + x1) / 2, (y0 + y1) / 2, zf + 0.0006); g.add(fr);
    const [a0, b1] = px(222, 100), [a1, b0] = px(790, 848);
    const tex = canvasTex(480, 640, (c, w, h) => {
      // the Zune 30 main menu over its background art (warm abstract, as in refs cm_09 / cm_19): soft blurred blooms, then the big lowercase list
      c.fillStyle = "#1a0f0c"; c.fillRect(0, 0, w, h); const rr = mulberry32(21);
      c.filter = "blur(22px)";
      for (const [x, y, r, col] of [[0.78, 0.18, 0.42, "#d4672a"], [0.25, 0.7, 0.5, "#7a2f1d"], [0.9, 0.62, 0.36, "#e3a04a"], [0.5, 0.95, 0.4, "#2a6d72"], [0.12, 0.15, 0.3, "#5a3a7a"]]) {
        const g2 = c.createRadialGradient(x * w, y * h, 0, x * w, y * h, r * w); g2.addColorStop(0, col); g2.addColorStop(1, "rgba(0,0,0,0)"); c.fillStyle = g2; c.fillRect(0, 0, w, h); }
      c.filter = "none";
      for (let i = 0; i < 18; i++) { const x = rr() * w, y = rr() * h, r = 6 + rr() * 30; c.fillStyle = `rgba(255,${200 + rr() * 50 | 0},${150 + rr() * 60 | 0},${0.05 + rr() * 0.12})`; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); }
      c.fillStyle = "rgba(0,0,0,0.28)"; c.fillRect(0, 0, w, h);
      c.font = '600 66px "Manrope", sans-serif'; c.textBaseline = "alphabetic";
      ["music", "videos", "pictures", "social", "radio", "marketplace", "settings"].forEach((s, i) => { c.fillStyle = i === 0 ? "#ffffff" : "rgba(240,236,232,0.74)"; c.fillText(s, 28, 120 + i * 76); });
      c.fillStyle = "rgba(240,236,232,0.85)"; c.fillRect(w - 24, 18, 14, 22); c.fillRect(w - 21, 14, 8, 4); });
    const lcd = new THREE.MeshStandardMaterial({ color: 0x050506, map: tex, emissive: 0xffffff, emissiveMap: tex, emissiveIntensity: 0, roughness: 0.15 }); lcd.userData.k = 1.15; screens.push({ key: "zune", mat: lcd });
    const s = new THREE.Mesh(new THREE.PlaneGeometry(a1 - a0, b1 - b0), lcd); s.position.set((a0 + a1) / 2, (b0 + b1) / 2, zf + 0.00085); g.add(s);
    const glass = new THREE.Mesh(new THREE.PlaneGeometry(x1 - x0, y1 - y0), new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.04, transparent: true, opacity: 0.06, clearcoat: 1, envMapIntensity: 1.6, depthWrite: false }));
    glass.position.set((x0 + x1) / 2, (y0 + y1) / 2, zf + 0.0011); g.add(glass); }
  // the Zune pad: dark grey outer ring (r 190 px), silver ring (r 172), black pad (r 150, slightly domed), centre button (r 75)
  { const [cx, cy] = px(505, 1090), R = (p) => p * k;
    const ring = new THREE.Mesh(new THREE.CylinderGeometry(R(190), R(190), 0.0006, 72), blackGl); ring.rotation.x = Math.PI / 2; ring.position.set(cx, cy, zf + 0.0001); g.add(ring);
    const sil = new THREE.Mesh(new THREE.TorusGeometry(R(167), R(6), 10, 96), silver); sil.position.set(cx, cy, zf + 0.0006); g.add(sil);
    const pad = new THREE.Mesh(new THREE.SphereGeometry(R(150), 64, 16, 0, Math.PI * 2, 0, 0.36), padBlack); pad.rotation.x = Math.PI / 2; pad.scale.set(1, 0.18, 1);
    pad.position.set(cx, cy, zf - R(150) * Math.cos(0.36) * 0.18 + 0.0009); g.add(pad);
    const ctr = new THREE.Mesh(new THREE.CylinderGeometry(R(74), R(76), 0.0005, 64), new THREE.MeshPhysicalMaterial({ color: 0x1c1c1f, roughness: 0.55, clearcoat: 0.3 })); ctr.rotation.x = Math.PI / 2;
    ctr.position.set(cx + R(4), cy - R(5), zf + 0.0013); g.add(ctr);
    // back (left) and play/pause (right): small domed brown buttons with grey icons
    for (const [u, icon] of [[230, "back"], [778, "play"]]) { const [bx, by] = px(u, 1078);
      const b = new THREE.Mesh(new THREE.SphereGeometry(R(50), 32, 8, 0, Math.PI * 2, 0, 0.5), brown); b.rotation.x = Math.PI / 2; b.scale.set(1, 0.16, 1); b.position.set(bx, by, zf - 0.0002); g.add(b);
      const it = canvasTex(64, 64, (c) => { c.fillStyle = "rgba(170,160,150,0.85)"; c.strokeStyle = c.fillStyle; c.lineWidth = 4;
        if (icon === "back") { c.beginPath(); c.moveTo(22, 32); c.lineTo(36, 22); c.lineTo(36, 42); c.closePath(); c.fill(); }
        else { c.beginPath(); c.moveTo(18, 22); c.lineTo(30, 32); c.lineTo(18, 42); c.closePath(); c.fill(); c.fillRect(35, 22, 4, 20); c.fillRect(43, 22, 4, 20); } });
      const ic = new THREE.Mesh(new THREE.PlaneGeometry(R(60), R(60)), new THREE.MeshStandardMaterial({ map: it, transparent: true, roughness: 0.5, depthWrite: false })); ic.position.set(bx, by, zf + 0.0009); g.add(ic); } }
  // back: brown with the debossed Zune logo, a sync port on the bottom edge, hold switch on top
  { const lt = canvasTex(256, 256, (c) => { c.strokeStyle = "rgba(255,240,225,0.16)"; c.lineWidth = 7; c.beginPath();
      for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2 + Math.PI / 6; c.lineTo(128 + Math.cos(a) * 70, 128 + Math.sin(a) * 70); } c.closePath(); c.stroke();
      c.font = '700 40px "Manrope", sans-serif'; c.fillStyle = "rgba(255,240,225,0.18)"; c.textAlign = "center"; c.fillText("zune", 128, 236); });
    const l = new THREE.Mesh(new THREE.PlaneGeometry(0.022, 0.022), new THREE.MeshStandardMaterial({ map: lt, transparent: true, roughness: 0.6, depthWrite: false })); l.rotation.y = Math.PI; l.position.set(0, H * 0.6, -D / 2 - 0.0002); g.add(l);
    const port = new THREE.Mesh(rbox(0.016, 0.0016, 0.004, 0.0006), new THREE.MeshStandardMaterial({ color: 0x0a0a0b, roughness: 0.6 })); port.position.set(0, 0.0004, 0); g.add(port);
    const hold = new THREE.Mesh(rbox(0.006, 0.0012, 0.0028, 0.0005), green); hold.position.set(W * 0.28, H + 0.0003, 0); g.add(hold); }
  g.traverse(m => { if (m.isMesh) { m.castShadow = true; m.receiveShadow = true; } });
  g.userData.size = new THREE.Vector3(W, H, D); return g; }

