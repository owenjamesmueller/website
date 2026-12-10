// What each phone's screen shows at time t: home screen, the app-launch race, the 3x zoom shot, the battery bars.
// Pure functions of t (seek-safe). Our own generic UI: no real app icons, no Apple wallpapers.
const INK = "#f1efe9", DIM = "rgba(241,239,233,.55)";
const clamp01 = x => Math.max(0, Math.min(1, x));
const seg = (t, a, b) => clamp01((t - a) / (b - a));
const eOut = x => 1 - Math.pow(1 - x, 3), eInOut = x => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);

// generic app icons: rounded squares in calm colours with a simple white glyph
const ICONS = ["#3a7bd5", "#34a37c", "#e0a43a", "#c8553d", "#7b61c9", "#2f9fb8", "#5b6770", "#d2694f", "#4b8f4b", "#8c6bb1", "#3d6fb0", "#b5873a",
  "#6a7b8c", "#2e8a8a", "#a5524a", "#4a6fa5", "#7a8f3a", "#9a5ea0", "#3a8fc0", "#c07a3a"];
function glyph(g, k, x, y, s) { g.strokeStyle = "rgba(255,255,255,.92)"; g.fillStyle = "rgba(255,255,255,.92)"; g.lineWidth = s * 0.09; g.lineCap = "round";
  const c = x + s / 2, m = y + s / 2, r = s * 0.24;
  switch (k % 6) {
    case 0: g.beginPath(); g.arc(c, m, r, 0, 7); g.stroke(); break;
    case 1: g.strokeRect(c - r, m - r * 0.8, r * 2, r * 1.6); break;
    case 2: g.beginPath(); g.moveTo(c - r, m + r); g.lineTo(c, m - r); g.lineTo(c + r, m + r); g.closePath(); g.stroke(); break;
    case 3: g.beginPath(); for (let i = -1; i <= 1; i++) { g.moveTo(c - r, m + i * r * 0.7); g.lineTo(c + r, m + i * r * 0.7); } g.stroke(); break;
    case 4: g.beginPath(); g.arc(c, m, r, 0, 7); g.fill(); break;
    default: g.beginPath(); g.moveTo(c - r, m); g.lineTo(c - r * 0.2, m + r * 0.8); g.lineTo(c + r, m - r * 0.7); g.stroke(); } }

function wallpaper(g, w, h, who) {
  const gr = g.createLinearGradient(0, 0, w * 0.4, h);
  if (who === "old") { gr.addColorStop(0, "#1d3a5f"); gr.addColorStop(0.55, "#4f79a6"); gr.addColorStop(1, "#a9c4dc"); }
  else { gr.addColorStop(0, "#2b2f36"); gr.addColorStop(0.55, "#6e7682"); gr.addColorStop(1, "#d9dde2"); }
  g.fillStyle = gr; g.fillRect(0, 0, w, h);
  const r = g.createRadialGradient(w * 0.75, h * 0.3, 0, w * 0.75, h * 0.3, w * 0.9); r.addColorStop(0, "rgba(255,255,255,.18)"); r.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = r; g.fillRect(0, 0, w, h); }

function statusBar(g, w, s) { const u = s.pxmm; g.fillStyle = INK; g.font = `700 ${3.4 * u}px Manrope, sans-serif`; g.textBaseline = "middle"; g.textAlign = "left";
  g.fillText("9:41", 6.5 * u, 3.6 * u);
  g.fillRect(w - 13 * u, 2.6 * u, 6.6 * u, 2.2 * u); g.fillRect(w - 6.2 * u, 3.2 * u, 0.6 * u, 1 * u); }

