// "Same price. One is 5 years old." Two phones on the workbench, each on its own aluminium desk stand, with live screens.
// iPhone 13 Pro Max (Sierra Blue, 2021) and iPhone 17e (white, 2026). Models: CC-BY Sketchfab scans (models/CREDITS.md),
// normalised here to real size (13 Pro Max 160.8 x 78.1 x 7.65 mm, 17e 146.7 x 71.5 x 7.8 mm), screen facing +z.
// The screens are our own canvases (home screen, app-launch race, zoom shot, battery bars), redrawn every frame by main.js.
import * as THREE from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";

export function mulberry32(a) { return function () { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

function canvasTex(w, h, draw, srgb = true) {
  const c = document.createElement("canvas"); c.width = w; c.height = h; if (draw) draw(c.getContext("2d"), w, h);
  const t = new THREE.CanvasTexture(c); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 16; return t; }

// a rounded box (bevelled edges catch a thin highlight)
function rbox(w, h, d, r, seg = 4) {
  const s = new THREE.Shape(), x = -w / 2, y = -h / 2;
  s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.quadraticCurveTo(x + w, y, x + w, y + r); s.lineTo(x + w, y + h - r); s.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  s.lineTo(x + r, y + h); s.quadraticCurveTo(x, y + h, x, y + h - r); s.lineTo(x, y + r); s.quadraticCurveTo(x, y, x + r, y);
  const g = new THREE.ExtrudeGeometry(s, { depth: d - 2 * Math.min(r, d / 3), bevelEnabled: true, bevelThickness: Math.min(r, d / 3), bevelSize: Math.min(r, d / 3) * 0.9, bevelSegments: seg, curveSegments: 10 });
  g.translate(0, 0, -(d - 2 * Math.min(r, d / 3)) / 2); return g; }

// ---------- one phone: load, orient (screen +z, top +y), scale to its real height, centre on its own bbox ----------
async function loadPhone(url, { rotX = 0, rotY = 0, height, sizeFrom, display, hide = [] }) {
  const gl = await new GLTFLoader().loadAsync(url), m = gl.scene;
  const o = new THREE.Group(); o.add(m); o.rotation.set(rotX, rotY, 0, "YXZ"); o.updateMatrixWorld(true);
  const bb = new THREE.Box3(); m.traverse(x => { if (x.isMesh && sizeFrom(x)) bb.expandByObject(x); });
  const k = height / (bb.max.y - bb.min.y), c = bb.getCenter(new THREE.Vector3());
  const inner = new THREE.Group(); inner.add(o); o.position.copy(c).multiplyScalar(-1); inner.scale.setScalar(k);
  const root = new THREE.Group(); root.add(inner); root.updateMatrixWorld(true);
  const full = new THREE.Box3().setFromObject(inner), size = full.getSize(new THREE.Vector3());
  const mats = new Map(); let disp = new THREE.Box3();
  m.traverse(x => { if (!x.isMesh) return; x.castShadow = true; x.receiveShadow = true;
    if (display(x)) disp.expandByObject(x);
    if (hide.some(h => h.test(x.name))) x.visible = false;
    const mm = x.material; if (!mats.has(mm.name)) mats.set(mm.name, []); mats.get(mm.name).push(x); });
  return { root, inner, size, disp, mats, D: (bb.max.z - bb.min.z) * k, H: height, bot: -full.min.y };
}

// screen canvas: device pixels at ~6.3 px/mm (sharp enough for a full-frame close-up at 1.5x supersampling)
function makeScreen(phone, { w, h, cx = 0, cy = 0, z, corner, notch }) {
  const PXMM = 6.3, cw = Math.round(w * 1000 * PXMM), ch = Math.round(h * 1000 * PXMM);
  const tex = canvasTex(cw, ch); const c = tex.image, g = c.getContext("2d");
  const mat = new THREE.MeshBasicMaterial({ map: tex, transparent: true, toneMapped: false, color: new THREE.Color(0.86, 0.86, 0.86) });
  const pl = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat); pl.position.set(cx, cy, z); pl.renderOrder = 2; phone.root.add(pl);
  return { tex, c, g, w: cw, h: ch, rpx: corner * 1000 * PXMM, notch: notch.map(v => v * 1000 * PXMM), mesh: pl, mat, pxmm: PXMM };
}

// ---------- aluminium desk stand: the phone leans back 12° on a rubber pad, its bottom edge in a rubber-lined lip ----------
// Built around the phone: the tilted part lives in a frame whose origin is the phone's bottom-front edge E (stand coords).
export const TILT = 12 * Math.PI / 180, EDGE = [0, 0.0115, 0.022];
function buildStand(D, color) {
  const G = new THREE.Group(), T = TILT;
  const al = new THREE.MeshPhysicalMaterial({ color, roughness: 0.42, metalness: 1, envMapIntensity: 0.75, clearcoat: 0.15, clearcoatRoughness: 0.4 });
  const rub = new THREE.MeshStandardMaterial({ color: 0x1d1e21, roughness: 0.78, envMapIntensity: 0.3 });
  const add = (par, geo, mat, x, y, z, rx = 0) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.rotation.x = rx; par.add(m); return m; };
  // base plate (70 x 78 x 6 mm) with a rubber sole
  add(G, rbox(0.07, 0.078, 0.006, 0.0025), al, 0, 0.0032, -0.003, -Math.PI / 2);
  add(G, rbox(0.062, 0.07, 0.0012, 0.0005), rub, 0, 0.0004, -0.003, -Math.PI / 2);
  const tl = new THREE.Group(); tl.position.set(...EDGE); tl.rotation.x = -T; G.add(tl);
  add(tl, rbox(0.056, 0.096, 0.005, 0.0022), al, 0, 0.052, -D - 0.0012 - 0.0025);                // back plate
  add(tl, rbox(0.04, 0.032, 0.0012, 0.0005), rub, 0, 0.074, -D - 0.0009);                          // rubber pad the phone rests on
  add(tl, rbox(0.066, 0.02, 0.004, 0.0015), al, 0, -0.0028, -D / 2 + 0.0005, -Math.PI / 2);         // ledge under the phone
  add(tl, rbox(0.062, 0.016, 0.0012, 0.0005), rub, 0, -0.0007, -D / 2 + 0.0005, -Math.PI / 2);      // rubber on the ledge
  for (const sx of [-1, 1]) { add(tl, rbox(0.022, 0.013, 0.0045, 0.0016), al, sx * 0.02, 0.0045, 0.0026);   // front lip, cable gap in the middle
    add(tl, rbox(0.02, 0.008, 0.001, 0.0003), rub, sx * 0.02, 0.0055, 0.0007); }
  // two brace rods from the base to the back of the plate
  const p0 = new THREE.Vector3(0, 0.006, -0.036), p1 = new THREE.Vector3(0, 0.05, -D - 0.005).applyAxisAngle(new THREE.Vector3(1, 0, 0), -T).add(new THREE.Vector3(...EDGE));
  for (const sx of [-0.019, 0.019]) { const len = p0.distanceTo(p1), r = new THREE.Mesh(new THREE.CylinderGeometry(0.0022, 0.0022, len, 16), al);
    r.position.copy(p0).add(p1).multiplyScalar(0.5); r.position.x = sx; r.lookAt(new THREE.Vector3(sx, p1.y, p1.z)); r.rotateX(Math.PI / 2); G.add(r); }
  G.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  return G;
}


