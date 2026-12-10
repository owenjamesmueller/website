// "Only 2000s kids know #5": renderer, light, post, the countdown animation, camera and overlay placement.
// Everything is a pure function of t (seconds), driven by window.BEATS (assets/beats.js).
import * as THREE from "three";
import { RectAreaLightUniformsLib } from "three/addons/lights/RectAreaLightUniformsLib.js";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { RGBELoader } from "three/addons/loaders/RGBELoader.js";
import { EffectComposer } from "three/addons/postprocessing/EffectComposer.js";
import { RenderPass } from "three/addons/postprocessing/RenderPass.js";
import { GTAOPass } from "three/addons/postprocessing/GTAOPass.js";
import { UnrealBloomPass } from "three/addons/postprocessing/UnrealBloomPass.js";
import { BokehPass } from "three/addons/postprocessing/BokehPass.js";
import { OutputPass } from "three/addons/postprocessing/OutputPass.js";
import { ShaderPass } from "three/addons/postprocessing/ShaderPass.js";
import { buildWorld, mulberry32 } from "./world.js";
import { buildBench } from "./bench.js";

const B = window.BEATS, host = window.__world, W = 1080, H = 1920, SS = 1.5;
const realRandom = Math.random; Math.random = mulberry32(1234);

const renderer = new THREE.WebGLRenderer({ canvas: document.getElementById("world-canvas"), antialias: true, preserveDrawingBuffer: true });
renderer.setPixelRatio(SS); renderer.setSize(W, H, false);
renderer.outputColorSpace = THREE.SRGBColorSpace; renderer.toneMapping = THREE.NeutralToneMapping; renderer.toneMappingExposure = 1.3;
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
const scene = new THREE.Scene();
{ const c = document.createElement("canvas"); c.width = 4; c.height = 4; const g = c.getContext("2d"); g.fillStyle = "#0b0c0e"; g.fillRect(0, 0, 4, 4);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; scene.background = t; }
{ const pm = new THREE.PMREMGenerator(renderer);
  try { const hdr = await new RGBELoader().loadAsync("assets/hdri/studio_small_09_2k.hdr"); hdr.mapping = THREE.EquirectangularReflectionMapping;
    scene.environment = pm.fromEquirectangular(hdr).texture; hdr.dispose(); }
  catch (e) { scene.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture; }
  scene.environmentIntensity = 0.42; scene.environmentRotation = new THREE.Euler(0, 2.2, 0); }

// set: the workbench, this time with a charcoal pegboard, the warm LED shelf just above the cabinet, the lamp on the left
await buildBench(scene, { shelfY: 1.1, toolDY: 0.13, practical: 0.55, pegColor: 0x2a2c30 });
// the chrome tools sit right under the LED line: calm their glare so only real emitters glow
scene.traverse(o => { if (!o.isMesh) return; for (const m of [].concat(o.material)) if (m && m.metalness > 0.5) { m.roughness = Math.max(m.roughness, 0.42); m.envMapIntensity = 0.35; m.roughness = Math.max(m.roughness, 0.55); if (m.color) m.color.multiplyScalar(0.55); } });

// light mood: one hard warm key raking across the dusty cabinet from the upper right (deep shadows), cool rims, weak fill;
// each cubby's own puck light is the "lit up" moment
RectAreaLightUniformsLib.init();
const key = new THREE.SpotLight(0xffd2a0, 9, 0, 0.27, 0.65, 2); key.position.set(1.0, 1.25, 0.95); key.target.position.set(-0.02, 0.3, -0.5); scene.add(key, key.target);
key.castShadow = true; key.shadow.mapSize.set(4096, 4096); key.shadow.camera.near = 0.8; key.shadow.camera.far = 4; key.shadow.bias = -0.0002; key.shadow.normalBias = 0.001; key.shadow.radius = 2;
const rimL = new THREE.RectAreaLight(0xc8d8ff, 3.5, 0.15, 0.9); rimL.position.set(-0.75, 0.5, -0.38); rimL.lookAt(0, 0.3, -0.5); scene.add(rimL);
const fill = new THREE.RectAreaLight(0xffeedd, 0.9, 0.8, 0.6); fill.position.set(-0.4, 0.5, 1.6); fill.lookAt(0, 0.3, -0.5); scene.add(fill);
const hemi = new THREE.HemisphereLight(0xffffff, 0x15161a, 0.12); scene.add(hemi);
// hero softbox: follows the featured item, far behind the camera side (never near a flight path)
const hero = new THREE.RectAreaLight(0xfff1e2, 0, 0.5, 0.35); scene.add(hero);
const warm = new THREE.PointLight(0xffa860, 0, 0.5, 2); scene.add(warm);              // #5's warm glow