function homeGrid(g, w, h, s, t, who, tapAt) {
  const u = s.pxmm, cols = 4, pad = 5.6 * u, cell = (w - 2 * pad) / cols, is = cell * 0.68;
  g.textAlign = "center"; g.textBaseline = "alphabetic"; g.fillStyle = INK; g.font = `800 ${15 * u}px Manrope, sans-serif`;
  g.fillText("9:41", w / 2, 27 * u);
  g.font = `700 ${2.9 * u}px Manrope, sans-serif`; g.fillStyle = DIM; g.fillText("THURSDAY, DECEMBER 10", w / 2, 13 * u);
  const y0 = 38 * u;
  for (let i = 0; i < 16; i++) { const cx = pad + (i % cols) * cell + (cell - is) / 2, cy = y0 + Math.floor(i / cols) * cell * 1.08;
    let sc = 1; if (i === 9 && tapAt !== null) { const k = seg(t, tapAt, tapAt + 0.16); sc = 1 - 0.12 * Math.sin(k * Math.PI); }
    g.save(); g.translate(cx + is / 2, cy + is / 2); g.scale(sc, sc); g.translate(-(cx + is / 2), -(cy + is / 2));
    g.fillStyle = ICONS[(i + (who === "old" ? 3 : 0)) % ICONS.length]; g.beginPath(); g.roundRect(cx, cy, is, is, is * 0.23); g.fill(); glyph(g, i, cx, cy, is); g.restore(); }
  // dock
  const dy = h - 22 * u; g.fillStyle = "rgba(255,255,255,.2)"; g.beginPath(); g.roundRect(3.5 * u, dy, w - 7 * u, 18 * u, 7 * u); g.fill();
  for (let i = 0; i < 4; i++) { const cx = pad + i * cell + (cell - is) / 2; g.fillStyle = ICONS[(i * 5 + 2) % ICONS.length]; g.beginPath(); g.roundRect(cx, dy + (18 * u - is) / 2, is, is, is * 0.23); g.fill(); glyph(g, i + 3, cx, dy + (18 * u - is) / 2, is); }
  return { iconX: pad + (9 % cols) * cell + (cell - is) / 2, iconY: y0 + Math.floor(9 / cols) * cell * 1.08, is };
}

// the app that opens in the race: a photo-editor-like screen that fills in tile by tile, then READY
function appScreen(g, w, h, s, k, done, place) {
  const u = s.pxmm; g.fillStyle = "#101114"; g.fillRect(0, 0, w, h);
  g.fillStyle = INK; g.textAlign = "left"; g.font = `800 ${5.2 * u}px Manrope, sans-serif`; g.fillText("Photos", 6 * u, 15 * u);
  const cols = 3, gap = 0.8 * u, tw = (w - 2 * gap) / cols, n = 18;
  for (let i = 0; i < n; i++) { const a = clamp01(k * n - i); if (a <= 0) continue; const x = (i % cols) * (tw + gap), y = 20 * u + Math.floor(i / cols) * (tw + gap);
    const hue = (i * 47) % 360; g.globalAlpha = a; g.fillStyle = `hsl(${hue}, 32%, ${34 + (i % 4) * 7}%)`; g.fillRect(x, y, tw, tw); g.globalAlpha = 1; }
  if (!done) { // spinner
    const cx = w / 2, cy = h * 0.82, r = 4 * u; g.lineWidth = 0.9 * u; g.strokeStyle = "rgba(241,239,233,.25)"; g.beginPath(); g.arc(cx, cy, r, 0, 7); g.stroke();
    g.strokeStyle = INK; g.beginPath(); g.arc(cx, cy, r, k * 18, k * 18 + 1.6); g.stroke(); }
  else { const a = done; g.globalAlpha = a; g.fillStyle = "rgba(14,15,17,.78)"; g.beginPath(); g.roundRect(8 * u, h * 0.68, w - 16 * u, 26 * u, 5 * u); g.fill();
    g.fillStyle = INK; g.textAlign = "center"; g.font = `800 ${9 * u}px Manrope, sans-serif`; g.fillText(place, w / 2, h * 0.68 + 12 * u);
    g.font = `700 ${3.2 * u}px "PW Mono", monospace`; g.fillStyle = DIM; g.fillText("APP LOADED", w / 2, h * 0.68 + 20 * u); g.globalAlpha = 1; } }

