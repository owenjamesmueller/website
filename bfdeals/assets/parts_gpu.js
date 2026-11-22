// Gigabyte GeForce RTX 5080 AERO OC SFF 16G (white). Measured on refs/gpu/14-932-756_05 (straight front, 4.01 px/mm):
// shroud 304 x 112 mm, 50 mm thick; fans at x = -100, -1, +99 mm (outer r 51 / 47 / 49 mm, hub r 16 mm); PCIe fingers 50..131 mm from the bracket end.
// Local frame: centre of the shroud; bracket end at -x, PCIe fingers at -y, fans face +z, backplate at -z.
import * as THREE from "three";
import { add, box, plane, canvas, slab, ring, inst, rotor, rbox } from "./lib.js";

const mm = (v) => v / 1000, L = 0.304, Hh = 0.112, T = 0.05;
const FANS = [[-0.1004, 0.051], [-0.0011, 0.047], [0.0986, 0.049]];

function holedPlate(outline, holes, d, bevel = 0.0006) {
  const s = new THREE.Shape(outline.map(([x, y]) => new THREE.Vector2(x, y)));
  for (const [cx, r] of holes) { const h = new THREE.Path(); h.absarc(cx, 0, r, 0, Math.PI * 2, true); s.holes.push(h); }
  const g = new THREE.ExtrudeGeometry(s, { depth: d - 2 * bevel, bevelEnabled: true, bevelThickness: bevel, bevelSize: bevel, bevelSegments: 2, curveSegments: 72 });
  g.translate(0, 0, -(d - 2 * bevel) / 2); return g;
}
function roundRect(w, h, r, n = 6) { const pts = [], cs = [[w / 2 - r, h / 2 - r, 0], [-w / 2 + r, h / 2 - r, 1], [-w / 2 + r, -h / 2 + r, 2], [w / 2 - r, -h / 2 + r, 3]];
  for (const [cx, cy, q] of cs) for (let i = 0; i <= n; i++) { const a = (q + i / n) * Math.PI / 2; pts.push([cx + r * Math.cos(a), cy + r * Math.sin(a)]); } return pts; }

