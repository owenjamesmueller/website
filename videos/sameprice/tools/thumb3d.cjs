// Clean hero render for the thumbnail (no overlays): node tools/thumb3d.cjs -> thumbnail/render.png
const { chromium } = require('playwright'); const http = require('http'); const fs = require('fs'); const path = require('path');
const root = path.resolve(__dirname, '..'); const s = { pos: [0, 0.1, 0.98], look: [0, 0.168, 0.0], fov: 24, t: 11.5 };
const srv = http.createServer((q, r) => { let f = path.join(root, decodeURIComponent(q.url.split('?')[0])); if (!fs.existsSync(f)) { r.writeHead(404); return r.end(); }
  const ext = path.extname(f); r.writeHead(200, { 'Content-Type': ext === '.js' ? 'text/javascript' : ext === '.html' ? 'text/html' : 'application/octet-stream' }); fs.createReadStream(f).pipe(r); }).listen(8739);
(async () => { const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }); const p = await b.newPage({ viewport: { width: 1080, height: 1920 } });
  p.on('pageerror', e => console.log('PAGEERR', e.message));
  await p.goto('http://localhost:8739/tools/collide.html'); await p.waitForFunction(() => window.__ready, null, { timeout: 300000 });
  await p.evaluate(s => { const w = window.__world; w.__noMB = true; w.__shot = (cam, tgt) => { cam.position.set(...s.pos); tgt.set(...s.look); cam.fov = s.fov; cam.updateProjectionMatrix(); }; w.render(s.t); }, s);
  await p.waitForTimeout(200); fs.writeFileSync(path.join(root, 'thumbnail', 'render.png'), await p.screenshot({ clip: { x: 0, y: 0, width: 1080, height: 1920 }, timeout: 120000 }));
  await b.close(); srv.close(); })();
