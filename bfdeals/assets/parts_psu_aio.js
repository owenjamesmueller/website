// Corsair RM850x Shift White (refs/psu, exact) and NZXT Kraken Elite 360 RGB White (refs/aio, exact).
import * as THREE from "three";
import { add, box, plane, canvas, slab, ring, inst, rotor, rbox, tube, perfMat } from "./lib.js";
const MONO = (w, s) => `${w} ${s}px "PW Mono", monospace`;

// ---------------- RM850x Shift: 150 W x 86 H x 140 L mm ----------------
// local: x = length (AC inlet end at -x), y = 86 mm (fan grille faces -y), z = 150 mm (Shift connector face at -z, label face +z)
export function buildPSU(M, A) {
  const G = new THREE.Group(); G.name = "psu"; const X = 0.14, Y = 0.086, Z = 0.15, t = 0.0012;
  const sh = M.white;
  // shell: top + four sides; the fan side is a grille
  box(G, X, t, Z, sh, 0, Y / 2 - t / 2, 0, { r: 0.0005 });
  for (const s of [1, -1]) box(G, X, Y, t, sh, 0, 0, s * (Z / 2 - t / 2), { r: 0.0005 });
  box(G, t, Y, Z, sh, X / 2 - t / 2, 0, 0, { r: 0.0005 });          // the AC end (-x) is the honeycomb grille below
  for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) box(G, 0.006, Y, 0.006, sh, x * (X / 2 - 0.003), 0, z * (Z / 2 - 0.003), { r: 0.0015 });   // rounded corner posts
  // fan grille: triangular lattice (17-139-327_04) with the hexagon sail badge; fan + dark interior behind it
  const tri = canvas(700, 750, (g, w, h) => { g.fillStyle = "#fff"; g.fillRect(0, 0, w, h); g.fillStyle = "#000";
    const s = 46, hh = s * 0.866; g.save(); g.beginPath(); g.arc(w / 2, h / 2, 330, 0, 7); g.clip();
    for (let r = -2; r < h / hh + 2; r++) for (let c = -2; c < w / s + 2; c++) { const x = c * s + (r % 2 ? s / 2 : 0), y = r * hh, up = (c + r) % 2 === 0;
      g.beginPath(); g.moveTo(x, y + 5); g.lineTo(x + s / 2 - 5, y + hh - 4); g.lineTo(x - s / 2 + 5, y + hh - 4); g.closePath(); g.fill();
      g.beginPath(); g.moveTo(x + s / 2, y + hh - 5); g.lineTo(x + 5, y + 4); g.lineTo(x + s - 5, y + 4); g.closePath(); g.fill(); }
    g.restore(); g.fillStyle = "#fff"; g.beginPath(); for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3; g.lineTo(w / 2 + 60 * Math.cos(a), h / 2 + 60 * Math.sin(a)); } g.fill();
    for (const [x, y] of [[40, 40], [w - 40, 40], [40, h - 40], [w - 40, h - 40]]) { g.fillStyle = "#000"; g.beginPath(); g.arc(x, y, 9, 0, 7); g.fill(); } }, { linear: true });
  const grille = add(G, new THREE.PlaneGeometry(X - 0.002, Z - 0.002), perfMat(M, tri), 0, -Y / 2 + 0.0006, 0, { rx: Math.PI / 2 });
  const sail = canvas(128, 128, (g) => { g.fillStyle = "#2a2b2e"; g.beginPath(); g.moveTo(40, 92); g.lineTo(62, 30); g.lineTo(70, 92); g.fill(); g.beginPath(); g.moveTo(72, 92); g.lineTo(88, 48); g.lineTo(94, 92); g.fill(); });
  plane(G, 0.02, 0.02, sail, 0, -Y / 2 + 0.0002, 0, { rx: Math.PI / 2 });
  const fan = rotor(0.022, 0.064, 7, M.whiteMatte, M.whiteMatte, { span: 0.75, sweep: 0.6, pitch: 0.01 }); fan.rotation.x = Math.PI / 2; fan.position.set(0, -Y / 2 + 0.012, 0); G.add(fan); A.psuFan = fan;
  box(G, X - 0.006, 0.001, Z - 0.006, M.hole, 0, -Y / 2 + 0.026, 0, { cast: false });
  // AC end (-x): honeycomb mesh, IEC inlet, rocker switch, sail (17-139-327_08)
  const hex = canvas(600, 344, (g, w, h) => { g.fillStyle = "#fff"; g.fillRect(0, 0, w, h); g.fillStyle = "#000";
    for (let y = 24; y < h - 20; y += 13) for (let x = 24 + ((y / 13) % 2) * 7; x < 330; x += 14) { g.beginPath(); g.arc(x, y, 4.6, 0, 7); g.fill(); } }, { linear: true });
  add(G, new THREE.PlaneGeometry(Z - 0.004, Y - 0.004), perfMat(M, hex), -X / 2 - 0.0002, 0, 0, { ry: -Math.PI / 2 });
  box(G, 0.001, Y - 0.004, Z - 0.004, M.hole, -X / 2 + 0.004, 0, 0, { cast: false });
  box(G, 0.006, 0.034, 0.03, M.black, -X / 2 - 0.002, -0.004, -0.038, { r: 0.002 }); box(G, 0.002, 0.016, 0.022, M.hole, -X / 2 - 0.005, -0.004, -0.038);
  for (const dz of [-0.007, 0, 0.007]) box(G, 0.003, 0.003, 0.0016, M.silver, -X / 2 - 0.006, -0.002 + (dz ? 0 : -0.005), -0.038 + dz);
  box(G, 0.005, 0.016, 0.011, M.black, -X / 2 - 0.0015, 0.0, -0.006, { r: 0.0008 });
  // label side (+z): CORSAIR / RM850x / SHIFT (17-139-327_06)
  const lab = canvas(1120, 688, (g, w, h) => { g.fillStyle = "#2b2c30"; g.font = "800 118px Manrope, sans-serif"; g.fillText("RM850x", 560, 430);
    g.font = "700 40px Manrope, sans-serif"; g.letterSpacing = "8px"; g.fillText("CORSAIR", 120, 360);
    g.beginPath(); g.moveTo(60, 365); g.lineTo(80, 318); g.lineTo(86, 365); g.fill(); g.beginPath(); g.moveTo(88, 365); g.lineTo(100, 332); g.lineTo(104, 365); g.fill();
    g.save(); g.translate(1062, 330); g.rotate(Math.PI / 2); g.font = "700 26px Manrope, sans-serif"; g.fillText("SHIFT", 0, 0); g.restore(); g.fillRect(1040, 300, 2, 140); });
  plane(G, X, Y, lab, 0, 0, Z / 2 + 0.0002);
  // Shift connector face (-z): modular sockets (17-139-327_07)
  const cn = canvas(1120, 688, (g, w, h) => { g.fillStyle = "#55585e"; g.font = "700 26px Manrope, sans-serif"; g.fillText("MOTHERBOARD", 120, 520); g.fillText("SATA / PATA", 560, 270); g.fillText("PCIe / CPU", 560, 520);
    g.font = "500 18px Manrope, sans-serif"; g.fillText("DESIGNED FOR USE WITH GENUINE CORSAIR TYPE 5 CABLE SETS ONLY", 320, 620); });
  plane(G, X, Y, cn, 0, 0, -Z / 2 - 0.0002, { ry: Math.PI });
  const socks = [[0.054, 0.012, 0.014, 0.03], [0.034, 0.018, 0.012, 0.016], [0.034, -0.002, 0.012, 0.016], [0.014, 0.008, 0.012, 0.016]];
  for (let i = 0; i < 5; i++) socks.push([-0.002 - i * 0.0135, 0.022, 0.011, 0.009]);
  for (let i = 0; i < 3; i++) socks.push([-0.002 - i * 0.02, -0.004, 0.015, 0.009]);
  for (const [x, y, w, h] of socks) { box(G, w, h, 0.004, M.black, x, y, -Z / 2 - 0.0015, { r: 0.0006 }); box(G, w - 0.003, h - 0.003, 0.001, M.hole, x, y, -Z / 2 - 0.0033); }
  A.psuSock = { atx: new THREE.Vector3(0.054, 0.012, -Z / 2 - 0.004), eps: new THREE.Vector3(0.034, 0.018, -Z / 2 - 0.004), gpu: new THREE.Vector3(0.034, -0.002, -Z / 2 - 0.004) };
  A.psuLabel = new THREE.Vector3(-X / 2, 0.02, 0.03);
  return G;
}

