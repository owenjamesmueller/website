// Motorola Razr V3 (silver), modelled from refs/razr: cm_06 (open, straight on, 0.195 mm/px), cm_05 (closed front, 0.161 mm/px),
// cm_08 (back), cm_10/cm_11 (sides), cm_29 (keypad lit), cm_03 (keypad close-up).
// Units metres. Origin: bottom centre of the phone; the lower half's slab spans z -3.5..+3.5 mm, its inner (keypad) face is +z.
// The upper half hangs off a pivot on the hinge axis (y 91 mm, z +3.5 mm): rotation.x = OPEN (0.38) open ... PI closed.
import * as THREE from "three";

const mm = v => v / 1000;
function rrShape(w, h, rt, rb, y0 = 0) {        // rounded rect in xy, bottom at y0, separate top and bottom corner radii
  const s = new THREE.Shape(), x0 = -w / 2, x1 = w / 2, y1 = y0 + h;
  s.moveTo(x0 + rb, y0); s.lineTo(x1 - rb, y0); s.quadraticCurveTo(x1, y0, x1, y0 + rb); s.lineTo(x1, y1 - rt); s.quadraticCurveTo(x1, y1, x1 - rt, y1);
  s.lineTo(x0 + rt, y1); s.quadraticCurveTo(x0, y1, x0, y1 - rt); s.lineTo(x0, y0 + rb); s.quadraticCurveTo(x0, y0, x0 + rb, y0); return s; }
function slab(shape, depth, bevel, segs = 5) {   // extruded, bevelled, centred on z = 0
  const g = new THREE.ExtrudeGeometry(shape, { depth: Math.max(1e-5, depth - 2 * bevel), bevelEnabled: true, bevelThickness: bevel, bevelSize: bevel * 0.9, bevelSegments: segs, curveSegments: 18 });
  g.translate(0, 0, -depth / 2 + bevel); g.computeVertexNormals(); return g; }
function tex(w, h, draw, srgb = true) {
  const c = document.createElement("canvas"); c.width = w; c.height = h; draw(c.getContext("2d"), w, h);
  const t = new THREE.CanvasTexture(c); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 16; return t; }
function batwing(c, x, y, r, col, lw) {          // the Motorola "M" in a ring
  c.save(); c.strokeStyle = col; c.lineWidth = lw; c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.stroke();
  c.beginPath(); c.moveTo(x - r * 0.62, y + r * 0.45); c.lineTo(x - r * 0.3, y - r * 0.5); c.quadraticCurveTo(x - r * 0.12, y - r * 0.05, x, y + r * 0.42);
  c.quadraticCurveTo(x + r * 0.12, y - r * 0.05, x + r * 0.3, y - r * 0.5); c.lineTo(x + r * 0.62, y + r * 0.45); c.lineWidth = lw * 1.1; c.lineJoin = "round"; c.stroke(); c.restore(); }

