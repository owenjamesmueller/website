// HYTE Y70 Snow White (refs/case/11-737-014_*, exact). 470 D x 470 H x 320 W mm, dual chamber, 3-piece panoramic glass.
// World frame (the case is placed at the origin): x = depth (rear -x, front +x), y up, z = width (glass side +z, rear chamber -z).
import * as THREE from "three";
import { add, box, plane, canvas, slab, ring, inst, perfMat, rbox } from "./lib.js";

export const CASE = { X0: -0.235, X1: 0.235, Z0: -0.16, Z1: 0.16, Y0: 0, Y1: 0.47, CH: 0.06, tray: -0.006, floor: 0.045, top: 0.445 };
const C = CASE;
// top-view outline with the chamfered glass corner (front/glass side)
const OUT = [[C.X0, C.Z0], [C.X1, C.Z0], [C.X1, C.Z1 - C.CH], [C.X1 - C.CH, C.Z1], [C.X0, C.Z1]];

// Y70 perforation: rows of rectangular slots in nested L chevrons (11-737-014_05/06). Returns an alpha canvas (white = metal, black = hole).
// holes: list of [u0,v0,u1,v1] (0..1) cut fully open; solid: list kept solid.
function chevronAlpha(wm, hm, opt = {}) {
  const S = 4, w = Math.round(wm * 1000 * S), h = Math.round(hm * 1000 * S);
  return canvas(w, h, (g) => {
    g.fillStyle = "#fff"; g.fillRect(0, 0, w, h); g.fillStyle = "#000";
    const m = (opt.margin ?? 14) * S, N = opt.bands ?? 7, cx = opt.corner?.[0] ?? 1, cy = opt.corner?.[1] ?? 1;
    const step = 4.6 * S, sl = 1.9 * S, len = 3.6 * S;
    for (let y = m; y < h - m; y += step) for (let x = m; x < w - m; x += step) {
      const u = Math.abs(x / w - cx), v = Math.abs(y / h - cy), q = Math.max(u * 1.15, v) * N, bf = q % 1;
      if (bf < 0.16) continue;                                                       // thin solid lines between the nested L chevrons
      const horiz = u * 1.15 > v;
      if (horiz) g.fillRect(x, y, sl, len); else g.fillRect(x, y, len, sl);
    }
    for (const [u0, v0, u1, v1] of opt.holes || []) g.fillRect(u0 * w, v0 * h, (u1 - u0) * w, (v1 - v0) * h);
    for (const [u0, v0, u1, v1] of opt.solid || []) { g.fillStyle = "#fff"; g.fillRect(u0 * w, v0 * h, (u1 - u0) * w, (v1 - v0) * h); g.fillStyle = "#000"; }
  }, { linear: true });
}
// a perforated panel of thickness ~1.5 mm (two alpha planes) with an optional dark backer to make holes read
function perfPanel(p, M, wm, hm, alpha, pos, rot, mat = M.white) {
  const grp = new THREE.Group(); grp.position.set(...pos); grp.rotation.set(...rot); p.add(grp);
  const m = perfMat(M, alpha, mat);
  for (const dz of [0, -0.0015]) { const me = add(grp, new THREE.PlaneGeometry(wm, hm), m, 0, 0, dz); me.castShadow = false; }
  return grp;
}

