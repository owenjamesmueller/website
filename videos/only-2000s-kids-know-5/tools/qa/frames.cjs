// Quick 3D-only frames (no overlays) for checking: node tools/frames.cjs 0.5,3,9 [outdir] -> tools/shots/f_<t>.png + contact sheet
const { chromium } = require('playwright'); const http = require('http'); const fs = require('fs'); const path = require('path');
const root = path.resolve(__dirname, '..', '..'); const ts = process.argv[2].split(',').map(Number); const out = path.join(__dirname, process.argv[3] || 'shots');
const srv = http.createServer((q, r) => { let f = path.join(root, decodeURIComponent(q.url.split('?')[0])); if (!fs.existsSync(f)) { r.writeHead(404); return r.end(); }
  const ext = path.extname(f); r.writeHead(200, { 'Content-Type': ext === '.js' ? 'text/javascript' : ext === '.html' ? 'text/html' : ext === '.json' ? 'application/json' : 'application/octet-stream' }); fs.createReadStream(f).pipe(r); }).listen(8736);
(async () => { const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }); const p = await b.newPage({ viewport: { width: 1080, height: 1920 } });
  p.on('pageerror', e => console.log('PAGEERR', e.message)); p.on('console', m => { if (m.type() === 'error') console.log('CONSOLE', m.text()); });
  await p.goto('http://localhost:8736/tools/qa/collide.html'); await p.waitForFunction(() => window.__ready, null, { timeout: 300000 });
  fs.mkdirSync(out, { recursive: true });
  if (process.env.NOMB) await p.evaluate(() => { window.__world.__noMB = true; });
  for (const t of ts) { await p.evaluate(t => window.__world.render(t), t); await p.waitForTimeout(100);
    fs.writeFileSync(path.join(out, 'f_' + t + '.png'), await p.screenshot({ clip: { x: 0, y: 0, width: 1080, height: 1920 }, timeout: 120000 })); console.log('frame', t); }
  await b.close(); srv.close(); })();
