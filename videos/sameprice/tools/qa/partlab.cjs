// usage: node tools/partlab.cjs views.json  -> tools/lab/<name>.png ; views = [{name, part, az, el, dist, fov, rot, look, bg, exp, ref}]
// with "ref": path to a reference photo, writes a side-by-side tools/lab/<name>_vs.jpg (render left, photo right)
const { chromium } = require('playwright'); const http = require('http'); const fs = require('fs'); const path = require('path'); const { execFileSync } = require('child_process');
const root = path.resolve(__dirname, '..', '..'); const views = JSON.parse(fs.readFileSync(process.argv[2]));
const T = { '.js': 'text/javascript', '.html': 'text/html', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg', '.woff2': 'font/woff2', '.hdr': 'application/octet-stream' };
const srv = http.createServer((q, r) => { const f = path.join(root, decodeURIComponent(q.url.split('?')[0])); if (!fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'Content-Type': T[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); }).listen(8741);
(async () => { const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }); const p = await b.newPage({ viewport: { width: 960, height: 720 } });
  p.on('pageerror', e => console.log('PAGEERR', e.message)); p.on('console', m => { if (m.type() === 'error') console.log('ERR', m.text()); });
  await p.goto('http://localhost:8741/tools/qa/partlab.html'); await p.waitForFunction(() => window.__ready, null, { timeout: 240000 });
  const out = path.join(__dirname, 'lab'); fs.mkdirSync(out, { recursive: true });
  for (const v of views) { await p.evaluate(v => window.shot(v), v); const f = path.join(out, v.name + '.png'); fs.writeFileSync(f, await p.locator('#c').screenshot()); console.log('lab', v.name);
    if (v.ref) execFileSync('python3', ['-I', path.join(__dirname, 'sbs.py'), f, path.join(root, v.ref), path.join(out, v.name + '_vs.jpg')]); }
  await b.close(); srv.close(); })();
