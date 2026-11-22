// node tools/heroshot.cjs [t] -> thumbnail/hero.png: assembled build, glass on, PC lights on, no UI, 3/4 hero camera (subject in the lower ~55 %)
const { chromium } = require('playwright'), fs = require('fs'), path = require('path');
const CAM = { p: [0.92, 0.62, 1.95], l: [-0.01, 0.43, 0.0] };
(async () => { const srv = require('./serve.cjs')(8746);
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const p = await b.newPage({ viewport: { width: 1080, height: 1920 } }); p.on('pageerror', e => console.log('PAGEERR', e.message));
  await p.goto('http://localhost:8746/tools/view.html'); await p.waitForFunction(() => window.__ready, null, { timeout: 600000 });
  await p.evaluate((C) => { const w = window.__world, B = w.__dbg.B; w.__forceOn = true; w.__shot = () => [C.p, C.l]; w.render(B.launch + 1.2); }, CAM);
  fs.writeFileSync(path.join(__dirname, '../thumbnail/hero.png'), await p.screenshot({ clip: { x: 0, y: 0, width: 1080, height: 1920 } }));
  await b.close(); srv.close(); console.log('thumbnail/hero.png'); })();
