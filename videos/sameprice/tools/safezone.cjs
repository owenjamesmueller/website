// Measures every caption (and every card / label plate) with the real fonts and checks the Shorts safe zone:
// top >= 168, bottom <= 1330, left >= 60, right <= 940. usage: node tools/safezone.cjs
const { chromium } = require('playwright'); const fs = require('fs'); const path = require('path');
const root = path.resolve(__dirname, '..'), Z = { top: 168, bottom: 1330, left: 60, right: 940 };
(async () => { const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1080, height: 1920 } });
  const tpl = f => fs.readFileSync(path.join(root, 'compositions', f), 'utf8').replace(/^[\s\S]*?<template>/, '').replace(/<\/template>[\s\S]*$/, '').replace(/<script>[\s\S]*?<\/script>/g, '');
  const html = `<!doctype html><html><head><base href="file://${root}/"><style>html,body{margin:0;width:1080px;height:1920px;position:relative}</style></head><body>
    <div id="caps" style="position:absolute;inset:0">${tpl('captions.html')}</div><div style="position:absolute;inset:0">${tpl('cards.html')}</div><div style="position:absolute;inset:0">${tpl('tracker.html')}</div></body></html>`;
  fs.writeFileSync(path.join(root, 'tools/_safe.html'), html); await p.goto('file://' + path.join(root, 'tools/_safe.html'));
  await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(400);
  const res = await p.evaluate((Z) => [...document.querySelectorAll('.cap')].map(c => { c.style.opacity = 1;
    const pl = c.querySelector('.cap-plate').getBoundingClientRect(); const txt = c.innerText.trim();
    const bad = []; if (pl.top < Z.top) bad.push('top'); if (pl.bottom > Z.bottom) bad.push('bottom'); if (pl.left < Z.left) bad.push('left ' + pl.left.toFixed(0)); if (pl.right > Z.right) bad.push('right ' + pl.right.toFixed(0));
    return { id: c.id, txt, l: Math.round(pl.left), r: Math.round(pl.right), t: Math.round(pl.top), b: Math.round(pl.bottom), w: Math.round(pl.width), bad }; }), Z);
  const more = await p.evaluate((Z) => [...document.querySelectorAll('.card, #tr-budget, #tr-steps .tr-seg, #tr-handle, .tr-name')].map(c => { c.style.opacity = 1; const r = c.getBoundingClientRect(), bad = [];
    if (r.top < Z.top) bad.push('top ' + r.top.toFixed(0)); if (r.bottom > Z.bottom) bad.push('bottom ' + r.bottom.toFixed(0)); if (r.left < Z.left) bad.push('left ' + r.left.toFixed(0)); if (r.right > Z.right) bad.push('right ' + r.right.toFixed(0));
    return { id: c.id || c.className, txt: c.innerText.trim().slice(0, 40).replace(/\s+/g, ' '), l: Math.round(r.left), r: Math.round(r.right), t: Math.round(r.top), b: Math.round(r.bottom), w: Math.round(r.width), bad }; }), Z);
  res.push(...more);
  for (const r of res) console.log((r.bad.length ? 'OUT ' : 'ok  ') + r.id.padEnd(7) + ` x ${r.l}-${r.r} (w ${r.w})  y ${r.t}-${r.b}  ` + r.txt + (r.bad.length ? '  <-- ' + r.bad.join(', ') : ''));
  console.log(res.filter(r => r.bad.length).length, 'elements outside the safe zone'); fs.unlinkSync(path.join(root, 'tools/_safe.html')); await b.close(); })();
