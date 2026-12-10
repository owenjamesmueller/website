// Isolated GPU views from every side (matches the official photo angles) -> tools/shots/gpu_<name>.png + a contact sheet
const { chromium } = require('playwright'); const http = require('http'); const fs = require('fs'); const path = require('path');
const root = path.resolve(__dirname, '..');
const srv = http.createServer((q, r) => { let f = path.join(root, decodeURIComponent(q.url.split('?')[0])); if (!fs.existsSync(f)) { r.writeHead(404); return r.end(); }
  const ext = path.extname(f); r.writeHead(200, { 'Content-Type': ext === '.js' ? 'text/javascript' : ext === '.html' ? 'text/html' : ext === '.json' ? 'application/json' : 'application/octet-stream' }); fs.createReadStream(f).pipe(r); }).listen(8734);
const C = [-0.057, 0.245, -0.02];
const V = { front: [[0, -1.05, 0.0], [0, 0, 1]], back: [[0, 1.05, 0], [0, 0, -1]], q34: [[0.3, -0.85, 0.45], [0, 0, 1]], q34low: [[0.3, -0.9, -0.35], [0, 0, 1]],
  top: [[0, 0.02, 1.05], [0, 1, 0]], bottom: [[0, -0.02, -1.05], [0, -1, 0]], bracket: [[-0.55, -0.12, 0.05], [0, 0, 1]], end: [[0.6, -0.12, 0.05], [0, 0, 1]] };
(async () => { const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }); const p = await b.newPage({ viewport: { width: 1080, height: 1920 } });
  p.on('pageerror', e => console.log('PAGEERR', e.message));
  await p.goto('http://localhost:8734/tools/collide.html'); await p.waitForFunction(() => window.__ready, null, { timeout: 180000 });
  fs.mkdirSync(path.join(__dirname, 'shots'), { recursive: true });
  const want = process.argv.slice(2).length ? process.argv.slice(2) : Object.keys(V);
  for (const n of want) { const [off, up] = V[n];
    await p.evaluate(({ C, off, up }) => { const w = window.__world, { P, scene, THREE } = w.__dbg;
      if (!w.__gl) { w.__gl = new THREE.DirectionalLight(0xffffff, 1.2); scene.add(w.__gl); scene.add(w.__gl.target); }
      w.__gl.position.set(C[0] + off[0] * 2 + 0.2, C[1] + off[1] * 2 + 0.3, C[2] + off[2] * 2 + 0.3); w.__gl.target.position.set(...C);
      w.__afterAnim = () => { scene.children.forEach(c => { if (c !== P.case && !c.isLight && c !== w.__gl.target) c.visible = false; });
        P.case.children.forEach(c => { c.visible = c === P.gpu; }); };
      w.__shot = (cam, tgt) => { cam.up.set(...up); cam.position.set(C[0] + off[0], C[1] + off[1], C[2] + off[2]); tgt.set(...C); cam.fov = 34; };
      w.render(0.4); }, { C, off, up });
    await p.waitForTimeout(150);
    fs.writeFileSync(path.join(__dirname, 'shots', 'gpu_' + n + '.png'), await p.screenshot({ clip: { x: 0, y: 0, width: 1080, height: 1920 }, timeout: 120000 })); console.log('shot', n); }
  await b.close(); srv.close(); })();