// the etched keypad (cm_29 layout): returns [colour/metal map, emissive (EL backlight) map, bump]
function keypadTex() {
  const W = 1100, H = 1320;
  const path = (c) => {                          // the wavy key outlines, in plate fractions
    const P = (x, y) => [x * W, y * H], L = (pts) => { c.beginPath(); pts.forEach(([x, y], i) => { const [a, b] = P(x, y); i ? c.lineTo(a, b) : c.moveTo(a, b); }); c.stroke(); };
    const wave = (y, d) => { c.beginPath(); c.moveTo(...P(0.035, y)); c.lineTo(...P(0.27, y)); c.bezierCurveTo(...P(0.31, y), ...P(0.31, y + d), ...P(0.35, y + d));
      c.lineTo(...P(0.65, y + d)); c.bezierCurveTo(...P(0.69, y + d), ...P(0.69, y), ...P(0.73, y)); c.lineTo(...P(0.965, y)); c.stroke(); };
    // top soft-key row: dips round the menu key
    L([[0.035, 0.03], [0.035, 0.11]]); L([[0.965, 0.03], [0.965, 0.11]]);
    c.beginPath(); c.moveTo(...P(0.035, 0.115)); c.lineTo(...P(0.2, 0.115)); c.bezierCurveTo(...P(0.25, 0.115), ...P(0.25, 0.03), ...P(0.31, 0.03)); c.lineTo(...P(0.69, 0.03));
    c.bezierCurveTo(...P(0.75, 0.03), ...P(0.75, 0.115), ...P(0.8, 0.115)); c.lineTo(...P(0.965, 0.115)); c.stroke();
    // nav ring and OK
    c.beginPath(); c.arc(W * 0.5, H * 0.285, W * 0.205, 0, Math.PI * 2); c.stroke(); c.beginPath(); c.arc(W * 0.5, H * 0.285, W * 0.085, 0, Math.PI * 2); c.stroke();
    // side keys: browser / send (left), message / end (right)
    for (const x0 of [0.035, 0.735]) { c.beginPath(); c.roundRect(W * x0, H * 0.155, W * 0.23, H * 0.12, 26); c.stroke(); c.beginPath(); c.roundRect(W * x0, H * 0.29, W * 0.23, H * 0.12, 26); c.stroke(); }
    // number rows: wavy separators, the middle key sits lower (the V3's "smile")
    L([[0.035, 0.46], [0.035, 0.97]]); L([[0.965, 0.46], [0.965, 0.97]]);
    for (const y of [0.455, 0.585, 0.715, 0.845]) wave(y, 0.045);
    c.beginPath(); c.moveTo(...P(0.035, 0.975)); c.lineTo(...P(0.965, 0.975)); c.stroke(); };
  const glyphs = (c, col, sub) => {
    c.fillStyle = col; c.textAlign = "center"; c.textBaseline = "middle";
    const big = (s, x, y) => { c.font = '700 118px "Manrope", sans-serif'; c.fillText(s, W * x, H * y); },
      sm = (s, x, y) => { c.font = '700 44px "Manrope", sans-serif'; c.fillText(s, W * x, H * y); };
    const rows = [[["1", "-.@"], ["2", "ABC"], ["3", "DEF"]], [["4", "GHI"], ["5", "JKL"], ["6", "MNO"]], [["7", "PQRS"], ["8", "TUV"], ["9", "WXYZ"]], [["*", "⌴"], ["0", "+↑"], ["#", ""]]];
    rows.forEach((r, i) => r.forEach(([d, l], j) => { const y = 0.52 + i * 0.13 + (j === 1 ? 0.04 : 0), x = 0.15 + j * 0.35;
      if (j === 2) { big(d, x + 0.07, y); sm(l, x - 0.06, y - 0.03); } else { big(d, x - 0.02, y); sm(l, x + 0.09, y - 0.03); } }));
    // soft-key dots and menu dash, nav arrows and OK dot
    c.beginPath(); c.arc(W * 0.14, H * 0.065, 13, 0, 7); c.arc(W * 0.86, H * 0.065, 13, 0, 7); c.fill(); c.fillRect(W * 0.46, H * 0.06, W * 0.08, 12);
    for (const [dx, dy, a] of [[0, -0.14, 0], [0.14, 0, 1], [0, 0.14, 2], [-0.14, 0, 3]]) { c.save(); c.translate(W * (0.5 + dx * 1.05), H * 0.285 + W * dy * 1.05); c.rotate(a * Math.PI / 2);
      c.beginPath(); c.moveTo(0, -14); c.lineTo(12, 8); c.lineTo(-12, 8); c.closePath(); c.fill(); c.restore(); }
    c.beginPath(); c.arc(W * 0.5, H * 0.285, 22, 0, 7); c.fill();
    // globe, envelope (outlined), green send, red end
    c.strokeStyle = col; c.lineWidth = 9; c.beginPath(); c.arc(W * 0.15, H * 0.215, 40, 0, 7); c.stroke(); c.beginPath(); c.ellipse(W * 0.15, H * 0.215, 18, 40, 0, 0, 7); c.stroke();
    c.beginPath(); c.moveTo(W * 0.15 - 40, H * 0.215); c.lineTo(W * 0.15 + 40, H * 0.215); c.stroke();
    c.strokeRect(W * 0.85 - 40, H * 0.215 - 32, 80, 64); c.beginPath(); c.moveTo(W * 0.85 - 40, H * 0.215 - 32); c.lineTo(W * 0.85, H * 0.215 + 6); c.lineTo(W * 0.85 + 40, H * 0.215 - 32); c.stroke();
    if (sub) { c.strokeStyle = sub[0]; c.lineWidth = 13; c.beginPath(); c.arc(W * 0.15, H * 0.35, 36, 0.4, Math.PI * 2 - 0.4); c.stroke(); c.fillStyle = sub[0]; c.beginPath(); c.arc(W * 0.15, H * 0.35, 12, 0, 7); c.fill();
      c.strokeStyle = sub[1]; c.beginPath(); c.arc(W * 0.85, H * 0.35, 36, -Math.PI / 2 + 0.5, Math.PI * 1.5 - 0.5); c.stroke(); c.fillStyle = sub[1]; c.fillRect(W * 0.85 - 6, H * 0.35 - 40, 12, 40); } };
  const map = tex(W, H, (c) => {
    // nickel-plated plate: soft vertical brushing + a faint radial sheen
    const g = c.createLinearGradient(0, 0, W, H); g.addColorStop(0, "#c9ccd1"); g.addColorStop(0.5, "#dadce0"); g.addColorStop(1, "#c3c6cb"); c.fillStyle = g; c.fillRect(0, 0, W, H);
    for (let i = 0; i < 2600; i++) { const x = Math.random() * W, v = 190 + Math.random() * 50 | 0; c.fillStyle = `rgba(${v},${v + 2},${v + 5},0.10)`; c.fillRect(x, 0, 1, H); }
    c.strokeStyle = "#2c3036"; c.lineWidth = 15; c.lineCap = "round"; path(c);                        // etched (dark) grooves
    glyphs(c, "#30343a", ["#3f8a4a", "#a8493a"]); });
  const emi = tex(W, H, (c) => { c.fillStyle = "#000"; c.fillRect(0, 0, W, H); c.strokeStyle = "#35d8f2"; c.lineWidth = 11; c.lineCap = "round"; path(c);
    glyphs(c, "#5ee4f6", ["#36e06a", "#ff4a32"]); });
  const rough = tex(W, H, (c) => { c.fillStyle = "#3a3a3a"; c.fillRect(0, 0, W, H); c.strokeStyle = "#c8c8c8"; c.lineWidth = 17; c.lineCap = "round"; path(c); glyphs(c, "#b0b0b0"); }, false);
  return { map, emi, rough }; }

