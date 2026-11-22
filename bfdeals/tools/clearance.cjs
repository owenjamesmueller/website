// node tools/clearance.cjs -> samples every cable wire, AIO tube and riser ribbon along its curve (assembled pose) against every
// other mesh box; prints hits, ignoring the first/last 6 % of each curve (where it plugs in or passes a grommet).
const { chromium } = require('playwright');
(async () => { const srv = require('./serve.cjs')(8744);
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const p = await b.newPage({ viewport: { width: 1080, height: 1920 } }); p.on('pageerror', e => console.log('PAGEERR', e.message));
  await p.goto('http://localhost:8744/tools/view.html'); await p.waitForFunction(() => window.__ready, null, { timeout: 600000 });
  const out = await p.evaluate(() => {
    const { P, A, B, anim, THREE } = window.__world.__dbg; anim(B.loop + 0.2); for (const k in P) P[k].updateMatrixWorld(true);
    const curves = [], solids = [];
    const groupOf = (o) => { while (o) { for (const k in P) if (P[k] === o) return k; o = o.parent; } return '?'; };
    for (const k in P) P[k].traverse(o => { if (!(o.isMesh || o.isInstancedMesh) || !o.geometry) return; const c = o.geometry.userData && o.geometry.userData.curve;
      if (c) curves.push({ m: o, c, r: o.geometry.parameters.radius, g: k, name: k === 'cables' ? 'cable' : (k === 'aio' ? 'aio tube' : 'riser') });
      else if (!(o.material && o.material.alphaMap) && o.visible) solids.push({ g: k, b: new THREE.Box3().setFromObject(o).expandByScalar(-0.0006), id: o.geometry.type + '#' + o.id }); });
    const hits = {};
    for (const cv of curves) for (let i = 0; i <= 80; i++) { const u = i / 80; if (u < 0.06 || u > 0.94) continue;
      const q = cv.c.getPointAt(u).applyMatrix4(cv.m.matrixWorld), bx = new THREE.Box3(q.clone().addScalar(-cv.r * 0.8), q.clone().addScalar(cv.r * 0.8));
      for (const s of solids) { if (s.g === cv.g && cv.g === 'aio' && s.b.getSize(new THREE.Vector3()).length() > 0.3) continue;
        if (s.g === 'case' && cv.name === 'cable' && Math.abs(q.z - (-0.006)) < 0.012) continue;      // passing the tray through a grommet
        if (s.b.intersectsBox(bx)) { const key = cv.name + ' x ' + s.g + ' ' + s.id; (hits[key] = hits[key] || []).push([u.toFixed(2), q.toArray().map(v => v.toFixed(3)).join(',')]); } } }
    return hits; });
  const ks = Object.keys(out); if (!ks.length) console.log('CLEAR'); for (const k of ks) console.log(k, out[k].length, 'pts e.g. u=' + out[k][0][0] + ' @ ' + out[k][0][1]);
  await b.close(); srv.close(); })();