const { P, A, screens, pucks } = await buildWorld(scene);
const camera = new THREE.PerspectiveCamera(30, W / H, 0.02, 30);

// post: AO -> bloom (emitters only) -> DOF -> tone map -> grade
const rtMS = new THREE.WebGLRenderTarget(W * SS, H * SS, { samples: 4, type: THREE.HalfFloatType });
const composer = new EffectComposer(renderer, rtMS); composer.setPixelRatio(SS); composer.setSize(W, H);
composer.addPass(new RenderPass(scene, camera));
const gtao = new GTAOPass(scene, camera, W * SS, H * SS); gtao.blendIntensity = 0.5;
gtao.updateGtaoMaterial({ radius: 0.012, distanceExponent: 1.4, thickness: 1.5, scale: 1.0, samples: 16 });
gtao.updatePdMaterial({ lumaPhi: 10, depthPhi: 2, normalPhi: 3, radius: 5, rings: 2, samples: 16 });
composer.addPass(gtao);
const bloom = new UnrealBloomPass(new THREE.Vector2(W * SS, H * SS), 0.32, 0.35, 0.985); composer.addPass(bloom);
const bokeh = new BokehPass(scene, camera, { focus: 2.0, aperture: 0.004, maxblur: 0.003 }); composer.addPass(bokeh);
composer.addPass(new OutputPass());
const grade = new ShaderPass({
  uniforms: { tDiffuse: { value: null }, uSeed: { value: 0 }, uLift: { value: 0 } },
  vertexShader: "varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }",
  fragmentShader: `uniform sampler2D tDiffuse; uniform float uSeed; uniform float uLift; varying vec2 vUv;
    float h(vec2 p){ return fract(sin(dot(p, vec2(12.9898,78.233)) + uSeed) * 43758.5453); }
    void main(){ vec2 d = vUv - vec2(0.5, 0.46); vec2 ca = d * dot(d, d) * 0.004; vec4 c = texture2D(tDiffuse, vUv); c.r = texture2D(tDiffuse, vUv + ca).r; c.b = texture2D(tDiffuse, vUv - ca).b; float v = smoothstep(0.95, 0.25, length(d * vec2(1.0, 0.75)));
      float l = dot(c.rgb, vec3(0.2126, 0.7152, 0.0722));
      c.rgb = mix(c.rgb, c.rgb * c.rgb * (3.0 - 2.0 * c.rgb), 0.22);
      c.rgb *= mix(vec3(0.97, 0.995, 1.04), vec3(1.035, 1.0, 0.965), smoothstep(0.08, 0.6, l));      // nostalgic: cool shadows, warm highlights
      c.rgb = mix(vec3(dot(c.rgb, vec3(0.2126, 0.7152, 0.0722))), c.rgb, 1.06);
      c.rgb *= mix(0.78, 1.0, v); c.rgb += vec3(0.95, 0.78, 0.62) * uLift * (1.0 - length(d)) * 0.10; c.rgb += (h(vUv * 1600.0) - 0.5) * 0.016; gl_FragColor = c; }` });
composer.addPass(grade);
Math.random = realRandom;