// the zoom shot: a street corner with a sign across the road, drawn once; the 17e's 3x is a digital crop (softer)
let ZOOM = null;
function zoomScene() { if (ZOOM) return ZOOM; const c = document.createElement("canvas"); c.width = 900; c.height = 1500; const g = c.getContext("2d");
  const sky = g.createLinearGradient(0, 0, 0, 900); sky.addColorStop(0, "#8fb4d6"); sky.addColorStop(1, "#dfe8ee"); g.fillStyle = sky; g.fillRect(0, 0, 900, 1500);
  g.fillStyle = "#b9a48c"; g.fillRect(60, 260, 780, 1240);                                            // brick building
  for (let y = 270; y < 1500; y += 18) for (let x = 60 + ((y / 18) % 2) * 20; x < 840; x += 40) { g.fillStyle = `rgba(90,60,40,${0.12 + ((x * y) % 7) / 60})`; g.fillRect(x, y, 38, 16); }
  for (let r = 0; r < 4; r++) for (let q = 0; q < 3; q++) { const x = 120 + q * 240, y = 640 + r * 220; g.fillStyle = "#26323d"; g.fillRect(x, y, 170, 150); g.strokeStyle = "#efe9e0"; g.lineWidth = 10; g.strokeRect(x, y, 170, 150);
    g.fillStyle = "rgba(200,220,235,.25)"; g.fillRect(x + 10, y + 10, 70, 60); }
  g.fillStyle = "#1c2329"; g.fillRect(130, 330, 640, 220); g.fillStyle = "#f3efe6"; g.font = "800 112px Manrope, sans-serif"; g.textAlign = "center"; g.textBaseline = "middle";
  g.fillText("HARDWARE", 450, 405); g.font = "700 50px Manrope, sans-serif"; g.fillText("OPEN 7 DAYS · EST 1962", 450, 500);
  g.fillStyle = "#2a2f33"; g.beginPath(); g.arc(780, 240, 70, 0, 7); g.fill(); g.fillStyle = "#f3efe6"; g.beginPath(); g.arc(780, 240, 58, 0, 7); g.fill();
  g.strokeStyle = "#1c2329"; g.lineWidth = 8; g.beginPath(); g.moveTo(780, 240); g.lineTo(780, 196); g.moveTo(780, 240); g.lineTo(812, 252); g.stroke();
  for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; g.fillStyle = "#1c2329"; g.fillRect(780 + Math.cos(a) * 48 - 3, 240 + Math.sin(a) * 48 - 3, 6, 6); }
  ZOOM = c; return c; }

function zoomShot(g, w, h, s, who, k) {
  const u = s.pxmm, src = zoomScene();
  g.save(); if (who === "neu") g.filter = `blur(${(0.55 * u).toFixed(1)}px) contrast(0.92)`;
  const sc = Math.max(w / src.width, h / src.height) * (1 + 0.04 * k); g.drawImage(src, (w - src.width * sc) / 2, (h - src.height * sc) / 2, src.width * sc, src.height * sc); g.restore();
  if (who === "neu") { const id = g.getImageData(0, 0, w, h); const d = id.data; for (let i = 0; i < d.length; i += 4) { const n = ((i * 2654435761) >>> 24) / 255 - 0.5; d[i] += n * 22; d[i + 1] += n * 22; d[i + 2] += n * 22; } g.putImageData(id, 0, 0); }
  // camera UI: zoom chip
  g.fillStyle = "rgba(14,15,17,.7)"; g.beginPath(); g.roundRect(w / 2 - 15 * u, h - 30 * u, 30 * u, 10 * u, 5 * u); g.fill();
  g.fillStyle = INK; g.textAlign = "center"; g.textBaseline = "middle"; g.font = `800 ${4.6 * u}px Manrope, sans-serif`; g.fillText("3×", w / 2, h - 25 * u);
  g.font = `700 ${2.8 * u}px "PW Mono", monospace`; g.fillStyle = INK; g.fillText(who === "old" ? "OPTICAL" : "DIGITAL CROP", w / 2, h - 15 * u); }

