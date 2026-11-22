// Modelling helpers for the Black Friday build (written fresh for this video). Units: metres. All randomness is seeded.
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

export function rng(seed) { return function () { seed |= 0; seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

// ---------- textures ----------
export function canvas(w, h, draw, opt = {}) {
  const c = document.createElement("canvas"); c.width = w; c.height = h; const g = c.getContext("2d"); draw(g, w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = opt.linear ? THREE.NoColorSpace : THREE.SRGBColorSpace; t.anisotropy = 8;
  if (opt.repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(opt.repeat[0], opt.repeat[1]); }
  return t;
}
// fine orange-peel normal map (procedural powder coat): blurred value noise -> normals
export function peelNormal(size = 256, seed = 7, strength = 1) {
  const r = rng(seed), h = new Float32Array(size * size);
  for (let i = 0; i < h.length; i++) h[i] = r();
  for (let pass = 0; pass < 3; pass++) { const o = new Float32Array(h.length);
    for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) { let s = 0; for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) s += h[((y + dy + size) % size) * size + (x + dx + size) % size]; o[y * size + x] = s / 9; }
    h.set(o); }
  return canvas(size, size, (g) => { const im = g.createImageData(size, size);
    for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) { const i = y * size + x;
      const dx = (h[y * size + (x + 1) % size] - h[y * size + (x - 1 + size) % size]) * 6 * strength, dy = (h[((y + 1) % size) * size + x] - h[((y - 1 + size) % size) * size + x]) * 6 * strength;
      const n = new THREE.Vector3(-dx, -dy, 1).normalize(); im.data.set([(n.x * 0.5 + 0.5) * 255, (n.y * 0.5 + 0.5) * 255, (n.z * 0.5 + 0.5) * 255, 255], i * 4); }
    g.putImageData(im, 0, 0); }, { linear: true, repeat: [2, 2] });
}

// ---------- materials ----------
export function materials() {
  const peel = peelNormal(256, 11, 1);
  const std = (o) => new THREE.MeshStandardMaterial(o), phys = (o) => new THREE.MeshPhysicalMaterial(o);
  const M = {
    white: phys({ color: 0xdfe0e2, roughness: 0.52, metalness: 0, clearcoat: 0.25, clearcoatRoughness: 0.4, normalMap: peel, normalScale: new THREE.Vector2(0.05, 0.05), envMapIntensity: 0.8 }),
    whiteFlat: std({ color: 0xd4d6d9, roughness: 0.72, metalness: 0, envMapIntensity: 0.35 }),          // big horizontal surfaces: no lacquer
    whiteMatte: std({ color: 0xe2e3e5, roughness: 0.62, metalness: 0, envMapIntensity: 0.6 }),
    pcb: std({ color: 0xd3d5d8, roughness: 0.6, metalness: 0.05, envMapIntensity: 0.5 }),
    black: phys({ color: 0x1e1f22, roughness: 0.6, metalness: 0, clearcoat: 0.2, clearcoatRoughness: 0.5 }),
    blackMatte: std({ color: 0x242528, roughness: 0.72, metalness: 0 }),
    hole: std({ color: 0x0b0c0d, roughness: 0.9, metalness: 0 }),
    silver: std({ color: 0xb9bcc0, roughness: 0.45, metalness: 0.85, envMapIntensity: 0.55 }),
    alu: std({ color: 0xc9ccd0, roughness: 0.38, metalness: 0.8, envMapIntensity: 0.6 }),
    fin: std({ color: 0x9a9da2, roughness: 0.5, metalness: 0.8, envMapIntensity: 0.45 }),
    gold: std({ color: 0xb4915a, roughness: 0.35, metalness: 1, envMapIntensity: 0.6 }),
    copper: std({ color: 0xb87352, roughness: 0.35, metalness: 1, envMapIntensity: 0.6 }),
    lid: std({ color: 0xc4c2be, roughness: 0.34, metalness: 0.9, envMapIntensity: 0.6 }),
    substrate: std({ color: 0x1f5d6e, roughness: 0.5, metalness: 0.1 }),
    sleeve: phys({ color: 0xe6e7e9, roughness: 0.75, metalness: 0, sheen: 0.6, sheenRoughness: 0.6, sheenColor: new THREE.Color(0xffffff) }),
    glass: phys({ color: 0xffffff, roughness: 0.04, metalness: 0, transparent: true, opacity: 0.1, envMapIntensity: 1.2, depthWrite: false, side: THREE.DoubleSide }),
    glassEdge: std({ color: 0x8fa59c, roughness: 0.2, metalness: 0, transparent: true, opacity: 0.55 }),
    rubber: std({ color: 0x2a2b2e, roughness: 0.9 }),
  };
  return M;
}
// a powder-coat white that also takes a perforation alpha map
export function perfMat(M, alpha, base = M.white) { const m = base.clone(); m.alphaMap = alpha; m.alphaTest = 0.5; m.side = THREE.DoubleSide; return m; }

