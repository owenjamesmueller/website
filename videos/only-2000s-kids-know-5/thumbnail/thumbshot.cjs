const { chromium } = require('playwright');
(async () => { const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1080, height: 1920 } });
  await p.goto('file://' + require("path").resolve(__dirname) + '/thumb.html'); await p.waitForTimeout(800); await p.evaluate(() => document.fonts.ready);
  await p.screenshot({ path: '' + require("path").resolve(__dirname) + '/thumbnail_1080x1920.png' }); await b.close(); })();