export function buildCase(M, A) {
  const G = new THREE.Group(); G.name = "case";
  const W = M.white, flat = M.whiteFlat;
  // ---- base chin (y 12..45 mm) with chamfered corner; front I/O on the chamfer face; feet ----
  { const s = new THREE.Shape(OUT.map(([x, z]) => new THREE.Vector2(x, -z)));
    const g = new THREE.ExtrudeGeometry(s, { depth: 0.031, bevelEnabled: true, bevelThickness: 0.001, bevelSize: 0.001, bevelSegments: 2 });
    const base = add(G, g, W, 0, 0.0135, 0, { rx: -Math.PI / 2 }); }
  for (const [x, z] of [[-0.205, -0.13], [0.205, -0.13], [-0.205, 0.13], [0.18, 0.11]]) add(G, new THREE.CylinderGeometry(0.018, 0.02, 0.012, 32), M.whiteMatte, x, 0.006, z);
  { // front I/O on the base chamfer face (11-737-014_01: two USB-A, USB-C, audio, power)
    const io = canvas(340, 120, (g) => { g.fillStyle = "#1c1d20"; g.fillRect(20, 44, 26, 40); g.fillRect(60, 44, 26, 40); g.fillRect(104, 52, 30, 20);
      g.beginPath(); g.arc(160, 62, 12, 0, 7); g.fill(); g.strokeStyle = "#1c1d20"; g.lineWidth = 6; g.beginPath(); g.arc(270, 62, 22, 0, 7); g.stroke(); g.fillRect(266, 36, 8, 18); });
    const a = Math.atan2(-(C.CH), C.CH), cxm = C.X1 - C.CH / 2, czm = C.Z1 - C.CH / 2;
    const pl = plane(G, 0.075, 0.026, io, cxm + 0.0007, 0.029, czm + 0.0007, {}); pl.rotation.y = Math.PI / 4; }
  // ---- floor of the main chamber: perforated, dark backer underneath ----
  box(G, C.X1 - C.X0 - 0.01, 0.002, C.Z1 - C.tray - 0.006, M.hole, 0, C.floor - 0.004, (C.Z1 + C.tray) / 2, { cast: false });
  perfPanel(G, M, C.X1 - C.X0 - 0.014, C.Z1 - C.tray - 0.012, chevronAlpha(0.456, 0.154, { bands: 5, corner: [1, 0] }), [0, C.floor, (C.Z1 + C.tray) / 2 - 0.002], [-Math.PI / 2, 0, 0], flat);
  // ---- top cap: band ring + perforated top panel ----
  { const s = new THREE.Shape(OUT.map(([x, z]) => new THREE.Vector2(x, -z)));
    const inner = [[C.X0 + 0.012, C.Z0 + 0.012], [C.X1 - 0.012, C.Z0 + 0.012], [C.X1 - 0.012, C.Z1 - C.CH - 0.005], [C.X1 - C.CH - 0.005, C.Z1 - 0.012], [C.X0 + 0.012, C.Z1 - 0.012]];
    s.holes.push(new THREE.Path(inner.reverse().map(([x, z]) => new THREE.Vector2(x, -z))));
    const g = new THREE.ExtrudeGeometry(s, { depth: 0.022, bevelEnabled: true, bevelThickness: 0.0012, bevelSize: 0.0012, bevelSegments: 2 });
    add(G, g, W, 0, C.top + 0.0012, 0, { rx: -Math.PI / 2 }); }
  perfPanel(G, M, 0.446, 0.296, chevronAlpha(0.446, 0.296, { bands: 6, corner: [1, 1], margin: 8 }), [0, C.Y1 - 0.004, 0], [-Math.PI / 2, 0, 0], flat);
  // ---- rear wall (x = X0): PSU opening (rear chamber), I/O cut-out, 4 vertical slots, perforation ----
  { const wz = C.Z1 - C.Z0, wy = C.top - C.floor + 0.002, u = (z) => (C.Z1 - z) / wz, v = (y) => (C.top - y) / wy;   // u along -z as seen from behind
    const holes = [[u(-0.057), v(0.2), u(-0.147), v(0.045)],
      [u(0.04), v(0.39), u(0.0), v(0.218)], [u(0.155), v(0.205), u(0.07), v(0.05)]];
    const al = chevronAlpha(wz, wy, { bands: 5, corner: [0, 0], margin: 8, holes, solid: [[u(0.07) - 0.005, 0, u(0.04) + 0.005, 1], [u(-0.004), 0, u(-0.008), 1]] });
    perfPanel(G, M, wz, wy, al, [C.X0 + 0.001, (C.top + C.floor) / 2, 0], [0, -Math.PI / 2, 0]);
    // slot frame bars between the 4 vertical GPU slots
    for (const z of [0.07, 0.0875, 0.105, 0.1225, 0.14, 0.155]) box(G, 0.004, 0.155, 0.0025, W, C.X0 + 0.002, 0.1275, z);
    box(G, 0.004, 0.004, 0.09, W, C.X0 + 0.002, 0.206, 0.112); box(G, 0.004, 0.004, 0.09, W, C.X0 + 0.002, 0.049, 0.112); }
  // ---- side panel of the rear chamber (z = Z0) and the front of the rear chamber (x = X1), both perforated ----
  perfPanel(G, M, C.X1 - C.X0, C.top - C.floor, chevronAlpha(0.47, 0.4, { bands: 7, corner: [0, 1] }), [0, (C.top + C.floor) / 2, C.Z0 + 0.0008], [0, Math.PI, 0]);
  perfPanel(G, M, C.tray - C.Z0, C.top - C.floor, chevronAlpha(0.154, 0.4, { bands: 4, corner: [1, 1], margin: 6 }), [C.X1 - 0.0008, (C.top + C.floor) / 2, (C.tray + C.Z0) / 2], [0, Math.PI / 2, 0]);
  // corner posts where solid panels meet
  for (const [x, z] of [[C.X0, C.Z0], [C.X1, C.Z0], [C.X0, C.Z1]]) box(G, 0.012, C.top - C.floor, 0.012, W, x + Math.sign(-x) * 0.006, (C.top + C.floor) / 2, z + Math.sign(-z) * 0.006, { r: 0.003 });
  box(G, 0.006, C.top - C.floor, 0.012, W, C.X1 - 0.003, (C.top + C.floor) / 2, C.tray - 0.002, { r: 0.002 });
  // ---- motherboard tray (z = tray): white steel with CPU cut-out, grommet slots, HYTE badge; cable-cover column; front fan bracket ----
  { const tw = C.X1 - C.X0 - 0.012, th = C.top - C.floor;
    const tex = canvas(940, 800, (g, w, h) => { g.fillStyle = "#fff"; g.fillRect(0, 0, w, h); g.fillStyle = "#000";
      const X = (x) => (x - (C.X0 + 0.006)) / tw * w, Y = (y) => (C.top - y) / th * h;
      g.fillRect(X(-0.12), Y(0.33), X(-0.03) - X(-0.12), Y(0.235) - Y(0.33));                 // CPU back-plate window
      for (const [x0, y0, x1, y1] of [[-0.2, 0.392, -0.1, 0.378], [0.048, 0.33, 0.062, 0.25], [0.048, 0.17, 0.062, 0.12], [-0.03, 0.392, 0.03, 0.378]]) { g.beginPath(); g.roundRect(X(x0), Y(y0), X(x1) - X(x0), Y(y1) - Y(y0), 8); g.fill(); }
      for (let i = 0; i < 9; i++) { g.beginPath(); g.arc(X(-0.2 + i * 0.03), Y(0.06), 4, 0, 7); g.fill(); } }, { linear: true });
    const m = perfMat(M, tex, M.whiteFlat); add(G, new THREE.PlaneGeometry(tw, th), m, 0, (C.top + C.floor) / 2, C.tray, { cast: false });
    box(G, tw, th, 0.001, M.hole, 0, (C.top + C.floor) / 2, C.tray - 0.004, { cast: false }); }
  box(G, 0.03, 0.33, 0.01, W, 0.074, 0.25, C.tray + 0.005, { r: 0.002 });             // cable-cover column right of the board
  const hy = canvas(256, 64, (g) => { g.fillStyle = "#9a9da2"; g.font = "800 40px Manrope, sans-serif"; g.letterSpacing = "6px"; g.fillText("HYTE", 60, 46); });
  plane(G, 0.022, 0.0055, hy, 0.074, 0.39, C.tray + 0.0102);
  perfPanel(G, M, 0.13, 0.33, chevronAlpha(0.13, 0.33, { bands: 4, corner: [0, 1], margin: 8 }), [0.205, 0.215, 0.058], [0, -Math.PI / 2, 0]);
  box(G, 0.004, 0.33, 0.004, W, 0.205, 0.215, 0.123); box(G, 0.004, 0.33, 0.004, W, 0.205, 0.215, -0.006);
  // ---- riser: floor connector under the GPU's fingers (the ribbon is drawn on in main.js) ----
  const RZ = new THREE.Group(); G.add(RZ); A.riser = RZ;
  box(RZ, 0.098, 0.016, 0.012, M.black, -0.1355, 0.056, 0.094, { r: 0.0015 }); box(RZ, 0.086, 0.002, 0.003, M.hole, -0.1355, 0.0645, 0.094);
  box(RZ, 0.11, 0.004, 0.03, W, -0.1355, 0.047, 0.094, { r: 0.001 });
  A.riserSock = new THREE.Vector3(-0.1355, 0.064, 0.094);
  return G;
}

