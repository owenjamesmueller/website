// node tools/qa/glblab.cjs out.jpg model1.glb [model2.glb ...]  -> 6 views per model (rows) on one sheet
const { chromium } = require('playwright'); const http = require('http'); const fs = require('fs'); const path = require('path'); const { execFileSync } = require('child_process');
const root = path.resolve(__dirname, '..', '..'); const [out, ...ms] = process.argv.slice(2);
const T = { '.js': 'text/javascript', '.html': 'text/html' };
const srv = http.createServer((q, r) => { const f = path.join(root, decodeURIComponent(q.url.split('?')[0])); if (!fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'Content-Type': T[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); }).listen(8752);
(async () => { const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }); const p = await b.newPage({ viewport: { width: 640, height: 640 } });
  p.on('pageerror', e => console.log('PAGEERR', e.message));
  await p.goto('http://localhost:8752/tools/qa/glblab.html'); await p.waitForFunction(() => window.__ready);
  const tmp = fs.mkdtempSync('/tmp/glblab'); const files = [];
  for (const [i, m] of ms.entries()) { const s = await p.evaluate(u => window.load(u), '/' + path.relative(root, path.resolve(m))); console.log(m, 'size', s.map(v => v.toFixed(3)).join(' x '));
    for (const [j, [az, el]] of [[0, 0], [35, 25], [90, 0], [180, 0], [0, 89], [-40, -30]].entries()) { await p.evaluate(([a, e]) => window.view(a, e), [az, el]); const f = `${tmp}/${i}_${j}.png`; fs.writeFileSync(f, await p.locator('#c').screenshot()); files.push(f); } }
  execFileSync('python3', ['-c', `import sys;from PIL import Image;fs=sys.argv[2:];n=len(fs)//6;W=320;im=Image.new('RGB',(W*6,W*n))
for k,f in enumerate(fs): a=Image.open(f).resize((W,W)); im.paste(a,((k%6)*W,(k//6)*W))
im.save(sys.argv[1],quality=88)`, out, ...files]);
  await b.close(); srv.close(); })();
