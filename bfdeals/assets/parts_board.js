// ASUS ROG Strix B850-A Gaming WiFi (white), AMD Ryzen 7 9800X3D, Corsair Dominator Titanium RGB White.
// Board layout measured on the straight-on ROG gallery photo (refs/board/b_08, 4.15 px/mm, origin = PCB top-left / I/O corner).
// Board local frame: x = mm right (toward the case front), y = -mm down, PCB front face at z = 0.
import * as THREE from "three";
import { add, box, plane, canvas, slab, ring, inst, rbox } from "./lib.js";

const mm = (v) => v / 1000;
// rect in board mm (x0,y0,x1,y1) -> centre/size, raised d metres off the PCB (bottom at z0)
function bxr(p, x0, y0, x1, y1, d, mat, z0 = 0, o = {}) {
  return box(p, mm(x1 - x0), mm(y1 - y0), d, mat, mm((x0 + x1) / 2), -mm((y0 + y1) / 2), z0 + d / 2, o);
}
// extruded polygon in board mm, d deep, bottom at z0
function poly(p, pts, d, mat, z0 = 0, bevel = 0.0007) {
  const g = slab(pts.map(([x, y]) => [mm(x), -mm(y)]), d, bevel); return add(p, g, mat, 0, 0, z0 + d / 2);
}
const F = (w, s) => `${w} ${s}px Manrope, sans-serif`, MONO = (w, s) => `${w} ${s}px "PW Mono", monospace`;

// ---------------- PCB print: white board, grey traces/silkscreen, SMD parts (5 px/mm) ----------------
function boardPrint(r) {
  return canvas(1220, 1525, (g, w, h) => {
    g.fillStyle = "#d6d8db"; g.fillRect(0, 0, w, h);
    const P = (x) => x * 5;
    g.strokeStyle = "rgba(150,155,162,.45)"; g.lineWidth = 2;        // faint trace runs
    for (let i = 0; i < 90; i++) { const x = P(10 + r() * 225), y = P(150 + r() * 150), L = P(5 + r() * 30); g.beginPath(); g.moveTo(x, y); g.lineTo(x + L * (r() > 0.5 ? 1 : 0), y + L * (r() > 0.5 ? 0 : 1)); g.stroke(); }
    // ROG eye watermark and diagonal hatch, lower left (b_08)
    g.strokeStyle = "rgba(170,174,180,.5)"; g.lineWidth = 3;
    for (let i = 0; i < 8; i++) { g.beginPath(); g.moveTo(P(60 + i * 6), P(200)); g.lineTo(P(90 + i * 6), P(214)); g.stroke(); }
    // SMD parts: tiny dark rectangles in clusters
    const cl = [[20, 160, 60, 60], [90, 188, 60, 25], [160, 255, 80, 20], [220, 110, 22, 60], [200, 160, 40, 12], [90, 135, 60, 12], [12, 280, 30, 14]];
    for (const [x0, y0, cw, chh] of cl) for (let y = y0; y < y0 + chh; y += 3.2) for (let x = x0; x < x0 + cw; x += 2.6) { if (r() < 0.45) continue;
      g.fillStyle = r() > 0.55 ? "#3b3d41" : "#a3a7ad"; const big = r() > 0.92; g.fillRect(P(x), P(y), P(big ? 3 : 1.1), P(big ? 2.4 : 0.6)); }
    g.fillStyle = "#7c8086"; g.font = MONO(700, 22);                  // silkscreen labels
    g.save(); g.translate(P(170), P(150)); g.rotate(-Math.PI / 2); g.fillText("STRIX B850-A GAMING WIFI", 0, 0); g.restore();
    g.font = MONO(500, 14); g.fillText("PCIEX16(G5)", P(48), P(193)); g.fillText("PCIEX16(G4)", P(48), P(278)); g.fillText("M.2_2(SOCKET3)", P(128), P(213));
    g.fillText("DDR5 A1  A2  B1  B2", P(180), P(160)); g.fillText("CPU_FAN", P(118), P(144)); g.fillText("AAFP", P(30), P(300));
    g.fillStyle = "#b8862e"; g.fillRect(P(5), P(176), P(1), P(70)); g.fillRect(P(5), P(246), P(25), P(1));      // the gold audio trace line
  });
}