// ===== easing =====
const clamp01 = x => Math.max(0, Math.min(1, x));
const seg = (t, a, b) => clamp01((t - a) / (b - a));
const eInOut = x => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);
const eOut = x => 1 - Math.pow(1 - x, 3);
const eBack = x => { const c1 = 1.5, c3 = c1 + 1; return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2); };
const lerp3 = (a, b, k) => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
const click = (t, t0, d = 0.16) => { const u = seg(t, t0, t0 + d); return u > 0 && u < 1 ? Math.sin(u * Math.PI) * Math.exp(-u * 2) : 0; };

// ===== the countdown: each item's beat =====
// out: slides forward out of its cubby (0.55 s) and up into a hero spot in front of the cabinet; spin: one slow turn with its own moment;
// back: slides home, its puck stays lit. #5: the cloth drops first, then the Zune comes out on a slower turn with a warm glow.
const ORDER = ["ipod", "razr", "ds", "psp", "zune"], BT = { ipod: B.i1, razr: B.i2, ds: B.i3, psp: B.i4, zune: B.i5 };
const OUTD = 0.55, BACKD = 0.5;
const HERO = { ipod: [0.0, 0.035, 0.34], razr: [0.0, 0.02, 0.34], ds: [0.0, 0.055, 0.36], psp: [0.0, 0.045, 0.38], zune: [0.0, 0.07, 0.34] };
const SPIN = { ipod: [0.6, 2.75], razr: [0.6, 2.75], ds: [0.6, 2.75], psp: [0.6, 2.75], zune: [B.zune - B.i5 + 0.0, B.cta - B.i5 + 0.05] };
const BACK = { ipod: 2.82, razr: 2.82, ds: 2.82, psp: 2.82, zune: B.cta - B.i5 + 0.1 };
const OUT0 = { ipod: 0.05, razr: 0.05, ds: 0.05, psp: 0.05, zune: B.zune - B.i5 - 0.55 };
function itemPose(k, t) {
  const g = P[k], h = g.userData.home, hr = g.userData.homeRot, b = BT[k], u = t - b;
  const o = seg(u, OUT0[k], OUT0[k] + OUTD), bk = seg(u, BACK[k], BACK[k] + BACKD);
  const e = eInOut(o) * (1 - eInOut(bk)), hv = HERO[k];
  // path: straight out of the cubby first (z), then lift (y), so nothing scrapes the shelf above
  const ez = clamp01(e * 1.5), ey = clamp01(e * 1.6 - 0.6);
  g.position.set(h.x + hv[0] * ey, h.y + hv[1] * ey, h.z + hv[2] * ez);
  const sp = seg(u, SPIN[k][0], SPIN[k][1]), turn = eInOut(sp) * Math.PI * 2;
  const upright = (k === "ds" ? 0.0 : hr.x) * (1 - e) + (k === "ds" ? 0.62 : -0.02) * e;     // stands up straight when out; the DS tips its base toward the lens
  g.rotation.set(upright, turn + 0.18 * Math.sin(Math.PI * clamp01(u / 3)) * e * (1 - sp), 0);
  if (o > 0.999 && bk < 0.001) { const c = click(t, b + OUT0[k] + OUTD) * 0.002; g.position.z -= c; }
}
// Razr: closed in the cubby; flips open once it is out (snap), snaps shut before it goes back
let razrTop = null, razrHinge = null;
{ const g = P.razr, inner = g.children[0]; g.updateMatrixWorld(true);
  const gi = new THREE.Matrix4().copy(g.matrixWorld).invert(), bb = new THREE.Box3(); inner.traverse(m => { if (m.isMesh) { m.geometry.computeBoundingBox(); bb.union(m.geometry.boundingBox.clone().applyMatrix4(m.matrixWorld.clone().premultiply(gi))); } }); const hy = bb.min.y + (bb.max.y - bb.min.y) * 0.505;   // hinge at the barrel, half way up
  // split every mesh at the hinge height (in the group's space), rebuild as two halves; the top half hangs off a hinge pivot
  const lower = new THREE.Group(), pivot = new THREE.Group(); pivot.position.set(0, hy, 0);
  const metas = []; inner.traverse(m => { if (m.isMesh) metas.push(m); });
  for (const m of metas) { const geo = m.geometry.clone().applyMatrix4(m.matrixWorld.clone().premultiply(new THREE.Matrix4().copy(g.matrixWorld).invert()));
    const tmp = new THREE.Mesh(geo, m.material); const [lo, hi] = splitLocal(tmp, 1, hy);
    lo.material = hi.material = m.material; lower.add(lo); hi.geometry.translate(0, -hy, 0); pivot.add(hi); }
  g.remove(inner); g.add(lower, pivot); razrTop = pivot;
  // the screen half folds onto the keypad's face (+z); the model opens ~160 degrees, so closed = rotate ~ -2.8 rad about x
  const zc = (new THREE.Box3().setFromObject(lower)).getCenter(new THREE.Vector3()).z; razrHinge = zc; }