export function buildGPU(M, A) {
  const G = new THREE.Group(); G.name = "gpu"; A.gpuRotors = [];
  const silverBand = M.alu.clone(); silverBand.color.set(0xb4b7bb); silverBand.roughness = 0.42;
  // -- internals visible through the fans: black PCB, dense silver fin stack, copper heatpipes --
  box(G, L - 0.006, Hh - 0.006, 0.0016, M.blackMatte, 0, 0, -0.019);
  const fins = []; for (let x = -L / 2 + 0.006; x < L / 2 - 0.004; x += 0.0019) fins.push([x, 0, -0.006]);
  inst(G, new THREE.BoxGeometry(0.0004, Hh - 0.012, 0.022), M.fin, fins);
  for (const y of [-0.03, -0.01, 0.01, 0.03]) add(G, new THREE.CylinderGeometry(0.003, 0.003, L - 0.03, 12), M.copper, 0, y, -0.012, { rz: Math.PI / 2 });
  // -- front: silver face plate with the three fan openings, white outer frame and raised white fan rims (the AERO look) --
  const outline = roundRect(L, Hh, 0.007);
  add(G, holedPlate(outline, FANS.map(([x, r]) => [x, r - 0.003]), 0.003), silverBand, 0, 0, T / 2 - 0.0035);
  { const s = new THREE.Shape(outline.map(([x, y]) => new THREE.Vector2(x, y))); const h = new THREE.Path(roundRect(L - 0.012, Hh - 0.012, 0.004).reverse().map(([x, y]) => new THREE.Vector2(x, y))); s.holes.push(h);
    const g = new THREE.ExtrudeGeometry(s, { depth: 0.0035, bevelEnabled: true, bevelThickness: 0.0006, bevelSize: 0.0006, bevelSegments: 2 }); add(G, g, M.white, 0, 0, T / 2 - 0.0035); }
  for (const [x, r] of FANS) {
    add(G, ring(r + 0.0015, r - 0.0032, 0.0034, 96), M.white, x, 0, T / 2 - 0.0005);                     // raised rim
    add(G, ring(r - 0.0031, r - 0.0036, 0.0012, 96), M.silver, x, 0, T / 2 + 0.0008);                    // thin bright inner lip
    add(G, new THREE.CylinderGeometry(r - 0.003, r - 0.003, 0.012, 96, 1, true), M.whiteMatte, x, 0, T / 2 - 0.009, { rx: Math.PI / 2 });   // short duct
    // three thin support struts behind the blades
    for (let k = 0; k < 3; k++) { const a = k * Math.PI * 2 / 3 + 0.3; box(G, r - 0.017, 0.0024, 0.002, M.whiteMatte, x + Math.cos(a) * (r / 2 + 0.008), Math.sin(a) * (r / 2 + 0.008), T / 2 - 0.015, { rz: a }); }
    const ro = rotor(0.016, r - 0.0042, 7, M.white, M.alu, { span: 0.72, sweep: 0.8, pitch: 0.012, hubH: 0.009 });
    ro.position.set(x, 0, T / 2 - 0.009); G.add(ro); A.gpuRotors.push([ro, x < -0.01 || x > 0.01 ? 1 : -1]);   // the middle fan turns the other way
    // hub badge: brushed disc with AERO; the middle one is the cyan RGB logo
    const mid = Math.abs(x) < 0.01;
    const hub = canvas(256, 256, (g, w, h) => { const gr = g.createRadialGradient(128, 128, 10, 128, 128, 128); gr.addColorStop(0, "#d8dade"); gr.addColorStop(1, "#9ea2a8"); g.fillStyle = gr; g.beginPath(); g.arc(128, 128, 127, 0, 7); g.fill();
      g.strokeStyle = "rgba(255,255,255,.25)"; for (let i = 8; i < 128; i += 5) { g.beginPath(); g.arc(128, 128, i, 0, 7); g.stroke(); }
      g.textAlign = "center"; if (mid) { g.fillStyle = "#3ee6e0"; g.font = "600 64px Manrope, sans-serif"; g.fillText("ΛΣ", 128, 122); g.fillText("RO", 128, 186); }
      else { g.fillStyle = "#4a4c50"; g.font = "600 46px Manrope, sans-serif"; g.fillText("ΛΣRO", 128, 144); } });
    const hp = plane(ro, 0.031, 0.031, hub, 0, 0, 0.0058, { metal: 0.6, rough: 0.35, emissive: mid ? 1.2 : 0 });
    if (mid) { hp.material.emissiveIntensity = 0; hp.material.userData.k = 1.2; A.rgb.push(hp.material); }
  }
  // -- sides: white walls with fin edges exposed along the top (14-932-756_02), RGB AERO strip + GEFORCE RTX print --
  for (const s of [1, -1]) box(G, L, 0.0025, 0.012, M.white, 0, s * (Hh / 2 - 0.00125), T / 2 - 0.009, { r: 0.0008 });
  box(G, L - 0.004, 0.0025, 0.012, M.white, 0, Hh / 2 - 0.00125, -T / 2 + 0.009, { r: 0.0008 });
  const top = canvas(1216, 72, (g, w, h) => { g.fillStyle = "#e6e7e9"; g.fillRect(0, 0, w, h);
    g.fillStyle = "#93969c"; g.font = MONO(500, 16); g.fillText("C R E A T I V I T Y", 30, 44); g.fillText("S T A R T S   H E R E .", 400, 44);
    g.font = "800 40px Manrope, sans-serif"; g.fillStyle = "#b3b6bb"; g.fillText("GEFORCE RTX", 900, 50); });
  plane(G, L - 0.004, 0.012, top, 0, Hh / 2 + 0.0001, T / 2 - 0.009, { rx: -Math.PI / 2 });
  const aero = canvas(256, 64, (g) => { g.fillStyle = "#56e9f0"; g.font = "700 46px Manrope, sans-serif"; g.fillText("ΛΣRO", 30, 50); });
  const ae = plane(G, 0.034, 0.0085, aero, -0.07, Hh / 2 + 0.0003, T / 2 - 0.009, { rx: -Math.PI / 2, emissive: 1.2 }); ae.material.emissiveIntensity = 0; ae.material.userData.k = 1.2; A.rgb.push(ae.material);
  // 12V-2x6 power connector on the top edge
  box(G, 0.019, 0.007, 0.009, M.black, 0.035, Hh / 2 + 0.0035, -0.004, { r: 0.0008 }); box(G, 0.016, 0.001, 0.006, M.hole, 0.035, Hh / 2 + 0.0072, -0.004);
  A.gpuPower = new THREE.Vector3(0.035, Hh / 2 + 0.007, -0.004);
  // -- backplate: aluminium with the AERO script outline, GIGABYTE, X-bracket window and a flow-through vent showing the fins (14-932-756_07) --
  const bpTex = canvas(1216, 448, (g, w, h) => { const gr = g.createLinearGradient(0, 0, w, h); gr.addColorStop(0, "#c9ccd0"); gr.addColorStop(1, "#b4b7bc"); g.fillStyle = gr; g.fillRect(0, 0, w, h);
    g.strokeStyle = "rgba(255,255,255,.55)"; g.lineWidth = 3; g.font = "italic 200 260px Manrope, sans-serif"; g.strokeText("ΛΣRO", 100, 330);
    g.fillStyle = "#6d7075"; g.font = MONO(700, 28); g.save(); g.translate(60, 330); g.rotate(-Math.PI / 2); g.fillText("GIGABYTE", 0, 0); g.restore();
    g.font = "800 40px Manrope, sans-serif"; g.fillStyle = "#9ea1a6"; g.fillText("GEFORCE RTX", 830, 420);
    g.strokeStyle = "rgba(90,92,96,.5)"; g.lineWidth = 2; for (let i = 0; i < 30; i++) { g.beginPath(); g.moveTo(80 + i * 16, 40); g.lineTo(80 + i * 16, 50); g.stroke(); } });
  bpTex.center.set(0.5, 0.5); bpTex.rotation = Math.PI;     // printed for a horizontally installed card (refs 14-932-756_07)
  const bpOutline = roundRect(L - 0.002, Hh - 0.002, 0.006);
  { const s = new THREE.Shape(bpOutline.map(([x, y]) => new THREE.Vector2(x, y)));
    s.holes.push(new THREE.Path(roundRect(0.092, 0.07, 0.003).reverse().map(([x, y]) => new THREE.Vector2(x - 0.092, y - 0.002))));    // vent (far end, after the flip) over the fin stack
    s.holes.push(new THREE.Path(roundRect(0.026, 0.026, 0.002).reverse().map(([x, y]) => new THREE.Vector2(x + 0.045, y + 0.004))));    // GPU core window (near the bracket, after the flip)
    const g = new THREE.ExtrudeGeometry(s, { depth: 0.002, bevelEnabled: true, bevelThickness: 0.0004, bevelSize: 0.0004, bevelSegments: 1 });
    const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, (uv.getX(i) + L / 2) / L, (uv.getY(i) + Hh / 2) / Hh);
    const bpMat = new THREE.MeshStandardMaterial({ map: bpTex, roughness: 0.4, metalness: 0.7, envMapIntensity: 0.55 });
    const bp = add(G, g, bpMat, 0, 0, -T / 2 - 0.0005); bp.rotation.y = Math.PI; bp.position.z = -T / 2 + 0.0019; }
  // X retention bracket around the core window (black) with 4 screws
  for (const s of [1, -1]) box(G, 0.05, 0.005, 0.0018, M.black, -0.045, 0.004, -T / 2 - 0.0005, { rz: s * 0.62, r: 0.0006 });
  for (const [dx, dy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) add(G, new THREE.CylinderGeometry(0.0022, 0.0022, 0.0016, 16), M.silver, -0.045 + dx * 0.018, 0.004 + dy * 0.016, -T / 2 - 0.0012, { rx: Math.PI / 2 });
  box(G, 0.026, 0.026, 0.001, M.hole, -0.045, 0.004, -T / 2 + 0.0026);
  // -- I/O bracket: 3x DP + HDMI, vents, tab; PCIe fingers --
  const br = new THREE.Group(); br.position.set(-L / 2 - 0.0016, -0.006, 0); G.add(br);
  box(br, 0.0012, 0.12, T - 0.004, M.silver, 0, 0, 0);
  box(br, 0.012, 0.006, T - 0.004, M.silver, 0.006, 0.063, 0);                                  // screw tab
  const ports = []; for (let i = 0; i < 4; i++) ports.push([-0.002, -0.045 + i * 0.0205, T / 2 - 0.0095]);
  inst(br, new THREE.BoxGeometry(0.006, 0.0165, 0.007), M.gold, ports);
  inst(br, new THREE.BoxGeometry(0.0062, 0.0135, 0.0045), M.hole, ports);
  for (let i = 0; i < 7; i++) box(br, 0.0014, 0.009, 0.006, M.hole, 0, 0.03 - i * 0.0125, -0.007, {});
  box(G, mm(81), 0.009, 0.0016, M.blackMatte, -L / 2 + mm(90.5), -Hh / 2 - 0.0045, -0.019);
  const gf = []; for (let i = 0; i < 52; i++) { const x = -L / 2 + mm(52) + i * mm(1.52); if (Math.abs(x - (-L / 2 + mm(62))) > 0.0012) gf.push([x, -Hh / 2 - 0.0062, -0.019]); }
  inst(G, new THREE.BoxGeometry(0.0009, 0.0055, 0.0018), M.gold, gf);
  A.gpuFinger = new THREE.Vector3(-L / 2 + mm(90.5), -Hh / 2 - 0.009, -0.019);
  return G;
}
const MONO = (w, s) => `${w} ${s}px "PW Mono", monospace`;