export function buildBoard(M, A) {
  const G = new THREE.Group(); G.name = "board"; const r = (() => { let s = 31; return () => (s = (s * 16807) % 2147483647) / 2147483647; })();
  // PCB 244 x 305 x 1.6 mm
  const pcbMat = new THREE.MeshStandardMaterial({ map: boardPrint(r), roughness: 0.62, metalness: 0.05, envMapIntensity: 0.45 });
  const backMat = new THREE.MeshStandardMaterial({ color: 0x9a9da2, roughness: 0.6, metalness: 0.1 });     // the back is grey (b_01)
  add(G, new THREE.BoxGeometry(mm(244), mm(305), 0.0016), [backMat, backMat, backMat, backMat, pcbMat, backMat], mm(122), -mm(152.5), -0.0008);
  const black = M.black, wht = M.white, alu = M.alu;
  const shroudMat = M.white.clone(); shroudMat.color.set(0xe4e5e7);

  // ---- rear I/O shroud (tall white cover with the RGB ROG logo), slanted lower edge, overhangs the top/rear edges ----
  poly(G, [[-10, -15], [10, -15], [55, 26], [79, 26], [79, 126], [57, 152], [-10, 152]], 0.036, shroudMat, 0.002);
  poly(G, [[54, 26], [79, 26], [79, 126], [62, 140], [54, 140]], 0.012, M.alu, 0.036);       // grooved VRM fin strip on its front
  for (let i = 0; i < 9; i++) bxr(G, 55, 30 + i * 11.5, 78, 31.2 + i * 11.5, 0.0012, M.hole, 0.048);
  // diagonal slash inlays + prismatic RGB ROG logo panel (b_08) on the shroud face
  const face = canvas(450, 840, (g, w, h) => {
    g.clearRect(0, 0, w, h); const P = (v) => v * 5;
    g.strokeStyle = "#101113"; g.lineWidth = 9; [[2, 98, 48, 140], [8, 92, 56, 136], [30, 120, 50, 140]].forEach(([a, b, c, d]) => { g.beginPath(); g.moveTo(P(a + 10), P(b + 15)); g.lineTo(P(c + 10), P(d + 15)); g.stroke(); });
    g.fillStyle = "#5a5d63"; g.font = MONO(700, 46); g.save(); g.translate(P(23), P(91)); g.rotate(0.62); g.fillText("ROG", 0, 0); g.font = MONO(500, 26); g.fillText("25°07'29.3\"N 121°28'17.3\"E", 0, 34); g.restore();
    g.strokeStyle = "rgba(120,124,130,.6)"; g.lineWidth = 3; g.strokeRect(P(12), P(18), P(60), P(48));
  });
  plane(G, mm(89), mm(167), face, mm(34.5), -mm(68.5), 0.0385);
  const logo = canvas(512, 512, (g, w, h) => {
    const gr = g.createLinearGradient(0, 0, w, h); gr.addColorStop(0, "#2f7bff"); gr.addColorStop(0.45, "#29d2ff"); gr.addColorStop(0.75, "#3df2a0"); gr.addColorStop(1, "#b8ff6a");
    g.fillStyle = gr; g.beginPath();      // the ROG eye: two sweeping blades
    g.moveTo(60, 150); g.lineTo(250, 95); g.lineTo(150, 230); g.lineTo(420, 120); g.lineTo(330, 300); g.quadraticCurveTo(440, 300, 470, 360); g.lineTo(230, 420); g.lineTo(300, 300); g.lineTo(90, 390); g.closePath(); g.fill();
    g.fillStyle = "rgba(255,255,255,.35)"; for (let i = 0; i < 40; i++) g.fillRect((i * 53) % 470, (i * 97) % 470, 14, 6);
  });
  const logoPlane = plane(G, mm(44), mm(44), logo, mm(32), -mm(42), 0.0388, { emissive: 1.4, rough: 0.3 });
  logoPlane.material.userData.k = 1.4; A.rgb.push(logoPlane.material);

  // ---- top VRM heatsink (silver, chamfered end, grooves) ----
  poly(G, [[78, -8], [150, -8], [176, 16], [176, 30], [78, 30]], 0.03, M.alu, 0.002);
  for (let i = 0; i < 3; i++) poly(G, [[126 + i * 10, -6], [128 + i * 10, -6], [154 + i * 10, 20 - 0], [152 + i * 10, 20]].map(([x, y]) => [Math.min(x, 175), y]), 0.0012, M.hole, 0.032, 0.0002);
  // chokes column beside the socket + EPS 8-pin x2 on the top edge
  for (let i = 0; i < 12; i++) bxr(G, 84, 34 + i * 7.6, 92, 40.5 + i * 7.6, 0.007, M.blackMatte);
  for (const x0 of [41, 60]) { bxr(G, x0, -1, x0 + 17, 9, 0.012, black); for (let i = 0; i < 4; i++) for (let j = 0; j < 2; j++) bxr(G, x0 + 1.5 + i * 3.8, 0.5 + j * 4, x0 + 4.5 + i * 3.8, 3.5 + j * 4, 0.0008, M.hole, 0.012); }
  A.eps = new THREE.Vector3(mm(59), -mm(4), 0.012);

  // ---- AM5 socket: black cooler-retention arcs, silver load frame + load plate (hinged at the top), lever on the right ----
  for (const y of [36, 128]) { bxr(G, 97, y, 160, y + 12, 0.006, black, 0, { r: 0.002 }); for (const x of [101, 156]) add(G, new THREE.CylinderGeometry(mm(3.4), mm(3.4), 0.003, 24), M.silver, mm(x), -mm(y + 6), 0.0075, { rx: Math.PI / 2 }); }
  bxr(G, 103, 50, 155, 128, 0.0025, M.silver);                          // load frame base
  bxr(G, 111, 63, 147, 115, 0.0011, M.blackMatte, 0.0005);              // the socket's LGA field (pins)
  const lgaTex = canvas(256, 256, (g) => { g.fillStyle = "#2a2a2c"; g.fillRect(0, 0, 256, 256); g.fillStyle = "#9b9488"; for (let y = 6; y < 256; y += 6) for (let x = (y / 6) % 2 ? 3 : 6; x < 256; x += 6) g.fillRect(x, y, 2, 2); });
  plane(G, mm(36), mm(36), lgaTex, mm(129), -mm(89), 0.0018, { metal: 0.6, rough: 0.4 });
  // load plate: hinged on the top edge (rotate about x at its pivot to open)
  const lp = new THREE.Group(); lp.position.set(mm(129), -mm(56), 0.0035); G.add(lp); A.loadPlate = lp;
  { const s = new THREE.Shape([[-0.023, 0], [0.023, 0], [0.023, -0.07], [-0.023, -0.07]].map(([x, y]) => new THREE.Vector2(x, y)));
    s.holes.push(new THREE.Path([[-0.0195, -0.009], [-0.0195, -0.062], [0.0195, -0.062], [0.0195, -0.009]].map(([x, y]) => new THREE.Vector2(x, y))));
    const g = new THREE.ExtrudeGeometry(s, { depth: 0.0008, bevelEnabled: true, bevelThickness: 0.0002, bevelSize: 0.0002, bevelSegments: 1 }); add(lp, g, M.silver, 0, 0, 0.0002); }
  // the plate's curved tongue at the bottom (lever hooks over it)
  box(lp, 0.012, 0.004, 0.0012, M.silver, 0, -0.072, 0.0008, { r: 0.0005 });
  for (const s of [-1, 1]) box(lp, 0.003, 0.068, 0.002, M.silver, s * 0.0215, -0.035, 0.0016);
  // lever: pivots at its bottom hinge on the right side (rotate about y to swing out)
  const lev = new THREE.Group(); lev.position.set(mm(163), -mm(122), 0.0035); G.add(lev); A.lever = lev;
  add(lev, new THREE.CylinderGeometry(0.0009, 0.0009, 0.062, 10), M.silver, 0, 0.031, 0.0009);
  add(lev, new THREE.CylinderGeometry(0.0009, 0.0009, 0.009, 10), M.silver, -0.0045, 0.062, 0.0009, { rz: Math.PI / 2 });
  box(lev, 0.006, 0.004, 0.003, M.whiteMatte, -0.0085, 0.062, 0.0012, { r: 0.0012 });        // white lever tip (b_08)
  A.socket = new THREE.Vector3(mm(129), -mm(89), 0.0035);

  // ---- DIMM slots x4 (black, white latches), RAM goes in A2/B2 (2nd and 4th from the CPU) ----
  A.dimmX = [184, 193, 202, 211].map(mm);
  for (const x of [184, 193, 202, 211]) { bxr(G, x - 2.8, 2, x + 2.8, 153, 0.0075, black, 0, { r: 0.0008 }); bxr(G, x - 0.7, 3, x + 0.7, 152, 0.0008, M.hole, 0.0072);
    for (const y of [0, 151]) bxr(G, x - 3, y, x + 3, y + 5, 0.011, M.whiteMatte, 0, { r: 0.0008 }); }
  A.dimmY = -mm(77.5); A.dimmTop = 0.0075;
  // ---- 24-pin ATX (vertical), front USB-C header, small headers ----
  bxr(G, 231, 54, 242, 106, 0.013, black); for (let i = 0; i < 12; i++) for (let j = 0; j < 2; j++) bxr(G, 232.5 + j * 4.5, 55.5 + i * 4.2, 235.5 + j * 4.5, 58.5 + i * 4.2, 0.0008, M.hole, 0.013);
  A.atx = new THREE.Vector3(mm(236.5), -mm(80), 0.013);
  bxr(G, 233, 128, 242, 150, 0.009, black); bxr(G, 233, 115, 241, 124, 0.006, M.whiteMatte);
  for (const [x, y] of [[10, 296], [32, 296], [52, 296], [100, 296], [124, 296], [160, 296], [182, 296], [222, 296]]) bxr(G, x, y - 4, x + 14, y + 4, 0.008, x % 3 ? black : M.whiteMatte);

  // ---- M.2 heatsink (ROG STRIX), PCIe slots, lower armour, STRIX chipset slab ----
  poly(G, [[43, 148], [155, 148], [155, 168], [43, 168]], 0.011, M.white, 0.001);
  const m2t = canvas(560, 100, (g, w, h) => { g.fillStyle = "#6b6e73"; g.font = MONO(700, 34); g.fillText("ROG STRIX", 150, 52); g.font = MONO(500, 18); g.fillText("M.2", 160, 80);
    g.strokeStyle = "#6b6e73"; g.lineWidth = 3; g.beginPath(); g.moveTo(60, 30); g.lineTo(60, 70); g.moveTo(40, 50); g.lineTo(80, 50); g.stroke(); g.fillText("▶▶▶", 470, 85); });
  plane(G, mm(112), mm(20), m2t, mm(99), -mm(158), 0.0122);
  poly(G, [[118, 150], [140, 146], [150, 162], [128, 167]], 0.004, M.whiteMatte, 0.012);           // the angled latch piece
  for (const [x0, x1, y0, y1] of [[42, 152, 175, 184], [42, 147, 280, 287]]) {
    bxr(G, x0, y0, x1, y1, 0.011, M.whiteMatte, 0, { r: 0.0008 }); bxr(G, x0 + 2, y0 + 3.6, x1 - 2, y1 - 3.6, 0.0008, M.hole, 0.0105);
    bxr(G, x0 - 0.6, y0 - 0.6, x1 + 0.6, y0 + 0.6, 0.011, M.silver);  bxr(G, x1, y0 - 1, x1 + 6, y1 + 1, 0.013, M.whiteMatte); }
  A.slot1 = new THREE.Vector3(mm(97), -mm(179.5), 0.011);
  // lower right armour "FOR THOSE WHO DARE" with the pink/cyan stripes (b_08)
  poly(G, [[150, 173], [245, 173], [245, 247], [190, 247], [141, 186], [150, 186]], 0.009, M.white, 0.006);
  const arm = canvas(480, 380, (g, w, h) => { const P = (v) => v * 5, ox = 141, oy = 173;
    g.lineWidth = 7; g.strokeStyle = "#e0447a"; g.beginPath(); g.moveTo(P(141 - ox), P(188 - oy)); g.lineTo(P(191 - ox), P(247 - oy)); g.stroke();
    g.strokeStyle = "#2ab3d4"; g.beginPath(); g.moveTo(P(173 - ox), P(185 - oy)); g.lineTo(P(220 - ox), P(247 - oy)); g.stroke();
    g.fillStyle = "#8d9096"; g.font = MONO(700, 46); g.fillText("R", P(150 - ox), P(186 - oy)); g.fillText("O", P(196 - ox), P(199 - oy)); g.fillText("G", P(231 - ox), P(240 - oy));
    g.fillStyle = "rgba(150,154,160,.5)"; g.font = MONO(700, 40); ["FOR", "THOSE", "WHO", "DARE"].forEach((t, i) => g.fillText(t, P(178 - ox + i * 4), P(197 - oy + i * 11)));
    g.strokeStyle = "#7d8187"; g.lineWidth = 2; g.beginPath(); g.moveTo(P(175 - ox), P(176 - oy)); g.lineTo(P(240 - ox), P(176 - oy)); g.lineTo(P(240 - ox), P(240 - oy)); g.stroke(); });
  plane(G, mm(104), mm(74), arm, mm(193), -mm(210), 0.0152);
  poly(G, [[12, 216], [245, 216], [245, 248], [12, 248]], 0.012, M.white, 0.001);
  poly(G, [[12, 248], [245, 248], [245, 274], [12, 274]], 0.01, M.white, 0.001);
  const strix = canvas(1170, 300, (g, w, h) => { g.save(); g.transform(1, 0, -0.32, 1, 0, 0);
    g.font = "italic 800 120px Manrope, sans-serif"; g.fillStyle = "#f4f4f5"; g.strokeStyle = "#5c5f65"; g.lineWidth = 7; g.strokeText("STRIX", 190, 125); g.fillText("STRIX", 190, 125);
    g.fillStyle = "#6f7278"; g.fillRect(150, 140, 280, 10); g.restore();
    g.fillStyle = "#6c6f75"; g.font = MONO(700, 30); g.fillText("GAME ON ▶▶▶", 105, 262); g.font = MONO(500, 22); g.fillText("✦ GAME FIRST / WORK SECOND ✦", 700, 228);
    g.fillText("·-· --- -·-· / ·- ··· -- ·· -·-· ·-· --- -- -··· ·-·· · / -·-· ·-·· ·- ··", 560, 262);
    g.strokeStyle = "#e0447a"; g.lineWidth = 6; g.beginPath(); g.moveTo(870, 0); g.lineTo(980, 150); g.stroke(); g.strokeStyle = "#2ab3d4"; g.beginPath(); g.moveTo(1020, 0); g.lineTo(1120, 150); g.stroke(); });
  plane(G, mm(233), mm(58), strix, mm(128.5), -mm(245), 0.0122);
  for (const [x, y] of [[24, 226], [150, 226], [24, 262], [240, 262]]) add(G, new THREE.CylinderGeometry(mm(2.6), mm(2.6), 0.0012, 20), M.silver, mm(x), -mm(y), 0.0126, { rx: Math.PI / 2 });
  // chips, CMOS battery, gold audio caps, mounting holes
  bxr(G, 101, 197, 115, 212, 0.0016, M.blackMatte); bxr(G, 20, 150, 32, 162, 0.0016, M.blackMatte);
  add(G, new THREE.CylinderGeometry(mm(11), mm(11), 0.0032, 40), M.silver, mm(200), -mm(290), 0.0016, { rx: Math.PI / 2 });
  for (const [x, y] of [[21, 284], [28, 284], [21, 291], [28, 291]]) add(G, new THREE.CylinderGeometry(mm(2.8), mm(2.8), 0.009, 18), M.gold, mm(x), -mm(y), 0.0045, { rx: Math.PI / 2 });
  for (const [x, y] of [[12, 159], [165, 160], [236, 161], [10, 284], [166, 285], [236, 284], [236, 8], [165, 8]]) add(G, ring(mm(3.6), mm(1.8), 0.0004, 24), M.silver, mm(x), -mm(y), 0.0003);

  // ---- rear I/O ports (face -x, on the board's rear edge inside the shroud) ----
  const io = canvas(400, 800, (g, w, h) => { g.fillStyle = "#e9eaec"; g.fillRect(0, 0, w, h);
    const port = (x, y, pw, ph, c) => { g.fillStyle = c; g.fillRect(x, y, pw, ph); g.strokeStyle = "#9b9ea4"; g.lineWidth = 3; g.strokeRect(x - 2, y - 2, pw + 4, ph + 4); };
    port(40, 40, 120, 50, "#1c1d20"); port(40, 120, 120, 50, "#1c1d20");          // DP, HDMI
    for (let i = 0; i < 4; i++) port(200, 40 + i * 60, 70, 30, "#2b6fd6");          // USB 10G blue
    port(40, 220, 70, 30, "#c8323c"); port(40, 280, 70, 30, "#c8323c");          // red 20G
    for (let i = 0; i < 2; i++) port(200, 300 + i * 60, 70, 30, "#1c1d20");
    port(40, 360, 60, 28, "#1c1d20"); port(40, 420, 60, 28, "#1c1d20");          // USB-C
    port(200, 440, 90, 80, "#1c1d20");                                            // 2.5G LAN
    g.fillStyle = "#b4915a"; for (const y of [560, 650]) { g.beginPath(); g.arc(80, y, 26, 0, 7); g.fill(); }
    g.fillStyle = "#1c1d20"; for (const y of [560, 640, 720]) { g.beginPath(); g.arc(250, y, 24, 0, 7); g.fill(); }
    g.fillStyle = "#7a7d83"; g.font = MONO(700, 22); g.fillText("ROG", 300, 760); });
  const ioPlate = plane(G, 0.033, 0.16, io, -mm(10.4), -mm(70), 0.019, { ry: -Math.PI / 2, rz: 0 });
  ioPlate.rotation.set(0, -Math.PI / 2, 0);
  A.boardLabel = new THREE.Vector3(mm(195), -mm(205), 0.012);
  return G;
}

