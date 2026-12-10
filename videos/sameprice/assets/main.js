// Renderer, light, post, the three-round phone showdown, the locked-off camera and overlay placement for "Same price. One is 5 years old."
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
import { buildWorld, mulberry32, TILT, EDGE } from "./world.js";
import { drawScreen } from "./screens.js";
import { buildBench } from "./bench.js";

const B = window.BEATS, host = window.__world, W = 1080, H = 1920, SS = 1.5;   // SS: supersampling (renders 1620x2880, shown at 1080x1920)
const realRandom = Math.random; Math.random = mulberry32(1234);       // deterministic setup (GTAO noise etc.)

const renderer = new THREE.WebGLRenderer({ canvas: document.getElementById("world-canvas"), antialias: true, preserveDrawingBuffer: true });
renderer.setPixelRatio(SS); renderer.setSize(W, H, false);
renderer.outputColorSpace = THREE.SRGBColorSpace; renderer.toneMapping = THREE.NeutralToneMapping; renderer.toneMappingExposure = 1.05;
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
const scene = new THREE.Scene();


{ const c = document.createElement("canvas"); c.width = 4; c.height = 4; const g = c.getContext("2d"); g.fillStyle = "#0b0c0e"; g.fillRect(0, 0, 4, 4);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; scene.background = t; }   // texture background: a Color/null background washes out the post chain's exposure
{ const pm = new THREE.PMREMGenerator(renderer);
  try { const hdr = await new RGBELoader().loadAsync("assets/hdri/studio_small_09_2k.hdr"); hdr.mapping = THREE.EquirectangularReflectionMapping;
    scene.environment = pm.fromEquirectangular(hdr).texture; hdr.dispose(); }
  catch (e) { scene.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture; }
  scene.environmentIntensity = 0.42; scene.environmentRotation = new THREE.Euler(0, 2.2, 0); }

// the workbench at phone scale: charcoal pegboard, shelf + tools lowered into frame, practicals dimmed (cool studio key does the work)
await buildBench(scene, { shelfY: 0.43, toolDY: -0.55, practical: 0.3, pegColor: 0x2a2c30, lampX: 0.34,
  props: { mm: [-0.2, 0, -0.26], mmS: 0.55, mmR: 0.5, tp: [0.17, 0, -0.1], tpR: -0.6, tray: [-0.16, 0.05] }, matPos: [0, -0.0015, 0.22] });

// light: a cool studio key (soft, high, camera right), two rims, a soft fill; white-product levels (the 17e is white)
RectAreaLightUniformsLib.init();
const keyA = new THREE.RectAreaLight(0xeef3ff, 6, 0.7, 0.5); keyA.position.set(0.55, 0.75, 0.8); keyA.lookAt(0, 0.08, 0); scene.add(keyA);
const rimL = new THREE.RectAreaLight(0xdfe8ff, 7, 0.12, 0.6); rimL.position.set(-0.55, 0.25, -0.3); rimL.lookAt(0, 0.08, 0); scene.add(rimL);
const rimR = new THREE.RectAreaLight(0xdfe8ff, 5, 0.12, 0.6); rimR.position.set(0.6, 0.3, -0.3); rimR.lookAt(0, 0.08, 0); scene.add(rimR);
const sun = new THREE.SpotLight(0xf4f7ff, 3.0, 0, 0.32, 0.85, 2); sun.position.set(0.5, 1.1, 0.9); sun.target.position.set(0, 0.06, 0); scene.add(sun.target);
sun.castShadow = true; sun.shadow.mapSize.set(4096, 4096); sun.shadow.camera.near = 0.6; sun.shadow.camera.far = 3; sun.shadow.bias = -0.0002; sun.shadow.normalBias = 0.0008; sun.shadow.radius = 4; scene.add(sun);
const hemi = new THREE.HemisphereLight(0xffffff, 0x15161a, 0.2); scene.add(hemi);
const frontFill = new THREE.RectAreaLight(0xf2f5ff, 1.6, 0.5, 0.4); frontFill.position.set(-0.6, 0.2, 0.8); frontFill.lookAt(0, 0.08, 0); scene.add(frontFill);

