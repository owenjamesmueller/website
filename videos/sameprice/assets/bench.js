// The workbench set: a navy pegboard wall with real tools, a walnut shelf with a warm LED strip under it, an industrial wall lamp,
// a plank bench top and a grey self-healing cutting mat under the case. Props are Poly Haven CC0 models (assets/env, tools/ph_dl.py).
// Download the props once per project: python3 tools/ph_dl.py models=combination_wrench,pliers,tongue_groove_pliers,adjustable_wrench,screwdrivers_02,retro_multimeter,measuring_tape_01,potted_plant_02,cardboard_box_01,industrial_wall_lamp textures=brown_planks_05,mocha_oak_veneer
// (missing files fall back to plain materials / empty props, so the scene still loads). World units: metres, y up; the case stands on the mat at y = 0, its glass side faces +z (the camera side), the wall is at z = WALLZ.
import * as THREE from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";

export const WALLZ = -0.6;

function canvasTex(w, h, draw, srgb = true, rep = [1, 1]) {
  const c = document.createElement("canvas"); c.width = w; c.height = h; draw(c.getContext("2d"), w, h);
  const t = new THREE.CanvasTexture(c); if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...rep); t.anisotropy = 16; return t; }

function texSet(dir, rep, srgbOnly = false) {
  const L = new THREE.TextureLoader(), set = (t, srgb) => { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...rep); t.anisotropy = 16; if (srgb) t.colorSpace = THREE.SRGBColorSpace; return t; };
  return Promise.all([L.loadAsync(dir + "/Diffuse.jpg").then(t => set(t, true)).catch(() => null), srgbOnly ? null : L.loadAsync(dir + "/nor_gl.jpg").then(t => set(t)).catch(() => null),
    srgbOnly ? null : L.loadAsync(dir + "/Rough.jpg").then(t => set(t)).catch(() => null)]); }

