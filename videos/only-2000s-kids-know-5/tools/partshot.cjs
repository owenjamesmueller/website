// Renders isolated beauty shots of single parts for side-by-side checks against the reference photos.
// usage: node tools/partshot.cjs shots.json  -> writes tools/shots/<name>.png
const { chromium } = require('playwright'); const http = require('http'); const fs = require('fs'); const path = require('path');
const root = path.resolve(__dirname, '..'); const shots = JSON.parse(fs.readFileSync(process.argv[2]));
const srv = http.createServer((q, r) => { let f = path.join(root, decodeURIComponent(q.url.split('?')[0])); if (!fs.existsSync(f)) { r.writeHead(404); return r.end(); }
  const ext = path.extname(f); r.writeHead(200, { 'Content-Type': ext === '.js' ? 'text/javascript' : ext === '.html' ? 'text/html' : ext === '.json' ? 'application/json' : 'application/octet-stream' }); fs.createReadStream(f).pipe(r); }).listen(8732);
(async () => { const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }); const p = await b.newPage({ viewport: { width: 1080, height: 1920 } });
  p.on('pageerror', e => console.log('PAGEERR', e.message));
  await p.goto('http://localhost:8732/tools/collide.html'); await p.waitForFunction(() => window.__ready, null, { timeout: 180000 });
  fs.mkdirSync(path.join(__dirname, 'shots'), { recursive: true });
  for (const s of shots) {
    await p.evaluate((s) => { const w = window.__world, { P, THREE } = w.__dbg;
      const keep = new Set(s.only || []); for (const [k, v] of Object.entries(P)) if (v && v.isObject3D && k !== 'case') v.userData._hide = keep.size && !keep.has(k);
      w.__shot = (cam, tgt) => { cam.position.set(...s.pos); tgt.set(...s.look); if (s.fov) { cam.fov = s.fov; cam.updateProjectionMatrix(); } };
      w.__hideCase = !!s.hideCase;
      w.render(s.t ?? 0.5);
      // hide after render positions are set, then render again
      for (const [k, v] of Object.entries(P)) if (v && v.isObject3D && k !== 'case' && v.userData._hide) v.visible = false;
      if (s.hideCase) P.case.children.forEach(c => { if (!Object.values(P).includes(c)) c.visible = false; });
      w.__dbg.composerRender ? w.__dbg.composerRender() : null; }, s);
    // render once more with visibility kept: patch render to re-apply hides
    await p.evaluate((s) => { const w = window.__world, { P } = w.__dbg; const orig = w.render; const hideAll = () => { for (const [k, v] of Object.entries(P)) if (v && v.isObject3D && k !== 'case' && v.userData._hide) v.visible = false;
        if (s.hideCase) P.case.children.forEach(c => { if (!Object.values(P).includes(c)) c.visible = false; }); };
      const sc = w.__dbg.scene; sc.children.forEach(c => { if (c.isMesh && c !== P.case) c.visible = !s.isolate; });
      w.__afterAnim = hideAll; w.render(s.t ?? 0.5); }, s);
    await p.waitForTimeout(200);
    const buf = await p.screenshot({ clip: { x: 0, y: 0, width: 1080, height: 1920 }, timeout: 120000 }); fs.writeFileSync(path.join(__dirname, 'shots', s.name + '.png'), buf); console.log('shot', s.name);
    await p.evaluate(() => { const w = window.__world, { P } = w.__dbg; w.__afterAnim = null; P.case.traverse(o => { if (o.userData) {} }); P.case.children.forEach(c => c.visible = true); for (const v of Object.values(P)) if (v && v.isObject3D) v.visible = true; });
  }
  await b.close(); srv.close(); })();