const { P, S, dims: DM, mats: MATS, layout: L } = await buildWorld(scene);

const camera = new THREE.PerspectiveCamera(24, W / H, 0.02, 30);
renderer.toneMappingExposure = 1.05;
const rtMS = new THREE.WebGLRenderTarget(W * SS, H * SS, { samples: 4, type: THREE.HalfFloatType });
const composer = new EffectComposer(renderer, rtMS); composer.setPixelRatio(SS); composer.setSize(W, H);
composer.addPass(new RenderPass(scene, camera));
const gtao = new GTAOPass(scene, camera, W * SS, H * SS); gtao.blendIntensity = 0.45;
gtao.updateGtaoMaterial({ radius: 0.03, distanceExponent: 1, thickness: 0.4, scale: 1 }); composer.addPass(gtao);
const bloom = new UnrealBloomPass(new THREE.Vector2(W * SS, H * SS), 0.3, 0.3, 1.05); composer.addPass(bloom);
const bokeh = new BokehPass(scene, camera, { focus: 0.9, aperture: 0.004, maxblur: 0.003 }); composer.addPass(bokeh);
composer.addPass(new OutputPass());
const grade = new ShaderPass({
  uniforms: { tDiffuse: { value: null }, uSeed: { value: 0 }, uLift: { value: 0 } },
  vertexShader: "varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
  fragmentShader: `uniform sampler2D tDiffuse; uniform float uSeed; uniform float uLift; varying vec2 vUv;
    float h(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233)) + uSeed) * 43758.5453); }
    void main(){ vec2 d = vUv - 0.5; float r2 = dot(d, d);
      vec3 c = texture2D(tDiffuse, vUv).rgb;
      c = c + (c - c * c) * 0.10 * (c - 0.5) * 2.0;                       // gentle S-curve
      float l = dot(c, vec3(0.299, 0.587, 0.114));
      c = mix(c * vec3(0.985, 1.0, 1.02), c * vec3(1.008, 1.0, 0.994), smoothstep(0.2, 0.8, l));   // cool shadows, barely warm highlights
      c = mix(vec3(l), c, 1.07);                                          // +7 % saturation
      c += (h(vUv * 1920.0) - 0.5) * 0.014;                               // fine grain
      c *= 1.0 - smoothstep(0.18, 0.62, r2) * 0.32;                       // soft vignette
      gl_FragColor = vec4(c, 1.0); }`,
});
composer.addPass(grade);

const clamp01 = x => Math.max(0, Math.min(1, x));
const seg = (t, a, b) => clamp01((t - a) / (b - a));
const eInOut = x => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);
const eOut = x => 1 - Math.pow(1 - x, 3);
const eIn = x => x * x * x;
const lerp3 = (a, b, k) => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
const spring = (t, t0, amp = 1) => { const u = t - t0; return u <= 0 ? 0 : amp * Math.exp(-u * 9) * Math.sin(u * 30); };   // small seat recoil
// a move that eases in at a and out at b, as a 0 -> 1 value
const mv = (t, a, b) => eInOut(seg(t, a, b));

// ===== where each phone rests: bottom-front edge on its stand's ledge, leaning back TILT =====
const X = { old: -L.gap / 2, neu: L.gap / 2 };
P.standOld.position.set(X.old, 0, 0); P.standNew.position.set(X.neu, 0, 0);
P.tagOld.position.set(X.old, 0, 0.1); P.tagNew.position.set(X.neu, 0, 0.1);
const ax = new THREE.Vector3(1, 0, 0);
function seatPos(k) { const d = DM[k]; const v = new THREE.Vector3(0, d.bot + 0.0002, -d.D / 2).applyAxisAngle(ax, -TILT); return [X[k] + v.x + EDGE[0], EDGE[1] + v.y, EDGE[2] + v.z]; }
const SEAT = { old: seatPos("old"), neu: seatPos("neu") };