// the 3-piece panoramic glass (side + chamfered corner + front), its own group so it can slide off
export function buildGlass(M) {
  const G = new THREE.Group(); G.name = "glass"; const y0 = C.floor - 0.008, y1 = C.top + 0.001, hh = y1 - y0, yc = (y0 + y1) / 2;
  const L1 = (C.X1 - C.CH) - C.X0 - 0.004, Lc = Math.hypot(C.CH, C.CH) - 0.002, Lf = (C.Z1 - C.CH) - C.tray - 0.002;
  add(G, new THREE.BoxGeometry(L1, hh, 0.004), M.glass, (C.X0 + C.X1 - C.CH) / 2 + 0.002, yc, C.Z1 - 0.002, { cast: false });
  const corner = add(G, new THREE.BoxGeometry(Lc, hh, 0.004), M.glass, C.X1 - C.CH / 2 - 0.0014, yc, C.Z1 - C.CH / 2 - 0.0014, { cast: false }); corner.rotation.y = Math.PI / 4;
  add(G, new THREE.BoxGeometry(0.004, hh, Lf), M.glass, C.X1 - 0.002, yc, (C.Z1 - C.CH + C.tray) / 2, { cast: false });
  // faint green-grey glass edges where the panes meet (glass-to-glass, no pillar)
  for (const [x, z] of [[C.X1 - C.CH, C.Z1 - 0.002], [C.X1 - 0.002, C.Z1 - C.CH]]) box(G, 0.0016, hh, 0.0016, M.glassEdge, x, yc, z, { cast: false });
  return G;
}
