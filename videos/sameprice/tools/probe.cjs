const { chromium } = require('playwright'); const http = require('http'); const fs = require('fs'); const path = require('path');
const root = path.resolve(__dirname, '..');
const srv = http.createServer((q, r) => { const f = path.join(root, decodeURIComponent(q.url.split('?')[0])); if (!fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'Content-Type': f.endsWith('.js') ? 'text/javascript' : f.endsWith('.html') ? 'text/html' : 'application/octet-stream' }); fs.createReadStream(f).pipe(r); }).listen(8752);
(async () => { const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }); const p = await b.newPage({ viewport: { width: 1200, height: 800 } });
  p.on('pageerror', e => console.log('PAGEERR', e.message));
  await p.goto('http://localhost:8752/tools/probe.html?f=' + process.argv[2]); await p.waitForFunction(() => window.__ready, null, { timeout: 240000 });
  fs.writeFileSync(path.join(__dirname, 'lab', 'probe_info.json'), JSON.stringify(await p.evaluate(() => window.__info), null, 0).replace(/},/g, '},\n'));
  for (const [i, az] of [0, Math.PI, Math.PI / 2].entries()) { await p.evaluate(a => window.view(a), az); fs.writeFileSync(path.join(__dirname, 'lab', 'probe' + i + '.png'), await p.screenshot()); }
  await b.close(); srv.close(); })();