// ===== the choreography: per phone, a lift (m), a move toward the lens (m), a sideways shift, upright fraction, yaw (turns) =====
// Locked-off camera: only the phones (and tags) move. Every 2-3 s something changes.
function phoneState(k, t) {
  const o = k === "old", s = { lift: 0, fwd: 0, side: 0, up: 0, yaw: 0, roll: 0 };
  // hook: both lean a touch toward each other while the tags slam (motion from frame 0), back by the ask
  const face = Math.sin(Math.PI * seg(t, -0.3, B.ask)) * 0.035; s.yaw += face / (2 * Math.PI); s.lift += 0.12 * face;
  // round 1: both lift off and stand upright, presented; the winner hops when its app is ready; back down before round 2
  const r1a = mv(t, B.r1 - 0.05, B.r1 + 0.55), r1b = mv(t, B.r1num + 0.9, B.r1num + 1.6);
  { const k = r1a - r1b; s.lift += 0.03 * Math.sqrt(k); s.fwd += 0.05 * k * k; s.up += k * k * k; }   // lift first, then forward + upright (reverse on the way down)
  if (!o) s.lift += 0.012 * Math.sin(Math.PI * seg(t, B.r1res - 0.02, B.r1res + 0.38));
  // round 2: lift, come forward, turn to the backs; the 13 Pro Max comes up to the lens to show its telephoto; turn back, sit down
  const r2a = mv(t, B.r2 - 0.05, B.r2 + 0.5), r2b = mv(t, B.r2score - 0.15, B.r2score + 0.45);
  { const k = r2a - r2b; s.lift += 0.035 * Math.sqrt(k); s.fwd += 0.06 * k * k; s.up += k * k * k; }
  s.yaw += 0.5 * mv(t, B.r2 + 0.2, B.r2 + 1.0) + 0.5 * mv(t, B.r2res + 1.45, B.r2score - 0.1);
  if (o) { const c = mv(t, B.r2res - 0.15, B.r2res + 0.45) - mv(t, B.r2res + 1.3, B.r2res + 1.95); s.fwd += 0.3 * c; s.side += 0.05 * c; s.lift -= 0.03 * c; }
  else { const c = mv(t, B.r2res - 0.15, B.r2res + 0.45) - mv(t, B.r2res + 1.3, B.r2res + 1.95); s.side += 0.03 * c; }
  // round 3: seated. "the old one wins": the 13 Pro Max hops; the payoff: the 17e lifts, comes forward and spins once
  if (o) s.lift += 0.012 * Math.sin(Math.PI * seg(t, B.newwins + 0.55, B.newwins + 0.95));
  if (!o) { const pa = mv(t, B.payoff - 0.05, B.payoff + 0.5), pb = mv(t, B.ctaOld + 0.05, B.ctaOld + 0.75);
    const k = pa - pb; s.lift += 0.035 * Math.sqrt(k); s.fwd += 0.05 * k * k; s.up += k * k * k; s.yaw += mv(t, B.payoff + 0.35, B.payoff + 1.75); s.side -= 0.03 * (pa - pb); }
  s.up = clamp01(s.up); return s;
}
const SPIN = { old: 1, neu: -1 };   // mirror the spins (each turns away from the other)
function placePhone(k, t) {
  const g = P[k], s = phoneState(k, t), b = SEAT[k];
  // seated: leaning back about the bottom edge. Lifted/upright: centre rises so the bottom clears the lip.
  const up = s.up, tilt = -TILT * (1 - up);
  const ly = Math.cos(TILT) * (1 - up) + up, lz = -Math.sin(TILT) * (1 - up);   // seated, a lift slides up along the phone's own lean (out of the lip)
  g.position.set(b[0] + s.side, b[1] + s.lift * ly + up * 0.004, b[2] + s.lift * lz + s.fwd + up * 0.012);
  g.rotation.set(tilt, SPIN[k] * s.yaw * Math.PI * 2, 0, "YXZ");
}
// tent cards slam onto the mat at frame 0 (already falling), and lift off over the last 0.12 s so the loop matches
function tagY(t) { if (t < 0.2) { const u = clamp01(t / 0.2); return 0.035 * (1 - u * u); } if (t > B.DUR - 0.12) { const u = clamp01((t - (B.DUR - 0.12)) / 0.12); return 0.035 * (1 - (1 - u) * (1 - u)) * 0.7; } return 0; }
// the loser dims after the payoff (screen and body), back to full for the loop
const dimAt = t => 0.72 * (mv(t, B.payoff + 0.3, B.payoff + 0.9) - mv(t, B.DUR - 1.2, B.DUR - 0.5));
const oldMats = []; P.old.traverse(o => { if (o.isMesh && o.material && o.material.color && o.material !== S.old.mat) { o.material = o.material.clone(); oldMats.push([o.material, o.material.color.clone()]); } });