// ---------- price tent cards (folded card stock, printed both faces) ----------
function buildTag(price, line1, line2) {
  const W = 0.062, Hh = 0.034, A = 64 * Math.PI / 180, G = new THREE.Group();
  const tex = canvasTex(1240, 680, (g, w, h) => { g.fillStyle = "#dcd9d2"; g.fillRect(0, 0, w, h);
    g.fillStyle = "rgba(0,0,0,.05)"; for (let i = 0; i < 2200; i++) g.fillRect(Math.random() * w, Math.random() * h, 2, 2);   // paper tooth
    g.fillStyle = "#17181b"; g.textAlign = "center"; g.textBaseline = "alphabetic";
    g.font = "800 330px Manrope, sans-serif"; g.fillText(price, w / 2, 395);
    g.fillRect(w / 2 - 470, 452, 940, 5);
    g.font = "700 74px 'PW Mono', monospace"; g.fillStyle = "#2a2b2f"; g.fillText(line1, w / 2, 556);
    g.font = "500 54px 'PW Mono', monospace"; g.fillStyle = "#5a5b60"; g.fillText(line2, w / 2, 636); });
  const paper = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.9, envMapIntensity: 0.25 });
  const back = new THREE.MeshStandardMaterial({ color: 0xe6e3dc, roughness: 0.85, envMapIntensity: 0.3 });
  const geo = new THREE.BoxGeometry(W, Hh / Math.sin(A), 0.0005);
  const f = new THREE.Mesh(geo, [back, back, back, back, paper, back]); f.rotation.x = -(Math.PI / 2 - A); f.position.set(0, Hh / 2, (Hh / 2) / Math.tan(A)); G.add(f);
  const b = new THREE.Mesh(geo, back); b.rotation.x = (Math.PI / 2 - A); b.position.set(0, Hh / 2, -(Hh / 2) / Math.tan(A)); G.add(b);
  G.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  return G;
}