function splitLocal(mesh, axis, value) {
  const g = mesh.geometry.index ? mesh.geometry.toNonIndexed() : mesh.geometry, pos = g.attributes.position, n = pos.count / 3, keep = [[], []];
  for (let i = 0; i < n; i++) { let c = 0; for (let k = 0; k < 3; k++) c += pos.getComponent(i * 3 + k, axis); keep[c / 3 > value ? 1 : 0].push(i); }
  return keep.map(list => { const ng = new THREE.BufferGeometry();
    for (const [name, at] of Object.entries(g.attributes)) { const sz = at.itemSize, arr = new at.array.constructor(list.length * 3 * sz);
      list.forEach((tri, j) => arr.set(at.array.subarray(tri * 3 * sz, tri * 3 * sz + 3 * sz), j * 3 * sz)); ng.setAttribute(name, new THREE.BufferAttribute(arr, sz, at.normalized)); }
    const m = new THREE.Mesh(ng, mesh.material); m.castShadow = m.receiveShadow = true; return m; }); }
const RAZR_CLOSED = 2.85;
function razrPose(t) { const b = B.i2, open = eBack(seg(t, b + 0.72, b + 0.9)) * (1 - eOut(seg(t, b + 2.55, b + 2.68)));
  razrTop.rotation.x = RAZR_CLOSED * (1 - open); }

// ===== cloth: draped over #5 at frame 0; slides off and falls to the bench at "and number five"; rewinds back on in the last 0.45 s (loop) =====
const CL = A.cloth, clPos = CL.mesh.geometry.attributes.position, CLN = clPos.count;
const CDROP = B.i5 + 0.12, CEND = CDROP + 1.0, CBACK = B.DUR - 0.45;
function clothPose(t) {
  let k = seg(t, CDROP, CEND); if (t > CBACK) k = 1 - eInOut(seg(t, CBACK, B.DUR - 0.03));
  const D = CL.drape, fl = CL.flat, a = CL.mesh.position, floorY = -a.y + 0.0016;      // bench top in the cloth's local space
  for (let i = 0; i < CLN; i++) { const x0 = D[i * 3], y0 = D[i * 3 + 1], z0 = D[i * 3 + 2];
    // each point lets go with a delay that grows toward the back-top (the front edge is pulled first), then falls forward and down
    const delay = 0.18 * clamp01((0.11 - z0) / 0.22) + 0.12 * clamp01(y0 / 0.12), u = clamp01((k * 1.0 - delay) / (1 - 0.3));
    const fall = u * u, fwd = 0.22 * eOut(u), down = 0.75 * fall;
    let x = x0 * (1 + 0.25 * u), y = y0 - down, z = z0 + fwd + 0.05 * Math.sin(u * Math.PI) * clamp01(y0 / 0.1);
    if (z > 0.09 && y < 0.0016) { /* off the cubby floor: keeps falling to the bench */ }
    const onShelf = z < 0.085; y = Math.max(y, onShelf ? 0.0016 : floorY + 0.002 * (1 + Math.sin(x * 90 + z * 70)));
    clPos.setXYZ(i, x, y, z); }
  clPos.needsUpdate = true; CL.mesh.geometry.computeVertexNormals(); CL.mesh.visible = !(k > 0.999 && t < CBACK) || true; }