function animateParts(t) {
  placePhone("old", t); placePhone("neu", t);
  const ty = tagY(t); for (const [g, d] of [[P.tagOld, 0], [P.tagNew, 0]]) { g.position.y = ty + (ty === 0 ? Math.max(0, spring(t, 0.2, 0.0015)) : 0); g.rotation.z = (g === P.tagOld ? 1 : -1) * 0.02 * Math.sin(t * 0.9); }
  P.tagOld.rotation.y = 0.06; P.tagNew.rotation.y = -0.06;
  const dm = dimAt(t); S.old.mat.color.setScalar(0.86 * (1 - dm * 0.85)); for (const [m, c] of oldMats) m.color.copy(c).multiplyScalar(1 - dm * 0.6);
}
function drawScreens(t) { drawScreen(S.old, "old", t, B); drawScreen(S.neu, "neu", t, B); }

// ===== camera: locked off, framed on the two phones; only a slow breathing drift (loop-safe) =====
const CAM_P = [0, 0.14, 1.13], CAM_L = [0, 0.055, 0.03];
function camAt(t) { return [CAM_P, CAM_L]; }

// ===== overlays =====
const v = new THREE.Vector3();
function project(p) { v.copy(p).project(camera); return [(v.x + 1) * 0.5 * W, (1 - v.y) * 0.5 * H]; }
const $ = id => document.getElementById(id);
function placeLabel(id, p, dx = -420, dy = -170) {
  const ring = $(id + "-ring"); if (!ring) return; const g = project(p), line = $(id + "-line"), plate = $(id + "-plate");
  ring.setAttribute("cx", g[0].toFixed(1)); ring.setAttribute("cy", g[1].toFixed(1));
  const px = Math.min(940 - plate.offsetWidth, Math.max(70, g[0] + dx)), py = Math.min(1080, Math.max(440, g[1] + dy));
  plate.style.left = px + "px"; plate.style.top = py + "px";
  const ex = g[0] < px ? px : (g[0] > px + plate.offsetWidth ? px + plate.offsetWidth : g[0]);
  const ey = g[1] < py ? py : (g[1] > py + plate.offsetHeight ? py + plate.offsetHeight : py + plate.offsetHeight / 2);
  line.setAttribute("x1", ex.toFixed(1)); line.setAttribute("y1", ey.toFixed(1)); line.setAttribute("x2", g[0].toFixed(1)); line.setAttribute("y2", g[1].toFixed(1));
}
// world-anchored labels: the two lenses in round 2 (the camera modules sit at the top of each back)
const LAB = {
  lensOld: [() => P.old.localToWorld(new THREE.Vector3(0.0165, 0.057, -0.006)), 60, -260],
  lensNew: [() => P.neu.localToWorld(new THREE.Vector3(-0.024, 0.06, -0.006)), -120, 220],
};