// ---------------- AMD Ryzen 7 9800X3D (exact lid photos: refs/cpu/c386_*) ----------------
export function buildCPU(M) {
  const G = new THREE.Group(); G.name = "cpu";
  const pads = canvas(256, 256, (g) => { g.fillStyle = "#1f5d6e"; g.fillRect(0, 0, 256, 256); g.fillStyle = "#c9a55e"; for (let y = 8; y < 250; y += 5) for (let x = 8; x < 250; x += 5) if (Math.abs(x - 128) > 30 || Math.abs(y - 128) > 30) g.fillRect(x, y, 3, 3); });
  const back = new THREE.MeshStandardMaterial({ map: pads, roughness: 0.4, metalness: 0.5 });
  add(G, new THREE.BoxGeometry(0.04, 0.04, 0.0012), [M.substrate, M.substrate, M.substrate, M.substrate, M.substrate, back], 0, 0, 0.0006);
  // gold contact field shows only at the edges; SMD caps in the lid's notches
  const caps = []; for (const [cx, cy, rot] of [[-0.0115, 0.0185, 0], [0.0115, 0.0185, 0], [-0.0115, -0.0185, 0], [0.0115, -0.0185, 0], [0.0185, 0.0115, 1], [0.0185, -0.0115, 1], [-0.0185, 0.0115, 1], [-0.0185, -0.0115, 1]])
    for (let i = 0; i < 4; i++) caps.push([cx + (rot ? 0 : (i - 1.5) * 0.0013), cy + (rot ? (i - 1.5) * 0.0013 : 0), 0.0015]);
  inst(G, new THREE.BoxGeometry(0.0008, 0.0005, 0.0005).rotateZ(0), M.gold, caps);
  // the "octopus" lid: 37 mm square with two notches per side
  const n = 0.0185, a = 0.006, b = 0.0145, dpt = 0.0034, c = 0.0022;
  const pts = [[-n + c, -n], [-b, -n], [-b, -n + dpt], [-a, -n + dpt], [-a, -n], [a, -n], [a, -n + dpt], [b, -n + dpt], [b, -n], [n - c, -n]];
  const full = []; for (let k = 0; k < 4; k++) { const c = Math.cos(k * Math.PI / 2), s = Math.sin(k * Math.PI / 2); for (const [x, y] of pts) full.push([x * c - y * s, x * s + y * c]); }
  add(G, slab(full, 0.0032, 0.0005), M.lid, 0, 0, 0.0012 + 0.0016);
  const print = canvas(512, 512, (g, w, h) => { g.fillStyle = "#3a3936";
    g.font = "800 66px Manrope, sans-serif"; g.fillText("AMD", 70, 150); g.fillText("RYZEN", 70, 222);
    g.beginPath(); g.moveTo(222, 98); g.lineTo(268, 98); g.lineTo(268, 144); g.lineTo(254, 130); g.lineTo(254, 112); g.lineTo(236, 112); g.closePath(); g.fill();   // AMD arrow
    g.beginPath(); g.moveTo(236, 116); g.lineTo(250, 116); g.lineTo(250, 130); g.lineTo(236, 130); g.closePath(); g.fill();
    g.font = "italic 700 34px Manrope, sans-serif"; g.fillText("AMD Ryzen 7 9800X3D", 70, 282);
    g.font = MONO(500, 22); ["100-000001084", "CF 2428PGY", "F411259U40007", "MADE IN MALAYSIA", "© 2024 AMD"].forEach((t, i) => g.fillText(t, 190, 330 + i * 28));
    for (let i = 0; i < 21; i++) for (let j = 0; j < 21; j++) { const fin = (i < 7 && j < 7) || (i > 13 && j < 7) || (i < 7 && j > 13); const on = fin ? (i % 6 === 0 || j % 6 === 0 || i % 20 === 0 || j % 20 === 0 || ((i % 14) > 1 && (i % 14) < 5 && (j % 14) > 1 && (j % 14) < 5)) : ((i * 31 + j * 17 + i * j * 7) % 5 < 2); if (on) g.fillRect(70 + i * 5, 322 + j * 5, 5, 5); } });
  plane(G, 0.034, 0.034, print, 0, 0, 0.00445, { metal: 0.5, rough: 0.4 });
  return G;
}