// ===== lights per beat =====
function lightsAt(t) {
  const lit = {}; for (const k of ORDER) lit[k] = seg(t, BT[k] - 0.2, BT[k] + 0.12);
  lit.zune = seg(t, B.zune - 0.25, B.zune + 0.35);
  const allOn = seg(t, B.cta - 0.05, B.cta + 0.35), endOff = 1 - seg(t, B.DUR - 0.5, B.DUR - 0.05);   // CTA: all five lit; dims back to the dusty frame 0
  for (const p of pucks) { const v = Math.max(lit[p.key], allOn) * endOff; p.light.intensity = p.max * v; p.lens.material.emissiveIntensity = 3.2 * v; }
  for (const s of screens) { const b = BT[s.key], on = s.key === "zune" ? seg(t, B.i5 + 1.0, B.i5 + 1.3) : seg(t, b + 0.45, b + 0.75);
    const flick = on > 0 && on < 1 ? (Math.sin(t * 70) > 0 ? 1 : 0.5) : 1; s.mat.emissiveIntensity = s.mat.userData.k * Math.max(on, allOn * 0.9) * flick * endOff; }
  warm.intensity = 0.35 * seg(t, B.zune - 0.1, B.zune + 0.6) * (1 - seg(t, B.cta + 0.2, B.cta + 0.8));
  { const z = P.zune.position; warm.position.set(z.x + 0.05, z.y + 0.12, z.z + 0.12); }
  grade.uniforms.uLift.value = 0.45 * seg(t, B.zune, B.zune + 0.25) * (1 - seg(t, B.zune + 0.4, B.zune + 1.6));
  key.intensity = 9 * (0.75 + 0.25 * seg(t, B.i1 - 0.3, B.i1 + 0.4)) * (1 - 0.25 * seg(t, B.DUR - 0.5, B.DUR - 0.05));
}

// ===== camera: wide on the dusty cabinet, then pushes to each item's hero spot (crane down the cabinet), back out for all five =====
const k_ = (t, p, l) => ({ t, p, l });
const cabC = [0, 0.33, A.cab.CZ];
const WIDE = [0.07, 0.42, A.cab.CZ + 1.82], WIDE_L = [0.0, 0.43, A.cab.CZ];
function heroAt(k) { const h = P[k].userData.home, v = HERO[k]; return [h.x + v[0], h.y + v[1], h.z + v[2]]; }
function heroCam(k, dist, dx = 0.05, dy = 0.03, ly = 0.05) { const c = heroAt(k); return [[c[0] + dx, c[1] + ly + dy, c[2] + dist], [c[0], c[1] + ly, c[2]]]; }
// look a little below each item, so it sits above the caption line (y 1186) and below the tracker
const HC = { ipod: heroCam("ipod", 0.5, 0.05, 0.03, 0.026), razr: heroCam("razr", 0.82, -0.05, 0.03, 0.05), ds: heroCam("ds", 0.62, 0.05, 0.08, 0.016), psp: heroCam("psp", 0.78, -0.05, 0.05, -0.016), zune: heroCam("zune", 0.5, 0.05, 0.03, 0.03) };
const CAM = [k_(0, WIDE, WIDE_L), k_(B.i1 - 0.35, [0.06, 0.42, A.cab.CZ + 1.62], WIDE_L)];
for (const k of ["ipod", "razr", "ds", "psp"]) { const b = BT[k]; CAM.push(k_(b + 0.5, ...HC[k])); CAM.push(k_(b + 2.95, [HC[k][0][0] * 0.9, HC[k][0][1], HC[k][0][2] + 0.04], HC[k][1])); }
CAM.push(k_(B.i5 + 0.15, [0.04, 0.2, A.cab.CZ + 1.0], [0, 0.12, A.cab.CZ]));                     // looking at the cloth
CAM.push(k_(B.zune + 0.2, ...HC.zune)); CAM.push(k_(B.cta - 0.1, [HC.zune[0][0] * 0.6, HC.zune[0][1], HC.zune[0][2] + 0.05], HC.zune[1]));
CAM.push(k_(B.cta + 0.75, [0.06, 0.42, A.cab.CZ + 1.7], WIDE_L)); CAM.push(k_(B.DUR, WIDE, WIDE_L));
function camAt(t) { let i = 0; while (i < CAM.length - 2 && t > CAM[i + 1].t) i++;
  const a = CAM[i], b = CAM[i + 1], u = eInOut(seg(t, a.t, b.t)); return [lerp3(a.p, b.p, u), lerp3(a.l, b.l, u)]; }

