// node tools/collide.cjs [step] -> lists every moving part that passes through the case, the glass or another part at a moment when
// the two don't touch in the assembled rest pose (B.loop + 0.2). Mesh-level AABBs. V=1 prints every hit time.
const { chromium } = require('playwright');
const step = Number(process.argv[2] || 0.04);
(async () => { const srv = require('./serve.cjs')(8743);
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const p = await b.newPage({ viewport: { width: 1080, height: 1920 } }); p.on('pageerror', e => console.log('PAGEERR', e.message));
  await p.goto('http://localhost:8743/tools/view.html'); await p.waitForFunction(() => window.__ready, null, { timeout: 600000 });
  const res = await p.evaluate(({ step, V }) => {
    const { P, B, anim, THREE } = window.__world.__dbg, movers = ['board', 'cpu', 'aio', 'ram1', 'ram2', 'gpu', 'psu', 'glass'], statics = ['case'];
    const groups = [...movers, ...statics];
    const meshes = {}; for (const k of groups) { meshes[k] = []; P[k].traverse(o => { if ((o.isMesh || o.isInstancedMesh) && o.geometry) meshes[k].push(o); }); }
    const vis = (m) => { let o = m; while (o) { if (!o.visible) return false; o = o.parent; } return true; };
    const desc = {}; const boxes = (k) => { const out = []; desc[k] = [];
      for (const m of meshes[k]) { if (!vis(m)) continue; const c = m.geometry.userData && m.geometry.userData.curve;
        if (c) { const r = m.geometry.parameters.radius; for (let i = 0; i <= 40; i++) { const q = c.getPointAt(i / 40).applyMatrix4(m.matrixWorld);   // tubes: sample along the curve
            out.push(new THREE.Box3(q.clone().addScalar(-r), q.clone().addScalar(r))); desc[k].push((m.name || 'tube') + '@' + i); } }
        else if (m.material && m.material.alphaMap) continue;                                    // perforated / cut-out panels: their box covers their holes
        else { out.push(new THREE.Box3().setFromObject(m).expandByScalar(-0.0004)); desc[k].push((m.name || m.geometry.type) + '#' + m.id); } }
      return out; };
    const shrink = (bx) => bx;
    const pairs = []; for (let i = 0; i < movers.length; i++) for (let j = i + 1; j < groups.length; j++) pairs.push([movers[i], groups[j]]);
    const hitSet = () => { const out = {}, B_ = {}; for (const k of groups) B_[k] = P[k].visible ? boxes(k) : [];
      for (const [a, c] of pairs) for (let i = 0; i < B_[a].length; i++) for (let j = 0; j < B_[c].length; j++) if (B_[a][i].intersectsBox(B_[c][j])) out[a + '|' + c + '|' + desc[a][i] + '|' + desc[c][j]] = 1; return out; };
    anim(B.loop + 0.2); P.case.updateMatrixWorld(true); for (const k of movers) P[k].updateMatrixWorld(true);
    const rest = hitSet(), log = {};
    for (let t = 0; t <= B.DUR; t += step) { anim(t); for (const k of groups) P[k].updateMatrixWorld(true);
      const h = hitSet(); for (const key of Object.keys(h)) if (!rest[key]) { const pk = key.split('|').slice(0, 2).join('|'); (log[pk] = log[pk] || []).push(+t.toFixed(2)); (log['~' + pk] = log['~' + pk] || new Set()).add(key.split('|').slice(2).join(' x ')); } }
    for (const k in log) if (k[0] === '~') log[k] = [...log[k]].slice(0, 4); return log; }, { step, V: !!process.env.V });
  const keys = Object.keys(res).filter(k => k[0] !== '~'); if (!keys.length) console.log('NO COLLISIONS');
  for (const k of keys) { const ts = [...new Set(res[k])]; console.log('SUM', k, ts.length + ' samples', ts[0] + '..' + ts[ts.length - 1], process.env.V ? ts.join(',') : '', '\n     e.g.', res['~' + k].join(' | ')); }
  await b.close(); srv.close(); })();