// ---------------- Corsair Dominator Titanium RGB White (refs/ram) ----------------
// local: x along the module (133 mm), y up (contacts at y = 0), z = thickness; front face +z
export function buildRAM(M, A) {
  const G = new THREE.Group(); G.name = "ram";
  const L = 0.1334, Hs = 0.0505;
  box(G, L, 0.008, 0.0012, M.blackMatte, 0, 0.004, 0);                                   // PCB edge below the spreader
  const gold = []; for (let i = 0; i < 70; i++) { const x = -L / 2 + 0.004 + i * 0.00182; if (Math.abs(x + 0.004) > 0.002) gold.push([x, 0.0025, 0]); }
  inst(G, new THREE.BoxGeometry(0.0012, 0.0035, 0.0014), M.gold, gold);
  // white aluminium spreader with chamfered top corners and the end notches
  const pts = [[-L / 2, 0.009], [-L / 2 + 0.003, 0.0075], [L / 2 - 0.003, 0.0075], [L / 2, 0.009], [L / 2, Hs - 0.003], [L / 2 - 0.003, Hs], [-L / 2 + 0.003, Hs], [-L / 2, Hs - 0.003]];
  const sp = M.white.clone(); sp.color.set(0xe7e8ea); sp.clearcoat = 0.35;
  add(G, slab(pts, 0.0072, 0.0007), sp, 0, 0, 0);
  // light bar on top: frosted diffuser + inner bar
  box(G, L - 0.006, 0.0042, 0.0058, M.whiteMatte, 0, Hs + 0.0021, 0, { r: 0.0012 });
  const bars = [];
  for (const [y, z] of [[Hs - 0.0045, 0.0037], [Hs - 0.0085, 0.0037], [Hs - 0.0045, -0.0037], [Hs - 0.0085, -0.0037]]) {
    const t = canvas(512, 8, (g, w) => { const gr = g.createLinearGradient(0, 0, w, 0); gr.addColorStop(0, "#ff5fc8"); gr.addColorStop(0.45, "#ffe46a"); gr.addColorStop(1, "#5fd8ff"); g.fillStyle = gr; g.fillRect(0, 0, w, 8); });
    const m = plane(G, L - 0.012, 0.0011, t, 0, y, z, { emissive: 1.6, ry: z < 0 ? Math.PI : 0 }); m.material.userData.k = 1.6; A.rgb.push(m.material); bars.push(m);
  }
  // front print: sail, DOMINATOR / TITANIUM, DDR5, side code; two silver screws
  const front = canvas(1024, 360, (g, w, h) => {
    g.fillStyle = "#2a2b2e"; g.beginPath(); g.moveTo(492, 118); g.lineTo(512, 74); g.lineTo(520, 118); g.closePath(); g.fill(); g.beginPath(); g.moveTo(522, 118); g.lineTo(538, 84); g.lineTo(546, 118); g.closePath(); g.fill(); g.fillRect(486, 120, 66, 6);
    g.font = "700 40px Manrope, sans-serif"; g.textAlign = "center"; g.letterSpacing = "14px"; g.fillText("DOMINATOR", 520, 180);
    g.font = "600 20px Manrope, sans-serif"; g.fillStyle = "#77797e"; g.letterSpacing = "10px"; g.fillText("TITANIUM", 520, 214);
    g.font = "700 34px Manrope, sans-serif"; g.fillStyle = "#9a9ca1"; g.letterSpacing = "0px"; g.fillText("DDR5", 512, 300);
    g.save(); g.translate(950, 120); g.rotate(Math.PI / 2); g.font = MONO(500, 18); g.fillStyle = "#8b8d92"; g.fillText("//DDR5", 0, 0); g.restore(); });
  for (const s of [1, -1]) { plane(G, L - 0.004, 0.034, front, 0, 0.026, s * 0.00365, { ry: s < 0 ? Math.PI : 0 });
    for (const x of [-0.06, 0.057]) add(G, ring(0.0022, 0.0009, 0.0006, 24), M.silver, x, Hs - 0.016, s * 0.0037); }
  return G;
}