function mainScreen() {                         // 176 x 220 TFT, idle screen
  return tex(352, 440, (c, w, h) => {
    const g = c.createLinearGradient(0, 0, w * 0.3, h); g.addColorStop(0, "#0b2a6b"); g.addColorStop(0.55, "#1a5fb4"); g.addColorStop(1, "#061433"); c.fillStyle = g; c.fillRect(0, 0, w, h);
    for (let i = 0; i < 5; i++) { c.strokeStyle = `rgba(140,200,255,${0.10 + i * 0.03})`; c.lineWidth = 18 - i * 3; c.beginPath(); c.moveTo(-20, h * (0.62 + i * 0.05)); c.bezierCurveTo(w * 0.3, h * (0.45 + i * 0.04), w * 0.7, h * (0.8 - i * 0.03), w + 20, h * (0.5 + i * 0.05)); c.stroke(); }
    c.fillStyle = "rgba(0,0,0,0.35)"; c.fillRect(0, 0, w, 34);
    c.fillStyle = "#eef4ff"; for (let i = 0; i < 5; i++) c.fillRect(10 + i * 9, 26 - i * 4, 6, 4 + i * 4);                       // signal
    c.strokeStyle = "#eef4ff"; c.lineWidth = 2; c.strokeRect(w - 46, 10, 32, 16); c.fillRect(w - 14, 14, 4, 8); c.fillRect(w - 43, 13, 22, 10);   // battery
    c.font = '700 64px "Manrope", sans-serif'; c.textAlign = "center"; c.fillStyle = "#ffffff"; c.fillText("10:09", w / 2, h * 0.3);
    c.font = '600 24px "Manrope", sans-serif'; c.fillStyle = "rgba(230,240,255,0.85)"; c.fillText("Sat  Nov 20", w / 2, h * 0.3 + 34);
    batwing(c, w / 2, h * 0.58, 34, "rgba(235,245,255,0.75)", 5);
    c.fillStyle = "rgba(0,0,0,0.4)"; c.fillRect(0, h - 40, w, 40); c.fillStyle = "#eef4ff"; c.font = '600 22px "Manrope", sans-serif';
    c.textAlign = "left"; c.fillText("Contacts", 10, h - 13); c.textAlign = "right"; c.fillText("Messages", w - 10, h - 13);
    c.fillStyle = "#eef4ff"; c.fillRect(w / 2 - 9, h - 26, 18, 4); }); }