// opts: shelfY (m, default 0.9: the warm LED line shows at the top of wide shots), toolDY (shift tools + lamp down/up, default -0.08 with the lower shelf),
// practical (scale for the LED strip and lamp lights: 1 for dark builds, ~0.5 with the white-product rig, or white parts blow out)
export async function buildBench(scene, opts = {}) {
  const TDY = opts.toolDY ?? -0.08, PK = opts.practical ?? 1;
  const G = new THREE.Group(); G.name = "bench"; scene.add(G);
  const lights = [];
  const gl = new GLTFLoader();
  const load = async (n) => { try { const g = await gl.loadAsync(`assets/env/models/${n}/${n}.gltf`); g.scene.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } }); return g.scene; } catch (e) { console.warn("missing", n); return new THREE.Group(); } };

  // ---------- bench top: oiled planks ----------
  { const [map, nor, rough] = await texSet("assets/env/textures/brown_planks_05", [2.2, 2.2]);
    const m = new THREE.MeshStandardMaterial({ map, normalMap: nor, roughnessMap: rough, roughness: 1, color: 0x8a6650, envMapIntensity: 0.45 });
    m.normalScale.set(0.7, 0.7);
    const f = new THREE.Mesh(new THREE.PlaneGeometry(5, 5), m); f.rotation.x = -Math.PI / 2; f.position.set(0, -0.004, 1.5 + WALLZ); f.receiveShadow = true; G.add(f); }

  // ---------- self-healing cutting mat (A1, 900 x 600 mm, 3 mm): grey-green, 10 mm grid, 50 mm major lines, ruler + angle marks ----------
  { const MW = 0.9, MD = 0.6, px = 2400, pz = 1600;
    const tex = canvasTex(px, pz, (g, w, h) => {
      g.fillStyle = "#3b4144"; g.fillRect(0, 0, w, h);
      const rnd = (() => { let a = 7; return () => (a = (a * 16807) % 2147483647) / 2147483647; })();
      for (let i = 0; i < 9000; i++) { const v = 52 + rnd() * 18 | 0; g.fillStyle = `rgba(${v},${v + 6},${v + 9},0.35)`; g.fillRect(rnd() * w, rnd() * h, 2, 2); }   // rubber speckle
      const mm = w / (MW * 1000), x0 = 40 * mm, y0 = 40 * mm;
      for (let i = 0; i * 10 * mm < w - 2 * x0 + 1; i++) { const x = x0 + i * 10 * mm, maj = i % 5 === 0; g.fillStyle = maj ? "rgba(214,222,224,0.55)" : "rgba(200,208,210,0.24)"; g.fillRect(x - (maj ? 1.6 : 0.8), y0, maj ? 3.2 : 1.6, h - 2 * y0); }
      for (let j = 0; j * 10 * mm < h - 2 * y0 + 1; j++) { const y = y0 + j * 10 * mm, maj = j % 5 === 0; g.fillStyle = maj ? "rgba(214,222,224,0.55)" : "rgba(200,208,210,0.24)"; g.fillRect(x0, y - (maj ? 1.6 : 0.8), w - 2 * x0, maj ? 3.2 : 1.6); }
      g.fillStyle = "rgba(220,226,228,0.7)"; g.font = "600 26px Manrope, sans-serif"; g.textAlign = "center";
      for (let i = 0; i * 10 * mm < w - 2 * x0 + 1; i += 1) { const x = x0 + i * 10 * mm; g.fillRect(x - 1, y0 - (i % 5 ? 10 : 22), 2, i % 5 ? 10 : 22); if (i % 5 === 0) g.fillText(String(i), x, y0 - 28); }
      for (let j = 0; j * 10 * mm < h - 2 * y0 + 1; j += 5) { g.save(); g.translate(x0 - 30, y0 + j * 10 * mm + 9); g.fillText(String(j), 0, 0); g.restore(); }
      g.strokeStyle = "rgba(214,222,224,0.35)"; g.lineWidth = 2;
      for (const a of [30, 45, 60]) { g.beginPath(); g.moveTo(w - x0, h - y0); g.lineTo(w - x0 - Math.cos(a * Math.PI / 180) * 420, h - y0 - Math.sin(a * Math.PI / 180) * 420); g.stroke(); }
      g.textAlign = "left"; g.font = "700 30px Manrope, sans-serif"; g.fillStyle = "rgba(220,226,228,0.55)"; g.fillText("SELF HEALING CUTTING MAT  ·  A1", x0, h - 14);
      g.fillStyle = "rgba(255,255,255,0.05)"; for (let i = 0; i < 40; i++) { g.save(); g.translate(rnd() * w, rnd() * h); g.rotate(rnd() * 3); g.fillRect(0, 0, 40 + rnd() * 160, 1.2); g.restore(); }   // faint knife scores
    });
    const m = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.86, envMapIntensity: 0.4 });
    const side = new THREE.MeshStandardMaterial({ color: 0x2a2e31, roughness: 0.9 });
    const mat = new THREE.Mesh(new THREE.BoxGeometry(MW, 0.003, MD), [side, side, m, side, side, side]); mat.position.set(...(opts.matPos || [-0.02, -0.0015, 0.1])); mat.receiveShadow = true; G.add(mat); }

  // ---------- pegboard wall: powder-coated navy steel, 25 mm hole pitch, 6.5 mm holes, mounted 25 mm off a dark wall ----------
  { const PW = 3.4, PH = 2.3, pitch = 0.025, Y0 = -0.05;
    const tile = canvasTex(64, 64, (g, w, h) => { g.fillStyle = "#fff"; g.fillRect(0, 0, w, h); g.fillStyle = "#000"; g.beginPath(); g.arc(32, 32, 8.4, 0, 7); g.fill(); }, false, [PW / pitch, PH / pitch]);
    const nrm = canvasTex(64, 64, (g, w, h) => { g.fillStyle = "rgb(128,128,255)"; g.fillRect(0, 0, w, h);    // rolled hole lips catch the light
      for (let r = 8.4; r < 13; r += 0.5) { const k = (13 - r) / 4.6; for (let a = 0; a < 64; a++) { const t = a / 64 * Math.PI * 2, nx = Math.cos(t) * k, ny = Math.sin(t) * k;
        g.fillStyle = `rgb(${128 + nx * 90 | 0},${128 - ny * 90 | 0},235)`; g.fillRect(32 + Math.cos(t) * r - 0.8, 32 + Math.sin(t) * r - 0.8, 1.6, 1.6); } } }, false, [PW / pitch, PH / pitch]);
    const pm = new THREE.MeshStandardMaterial({ color: opts.pegColor ?? 0x1e2a40, roughness: 0.5, metalness: 0.35, alphaMap: tile, alphaTest: 0.5, normalMap: nrm, envMapIntensity: 0.7 });
    pm.normalScale.set(0.6, 0.6);
    for (const dz of [0, -0.0012]) { const p = new THREE.Mesh(new THREE.PlaneGeometry(PW, PH), pm); p.position.set(0, Y0 + PH / 2, WALLZ + dz); p.receiveShadow = true; p.castShadow = true; G.add(p); }
    const wall = new THREE.Mesh(new THREE.PlaneGeometry(PW + 1, PH + 1), new THREE.MeshStandardMaterial({ color: 0x0c0f15, roughness: 0.95 })); wall.position.set(0, Y0 + PH / 2, WALLZ - 0.025); wall.receiveShadow = true; G.add(wall);
    // steel frame rail along the bottom (the board sits on it)
    const rail = new THREE.Mesh(new THREE.BoxGeometry(PW, 0.04, 0.03), new THREE.MeshStandardMaterial({ color: 0x161c28, roughness: 0.45, metalness: 0.6 })); rail.position.set(0, 0.02, WALLZ + 0.012); rail.receiveShadow = true; G.add(rail); }

  // ---------- walnut shelf + warm LED strip under its front edge ----------
  const SHY = opts.shelfY ?? 0.9;
  { const [map, nor, rough] = await texSet("assets/env/textures/mocha_oak_veneer", [1.6, 0.25]);
    const wm = new THREE.MeshStandardMaterial({ map, normalMap: nor, roughnessMap: rough, roughness: 0.9, envMapIntensity: 0.4, color: 0x8a6a55 });
    const sh = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.028, 0.24), wm); sh.position.set(-0.1, SHY, WALLZ + 0.12); sh.castShadow = sh.receiveShadow = true; G.add(sh);
    const br = new THREE.MeshStandardMaterial({ color: 0x101318, roughness: 0.4, metalness: 0.7 });
    for (const x of [-1.0, 0.8]) { const b = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.16, 0.2), br); b.position.set(x, SHY - 0.094, WALLZ + 0.1); b.castShadow = true; G.add(b); }
    // aluminium LED channel with a frosted diffuser (the glowing line) and the light it throws down the wall
    const ch = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.008, 0.016), new THREE.MeshStandardMaterial({ color: 0x8c8f94, roughness: 0.35, metalness: 0.9 })); ch.position.set(-0.1, SHY - 0.018, WALLZ + 0.2); G.add(ch);
    const led = new THREE.Mesh(new THREE.BoxGeometry(2.38, 0.002, 0.011), new THREE.MeshStandardMaterial({ color: 0x000000, emissive: 0xffb36b, emissiveIntensity: 2.6 * PK })); led.position.set(-0.1, SHY - 0.0225, WALLZ + 0.2); G.add(led);
    const wash = new THREE.RectAreaLight(0xffa860, 9 * PK, 2.4, 0.02); wash.position.set(-0.1, SHY - 0.025, WALLZ + 0.2); wash.lookAt(-0.1, 0.0, WALLZ + 0.08); G.add(wash); lights.push(wash);
    const wash2 = new THREE.RectAreaLight(0xffb070, 2.5 * PK, 2.4, 0.02); wash2.position.set(-0.1, SHY - 0.025, WALLZ + 0.2); wash2.lookAt(-0.1, 0.0, 0.6); G.add(wash2); lights.push(wash2);   // a little spill onto the bench
    // things on the shelf (silhouettes against the warm line): the part box and a plant
    const box = await load("cardboard_box_01"); box.scale.setScalar(0.62); box.rotation.y = 0.25; box.position.set(-0.62, SHY + 0.014, WALLZ + 0.12); G.add(box);
    const plant = await load("potted_plant_02"); plant.scale.setScalar(0.42); plant.position.set(0.52, SHY + 0.014 + 0.04, WALLZ + 0.12); plant.rotation.y = 1.2; G.add(plant); }

  // ---------- industrial wall lamp on the pegboard, left of the case: a warm cone of light down the board ----------
  { const lamp = await load("industrial_wall_lamp"); lamp.scale.setScalar(0.55); const LX = opts.lampX ?? -0.74; lamp.position.set(LX, 0.74 + TDY, WALLZ); G.add(lamp);
    lamp.traverse(o => { if (o.isMesh && /bulb|glass/i.test(o.name + (o.material && o.material.name))) { o.material = o.material.clone(); o.material.emissive = new THREE.Color(0xffb25c); o.material.emissiveIntensity = 3; } });
    const s = new THREE.SpotLight(0xffaa5a, 2.2 * PK, 2.2, 0.75, 0.9, 1.6); s.position.set(LX, 0.69 + TDY, WALLZ + 0.08); s.target.position.set(LX, 0.0, WALLZ + 0.05); G.add(s, s.target); lights.push(s);
    const glow = new THREE.PointLight(0xffaa5a, 0.08, 0.6, 2); glow.position.set(LX, 0.7 + TDY, WALLZ + 0.1); G.add(glow); lights.push(glow); }

  // ---------- tools on the pegboard (real CC0 scans), each on two steel pegs ----------
  { const pegM = new THREE.MeshStandardMaterial({ color: 0xb9bcc1, roughness: 0.3, metalness: 1 });
    const peg = (x, y, len = 0.05) => { y += TDY; const p = new THREE.Mesh(new THREE.CylinderGeometry(0.0022, 0.0022, len, 10), pegM); p.rotation.x = Math.PI / 2; p.position.set(x, y, WALLZ + len / 2); G.add(p); };
    const hang = async (n, x, y, s, rx = 0, rz = 0, ry = 0) => { y += TDY; const o = await load(n); o.scale.setScalar(s); o.rotation.set(rx, ry, rz); o.position.set(x, y, WALLZ + 0.014); G.add(o); return o; };
    // a row of combination wrenches, small to large (one model, three sizes)
    for (const [i, s] of [[0, 0.78], [1, 0.88], [2, 1.0], [3, 1.1]]) { await hang("combination_wrench", 0.02 + i * 0.065, 0.76 - (1.1 - s) * 0.12, s, -Math.PI / 2, 0); peg(0.02 + i * 0.065, 0.76 - (1.1 - s) * 0.12 + 0.148 * s, 0.03); }
    await hang("pliers", -0.22, 0.73, 1.15, 0, 0.12); peg(-0.22, 0.745, 0.03);
    await hang("tongue_groove_pliers", -0.33, 0.71, 1.0, -Math.PI / 2, -0.08); peg(-0.33, 0.86);
    await hang("adjustable_wrench", 0.36, 0.71, 1.15, 0, -0.06); peg(0.355, 0.925, 0.03);
    { const sd = await hang("screwdrivers_02", -0.06, 0.745, 1.0, Math.PI / 2, 0);  }
    // a screwdriver rack bar
    const bar = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.008, 0.05), new THREE.MeshStandardMaterial({ color: 0x15181d, roughness: 0.5, metalness: 0.5 })); bar.position.set(-0.1, 0.792 + TDY, WALLZ + 0.025); bar.castShadow = true; G.add(bar); }

  // ---------- on the bench: multimeter, tape measure, screw tray ----------
  { const mm = await load("retro_multimeter"); const PR = opts.props || {}; const pp = (k, d) => PR[k] || d;
    mm.scale.setScalar(pp("mmS", 0.75)); mm.rotation.y = pp("mmR", -0.55); mm.position.set(...pp("mm", [0.62, 0, -0.2])); G.add(mm);
    const tp = await load("measuring_tape_01"); tp.rotation.y = pp("tpR", 0.9); tp.position.set(...pp("tp", [0.33, 0.0, 0.32])); G.add(tp);
    const TR = pp("tray", [0.36, 0.17]);
    const tray = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.04, 0.012, 48, 1, true), new THREE.MeshStandardMaterial({ color: 0x9a9da2, roughness: 0.3, metalness: 1, side: THREE.DoubleSide }));
    tray.position.set(TR[0], 0.006, TR[1]); tray.castShadow = tray.receiveShadow = true; G.add(tray);
    const trayB = new THREE.Mesh(new THREE.CircleGeometry(0.04, 48), tray.material); trayB.rotation.x = -Math.PI / 2; trayB.position.set(TR[0], 0.0008, TR[1]); G.add(trayB);
    const scM = new THREE.MeshStandardMaterial({ color: 0x2b2d31, roughness: 0.35, metalness: 0.9 });
    for (let i = 0; i < 14; i++) { const a = i * 2.39, r = 0.008 + (i % 5) * 0.006; const sc = new THREE.Group();
      const hd = new THREE.Mesh(new THREE.CylinderGeometry(0.0028, 0.0028, 0.0018, 16), scM); sc.add(hd);
      const sh = new THREE.Mesh(new THREE.CylinderGeometry(0.0014, 0.0014, 0.006, 10), scM); sh.position.y = -0.003; sc.add(sh);
      sc.position.set(TR[0] + Math.cos(a) * r, 0.0035, TR[1] + Math.sin(a) * r); sc.rotation.set(Math.PI / 2 + (i % 3) * 0.3, a, 0); sc.traverse(o => { if (o.isMesh) o.castShadow = true; }); G.add(sc); } }

  return { group: G, lights, wallZ: WALLZ, shelfY: SHY };
}