const target = new THREE.Vector3();
host.__dbg = { scene, camera, THREE, P, S, anim: t => animateParts(t), B };
const LOOPW = 2 * Math.PI / B.DUR;   // drift/wander periodic in the film length: the last frame matches frame 0
// ===== the shot at time t (scene + camera), then the frame: real motion blur from sub-frames =====
// Real cameras smear motion: at 60 fps with a 180° shutter each frame integrates 1/120 s. A frame where something moves is the average
// of MB_N sub-frames spread over that shutter (render time x MB_N on those frames only); a still frame renders once.
const MB_N = 5, SHUTTER = 0.5 / 60;
// software GL (this preview container: SwiftShader / llvmpipe) is too slow for 5 sub-frames: previews skip the blur, a real GPU render keeps it
{ const gl = renderer.getContext(), ext = gl.getExtension("WEBGL_debug_renderer_info"); const r = ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : "";
  if (/swiftshader|llvmpipe|software/i.test(r)) host.__noMB = true; }
function pose(t) {
  animateParts(t);
  if (host.__afterAnim) host.__afterAnim();
  const [cp, cl] = camAt(t);
  // handheld: slow position drift + a tiny rotational wander of the aim point, scaled to the shot (periodic in the film length: loop-safe)
  const fd = Math.hypot(cp[0] - cl[0], cp[1] - cl[1], cp[2] - cl[2]);
  camera.position.set(cp[0] + Math.sin(t * LOOPW * 3 + 1.3) * 0.003, cp[1] + Math.sin(t * LOOPW * 4 + 0.4) * 0.002, cp[2]);
  const w = 0.0011 * fd;
  target.set(cl[0] + w * (Math.sin(t * LOOPW * 23 + 0.7) + 0.5 * Math.sin(t * LOOPW * 41 + 2.1)), cl[1] + w * (Math.sin(t * LOOPW * 19 + 1.9) + 0.5 * Math.sin(t * LOOPW * 37 + 0.3)), cl[2]);
  camera.lookAt(target);
  if (host.__shot) { host.__shot(camera, target); camera.lookAt(target); }
  const focus = camera.position.distanceTo(target);
  camera.near = Math.max(0.003, Math.min(0.02, focus * 0.03)); camera.updateProjectionMatrix(); camera.updateMatrixWorld();
  bokeh.uniforms.focus.value = focus; bokeh.uniforms.aperture.value = Math.min(0.02, 0.011 / focus); bokeh.uniforms.maxblur.value = 0.007;
}
// motion test: did the camera or any part move more than ~0.4 mm across the shutter?
const keys = ["old", "neu", "tagOld", "tagNew"];
const _sig = () => { const a = [camera.position.x, camera.position.y, camera.position.z, target.x, target.y, target.z]; for (const k of keys) { const g = P[k]; a.push(g.position.x, g.position.y, g.position.z, g.rotation.x, g.rotation.y, g.rotation.z, g.visible ? 1 : 0); } return a; };
const accRT = new THREE.WebGLRenderTarget(W * SS, H * SS, { type: THREE.HalfFloatType });
const fsq = (frag, uniforms, blend) => { const m = new THREE.ShaderMaterial({ uniforms, vertexShader: "varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }", fragmentShader: frag, depthTest: false, depthWrite: false, transparent: !!blend, blending: blend || THREE.NoBlending });
  const q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), m); q.frustumCulled = false; const sc = new THREE.Scene(); sc.add(q); return { sc, m }; };
const ortho = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
const accum = fsq("uniform sampler2D tSrc; uniform float uW; varying vec2 vUv; void main(){ gl_FragColor = vec4(texture2D(tSrc, vUv).rgb * uW, 1.0); }", { tSrc: { value: null }, uW: { value: 1 } }, THREE.AdditiveBlending);
const present = fsq("uniform sampler2D tSrc; varying vec2 vUv; void main(){ gl_FragColor = vec4(texture2D(tSrc, vUv).rgb, 1.0); }", { tSrc: { value: null } });
host.render = (t) => {
  pose(t - SHUTTER / 2); const a = _sig(); pose(t + SHUTTER / 2); const b = _sig();
  const moving = a.some((v, i) => Math.abs(v - b[i]) > 0.0004) && !host.__noMB;
  grade.uniforms.uSeed.value = Math.round(t * 60) * 0.618; drawScreens(t);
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
