// node tools/thumbshot.cjs -> thumbnail/bfdeals_thumb.jpg (1080x1920) + a feed-size check (360x640)
const { chromium } = require('playwright'), path = require('path');
(async () => { const srv = require('./serve.cjs')(8747); const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1080, height: 1920 } });
  await p.goto('http://localhost:8747/thumbnail/thumb.html'); await p.evaluate(async () => { await document.fonts.ready; });
  const png = path.join(__dirname, '../thumbnail/thumb.png'); await p.screenshot({ path: png });
  await b.close(); srv.close();
  require('child_process').execFileSync('python3', ['-c', `from PIL import Image
im=Image.open('${png}').convert('RGB'); im.save('${path.join(__dirname, '../thumbnail/bfdeals_thumb.jpg')}', quality=92); im.resize((360,640), Image.LANCZOS).save('${path.join(__dirname, '../thumbnail/feed_check_360.jpg')}', quality=90)`]);
  console.log('thumbnail/bfdeals_thumb.jpg'); })();
