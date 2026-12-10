// Time-sampled interpenetration check of the build animation: flags any moving part that passes through the case or another
// part at a moment when the two do NOT touch in the assembled PC. usage: node tools/anim_collide.cjs [step=1/30]
const { chromium } = require('playwright'); const http = require('http'); const fs = require('fs'); const path = require('path');
const root = path.resolve(__dirname, '..');
const srv = http.createServer((q, r) => { let f = path.join(root, decodeURIComponent(q.url.split('?')[0])); if (!fs.existsSync(f)) { r.writeHead(404); return r.end(); }
  const ext = path.extname(f); r.writeHead(200, { 'Content-Type': ext === '.js' ? 'text/javascript' : ext === '.html' ? 'text/html' : ext === '.json' ? 'application/json' : 'application/octet-stream' }); fs.createReadStream(f).pipe(r); }).listen(8735);
(async () => { const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }); const p = await b.newPage();
  p.on('pageerror', e => console.log('PAGEERR', e.message));
  await p.goto('http://localhost:8735/tools/collide.html'); await p.waitForFunction(() => window.__ready, null, { timeout: 180000 });
  const res = await p.evaluate((step) => { const w = window.__world, { P, THREE, anim, B } = w.__dbg, CASE = P.case;
    const parts = Object.entries(P).filter(([k, v]) => v && v.isObject3D && k !== 'case');
    const owner = new Map(); for (const [k, g] of parts) g.traverse(o => { if (o.isMesh) owner.set(o, k); });
    const all = []; CASE.traverse(o => { if (o.isMesh) all.push(o); });
    const vis = o => { for (let q = o; q; q = q.parent) if (!q.visible) return false; return true; };
    const box = o => { const bb = new THREE.Box3(); if (o.isInstancedMesh) { o.computeBoundingBox(); bb.copy(o.boundingBox).applyMatrix4(o.matrixWorld); } else { if (!o.geometry.boundingBox) o.geometry.computeBoundingBox(); bb.copy(o.geometry.boundingBox).applyMatrix4(o.matrixWorld); } return bb; };
    const TOL = 0.0015, hit = (a, c) => Math.min(a.max.x, c.max.x) - Math.max(a.min.x, c.min.x) > TOL && Math.min(a.max.y, c.max.y) - Math.max(a.min.y, c.min.y) > TOL && Math.min(a.max.z, c.max.z) - Math.max(a.min.z, c.min.z) > TOL;
    const name = o => { const bb = box(o), c = bb.getCenter(new THREE.Vector3()), s = bb.getSize(new THREE.Vector3()); return (owner.get(o) || 'case') + '[' + o.geometry.type.replace('Geometry','') + ' c' + [c.x, c.y, c.z].map(v => v.toFixed(3)).join(',') + ' s' + [s.x, s.y, s.z].map(v => v.toFixed(3)).join(',') + ']'; };
    const pairsAt = (t, restSet) => { anim(t); CASE.updateMatrixWorld(true); const bx = new Map(); for (const o of all) if (vis(o)) bx.set(o, box(o));
      const out = []; const movers = all.filter(o => owner.has(o) && bx.has(o));
      for (const a of movers) { const ba = bx.get(a); for (const [c, bc] of bx) { if (c === a || owner.get(c) === owner.get(a)) continue; if (owner.has(c) && c.id < a.id && owner.has(a)) continue;
        if (!hit(ba, bc)) continue; const key = a.id + ':' + c.id; if (restSet && restSet.has(key)) continue; out.push([key, owner.get(a), name(c)]); } } return out; };
    const rest = new Set(pairsAt(B.loop + 0.75).map(x => x[0])); for (const k of [...rest]) { const [a, c] = k.split(':'); rest.add(c + ':' + a); }
    const log = {}; for (let t = 0; t < B.DUR; t += step) { for (const [, pa, pc] of pairsAt(t, rest)) { const k = pa + ' x ' + pc; (log[k] = log[k] || []).push(+t.toFixed(2)); } }
    return Object.entries(log).map(([k, ts]) => [k, ts.length, ts[0], ts[ts.length - 1]]).sort((a, b) => a[2] - b[2]); }, +(process.argv[2] || 1 / 30));
  const agg = {}; for (const r of res) { const k = r[0].split('[')[0]; agg[k] = agg[k] || [0, 1e9, 0]; agg[k][0] += r[1]; agg[k][1] = Math.min(agg[k][1], r[2]); agg[k][2] = Math.max(agg[k][2], r[3]); }
  for (const [k, a] of Object.entries(agg)) console.log('SUM', k.padEnd(28), 'frames', a[0], 't', a[1], '..', a[2]);
  if (process.env.V) for (const r of res) console.log(r[0].padEnd(60), 'frames', String(r[1]).padStart(3), ' t', r[2], '..', r[3]);
  console.log(res.length, 'colliding pairs'); await b.close(); srv.close(); })();
