// Interference check of the ASSEMBLED builds: every direct child of each build group is a "part"; leaf-mesh world boxes of
// different parts that overlap by more than TOL in all three axes are reported (touching seams are ignored).
// usage: node tools/qa/interfere.cjs [t (default: the n1 beat, everything assembled)] [tol_mm=3]
const { chromium } = require('playwright'); const http = require('http'); const fs = require('fs'); const path = require('path');
const root = path.resolve(__dirname, '..', '..'); const T0 = process.argv[2] ? Number(process.argv[2]) : null, TOL = Number(process.argv[3] || 3) / 1000;
const srv = http.createServer((q, r) => { const f = path.join(root, decodeURIComponent(q.url.split('?')[0])); if (!fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'Content-Type': f.endsWith('.js') ? 'text/javascript' : f.endsWith('.html') ? 'text/html' : 'application/octet-stream' }); fs.createReadStream(f).pipe(r); }).listen(8748);
(async () => { const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }); const p = await b.newPage({ viewport: { width: 1080, height: 1920 } });
  p.on('pageerror', e => console.log('PAGEERR', e.message));
  await p.goto('http://localhost:8748/tools/qa/collide.html'); await p.waitForFunction(() => window.__ready, null, { timeout: 300000 });
  const res = await p.evaluate(({ T0, TOL }) => { const w = window.__world, { THREE, BL } = w.__dbg; const T = T0 ?? w.__dbg.B.n1; w.__pose(T); const out = [];
    BL.forEach((bd, bi) => { bd.grp.updateMatrixWorld(true);
      const label = (o) => { if (o === bd.cpu) return 'CPU'; if (o === bd.cool) return 'COOLER'; if (bd.gpus.includes(o)) return 'GPU' + bd.gpus.indexOf(o); if (o === bd.glass) return 'SIDEPANEL';
        if ((bd.gpuCab || []).includes(o)) return 'GPUCABLE'; if ((bd.tubes || []).includes(o)) return 'AIOTUBE'; if (o.children && o.children.some(c => c.geometry && c.geometry.type === 'TubeGeometry')) return 'CABLE';
        const bb = new THREE.Box3().setFromObject(o), s = bb.getSize(new THREE.Vector3()), c = bb.getCenter(new THREE.Vector3()).sub(bd.grp.position);
        return (o.isMesh ? o.geometry.type.replace('Geometry', '') : 'Group') + '@' + [c.x, c.y, c.z].map(v => (v * 1000).toFixed(0)).join(',') + ' ' + [s.x, s.y, s.z].map(v => (v * 1000).toFixed(0)).join('x'); };
      const parts = bd.grp.children.filter(o => o.visible && !o.isLight).map(o => { const boxes = []; o.traverse(m => { if (!m.isMesh || !m.visible) return; const t = m.geometry.type; if (t === 'PlaneGeometry' || t === 'ShapeGeometry' || t === 'CircleGeometry') return;
          if (m.material && (Array.isArray(m.material) ? m.material[0] : m.material).transparent) return;
          if (t === 'TubeGeometry') { const pa = m.geometry.parameters.path, r = m.geometry.parameters.radius * 0.8; for (let k = 0; k <= 60; k++) { const q = pa.getPointAt(k / 60).applyMatrix4(m.matrixWorld); boxes.push(new THREE.Box3(q.clone().subScalar(r), q.clone().addScalar(r))); } return; }
          const bb = new THREE.Box3().setFromObject(m); const s = bb.getSize(new THREE.Vector3()); if (Math.min(s.x, s.y, s.z) < 0.0008 && Math.max(s.x, s.y, s.z) > 0.2) return; boxes.push(bb); });
        return { o, boxes, name: null }; });
      const big = (a, b) => { const x = Math.min(a.max.x, b.max.x) - Math.max(a.min.x, b.min.x), y = Math.min(a.max.y, b.max.y) - Math.max(a.min.y, b.min.y), z = Math.min(a.max.z, b.max.z) - Math.max(a.min.z, b.min.z); return Math.min(x, y, z); };
      for (let i = 0; i < parts.length; i++) for (let j = i + 1; j < parts.length; j++) { let worst = 0;
        for (const a of parts[i].boxes) for (const c of parts[j].boxes) { const d = big(a, c); if (d > worst) worst = d; }
        if (worst > TOL) out.push({ build: 'ABC'[bi], a: label(parts[i].o), b: label(parts[j].o), depth_mm: +(worst * 1000).toFixed(1) }); } });
    return out; }, { T0, TOL });
  res.sort((x, y) => y.depth_mm - x.depth_mm); for (const r of res) console.log(r.build, String(r.depth_mm).padStart(6), 'mm', r.a.padEnd(40), 'x', r.b); console.log(res.length, 'interferences >', TOL * 1000, 'mm');
  await b.close(); srv.close(); })();
