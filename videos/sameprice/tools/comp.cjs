// Full composite stills (3D + overlays) without the snapshot timeout: node tools/comp.cjs 0.5,3,9 [outdir] -> tools/<outdir>/c_<t>.png
// Serves the project, injects the HyperFrames runtime into index.html, then window.__player.renderSeek(t) per frame.
const { chromium } = require('playwright'); const http = require('http'); const fs = require('fs'); const path = require('path'); const cp = require('child_process');
const root = path.resolve(__dirname, '..'); const ts = process.argv[2].split(',').map(Number); const out = path.join(__dirname, process.argv[3] || 'comp');
const RT = cp.execSync('find / -name hyperframe.runtime.iife.js -path "*hyperframes/dist*" 2>/dev/null | head -1').toString().trim();
const types = { '.js': 'text/javascript', '.html': 'text/html', '.json': 'application/json', '.css': 'text/css', '.woff2': 'font/woff2', '.png': 'image/png', '.jpg': 'image/jpeg', '.wav': 'audio/wav' };
const srv = http.createServer((q, r) => { const u = decodeURIComponent(q.url.split('?')[0]);
  if (u === '/__hfrt.js') { r.writeHead(200, { 'Content-Type': 'text/javascript' }); return fs.createReadStream(RT).pipe(r); }
  let f = path.join(root, u === '/' ? 'index.html' : u); if (!fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); }
  const ext = path.extname(f); r.writeHead(200, { 'Content-Type': types[ext] || 'application/octet-stream' });
  if (f.endsWith('index.html')) return r.end(fs.readFileSync(f, 'utf8').replace('</head>', '<script src="/__hfrt.js"></script></head>'));
  fs.createReadStream(f).pipe(r); }).listen(8741);
(async () => { const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required'] });
  const p = await b.newPage({ viewport: { width: 1080, height: 1920 } }); p.setDefaultTimeout(0);
  p.on('pageerror', e => console.log('PAGEERR', e.message));
  await p.goto('http://localhost:8741/'); await p.waitForFunction(() => window.__playerReady && window.__world && window.__world.render, null, { timeout: 600000 });
  await p.waitForTimeout(3000); fs.mkdirSync(out, { recursive: true });
  for (const t of ts) { await p.evaluate(async t => { const r = window.__player.renderSeek(t); if (r && r.then) await r; if (window.__hfWaitForSeekCompletion) await window.__hfWaitForSeekCompletion(); }, t);
    await p.waitForTimeout(400); fs.writeFileSync(path.join(out, 'c_' + t + '.png'), await p.screenshot({ timeout: 0 })); console.log('frame', t); }
  await b.close(); srv.close(); })();
