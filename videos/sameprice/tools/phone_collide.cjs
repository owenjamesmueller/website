// Moving-collision check for the phone film: samples the whole film; reports phone-vs-phone, phone-vs-tag, phone-vs-stand (when not seated) overlaps and phones below the bench.
const { chromium } = require('playwright'); const http = require('http'); const fs = require('fs'); const path = require('path');
const root = path.resolve(__dirname, '..');
const srv = http.createServer((q, r) => { let f = path.join(root, decodeURIComponent(q.url.split('?')[0])); if (!fs.existsSync(f)) { r.writeHead(404); return r.end(); }
  const ext = path.extname(f); r.writeHead(200, { 'Content-Type': ext === '.js' ? 'text/javascript' : ext === '.html' ? 'text/html' : 'application/octet-stream' }); fs.createReadStream(f).pipe(r); }).listen(8743);
(async () => { const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }); const p = await b.newPage({ viewport: { width: 540, height: 960 } });
  await p.goto('http://localhost:8743/tools/collide.html'); await p.waitForFunction(() => window.__ready, null, { timeout: 300000 });
  const out = await p.evaluate(() => { const { P, THREE, B, anim } = window.__world.__dbg, hits = {};
    // oriented test: sample points on each phone's body box (in phone space) and test them against the other objects' world boxes
    const pts = k => { const g = P[k], bb = new THREE.Box3(); const sp = g.position.clone(), sr = g.rotation.clone(); g.position.set(0, 0, 0); g.rotation.set(0, 0, 0); g.updateMatrixWorld(true); const inv = new THREE.Matrix4();
      g.traverse(o => { if (o.isMesh && o.visible) { const b2 = new THREE.Box3().setFromObject(o).applyMatrix4(inv); bb.union(b2); } });
      g.position.copy(sp); g.rotation.copy(sr); g.updateMatrixWorld(true); const a = []; for (let i = 0; i <= 6; i++) for (let j = 0; j <= 12; j++) for (const z of [-0.0035, 0.0035]) a.push(new THREE.Vector3(bb.min.x + (bb.max.x - bb.min.x) * i / 6, bb.min.y + (bb.max.y - bb.min.y) * j / 12, z)); return a; };
    anim(0.5); const PO = pts('old'), PN = pts('neu');
    const boxes = (o, shrink = 0.0015) => { const r = []; o.updateMatrixWorld(true); o.traverse(m => { if (m.isMesh) r.push(new THREE.Box3().setFromObject(m).expandByScalar(-shrink)); }); return r; };
    for (let t = 0; t <= B.DUR; t += 0.04) { anim(t);
      for (const [k, PP, other] of [['old', PO, 'neu'], ['neu', PN, 'old']]) { const g = P[k]; g.updateMatrixWorld(true); const W = PP.map(v => v.clone().applyMatrix4(g.matrixWorld));
        if (W.some(v => v.y < -0.0005)) (hits[k + ' below bench'] ||= []).push(+t.toFixed(2));
        for (const tg of ['tagOld', 'tagNew', other, k === 'old' ? 'standNew' : 'standOld']) { const bx = boxes(P[tg]); if (W.some(v => bx.some(b => b.containsPoint(v)))) (hits[k + ' x ' + tg] ||= []).push(+t.toFixed(2)); }
        const own = []; P[k === 'old' ? 'standOld' : 'standNew'].traverse(m => { if (m.isMesh) { m.geometry.computeBoundingBox(); own.push([m.geometry.boundingBox.clone().expandByScalar(-0.0008), m.matrixWorld.clone().invert()]); } });
        const n = W.filter(v => own.some(([b, inv]) => b.containsPoint(v.clone().applyMatrix4(inv)))).length;
        if (false) { const q = []; W.forEach((v, i) => own.forEach(([b, inv], j) => { const l = v.clone().applyMatrix4(inv); if (b.containsPoint(l)) q.push([i, j, PP[i].toArray().map(x => +x.toFixed(4)), l.toArray().map(x => +x.toFixed(4)), b.min.toArray().map(x => +x.toFixed(4)), b.max.toArray().map(x => +x.toFixed(4))]); })); hits["DBG " + k + " " + t.toFixed(2)] = q.map(x => JSON.stringify(x)); } if (n > 0) (hits[k + ' x own stand (' + n + ' pts)'] ||= []).push(+t.toFixed(2)); } }
    return hits; });
  for (const [k, v] of Object.entries(out)) console.log(k, v.length, 'samples:', v.slice(0, 12).join(','), v.length > 12 ? '…' + v[v.length - 1] : '');
  console.log('done'); await b.close(); srv.close(); })();