// ---------- geometry ----------
export function rbox(w, h, d, r = 0.002, seg = 3) { return new RoundedBoxGeometry(w, h, d, seg, Math.min(r, w / 2 - 1e-5, h / 2 - 1e-5, d / 2 - 1e-5)); }
// add a mesh to a parent at (x,y,z) [centre], returns it
export function add(parent, geom, mat, x = 0, y = 0, z = 0, o = {}) {
  const m = new THREE.Mesh(geom, mat); m.position.set(x, y, z); if (o.rx) m.rotation.x = o.rx; if (o.ry) m.rotation.y = o.ry; if (o.rz) m.rotation.z = o.rz;
  m.castShadow = o.cast !== false; m.receiveShadow = true; if (o.name) m.name = o.name; parent.add(m); return m;
}
export const box = (p, w, h, d, mat, x, y, z, o = {}) => add(p, o.r ? rbox(w, h, d, o.r) : new THREE.BoxGeometry(w, h, d), mat, x, y, z, o);
// a flat textured plane facing +z (or rotated), for prints and decals; sits slightly proud of the surface it labels
export function plane(p, w, h, tex, x, y, z, o = {}) {
  const m = new THREE.MeshStandardMaterial({ map: tex, transparent: true, roughness: o.rough ?? 0.6, metalness: o.metal ?? 0, alphaTest: 0.02, depthWrite: o.depthWrite ?? true, polygonOffset: true, polygonOffsetFactor: -2, envMapIntensity: 0.4 });
  if (o.emissive) { m.emissive = new THREE.Color(0xffffff); m.emissiveMap = tex; m.emissiveIntensity = o.emissive; }
  return add(p, new THREE.PlaneGeometry(w, h), m, x, y, z, { ...o, cast: false });
}
// instanced copies of one geometry
export function inst(p, geom, mat, list) {
  const im = new THREE.InstancedMesh(geom, mat, list.length), o = new THREE.Object3D();
  list.forEach((t, i) => { o.position.set(t[0], t[1], t[2]); o.rotation.set(t[3] || 0, t[4] || 0, t[5] || 0); o.scale.set(t[6] || 1, t[7] || t[6] || 1, t[8] || t[6] || 1); o.updateMatrix(); im.setMatrixAt(i, o.matrix); });
  im.castShadow = true; im.receiveShadow = true; p.add(im); return im;
}
// extruded rounded polygon (x,y points in metres) of depth d, centred on z
export function slab(pts, d, bevel = 0.0006) {
  const s = new THREE.Shape(); pts.forEach((q, i) => (i ? s.lineTo(q[0], q[1]) : s.moveTo(q[0], q[1])));
  const g = new THREE.ExtrudeGeometry(s, { depth: d - 2 * bevel, bevelEnabled: bevel > 0, bevelThickness: bevel, bevelSize: bevel, bevelSegments: 2, curveSegments: 16 });
  g.translate(0, 0, -(d - 2 * bevel) / 2); return g;
}
// a ring (annulus) extruded along z
export function ring(rOut, rIn, d, seg = 64) {
  const s = new THREE.Shape(); s.absarc(0, 0, rOut, 0, Math.PI * 2, false); const h = new THREE.Path(); h.absarc(0, 0, rIn, 0, Math.PI * 2, true); s.holes.push(h);
  const g = new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: false, curveSegments: seg }); g.translate(0, 0, -d / 2); return g;
}
// a tube along points (CatmullRom), radius r; keeps .userData.segs so it can be drawn on progressively
export function tube(pts, r, seg = 80, radial = 12) {
  const c = new THREE.CatmullRomCurve3(pts.map((q) => new THREE.Vector3(...q)), false, "centripetal", 0.5);
  const g = new THREE.TubeGeometry(c, seg, r, radial, false); g.userData = { segs: seg, radial, curve: c }; return g;
}
// draw a tube on from its start: p in 0..1
export function drawOn(mesh, p) { const g = mesh.geometry, n = Math.round(p * g.userData.segs); mesh.visible = n > 0; g.setDrawRange(0, n * g.userData.radial * 6); }

// ---------- fans ----------
// one curved, pitched blade (sweep + pitch), as a thin double-sided shell; wide so neighbours overlap like the photos
export function bladeGeom(rHub, rTip, span, sweep, pitch, thick = 0.0008) {
  const nu = 10, nv = 8, pos = [], idx = [];
  for (let side = 0; side < 2; side++) for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) {
    const u = i / nu, v = j / nv, r = rHub + (rTip - rHub) * u;
    const a = (v - 0.5) * span * (0.8 + 0.4 * u) + sweep * u * u;          // chord widens and sweeps back toward the tip
    const z = (v - 0.5) * pitch * (1 - 0.35 * u) + (side ? thick : 0) + 0.0012 * Math.sin(v * Math.PI);  // pitched, slightly cambered
    pos.push(r * Math.cos(a), r * Math.sin(a), z);
  }
  const row = nv + 1, half = (nu + 1) * row;
  for (let s = 0; s < 2; s++) for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) {
    const a = s * half + i * row + j, b = a + row, c = b + 1, d = a + 1; if (s) idx.push(a, c, b, a, d, c); else idx.push(a, b, c, a, c, d);
  }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
}
// a rotor: hub + n blades; returns the rotor group (spin it about z)
export function rotor(rHub, rTip, n, mat, hubMat, o = {}) {
  const g = new THREE.Group(), bg = bladeGeom(rHub * 0.96, rTip, o.span ?? (Math.PI * 2 / n) * 1.25, o.sweep ?? 0.55, o.pitch ?? rTip * 0.34);
  const parts = []; for (let i = 0; i < n; i++) { const b = bg.clone(); b.rotateZ((i / n) * Math.PI * 2); parts.push(b); }
  const blades = new THREE.Mesh(mergeGeometries(parts), mat); blades.castShadow = true; g.add(blades);
  const hub = new THREE.Mesh(new THREE.CylinderGeometry(rHub, rHub * 1.02, o.hubH ?? 0.012, 48), hubMat); hub.rotation.x = Math.PI / 2; hub.position.z = 0.001; g.add(hub);
  return g;
}
