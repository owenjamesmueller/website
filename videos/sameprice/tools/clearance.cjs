// Static clearance check of the ASSEMBLED build: every tube (hoses, cables, ribbons) is sampled along its curve and tested
// against the boxes of every mesh that belongs to a different part. anim_collide only sees parts moving into each other,
// so a hose modelled through a RAM stick passes it; this catches that. usage: node tools/clearance.cjs [t_assembled]
const { chromium } = require('playwright'); const http = require('http'); const fs = require('fs'); const path = require('path');
const root = path.resolve(__dirname, '..');
const srv = http.createServer((q, r) => { let f = path.join(root, decodeURIComponent(q.url.split('?')[0])); if (!fs.existsSync(f)) { r.writeHead(404); return r.end(); }
  const ext = path.extname(f); r.writeHead(200, { 'Content-Type': ext === '.js' ? 'text/javascript' : ext === '.html' ? 'text/html' : 'application/octet-stream' }); fs.createReadStream(f).pipe(r); }).listen(8737);
(async () => { const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }); const p = await b.newPage();
  p.on('pageerror', e => console.log('PAGEERR', e.message));
  await p.goto('http://localhost:8737/tools/collide.html'); await p.waitForFunction(() => window.__ready, null, { timeout: 300000 });
  const res = await p.evaluate((tArg) => { const w = window.__world, { P, THREE, B } = w.__dbg, t = tArg || B.loop + 0.75; w.render(t); P.case.updateMatrixWorld(true);
    const owner = new Map(); for (const [k, g] of Object.entries(P)) if (g && g.isObject3D && k !== 'case') g.traverse(o => { if (o.isMesh) owner.set(o, k); });
    const meshes = []; P.case.traverse(o => { if (o.isMesh && o.visible) meshes.push(o); });
    const own = o => owner.get(o) || 'case', out = {};
    for (const tube of meshes.filter(m => m.geometry.type === 'TubeGeometry')) {
      const path = tube.geometry.parameters.path, r = tube.geometry.parameters.radius, n = 80, mw = tube.matrixWorld;
      for (const m of meshes) { if (m === tube || own(m) === own(tube) || m.geometry.type === 'TubeGeometry' || m.geometry.type === 'PlaneGeometry' || m.geometry.type === 'ShapeGeometry') continue;
        if (!m.geometry.boundingBox) m.geometry.computeBoundingBox(); const bb = m.geometry.boundingBox.clone().applyMatrix4(m.matrixWorld).expandByScalar(r * 0.8);
        let hits = 0; for (let i = 0; i <= n; i++) if (bb.containsPoint(path.getPointAt(i / n).applyMatrix4(mw))) hits++;
        if (hits) { const c = bb.getCenter(new THREE.Vector3()); const k = own(tube) + ' tube x ' + own(m) + '[' + m.geometry.type.replace('Geometry', '') + ' c' + [c.x, c.y, c.z].map(v => v.toFixed(3)) + ']'; out[k] = Math.max(out[k] || 0, hits); } } }
    return out; }, +process.argv[2] || 0);
  for (const [k, v] of Object.entries(res)) console.log(k.padEnd(70), 'samples', v); console.log(Object.keys(res).length, 'tube clearance problems');
  await b.close(); srv.close(); })();