// battery: a big horizontal cell that fills to its rated hours, then (13 Pro Max) drains to 80 % health
function battery(g, w, h, s, who, t, B) {
  const u = s.pxmm; g.fillStyle = "#0d0e10"; g.fillRect(0, 0, w, h);
  const fillK = eOut(seg(t, B.bat + 0.05, B.bat + 1.0));
  const rated = who === "old" ? 28 : 26, drain = who === "old" ? eInOut(seg(t, B.twist + 0.1, B.health + 0.4)) : 0;
  const hrs = rated * fillK - (28 - 22.4) * drain;
  const bx = 8 * u, by = h * 0.42, bw = w - 19 * u, bh = 34 * u;
  g.strokeStyle = "rgba(241,239,233,.8)"; g.lineWidth = 1 * u; g.beginPath(); g.roundRect(bx, by, bw, bh, 5 * u); g.stroke();
  g.fillStyle = "rgba(241,239,233,.8)"; g.beginPath(); g.roundRect(bx + bw + 1.2 * u, by + bh * 0.32, 2.4 * u, bh * 0.36, 1 * u); g.fill();
  const f = clamp01(hrs / 30), win = who === "old" ? (t < B.twist + 0.1) : (t > B.health + 0.4);
  g.fillStyle = drain > 0.02 ? "#9a9ca1" : "#e9e7e1"; g.beginPath(); g.roundRect(bx + 2 * u, by + 2 * u, Math.max(0.1, (bw - 4 * u) * f), bh - 4 * u, 3.4 * u); g.fill();
  if (drain > 0) { g.fillStyle = "rgba(241,239,233,.18)"; g.fillRect(bx + 2 * u + (bw - 4 * u) * clamp01(hrs / 30), by + 2 * u, (bw - 4 * u) * (rated * fillK / 30 - clamp01(hrs / 30)), bh - 4 * u); }
  g.fillStyle = INK; g.textAlign = "center"; g.textBaseline = "alphabetic";
  g.font = `800 ${21 * u}px Manrope, sans-serif`; g.fillText((drain > 0.5 ? "≈" : "") + Math.round(hrs) + " H", w / 2, by - 14 * u);
  g.font = `700 ${3.1 * u}px "PW Mono", monospace`; g.fillStyle = DIM;
  g.fillText(drain > 0.5 ? "AT 80% HEALTH · EST." : "VIDEO · APPLE RATED", w / 2, by + bh + 10 * u);
  if (who === "old" && drain > 0.5) { g.fillStyle = INK; g.font = `800 ${6 * u}px Manrope, sans-serif`; g.fillText("USED", w / 2, by + bh + 22 * u); }
  if (win && fillK > 0.98) { g.fillStyle = INK; g.font = `800 ${5 * u}px Manrope, sans-serif`; g.fillText("LONGER", w / 2, by - 40 * u); } }

// draw one screen at time t. mode schedule comes from the beats
export function drawScreen(s, who, t, B) {
  const g = s.g, w = s.w, h = s.h, u = s.pxmm;
  g.save(); g.clearRect(0, 0, w, h); g.beginPath(); g.roundRect(0, 0, w, h, s.rpx); g.clip();
  const raceTap = B.r1 + 0.55, doneAt = who === "neu" ? B.r1res - 0.02 : B.r1res - 0.02 + (B.r1res - 0.02 - raceTap) * 0.53;
  const zoomOn = B.r2score - 0.75, batOn = B.bat - 0.15;
  if (t >= batOn && t < B.ctaOld + 0.9) battery(g, w, h, s, who, t, B);
  else if (t >= zoomOn && t < batOn) zoomShot(g, w, h, s, who, seg(t, zoomOn, batOn));
  else if (t >= raceTap + 0.12 && t < B.r2 + 0.6) {
    const open = eOut(seg(t, raceTap + 0.12, raceTap + 0.42)), k = seg(t, raceTap + 0.3, doneAt);
    wallpaper(g, w, h, who); const ic = homeGrid(g, w, h, s, t, who, raceTap);
    g.save(); const x = ic.iconX * (1 - open), y = ic.iconY * (1 - open), ww = ic.is + (w - ic.is) * open, hh = ic.is + (h - ic.is) * open;
    g.beginPath(); g.roundRect(x, y, ww, hh, ic.is * 0.23 * (1 - open) + s.rpx * open); g.clip(); g.translate(x, y); g.scale(ww / w, hh / h);
    appScreen(g, w, h, s, k, t > doneAt ? eOut(seg(t, doneAt, doneAt + 0.2)) : 0, who === "neu" ? "1ST" : "2ND"); g.restore();
  } else { wallpaper(g, w, h, who); homeGrid(g, w, h, s, t, who, t > B.r1 && t < raceTap + 0.2 ? raceTap : null); }
  statusBar(g, w, s);
  // the notch
  g.fillStyle = "#000"; const nw = s.notch[0], nh = s.notch[1]; g.beginPath(); g.roundRect((w - nw) / 2, -nh * 0.4, nw, nh * 1.4, nh * 0.55); g.fill();
  g.restore(); s.tex.needsUpdate = true; }