// ===== overlays: one year plate per item, anchored to the item in its hero spot =====
const v = new THREE.Vector3();
function project(p) { v.copy(p).project(camera); return [(v.x + 1) * 0.5 * W, (1 - v.y) * 0.5 * H]; }
const $ = id => document.getElementById(id);
function placeLabel(id, p, dx, dy) {
  const ring = $(id + "-ring"); if (!ring) return; const g = project(p), line = $(id + "-line"), plate = $(id + "-plate");
  ring.setAttribute("cx", g[0].toFixed(1)); ring.setAttribute("cy", g[1].toFixed(1));
  const px = Math.min(940 - plate.offsetWidth, Math.max(70, g[0] + dx)), py = Math.min(1180, Math.max(300, g[1] + dy));
  plate.style.left = px + "px"; plate.style.top = py + "px";
  const ex = g[0] < px ? px : (g[0] > px + plate.offsetWidth ? px + plate.offsetWidth : g[0]);
  const ey = g[1] < py ? py : (g[1] > py + plate.offsetHeight ? py + plate.offsetHeight : py + plate.offsetHeight / 2);
  line.setAttribute("x1", ex.toFixed(1)); line.setAttribute("y1", ey.toFixed(1)); line.setAttribute("x2", g[0].toFixed(1)); line.setAttribute("y2", g[1].toFixed(1)); }
const top = (k, f = 0.92) => () => { const b = new THREE.Box3().setFromObject(P[k]); return new THREE.Vector3((b.min.x + b.max.x) / 2 + 0.012, b.min.y + (b.max.y - b.min.y) * f, b.max.z); };
const LAB = { ipod: [top("ipod"), 90, -330], razr: [top("razr", 0.95), -470, -330], ds: [top("ds", 0.9), 60, -340], psp: [top("psp", 0.95), -480, -330], zune: [top("zune"), 90, -330] };

const target = new THREE.Vector3();
host.__dbg = { scene, camera, THREE, P, A, B, anim: t => animate(t) };
const LOOPW = 2 * Math.PI / B.DUR;
function animate(t) { for (const k of ORDER) itemPose(k, t); razrPose(t); clothPose(t); }
const MB_N = 5, SHUTTER = 0.5 / 60;
{ const gl = renderer.getContext(), ext = gl.getExtension("WEBGL_debug_renderer_info"); const r = ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : "";
  if (/swiftshader|llvmpipe|software/i.test(r)) host.__noMB = true; }
