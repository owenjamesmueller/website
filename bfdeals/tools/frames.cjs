// node tools/frames.cjs 0.3,6,17 [tag] -> tools/shots/f_<t>.png + contact sheet tools/shots/sheet_<tag>.jpg (3D only, no overlays)
const { chromium } = require('playwright'), fs = require('fs'), path = require('path');
const ts = process.argv[2].split(',').map(Number), tag = process.argv[3] || 'frames', out = path.join(__dirname, 'shots'); fs.mkdirSync(out, { recursive: true });
(async () => { const srv = require('./serve.cjs')(8742);
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const p = await b.newPage({ viewport: { width: 1080, height: 1920 } }); p.on('pageerror', e => console.log('PAGEERR', e.message)); p.on('console', m => m.type() === 'error' && console.log('CONSOLE', m.text()));
  await p.goto('http://localhost:8742/tools/view.html'); await p.waitForFunction(() => window.__ready, null, { timeout: 600000 });
  const files = [];
  for (const t of ts) { await p.evaluate(t => window.__world.render(t), t); const f = path.join(out, `f_${t}.png`);
    fs.writeFileSync(f, await p.screenshot({ clip: { x: 0, y: 0, width: 1080, height: 1920 }, timeout: 180000 })); files.push(f); console.log('frame', t); }
  await b.close(); srv.close();
  require('child_process').execFileSync('python3', ['-c', `
import sys; from PIL import Image, ImageDraw
fs=sys.argv[2:]; n=len(fs); c=min(4,n); r=(n+c-1)//c; S=Image.new('RGB',(c*360,r*640))
for i,f in enumerate(fs):
  im=Image.open(f).convert('RGB').resize((360,640)); ImageDraw.Draw(im).text((8,8),f.split('f_')[-1][:-4],fill=(255,80,80)); S.paste(im,((i%c)*360,(i//c)*640))
S.save(sys.argv[1],quality=85)`, path.join(out, `sheet_${tag}.jpg`), ...files]); })();