export async function buildWorld(scene) {
  // ===== iPhone 13 Pro Max (DatSketch, CC-BY): back on +z in the file -> turn 180° about y =====
  const old = await loadPhone("models/iphone13pm/4328dea00e47497dbeac73c556121bc9.glb", {
    rotY: Math.PI, height: 0.1608, sizeFrom: x => /Frame_Frame_0|Body_Bezel/.test(x.name), display: x => /Wallpaper/.test(x.name), hide: [/Wallpaper/] });
  // ===== iPhone 17e (exterior = 16e; "apple iphone 16e" by Maroi, CC-BY): the file is tilted 16.4° about x and its screen faces -z =====
  const neu = await loadPhone("models/iphone17e/c41a8a5e2c2440b6808e632840f6ef69.glb", {
    rotX: Math.atan2(1.486, 5.048), rotY: Math.PI, height: 0.1467, sizeFrom: x => x.name === "Object_8", display: x => x.name === "Object_15" });

  // ----- materials, matched to the reference photos -----
  const tune = (ph, name, f) => (ph.mats.get(name) || []).forEach(x => { x.material = x.material.clone(); f(x.material, x); });
  // 13 Pro Max: Sierra Blue matte textured glass back, polished Sierra Blue stainless frame (keep it from glaring white)
  tune(old, "Body", m => { m.transparent = false; m.opacity = 1; m.depthWrite = true; m.roughnessMap = null; m.metalnessMap = null; m.metalness = 0; m.roughness = 0.62; m.envMapIntensity = 0.45; m.needsUpdate = true; });
  //console.log("oldmats", JSON.stringify([...old.mats.keys()].map(k => { const m = old.mats.get(k)[0].material; return [k, m.type, m.transparent, m.opacity, m.transmission, "#" + m.color.getHexString()]; })));
  for (const n of ["Frame", "Antenna", "Frame2"]) tune(old, n, m => { m.envMapIntensity = 0.75; m.roughness = Math.max(m.roughness ?? 0.2, 0.22); });
  tune(old, "Screen_Glass", m => { m.transparent = true; m.opacity = 0.12; m.depthWrite = false; m.roughness = 0.05; });
  // the file's back panel is a single thin sheet that drops out from some angles: back it with our own frosted Sierra Blue plate
  { const bp = new THREE.Mesh(rbox(old.size.x - 0.0022, 0.1608 - 0.0022, 0.0004, 0.0105), new THREE.MeshStandardMaterial({ color: 0x8fa8bf, roughness: 0.62, metalness: 0, envMapIntensity: 0.45, side: THREE.DoubleSide }));
    bp.position.set(0, 0, -old.D / 2 + 0.0004); bp.castShadow = bp.receiveShadow = true; old.root.add(bp); }
  // 17e: matte white glass back, white-anodised aluminium frame
  tune(neu, "back_glass", m => { m.color = new THREE.Color(0xe9e9e6); m.roughness = 0.55; m.metalness = 0; m.envMapIntensity = 0.55; });
  tune(neu, "frame", (m, x) => { if (x.name === "Object_8") { m.color = new THREE.Color(0xdcdcda); m.roughness = 0.4; m.metalness = 0.6; m.envMapIntensity = 0.7; } });
  tune(neu, "display", m => { m.color = new THREE.Color(0x050505); m.map = null; m.emissive && m.emissive.set(0); m.roughness = 0.08; m.metalness = 0; });

  // ----- screens: rounded displays with the notch drawn in (13 Pro Max: 6.7", 17e: 6.1", both notch, both 2.6:1-ish) -----
  const od = old.disp, oi = old.inner;   // display boxes are in world space of the root (root at origin right now)
  const dsz = od.getSize(new THREE.Vector3()), dc = od.getCenter(new THREE.Vector3());
  const sOld = makeScreen(old, { w: dsz.x, h: dsz.y, cx: dc.x, cy: dc.y, z: od.max.z + 0.00012, corner: 0.0068, notch: [0.0262, 0.0055] });
  const nd = neu.disp, nsz = nd.getSize(new THREE.Vector3()), nc = nd.getCenter(new THREE.Vector3());
  // the 16e display mesh includes its black border: inset to the active area (61.6 x 133.6 mm visible on a 71.5 mm body)
  const sNew = makeScreen(neu, { w: Math.min(nsz.x, 0.0652), h: Math.min(nsz.y, 0.1386), cx: nc.x, cy: nc.y + 0.0004, z: nd.max.z + 0.0002, corner: 0.0072, notch: [0.0262, 0.0055] });

  // ----- stands (13 Pro Max on the left as the camera sees it, 17e on the right) -----
  const standOld = buildStand(old.D, 0x6f7277), standNew = buildStand(neu.D, 0x6f7277);
  const L = { gap: 0.105 };   // stand centres: x = -/+ gap/2
  standOld.position.set(-L.gap / 2, 0, 0); standNew.position.set(L.gap / 2, 0, 0); scene.add(standOld, standNew);
  scene.add(old.root, neu.root);
  // price tags: what each costs today (FACTS.md: Apple $599 new 256 GB; Back Market $596 used 512 GB Excellent, Dec 2026)
  const tagOld = buildTag("$596", "USED · 2021", "BACK MARKET · 512 GB"), tagNew = buildTag("$599", "NEW · 2026", "APPLE · 256 GB");
  scene.add(tagOld, tagNew);

  console.log("phones", JSON.stringify({ old: old.size.toArray(), neu: neu.size.toArray(), oldDisp: dsz.toArray(), newDisp: nsz.toArray(), newDispZ: [nd.min.z, nd.max.z] }));
  return { P: { old: old.root, neu: neu.root, standOld, standNew, tagOld, tagNew }, S: { old: sOld, neu: sNew }, dims: { old: { H: old.H, D: old.D, W: old.size.x, bot: old.bot }, neu: { H: neu.H, D: neu.D, W: neu.size.x, bot: neu.bot } }, mats: { old: old.mats, neu: neu.mats }, layout: L };
}
