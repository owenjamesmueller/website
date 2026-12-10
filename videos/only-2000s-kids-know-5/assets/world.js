// "Only 2000s kids know #5": a dusty walnut display cabinet on the workbench, five 2000s gadgets in its cubbies,
// #5 (brown Zune 30) under a dusty linen cloth. Units: metres, y up, bench top at y = 0, camera side = +z, pegboard at z = -0.6.
// Models: four CC-BY Sketchfab models (credits in models/CREDITS.md), normalised to the real sizes in FACTS.md;
// the Zune 30 is modelled here from the straight-on photo refs/zune/cm_09.jpg (measured at 0.083 mm/px).
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";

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

  // ===== the display cabinet: dusty walnut, 3 rows (2 + 2 + 1 wide), stands on the bench against the pegboard =====
  const CW = 0.48, CH = 0.612, CD = 0.17, T = 0.018, CZ = -0.6 + 0.004 + CD / 2;      // back panel just off the pegboard
  const cab = new THREE.Group(); cab.name = "cabinet"; scene.add(cab);
  { const [map, nor, rough] = await texSet("assets/env/textures/dark_wood", [1, 1]);
    const mk = (rep, rot = 0) => { const m = new THREE.MeshStandardMaterial({ color: 0xb08a6c, roughness: 0.72, envMapIntensity: 0.5 });
      if (map) { for (const [key, t] of [["map", map], ["normalMap", nor], ["roughnessMap", rough]]) { if (!t) continue; const c = t.clone(); c.repeat.set(...rep); c.rotation = rot; c.needsUpdate = true; m[key] = c; } m.normalScale = new THREE.Vector2(0.6, 0.6); }
      return m; };
    M.woodH = mk([1.2, 0.35]); M.woodV = mk([0.35, 1.2], Math.PI / 2); M.woodBack = mk([1.0, 1.3]); M.woodBack.color.set(0x5e4636); }
  // dust: a soft grey film with fluff and specks on every upward face; clean footprints where things stood
  const dustTex = (w, h, clear = []) => canvasTex(512, Math.round(512 * h / w), (g, W, H) => {
    const rnd = mulberry32(Math.round(w * 1e4 + h * 1e3)); g.clearRect(0, 0, W, H);
    for (let i = 0; i < 2600; i++) { const x = rnd() * W, y = rnd() * H, r = 1 + rnd() * 6, a = 0.03 + rnd() * 0.08; g.fillStyle = `rgba(196,190,178,${a})`; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); }
    for (let i = 0; i < 900; i++) { const v = 170 + rnd() * 60 | 0; g.fillStyle = `rgba(${v},${v - 6},${v - 14},${0.25 + rnd() * 0.4})`; g.fillRect(rnd() * W, rnd() * H, 1 + rnd() * 1.5, 1 + rnd() * 1.5); }
    g.strokeStyle = "rgba(205,200,190,0.35)"; g.lineWidth = 1; for (let i = 0; i < 26; i++) { g.beginPath(); let x = rnd() * W, y = rnd() * H; g.moveTo(x, y); for (let k = 0; k < 6; k++) { x += (rnd() - 0.5) * 18; y += (rnd() - 0.5) * 18; g.lineTo(x, y); } g.stroke(); }   // fibres
    const grad = g.createLinearGradient(0, 0, 0, H); grad.addColorStop(0, "rgba(150,145,136,0.16)"); grad.addColorStop(1, "rgba(150,145,136,0.05)"); g.fillStyle = grad; g.fillRect(0, 0, W, H);   // heavier toward the back
    g.globalCompositeOperation = "destination-out";
    for (const [u0, v0, u1, v1] of clear) { g.filter = "blur(3px)"; g.fillStyle = "rgba(0,0,0,0.85)"; g.beginPath(); g.roundRect(u0 * W, v0 * H, (u1 - u0) * W, (v1 - v0) * H, 6); g.fill(); g.filter = "none"; } });
  const dust = (w, d, x, y, z, clear) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), new THREE.MeshStandardMaterial({ map: dustTex(w, d, clear), transparent: true, roughness: 1, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }));
    m.rotation.x = -Math.PI / 2; m.position.set(x, y + 0.0004, z); m.receiveShadow = true; m.renderOrder = 2; cab.add(m); return m; };
  // carcass
  const X0 = -CW / 2, IW = (CW - 3 * T) / 2;
  const rows = [{ h: 0.2 }, { h: 0.17 }, { h: 0.17 }];   // bottom (Zune, wide) to top
  let y = 0; const floors = [];
  box(cab, CW, T, CD, M.woodH, 0, T / 2, CZ, 0.0015); floors.push(T);
  for (const r of rows) { y += T + r.h; box(cab, CW, T, CD, M.woodH, 0, y + T / 2, CZ, 0.0015); floors.push(y + T); }
  const TOP = y + T;                                                                            // = CH
  box(cab, T, TOP, CD, M.woodV, X0 + T / 2, TOP / 2, CZ, 0.0015); box(cab, T, TOP, CD, M.woodV, -X0 - T / 2, TOP / 2, CZ, 0.0015);
  box(cab, CW, TOP, 0.008, M.woodBack, 0, TOP / 2, CZ - CD / 2 + 0.004, 0.001);
  const midY0 = floors[1], midTop = floors[3] - T;                                               // centre divider through the two upper rows
  box(cab, T, midTop - midY0, CD - 0.004, M.woodV, 0, (midY0 + midTop) / 2, CZ - 0.002, 0.0012);
  // a small kick plinth so the cabinet sits on the bench, not floating
  box(cab, CW - 0.02, 0.012, CD - 0.02, new THREE.MeshStandardMaterial({ color: 0x241a14, roughness: 0.8 }), 0, -0.006 + 0.0, CZ, 0.001);
  cab.position.y = 0.012;
  // cubby centres (cabinet space): [x, floorY]
  const cubX = { L: X0 + T + IW / 2, R: -X0 - T - IW / 2, C: 0 };
  const SLOT = { ipod: [cubX.L, floors[2]], razr: [cubX.R, floors[2]], ds: [cubX.L, floors[1]], psp: [cubX.R, floors[1]], zune: [cubX.C, floors[0]] };
  A.cab = { CW, CH: TOP, CD, CZ, front: CZ + CD / 2, floors, cubX, IW, SLOT, y0: 0.012 };

  // ===== puck lights: one warm LED puck under each cubby's ceiling; off (dusty, dim) until its item is named =====
  const puckM = new THREE.MeshStandardMaterial({ color: 0x8d9096, roughness: 0.35, metalness: 0.9 });
  for (const [k, [x, fy]] of Object.entries(SLOT)) {
    const ceil = k === "zune" ? floors[1] - T : (k === "ipod" || k === "razr") ? floors[3] - T : floors[2] - T;
    const pz = CZ + CD / 2 - 0.05;
    const ring = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.006, 32), puckM); ring.position.set(x, ceil - 0.003, pz); cab.add(ring);
    const lens = new THREE.Mesh(new THREE.CircleGeometry(0.014, 32), new THREE.MeshStandardMaterial({ color: 0x111111, emissive: 0xffc58a, emissiveIntensity: 0 }));
    lens.rotation.x = Math.PI / 2; lens.position.set(x, ceil - 0.0062, pz); cab.add(lens);
    const s = new THREE.SpotLight(0xffc996, 0, 0.6, 0.9, 0.85, 1.6); s.position.set(x, ceil - 0.008, pz); s.target.position.set(x, fy, pz - 0.03); cab.add(s, s.target);
    pucks.push({ key: k, lens, light: s, max: k === "zune" ? 3.2 : k === "ipod" ? 0.16 : 2.4 }); }
  // dust on the floors of every cubby (clean footprints under each item) and on the cabinet top
  dust(CW - 2 * T, CD - 0.01, 0, TOP, CZ, []);
  dust(CW - 2 * T, CD - 0.01, 0, floors[0], CZ, [[0.38, 0.45, 0.62, 0.72]]);
  for (const fi of [1, 2]) { dust(IW, CD - 0.01, cubX.L, floors[fi], CZ, [[0.22, 0.3, 0.78, 0.75]]); dust(IW, CD - 0.01, cubX.R, floors[fi], CZ, [[0.1, 0.35, 0.9, 0.75]]); }

  // ===== the five gadgets =====
  const lean = -0.13;                                                                            // standing items lean back on a clear acrylic easel
  const acrylic = new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.08, transmission: 0.0, transparent: true, opacity: 0.07, envMapIntensity: 0.7, clearcoat: 1, clearcoatRoughness: 0.05, specularIntensity: 0.6, depthWrite: false });
  function easel(x, fy, w) { const g = new THREE.Group(); box(g, w, 0.003, 0.03, acrylic, 0, 0.0015, 0.0, 0.0008, false);
    const back = box(g, w * 0.6, 0.06, 0.003, acrylic, 0, 0.03, -0.022, 0.0008, false); back.rotation.x = lean; g.position.set(x, fy, CZ + 0.012); cab.add(g); return g; }
  const home = (k, z = 0.012) => { const [x, fy] = SLOT[k]; return new THREE.Vector3(x, fy + 0.012 + 0.003, CZ + z); };   // cabinet y0 baked in
  function place(k, grp, z) { grp.userData.home = home(k, z); grp.userData.homeRot = new THREE.Euler(k === "ds" ? 0 : lean, 0, 0); grp.position.copy(grp.userData.home); grp.rotation.copy(grp.userData.homeRot); scene.add(grp); P[k] = grp; }
  const screenOf = (grp, re, key) => { grp.traverse(m => { if (m.isMesh && re.test((m.material && m.material.name) || "")) { const mats = Array.isArray(m.material) ? m.material : [m.material];
    m.material = mats.map(mt => { const c = mt.clone(); c.emissive = new THREE.Color(0xffffff); c.emissiveMap = c.map; c.emissiveIntensity = 0; c.userData.k = 0.5; c.color = new THREE.Color(0x1a1a1a); c.roughness = 0.12; c.metalness = 0; screens.push({ key, mat: c }); return c; }); if (m.material.length === 1) m.material = m.material[0]; } }); };

  // #1 iPod 5th generation (video), white, 30 GB: 103.5 x 61.8 x 11 mm
  { const g = await loadModel("ipod.glb", { height: 0.1035 }); place("ipod", g); easel(SLOT.ipod[0], SLOT.ipod[1] + 0.0, 0.05);
    // the model ships a maker logo on its steel back and mirror-smooth/fully metal materials: give it a real 5G back and finishes
    const mats = []; g.traverse(m => { if (!m.isMesh) return; const mt = m.material; mats.push(mt.name);
      if (mt.name === "initialShadingGroup") { m.material = new THREE.MeshPhysicalMaterial({ color: 0xe6e5e1, roughness: 0.2, clearcoat: 1, clearcoatRoughness: 0.06, envMapIntensity: 0.5 }); return; }   // white polycarbonate front
      if (mt.name === "blinn4SG") { m.material = new THREE.MeshPhysicalMaterial({ color: 0xc9ccd0, metalness: 1, roughness: 0.18, envMapIntensity: 0.85 }); return; }                   // polished steel
      if (mt.name === "blinn2SG") return;                                   // the screen
      if ("transmission" in mt) mt.transmission = 0; mt.metalnessMap = mt.roughnessMap = null; mt.metalness = 0; mt.roughness = 0.3; mt.envMapIntensity = 0.55; mt.needsUpdate = true; });
    // the logo is modelled into the back, so a new polished back plate covers it (rounded by its alpha), 0.3 mm proud
    { const sz = g.userData.size, W = sz.x - 0.0016, H = sz.y - 0.0016;
      const tex = canvasTex(512, Math.round(512 * H / W), (c, w, h) => { const r = w * 0.11; c.save(); c.beginPath(); c.roundRect(0, 0, w, h, r); c.clip();
        const gr = c.createLinearGradient(0, 0, w, h); gr.addColorStop(0, "#d9dbde"); gr.addColorStop(0.5, "#c4c7cb"); gr.addColorStop(1, "#d2d4d7"); c.fillStyle = gr; c.fillRect(0, 0, w, h);
        c.fillStyle = "#8d9095"; c.textAlign = "center"; c.font = '600 84px "Manrope", sans-serif'; c.fillText("iPod", w / 2, h * 0.6);
        c.font = '500 13px "Manrope", sans-serif'; c.fillStyle = "#9a9da2"; c.fillText("Designed in California  ·  Assembled in China", w / 2, h * 0.87); c.fillText("Model No: A1136   30GB", w / 2, h * 0.895);
        const rr = mulberry32(5); c.strokeStyle = "rgba(255,255,255,0.05)"; for (let i = 0; i < 400; i++) { c.beginPath(); const x = rr() * w, y = rr() * h; c.moveTo(x, y); c.lineTo(x + (rr() - 0.5) * 40, y + (rr() - 0.5) * 40); c.stroke(); } c.restore(); });
      const plate = new THREE.Mesh(new THREE.PlaneGeometry(W, H), new THREE.MeshPhysicalMaterial({ map: tex, metalness: 1, roughness: 0.1, envMapIntensity: 0.9, alphaTest: 0.5, side: THREE.FrontSide }));
      plate.rotation.y = Math.PI; plate.position.set(0, sz.y / 2, -sz.z / 2 - 0.0003); plate.castShadow = true; g.add(plate); }
    g.userData.mats = mats; A.ipodMats = mats; }
  // #2 Motorola Razr V3, silver: 98 x 53 x 13.9 mm closed; the model is open, so it is split at the hinge and starts closed
  { const g = await loadModel("razr.glb", { height: 0.19 }); place("razr", g); easel(SLOT.razr[0], SLOT.razr[1], 0.045); A.razrSize = g.userData.size.toArray(); }
  // #3 Nintendo DS Lite, onyx black: 133 x 73.9 x 21.5 mm closed, sits open like the cartridge's first boot
  { const g = await loadModel("ds.glb", { width: 0.133, rot: [0, 0, 0] }); place("ds", g, 0.0); A.dsSize = g.userData.size.toArray();
    screenOf(g, /Screen/i, "ds"); }
  // #4 PSP-1000, piano black: 170 x 74 x 23 mm
  { const g = await loadModel("psp.glb", { height: 0.074, rot: [0, Math.PI / 2, 0] }); place("psp", g); easel(SLOT.psp[0], SLOT.psp[1], 0.08); A.pspSize = g.userData.size.toArray(); }
  // #5 Zune 30, brown: 112 x 61.5 x 14.6 mm (modelled below)
  { const g = buildZune(M, peel, screens); place("zune", g); easel(SLOT.zune[0], SLOT.zune[1], 0.05); }

  // ===== the cloth over #5: dusty grey linen draped over the Zune; drops off at the payoff =====
  A.cloth = buildCloth(scene, home("zune"), lean);
  return { M, P, A, screens, pucks, cab };
}

