// Moving-part collisions: CPU, cooler, GPUs and side panel of each build, sampled over the whole film, against every other part of
// that build. Overlaps that already exist when assembled (t=12.4: GPU in slot, CPU in socket) are subtracted. usage: node tools/move_collide.cjs [step=0.05] [tol_mm=2]
const { chromium } = require('playwright'); const http = require('http'); const fs = require('fs'); const path = require('path');
const root = path.resolve(__dirname, '..', '..'); const STEP = Number(process.argv[2] || 0.05), TOL = Number(process.argv[3] || 2) / 1000;
const srv = http.createServer((q, r) => { const f = path.join(root, decodeURIComponent(q.url.split('?')[0])); if (!fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'Content-Type': f.endsWith('.js') ? 'text/javascript' : f.endsWith('.html') ? 'text/html' : 'application/octet-stream' }); fs.createReadStream(f).pipe(r); }).listen(8749);
(async () => { const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }); const p = await b.newPage({ viewport: { width: 1080, height: 1920 } });
  await p.goto('http://localhost:8749/tools/qa/collide.html'); await p.waitForFunction(() => window.__ready, null, { timeout: 300000 });
  const res = await p.evaluate(({ STEP, TOL }) => { const w = window.__world, { THREE, BL, B } = w.__dbg; const out = {};
    const leaf = (o) => { const L = []; o.traverse(m => { if (!m.isMesh || !m.visible) return; const t = m.geometry.type; if (t === 'PlaneGeometry' || t === 'CircleGeometry') return; const mm = Array.isArray(m.material) ? m.material[0] : m.material; if (mm.transparent && mm.opacity < 0.5) return; L.push(m); }); return L; };
    const ov = (a, c) => Math.min(Math.min(a.max.x, c.max.x) - Math.max(a.min.x, c.min.x), Math.min(a.max.y, c.max.y) - Math.max(a.min.y, c.min.y), Math.min(a.max.z, c.max.z) - Math.max(a.min.z, c.min.z));
    BL.forEach((bd, bi) => { const movers = [['CPU', bd.cpu], ['COOLER', bd.cool], ...bd.gpus.map((g, n) => ['GPU' + n, g]), ['SIDEPANEL', bd.glass]];
      const mset = new Set(movers.map(m => m[1])); const stat = bd.grp.children.filter(o => !mset.has(o) && !o.isLight && !(bd.tubes || []).includes(o) && !(bd.gpuCab || []).includes(o));
      const pairs = []; for (const [mn, mo] of movers) { for (const so of stat) pairs.push([mn, mo, so]); for (const [mn2, mo2] of movers) if (mn < mn2) pairs.push([mn, mo, mo2, mn2]); }
      const state = (t) => { w.__pose(t); bd.grp.updateMatrixWorld(true); const R = new Map(); for (const pr of pairs) { const [mn, mo, so] = pr; let worst = 0;
          const A = leaf(mo).map(m => new THREE.Box3().setFromObject(m)), C = leaf(so).map(m => new THREE.Box3().setFromObject(m));
          const ab = new THREE.Box3(); A.forEach(x => ab.union(x)); const cb = new THREE.Box3(); C.forEach(x => cb.union(x)); if (!ab.intersectsBox(cb)) { R.set(pr, 0); continue; }
          for (const a of A) for (const c of C) { const d = ov(a, c); if (d > worst) worst = d; } R.set(pr, worst); } return R; };
      const base = state(B.n1);   // every build assembled (was a fixed 12.4 s)
      for (let t = 0; t < B.DUR; t += STEP) { const R = state(t); for (const pr of pairs) { const d = R.get(pr) - base.get(pr); if (d > TOL) { const so = pr[2]; const bb = new THREE.Box3().setFromObject(so), c = bb.getCenter(new THREE.Vector3()).sub(bd.grp.position), s = bb.getSize(new THREE.Vector3());
              const nm = pr[3] || ((so.isMesh ? so.geometry.type.replace('Geometry', '') : 'Group') + '@' + [c.x, c.y, c.z].map(v => (v * 1000).toFixed(0)).join(',') + ' ' + [s.x, s.y, s.z].map(v => (v * 1000).toFixed(0)).join('x'));
              const k = 'ABC'[bi] + ' ' + pr[0] + ' x ' + nm; const o = out[k] || (out[k] = { n: 0, t0: t, t1: t, d: 0 }); o.n++; o.t1 = t; o.d = Math.max(o.d, d); } } } });
    return out; }, { STEP, TOL });
  const rows = Object.entries(res).sort((a, b) => b[1].d - a[1].d); for (const [k, v] of rows) console.log(k.padEnd(62), 'depth', (v.d * 1000).toFixed(1).padStart(6), 'mm  frames', String(v.n).padStart(4), ' t', v.t0.toFixed(2), '..', v.t1.toFixed(2));
  console.log(rows.length, 'moving collisions'); await b.close(); srv.close(); })();
