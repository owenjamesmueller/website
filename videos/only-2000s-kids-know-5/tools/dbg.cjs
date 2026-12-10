// node tools/dbg.cjs "<js expression using D = window.__world.__dbg>"  -> prints JSON result (scene must load)
const { chromium } = require('playwright'); const http = require('http'); const fs = require('fs'); const path = require('path');
const root = path.resolve(__dirname, '..');
const srv = http.createServer((q, r) => { let f = path.join(root, decodeURIComponent(q.url.split('?')[0])); if (!fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); }
  const ext = path.extname(f); r.writeHead(200, { 'Content-Type': ext === '.js' ? 'text/javascript' : ext === '.html' ? 'text/html' : 'application/octet-stream' }); fs.createReadStream(f).pipe(r); }).listen(8737);
(async () => { const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }); const p = await b.newPage({ viewport: { width: 1080, height: 1920 } });
  p.on('pageerror', e => console.log('PAGEERR', e.message)); p.on('console', m => { if (m.type() === 'error' || m.type() === 'warning') console.log('CONSOLE', m.text()); });
  await p.goto('http://localhost:8737/tools/collide.html'); await p.waitForFunction(() => window.__ready, null, { timeout: 300000 });
  console.log(await p.evaluate(src => { const D = window.__world.__dbg; return JSON.stringify(eval(src), null, 0); }, process.argv[2]));
  await b.close(); srv.close(); })();