function outerScreen() {                        // 96 x 80 external display
  return tex(192, 160, (c, w, h) => { c.fillStyle = "#04070c"; c.fillRect(0, 0, w, h);
    c.fillStyle = "#cfe6ff"; for (let i = 0; i < 5; i++) c.fillRect(8 + i * 7, 22 - i * 3, 5, 3 + i * 3);
    c.strokeStyle = "#cfe6ff"; c.lineWidth = 2; c.strokeRect(w - 36, 8, 26, 13);
    c.font = '700 54px "Manrope", sans-serif'; c.textAlign = "center"; c.fillText("10:09", w / 2, h * 0.68); c.font = '600 18px "Manrope", sans-serif'; c.fillText("Sat Nov 20", w / 2, h * 0.9); }); }

export function buildRazr(screens, normal) {
  const g = new THREE.Group(), L = mm(91), T = mm(7), ZH = mm(3.5), W = mm(53);
  const alu = new THREE.MeshPhysicalMaterial({ color: 0xc3c6cb, metalness: 1, roughness: 0.34, envMapIntensity: 0.95, normalMap: normal, normalScale: new THREE.Vector2(0.06, 0.06), clearcoat: 0.15, clearcoatRoughness: 0.4 });
  const aluDark = new THREE.MeshPhysicalMaterial({ color: 0x7c8086, metalness: 1, roughness: 0.32, envMapIntensity: 0.9 });
  const chrome = new THREE.MeshStandardMaterial({ color: 0xd8dade, metalness: 1, roughness: 0.12, envMapIntensity: 1.1 });
  const glass = new THREE.MeshPhysicalMaterial({ color: 0x050607, roughness: 0.06, clearcoat: 1, clearcoatRoughness: 0.03, envMapIntensity: 1.2 });
  const holes = new THREE.MeshStandardMaterial({ color: 0x0a0a0b, roughness: 0.8 });
  const add = (parent, geo, mat, x = 0, y = 0, z = 0) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; parent.add(m); return m; };
  const slots = (parent, n, w, h, pitch, x, y, z, rotX = 0) => { for (let i = 0; i < n; i++) { const m = add(parent, slab(rrShape(w, h, w / 2, w / 2, -h / 2), mm(0.4), mm(0.1), 2), holes, x + (i - (n - 1) / 2) * pitch, y, z); m.rotation.x = rotX; } };
  // ry = PI: on the outer face. The upper half folds about x, so outer-face prints are turned about x (they read upright when closed)
  const decal = (parent, w, h, t, x, y, z, ry = 0, mat, outer = false) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat || new THREE.MeshStandardMaterial({ map: t, transparent: true, roughness: 0.4, metalness: 0.6, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }));
    m.position.set(x, y, z); if (outer) m.rotation.x = Math.PI; else m.rotation.y = ry; parent.add(m); return m; };

  // ---- lower half: slab from the chin to just under the hinge barrel ----
  const lower = new THREE.Group(); g.add(lower);
  add(lower, slab(rrShape(W, L - mm(6.5), mm(2), mm(6)), T, mm(1.4)), alu);
  // chin: rises to the closed phone's full thickness (fills the gap under the upper's free end), slanted inner face with the mic grille (cm_10, cm_06)
  { // simpler, robust chin: a bevelled block plus a wedge-cut top made from a rotated slab
    const chin = add(lower, slab(rrShape(W, mm(13), mm(1), mm(6)), mm(7.2), mm(1.6)), alu, 0, 0, mm(7.0));
    const slope = add(lower, slab(rrShape(W - mm(0.6), mm(5.2), mm(1), mm(1)), mm(3), mm(1.2)), alu, 0, mm(13.4), mm(5.4)); slope.rotation.x = -0.62;
    slots(lower, 9, mm(0.9), mm(4.2), mm(1.75), 0, mm(15.4), mm(7.55), -0.62); chin.name = "chin"; }
  // inner face: the etched keypad plate, set into a shallow recess with a thin dark gap round it
  { const K = keypadTex(), kw = mm(45), kh = mm(56), ky = mm(24.5);
    add(lower, slab(rrShape(kw + mm(1.2), kh + mm(1.2), mm(4), mm(4), ky - mm(0.6)), mm(0.3), mm(0.08), 2), holes, 0, 0, T / 2 + mm(0.1));
    const km = new THREE.MeshPhysicalMaterial({ color: 0xffffff, map: K.map, metalness: 0.92, roughness: 1, roughnessMap: K.rough, envMapIntensity: 1.0, emissive: 0xffffff, emissiveMap: K.emi, emissiveIntensity: 0,
      clearcoat: 0.6, clearcoatRoughness: 0.12 });
    km.userData.k = 0.9; screens.push({ key: "razr", mat: km, keypad: true });
    const plate = add(lower, slab(rrShape(kw, kh, mm(3.4), mm(3.4), ky), mm(0.6), mm(0.15), 3), km, 0, 0, T / 2 + mm(0.35));
    // UVs of the extrude caps are in metres: remap the front cap to 0..1 over the plate
    const uv = plate.geometry.attributes.uv, p = plate.geometry.attributes.position; for (let i = 0; i < uv.count; i++) uv.setXY(i, (p.getX(i) + kw / 2) / kw, (p.getY(i) - ky) / kh); uv.needsUpdate = true;
    // mic pinhole at the plate's lower right corner, and the small status LED hole above it (cm_06)
    add(lower, new THREE.CylinderGeometry(mm(0.45), mm(0.45), mm(0.4), 16), holes, mm(24.2), mm(23.6), T / 2 + mm(0.1)).rotation.x = Math.PI / 2; }
  // back: battery door seam (curved), logo, speaker grille, the round button (cm_08)
  { const lt = tex(256, 256, (c) => batwing(c, 128, 128, 100, "rgba(70,74,80,0.55)", 12));
    decal(lower, mm(10), mm(10), lt, 0, mm(62), -T / 2 - mm(0.05), Math.PI);
    const seam = new THREE.Mesh(new THREE.TorusGeometry(mm(120), mm(0.18), 6, 90, 0.46), holes); seam.position.set(0, mm(40) - mm(120) + mm(3.5), -T / 2 - mm(0.02)); seam.rotation.z = Math.PI / 2 - 0.23; lower.add(seam);
    slots(lower, 8, mm(0.95), mm(5), mm(1.9), mm(2), mm(9), -T / 2 - mm(0.05));
    add(lower, new THREE.CylinderGeometry(mm(2.1), mm(2.1), mm(0.5), 32), aluDark, mm(-16), mm(16), -T / 2 - mm(0.1)).rotation.x = Math.PI / 2;
    // side: volume rocker (left), smart key + camera key (right), mini-USB on the left of the chin (cm_10)
    add(lower, slab(rrShape(mm(1.2), mm(11), mm(0.6), mm(0.6), -mm(5.5)), mm(3), mm(0.4)), aluDark, -W / 2 - mm(0.3), mm(70), 0);
    add(lower, slab(rrShape(mm(1.2), mm(6), mm(0.6), mm(0.6), -mm(3)), mm(3), mm(0.4)), aluDark, W / 2 + mm(0.3), mm(72), 0);
    add(lower, slab(rrShape(mm(1.2), mm(5), mm(0.6), mm(0.6), -mm(2.5)), mm(3), mm(0.4)), aluDark, W / 2 + mm(0.3), mm(60), 0);
    add(lower, new THREE.BoxGeometry(mm(1), mm(6.8), mm(2.6)), holes, -W / 2 + mm(0.4), mm(6), mm(5)); }

  // ---- hinge barrel: outer segments on the lower half, centre segment on the upper; chrome end caps ----
  const R = mm(6.9), seg = (len, x, parent, mat = alu, y = L, z = ZH) => { const m = add(parent, new THREE.CylinderGeometry(R, R, len, 48, 1), mat, x, y, z); m.rotation.z = Math.PI / 2; return m; };
  seg(mm(12), -W / 2 + mm(6.2), lower); seg(mm(12), W / 2 - mm(6.2), lower);
  for (const s of [-1, 1]) { const cap = add(lower, new THREE.CylinderGeometry(R * 0.78, R * 0.78, mm(0.6), 40), chrome, s * (W / 2 + mm(0.05)), L, ZH); cap.rotation.z = Math.PI / 2;
    const pin = add(lower, new THREE.CylinderGeometry(R * 0.28, R * 0.28, mm(0.7), 24), aluDark, s * (W / 2 + mm(0.15)), L, ZH); pin.rotation.z = Math.PI / 2; }
  // bridge from the barrel down into the lower slab (the barrel sits on the slab's top end)
  add(lower, slab(rrShape(W, mm(4), mm(0.5), mm(0.5)), T, mm(1.2)), alu, 0, L - mm(8.8), 0);

  // ---- upper half on its pivot ----
  const pivot = new THREE.Group(); pivot.position.set(0, L, ZH); g.add(pivot);
  const up = new THREE.Group(); up.position.set(0, 0, -ZH); pivot.add(up);                 // inside: same frame as the lower (slab z -3.5..3.5), y from the axis
  seg(mm(27.6), 0, up, alu, 0, ZH);
  add(up, slab(rrShape(W, mm(66), mm(6.5), mm(1.5), mm(6)), T, mm(1.4)), alu);
  // inner face: anodised grey bezel, the main display behind glass, MOTOROLA wordmark, earpiece slots + logo (cm_06)
  { const bz = add(up, slab(rrShape(mm(44), mm(59), mm(4.5), mm(2.5), mm(7.5)), mm(0.5), mm(0.12), 2), aluDark, 0, 0, T / 2 + mm(0.15));
    const sm = new THREE.MeshStandardMaterial({ color: 0x020203, map: mainScreen(), emissive: 0xffffff, emissiveMap: null, emissiveIntensity: 0, roughness: 0.3 });
    sm.emissiveMap = sm.map; sm.userData.k = 1.0; screens.push({ key: "razr", mat: sm });
    add(up, new THREE.PlaneGeometry(mm(35.2), mm(44)), sm, 0, mm(10.5 + 22), T / 2 + mm(0.42));
    const cover = new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.03, transparent: true, opacity: 0.08, clearcoat: 1, envMapIntensity: 1.4, depthWrite: false });
    add(up, new THREE.PlaneGeometry(mm(40), mm(48.5)), cover, 0, mm(9 + 24.25), T / 2 + mm(0.5));
    const wm = tex(512, 96, (c, w, h) => { c.fillStyle = "#e9eaec"; c.font = '800 64px "Manrope", sans-serif'; c.textAlign = "center"; c.textBaseline = "middle"; c.save(); c.scale(1.08, 1); c.fillText("MOTOROLA", w / 2 / 1.08, h / 2 + 3); c.restore(); });
    decal(up, mm(20), mm(3.75), wm, 0, mm(61.6), T / 2 + mm(0.45));
    const lt = tex(128, 128, (c) => batwing(c, 64, 64, 50, "rgba(60,62,66,0.9)", 8));
    decal(up, mm(5.4), mm(5.4), lt, 0, mm(67.6), T / 2 + mm(0.05));
    for (const s of [-1, 1]) slots(up, 4, mm(1.0), mm(2.6), mm(2.0), s * mm(10.5), mm(67.6), T / 2 + mm(0.02)); }
  // outer face (faces -z here; +z when closed): camera tab, the external display window, logo, loudspeaker slot (cm_05)
  { const zo = -T / 2 - mm(0.05);
    const tab = new THREE.Shape(); tab.moveTo(-mm(6.9), mm(0)); tab.lineTo(mm(6.9), mm(0)); tab.lineTo(mm(5.6), mm(6.2)); tab.lineTo(-mm(5.6), mm(6.2)); tab.closePath();
    const tb = add(up, slab(tab, mm(0.7), mm(0.15), 2), glass, 0, mm(5.6), zo - mm(0.2)); tb.rotation.y = Math.PI;
    const lens = add(up, new THREE.CylinderGeometry(mm(1.6), mm(1.8), mm(0.8), 32), chrome, 0, mm(8.9), zo - mm(0.6)); lens.rotation.x = Math.PI / 2;
    add(up, new THREE.CircleGeometry(mm(1.1), 32), new THREE.MeshPhysicalMaterial({ color: 0x0a1020, roughness: 0.02, clearcoat: 1, envMapIntensity: 1.6 }), 0, mm(8.9), zo - mm(1.02)).rotation.y = Math.PI;
    const vga = tex(256, 40, (c, w, h) => { c.fillStyle = "#f3f3f3"; c.font = '700 26px "Manrope", sans-serif'; c.textAlign = "center"; c.fillText("VGA ZOOM 4X", w / 2, 29); });
    decal(up, mm(9.5), mm(1.5), vga, 0, mm(3.9), zo - mm(0.42), 0, undefined, true);
    const win = new THREE.Shape(); { const w = mm(39.4), h = mm(30), r = mm(3.2), x0 = -w / 2, y0 = mm(12.3) - mm(0.6);
      win.moveTo(x0 + r, y0 + mm(1.2)); win.quadraticCurveTo(0, y0 - mm(1.4), -x0 - r, y0 + mm(1.2)); win.quadraticCurveTo(-x0, y0 + mm(1.4), -x0, y0 + r + mm(1));
      win.lineTo(-x0, y0 + h - r); win.quadraticCurveTo(-x0, y0 + h, -x0 - r, y0 + h); win.lineTo(x0 + r, y0 + h); win.quadraticCurveTo(x0, y0 + h, x0, y0 + h - r); win.lineTo(x0, y0 + r + mm(1)); win.quadraticCurveTo(x0, y0 + mm(1.4), x0 + r, y0 + mm(1.2)); }
    const wn = add(up, slab(win, mm(0.5), mm(0.12), 2), glass, 0, 0, zo - mm(0.05)); wn.scale.x = -1;
    const om = new THREE.MeshStandardMaterial({ color: 0x010102, map: outerScreen(), emissive: 0xffffff, emissiveIntensity: 0, roughness: 0.25 }); om.emissiveMap = om.map; om.userData.k = 0.7; screens.push({ key: "razr-out", mat: om });
    decal(up, mm(21), mm(17), null, 0, mm(19.5 + 8.5), zo - mm(0.34), 0, om, true);
    const lt = tex(256, 256, (c) => batwing(c, 128, 128, 100, "rgba(80,84,90,0.6)", 11));
    decal(up, mm(9.6), mm(9.6), lt, 0, mm(56.4), zo, 0, undefined, true);
    slots(up, 1, mm(7), mm(1.2), 0, 0, mm(66.4), zo - mm(0.02));
    // the seam: a fine dark line where the outer shell meets the inner bezel frame
    }
  g.traverse(m => { if (m.isMesh) { m.castShadow = true; m.receiveShadow = true; } });
  g.userData.pivot = pivot; g.userData.size = new THREE.Vector3(W, L + R, T * 2);
  return g; }