// ---------------- Kraken Elite 360 RGB (2024) White ----------------
// local origin = centre of the pump's cold plate; pump axis +z (screen faces +z). opt.rad = radiator centre offset, opt.path = tube route (local points)
export function buildAIO(M, A, opt) {
  const G = new THREE.Group(); G.name = "aio"; A.aioRotors = [];
  // ---- pump head: 84 mm white shell, 2.72" round LCD, RGB halo, black 4-arm bracket, copper cold plate (35-146-165_*) ----
  const P = new THREE.Group(); G.add(P);
  add(P, new THREE.CylinderGeometry(0.0415, 0.0405, 0.044, 96), M.white, 0, 0, 0.026, { rx: Math.PI / 2 });
  add(P, new THREE.TorusGeometry(0.0408, 0.0022, 12, 96), M.white, 0, 0, 0.048);
  const halo = canvas(512, 512, (g, w, h) => { for (let i = 0; i < 360; i += 2) { const a = i * Math.PI / 180, c = `hsl(${190 + 90 * (0.5 + 0.5 * Math.sin(a))},95%,62%)`; g.strokeStyle = c; g.lineWidth = 40; g.beginPath(); g.arc(256, 256, 232, a, a + 0.04); g.stroke(); } });
  const hm = new THREE.MeshStandardMaterial({ map: halo, emissive: 0xffffff, emissiveMap: halo, emissiveIntensity: 0, transparent: true, alphaTest: 0.1 }); hm.userData.k = 1.5; A.rgb.push(hm);
  add(P, ring(0.0395, 0.0352, 0.0012, 96), hm, 0, 0, 0.0496);
  const ui = canvas(512, 512, (g, w, h) => { g.fillStyle = "#050507"; g.fillRect(0, 0, w, h);
    const gr = g.createLinearGradient(80, 400, 440, 100); gr.addColorStop(0, "#38d8ff"); gr.addColorStop(1, "#a35cff"); g.strokeStyle = gr; g.lineWidth = 12; g.lineCap = "round";
    g.beginPath(); g.arc(256, 256, 205, Math.PI * 0.72, Math.PI * 2.28); g.stroke(); g.fillStyle = "#38d8ff"; g.beginPath(); g.arc(112, 112, 13, 0, 7); g.fill();
    g.fillStyle = "#f4f4f6"; g.textAlign = "center"; g.font = "800 34px Manrope, sans-serif"; g.fillText("NZXT", 256, 150);
    g.font = "800 150px Manrope, sans-serif"; g.fillText("32", 200, 320); g.font = "800 36px Manrope, sans-serif"; g.fillText("°", 290, 230); g.fillText("GPU", 200, 370);
    g.fillRect(318, 220, 3, 150); g.textAlign = "left"; g.font = "800 60px Manrope, sans-serif"; g.fillText("34", 340, 262); g.fillText("29", 340, 345);
    g.font = "700 24px Manrope, sans-serif"; g.fillText("CPU", 342, 290); g.fillText("Liquid", 342, 372); });
  const lcd = new THREE.MeshStandardMaterial({ color: 0x050507, map: ui, emissive: 0xffffff, emissiveMap: ui, emissiveIntensity: 0, roughness: 0.15, metalness: 0 }); lcd.userData.k = 1.0; A.rgb.push(lcd);
  add(P, new THREE.CircleGeometry(0.0352, 96), lcd, 0, 0, 0.0494);
  const cover = new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.03, transparent: true, opacity: 0.08, envMapIntensity: 1.4 });
  add(P, new THREE.CircleGeometry(0.0395, 96), cover, 0, 0, 0.0502);
  // bracket arms + cold plate + tube fittings (exit at the lower side)
  for (const a of [0.785, 2.356, 3.927, 5.498]) { box(P, 0.03, 0.009, 0.0025, M.black, Math.cos(a) * 0.044, Math.sin(a) * 0.044, 0.006, { rz: a, r: 0.001 }); }
  add(P, new THREE.CylinderGeometry(0.03, 0.03, 0.004, 48), M.black, 0, 0, 0.0035, { rx: Math.PI / 2 });
  box(P, 0.038, 0.038, 0.0015, M.copper, 0, 0, 0.00075);
  for (const dx of [-0.009, 0.009]) add(P, new THREE.CylinderGeometry(0.0068, 0.0068, 0.014, 24), M.white, opt.path[0][0] + dx - 0.004, opt.path[0][1] + 0.005, opt.path[0][2] - 0.004, { rz: 0.6 });
  A.pumpLabel = new THREE.Vector3(0.03, 0.03, 0.05);
  // ---- radiator 394 x 121 x 27 mm (white, end tanks) + single-frame 3x120 F120 RGB Core fans below it ----
  const R = new THREE.Group(); R.position.set(...opt.rad); G.add(R);
  const RL = 0.394, RW = 0.121, RT = 0.027;
  for (const s of [1, -1]) box(R, 0.028, RT, RW, M.white, s * (RL / 2 - 0.014), 0, 0, { r: 0.003 });
  for (const s of [1, -1]) box(R, RL - 0.056, RT, 0.004, M.white, 0, 0, s * (RW / 2 - 0.002), { r: 0.001 });
  const fins = []; for (let x = -RL / 2 + 0.03; x < RL / 2 - 0.03; x += 0.0022) fins.push([x, 0, 0]);
  inst(R, new THREE.BoxGeometry(0.0003, RT - 0.004, RW - 0.008), M.whiteMatte, fins);
  const nz = canvas(256, 64, (g) => { g.fillStyle = "#8e9196"; g.font = "800 40px Manrope, sans-serif"; g.fillText("NZXT", 70, 46); });
  plane(R, 0.024, 0.006, nz, RL / 2 - 0.014, 0, RW / 2 + 0.0002);
  const FR = new THREE.Group(); FR.position.y = -RT / 2 - 0.0128; R.add(FR);
  { const s = new THREE.Shape([[-RL / 2 + 0.008, -RW / 2], [RL / 2 - 0.008, -RW / 2], [RL / 2 - 0.008, RW / 2], [-RL / 2 + 0.008, RW / 2]].map(([x, y]) => new THREE.Vector2(x, y)));
    for (let i = -1; i <= 1; i++) { const h = new THREE.Path(); h.absarc(i * 0.12, 0, 0.0575, 0, Math.PI * 2, true); s.holes.push(h); }
    const g = new THREE.ExtrudeGeometry(s, { depth: 0.024, bevelEnabled: true, bevelThickness: 0.0008, bevelSize: 0.0008, bevelSegments: 2, curveSegments: 64 }); g.translate(0, 0, -0.012);
    add(FR, g, M.white, 0, 0, 0, { rx: Math.PI / 2 }); }
  const rgbRing = (hueA) => canvas(256, 256, (g) => { const gr = g.createConicGradient ? g.createConicGradient(0, 128, 128) : null;
    for (let i = 0; i < 360; i += 3) { const a = i * Math.PI / 180; g.strokeStyle = `hsl(${hueA + 70 * Math.sin(a * 2)},95%,62%)`; g.lineWidth = 26; g.beginPath(); g.arc(128, 128, 100, a, a + 0.06); g.stroke(); } });
  [-1, 0, 1].forEach((i, k) => {
    const ro = rotor(0.021, 0.056, 9, M.whiteMatte, M.whiteMatte, { span: 0.62, sweep: 0.5, pitch: 0.009, hubH: 0.012 });
    ro.rotation.x = Math.PI / 2; ro.position.set(i * 0.12, 0, 0); FR.add(ro); A.aioRotors.push([ro, 1]);
    const t = rgbRing([300, 270, 195][k]); const m = new THREE.MeshStandardMaterial({ map: t, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: 0, transparent: true, alphaTest: 0.1 }); m.userData.k = 1.8; A.rgb.push(m);
    add(FR, ring(0.0215, 0.0165, 0.001, 64), m, i * 0.12, -0.0072, 0, { rx: Math.PI / 2 });
    for (let k2 = 0; k2 < 4; k2++) { const a = k2 * Math.PI / 2 + 0.4; box(FR, 0.034, 0.002, 0.0025, M.whiteMatte, i * 0.12 + Math.cos(a) * 0.039, 0.009, Math.sin(a) * 0.039, { ry: -a }); }
  });
  // ---- two white sleeved tubes from the pump fittings to the radiator's end tank ----
  A.aioTubes = [];
  for (const dx of [-0.009, 0.009]) { const pts = opt.path.map(([x, y, z]) => [x + dx, y, z]);
    const m = add(G, tube(pts, 0.0055, 140, 12), M.sleeve, 0, 0, 0); A.aioTubes.push(m);
    const e = pts[pts.length - 1]; add(G, new THREE.CylinderGeometry(0.0068, 0.0068, 0.012, 24), M.white, e[0], e[1], e[2] - 0.003, { rx: Math.PI / 2 }); }
  A.aioRad = R; A.aioPump = P;
  return G;
}