function pose(t) {
  animate(t);
  const [cp, cl] = camAt(t), fd = Math.hypot(cp[0] - cl[0], cp[1] - cl[1], cp[2] - cl[2]);
  camera.position.set(cp[0] + Math.sin(t * LOOPW * 3 + 1.3) * 0.003 * fd, cp[1] + Math.sin(t * LOOPW * 4 + 0.4) * 0.002 * fd, cp[2]);
  const w = 0.0011 * fd;
  target.set(cl[0] + w * (Math.sin(t * LOOPW * 23 + 0.7) + 0.5 * Math.sin(t * LOOPW * 41 + 2.1)), cl[1] + w * (Math.sin(t * LOOPW * 19 + 1.9) + 0.5 * Math.sin(t * LOOPW * 37 + 0.3)), cl[2]);
  camera.lookAt(target);
  const focus = camera.position.distanceTo(target);
  camera.near = Math.max(0.005, Math.min(0.02, focus * 0.03)); camera.updateProjectionMatrix(); camera.updateMatrixWorld();
  bokeh.uniforms.focus.value = focus; bokeh.uniforms.aperture.value = Math.min(0.006, 0.0035 / focus); bokeh.uniforms.maxblur.value = 0.0035;
  const close = clamp01((1.3 - focus) / 0.7), d = camera.position.clone().sub(target).normalize();
  hero.intensity = 6 * close; hero.position.set(target.x + d.x * 0.8 + 0.25, target.y + 0.45, target.z + d.z * 0.8); hero.lookAt(target);
  hemi.intensity = 0.1 + 0.08 * close;
  lightsAt(t);
}
const _sig = () => { const a = [camera.position.x, camera.position.y, camera.position.z, target.x, target.y, target.z]; for (const k of ORDER) { const g = P[k]; a.push(g.position.x, g.position.y, g.position.z, g.rotation.x, g.rotation.y, g.rotation.z); } a.push(razrTop.rotation.x); return a; };
const accRT = new THREE.WebGLRenderTarget(W * SS, H * SS, { type: THREE.HalfFloatType });
const fsq = (frag, uniforms, blend) => { const m = new THREE.ShaderMaterial({ uniforms, vertexShader: "varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }", fragmentShader: frag, depthTest: false, depthWrite: false, transparent: !!blend, blending: blend || THREE.NoBlending });
  const q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), m); q.frustumCulled = false; const sc = new THREE.Scene(); sc.add(q); return { sc, m }; };
const ortho = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
const accum = fsq("uniform sampler2D tSrc; uniform float uW; varying vec2 vUv; void main(){ gl_FragColor = vec4(texture2D(tSrc, vUv).rgb * uW, 1.0); }", { tSrc: { value: null }, uW: { value: 1 } }, THREE.AdditiveBlending);
const present = fsq("uniform sampler2D tSrc; varying vec2 vUv; void main(){ gl_FragColor = vec4(texture2D(tSrc, vUv).rgb, 1.0); }", { tSrc: { value: null } });
host.__pose = pose;
host.render = (t) => {
  pose(t - SHUTTER / 2); const a = _sig(); pose(t + SHUTTER / 2); const b = _sig();
  const moving = a.some((x, i) => Math.abs(x - b[i]) > 0.0004) && !host.__noMB;
  grade.uniforms.uSeed.value = Math.round(t * 60) * 0.618;
  if (!moving) { pose(t); composer.renderToScreen = true; composer.render(); }
  else {
    composer.renderToScreen = false;
    renderer.setRenderTarget(accRT); renderer.setClearColor(0x000000, 1); renderer.clear(); renderer.setRenderTarget(null);
    for (let i = 0; i < MB_N; i++) { pose(t - SHUTTER / 2 + SHUTTER * (i + 0.5) / MB_N); composer.render();
      accum.m.uniforms.tSrc.value = composer.readBuffer.texture; accum.m.uniforms.uW.value = 1 / MB_N;
      renderer.setRenderTarget(accRT); renderer.autoClear = false; renderer.render(accum.sc, ortho); renderer.autoClear = true; renderer.setRenderTarget(null); }
    present.m.uniforms.tSrc.value = accRT.texture; renderer.setRenderTarget(null); renderer.render(present.sc, ortho);
    pose(t);
  }
  for (const [id, [fn, dx, dy]] of Object.entries(LAB)) placeLabel("lb-" + id, fn(), dx, dy);
};
await renderer.compileAsync(scene, camera);
host.render(host.clock.t); host.ready();
