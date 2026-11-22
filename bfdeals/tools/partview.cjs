// node tools/partview.cjs <part> [views] -> tools/shots/pv_<part>.jpg (contact sheet of 8 sides). views: "az,el;az,el" in degrees
const { chromium } = require('playwright'), fs = require('fs'), path = require('path');
const part = process.argv[2], out = path.join(__dirname, 'shots'); fs.mkdirSync(out, { recursive: true });
const V = (process.argv[3] || '0,10;45,25;90,10;135,20;180,10;225,25;270,10;0,85').split(';').map(s => s.split(',').map(Number));
(async () => { const srv = require('./serve.cjs')(8741);
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const p = await b.newPage({ viewport: { width: 1080, height: 1920 } }); p.on('pageerror', e => console.log('PAGEERR', e.message)); p.on('console', m => m.type() === 'error' && console.log('CONSOLE', m.text()));
  await p.goto(`http://localhost:8741/tools/view.html?part=${part}`); await p.waitForFunction(() => window.__ready, null, { timeout: 300000 });
  const files = [];
  for (const [az, el] of V) { await p.evaluate(([a, e]) => window.__view(a * Math.PI / 180, e * Math.PI / 180), [az, el]);
    const f = path.join(out, `pv_${part}_${az}_${el}.png`); fs.writeFileSync(f, await p.screenshot({ clip: { x: 0, y: 380, width: 1080, height: 1160 } })); files.push(f); }
  await b.close(); srv.close();
  require('child_process').execFileSync('python3', ['-c', `
import sys; from PIL import Image
fs=sys.argv[2:]; S=Image.new('RGB',(4*540,2*580))
for i,f in enumerate(fs): S.paste(Image.open(f).resize((540,580)),((i%4)*540,(i//4)*580))
S.save(sys.argv[1],quality=85)`, path.join(out, `pv_${part}.jpg`), ...files]);
  console.log('wrote', path.join(out, `pv_${part}.jpg`)); })();