// ---------- the Zune 30 (brown) from refs/zune/cm_09.jpg, straight-on, 0.083 mm/px; origin bottom centre, front +z ----------
function buildZune(M, peel, screens) {
  const g = new THREE.Group(), W = 0.0615, H = 0.112, D = 0.0146, k = 0.083 / 1000;    // metres per photo px (display scale)
  const px = (u, v) => [(u - 135 - 367.5) * k, H - (v - 5) * k];                         // photo px -> local (x, y), device spans u 135..870, v 5..1365
  // body: soft-rounded brown polycarbonate over a lime-green inner shell (the green shows as a thin band round every edge)
  const brown = new THREE.MeshPhysicalMaterial({ color: 0x4a2f28, roughness: 0.32, clearcoat: 0.8, clearcoatRoughness: 0.18, sheen: 0.2, sheenColor: new THREE.Color(0x8a6a50),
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
    const tex = canvasTex(480, 640, (c, w, h) => { c.fillStyle = "#050506"; c.fillRect(0, 0, w, h);
      const gr = c.createRadialGradient(w * 0.7, h * 0.15, 10, w * 0.6, h * 0.4, h * 0.9); gr.addColorStop(0, "rgba(70,40,30,0.55)"); gr.addColorStop(1, "rgba(0,0,0,0)"); c.fillStyle = gr; c.fillRect(0, 0, w, h);
      c.font = '700 64px "Manrope", sans-serif'; c.textBaseline = "alphabetic";
      ["music", "videos", "pictures", "social", "radio", "marketplace", "settings"].forEach((s, i) => { c.fillStyle = i === 0 ? "#ffffff" : "rgba(235,235,240,0.78)"; c.fillText(s, 30, 128 + i * 76); });
      c.fillStyle = "rgba(235,235,240,0.8)"; c.fillRect(w - 26, h - 70, 12, 22); });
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

// ---------- the cloth: a 26 x 22 cm grey linen sheet draped over the leaning Zune ("tablecloth" drape: flat over the top, hanging past the edges) ----------
function buildCloth(scene, at, lean) {
  const SW = 0.36, SD = 0.3, N = 72, geo = new THREE.PlaneGeometry(SW, SD, N, N); geo.rotateX(-Math.PI / 2);
  const pos = geo.attributes.position, flat = Float32Array.from(pos.array), drape = new Float32Array(pos.array.length);
  const top = 0.112 * Math.cos(lean) + 0.004, hx = 0.0615 / 2 + 0.003, hz = 0.0146 / 2 + 0.02, rnd = mulberry32(5);
  const ph = Array.from({ length: 9 }, () => [rnd() * 6, 14 + rnd() * 40, 0.002 + rnd() * 0.004]);
  for (let i = 0; i < pos.count; i++) { const x = flat[i * 3], z = flat[i * 3 + 2];
    const dx = Math.max(0, Math.abs(x) - hx), dz = Math.max(0, Math.abs(z) - hz), d = Math.hypot(dx, dz);
    let yv = top - d * 1.02, ox = x, oz = z, sx = Math.sign(x), sz = Math.sign(z);
    if (d > 0) { const f = Math.min(d, top) / (d || 1);                                        // fall straight down past the edge
      ox = x - sx * dx * f * 0.82; oz = z - sz * dz * f * 0.82; }
    if (yv < 0.0015) { const extra = 0.0015 - yv; yv = 0.0015; ox += sx * Math.min(extra, 0.05) * (dx / (d || 1)); oz += sz * Math.min(extra, 0.05) * (dz / (d || 1)); }   // pools on the shelf
    const a = Math.atan2(z, x); let fold = 0; for (const [p, f, amp] of ph) fold += Math.sin(a * f / 6 + p) * amp;
    const hang = Math.min(1, d / 0.03);                                                                       // folds only where it hangs
    drape[i * 3] = ox + Math.cos(a) * fold * hang; drape[i * 3 + 1] = yv; drape[i * 3 + 2] = oz + Math.sin(a) * fold * hang; }
  pos.array.set(drape); pos.needsUpdate = true; geo.computeVertexNormals();
  const tex = canvasTex(512, 512, (c, w, h) => { const r = mulberry32(9); c.fillStyle = "#302f33"; c.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 2) { c.fillStyle = `rgba(${r() * 24 + 48 | 0},${r() * 24 + 47 | 0},${r() * 24 + 50 | 0},0.35)`; c.fillRect(0, y, w, 1); }
    for (let x = 0; x < w; x += 2) { c.fillStyle = `rgba(60,56,50,${0.1 + r() * 0.12})`; c.fillRect(x, 0, 1, h); }
    for (let i = 0; i < 1600; i++) { c.fillStyle = `rgba(170,165,155,${r() * 0.22})`; c.fillRect(r() * w, r() * h, 2, 2); } }, true, [3, 3]);
  const nrm = heightNormal(256, 77, 3000, 0.7, 1.6, 1.6); nrm.repeat.set(5, 5);
  const mat = new THREE.MeshStandardMaterial({ map: tex, normalMap: nrm, normalScale: new THREE.Vector2(0.5, 0.5), roughness: 0.95, side: THREE.DoubleSide, envMapIntensity: 0.35 }); mat.sheen = 0;
  const m = new THREE.Mesh(geo, mat); m.castShadow = m.receiveShadow = true; m.position.copy(at); scene.add(m);
  return { mesh: m, drape, flat, top, N }; }
