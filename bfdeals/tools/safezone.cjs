// node tools/safezone.cjs -> mounts each composition (real fonts), steps its timeline every 0.1 s and lists any visible element
// outside the safe zone: top 168 px, readable text below 1330 px, right edge 940 px, side margins >= 60 px.
const { chromium } = require('playwright'), fs = require('fs'), path = require('path');
(async () => { const srv = require('./serve.cjs')(8745);
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1080, height: 1920 } }); p.on('pageerror', e => console.log('PAGEERR', e.message));
  const comps = ['tracker', 'cards', 'captions'], beats = fs.readFileSync(path.join(__dirname, '../assets/beats.js'), 'utf8');
  const bad = {};
  for (const c of comps) {
    const tpl = fs.readFileSync(path.join(__dirname, '../compositions', c + '.html'), 'utf8').replace(/^\s*<template>|<\/template>\s*$/g, '');
    await p.goto('http://localhost:8745/tools/collide-blank'); 
    await p.setContent(`<!doctype html><html><head><base href="http://localhost:8745/"><script src="https://cdn.jsdelivr.net/npm/gsap@3.15.0/dist/gsap.min.js"></script><script>${beats}</script>
      <style>body{margin:0;width:1080px;height:1920px;position:relative;background:#000}</style></head><body><div style="position:absolute;inset:0">${tpl}</div></body></html>`, { waitUntil: 'networkidle' });
    await p.evaluate(async () => { await document.fonts.ready; });
    const res = await p.evaluate((c) => { const tl = window.__timelines[c], B = window.BEATS, out = [];
      const els = [...document.querySelectorAll('#root *')].filter(e => e.children.length === 0 || e.classList.contains('card') || e.classList.contains('plate'));
      for (let t = 0; t <= B.DUR; t += 0.1) { tl.seek(t, false);
        for (const e of els) { let o = e, vis = true; while (o && o !== document.body) { const cs = getComputedStyle(o); if (cs.display === 'none' || cs.visibility === 'hidden' || +cs.opacity < 0.05) { vis = false; break; } o = o.parentElement; }
          // clip elements with data-start/duration: only while active
          const clip = e.closest('.clip'); if (clip && clip.dataset.start && (t < +clip.dataset.start || t > +clip.dataset.start + +clip.dataset.duration)) vis = false;
          if (!vis) continue; const r = e.getBoundingClientRect(); if (!r.width || !r.height) continue;
          const txt = (e.textContent || '').trim(); const why = [];
          if (r.top < 168) why.push('top ' + r.top.toFixed(0)); if (r.right > 940.5) why.push('right ' + r.right.toFixed(0)); if (r.left < 59.5) why.push('left ' + r.left.toFixed(0));
          if (txt && r.bottom > 1330) why.push('bottom ' + r.bottom.toFixed(0));
          if (why.length) out.push([t.toFixed(1), (e.id || e.className || e.tagName) + ' "' + txt.slice(0, 30) + '"', why.join(' ')]); } }
      return out; }, c);
    for (const [t, el, why] of res) { const k = c + ' ' + el + ' ' + why.replace(/\d+/g, 'N'); (bad[k] = bad[k] || { t: [], why }).t.push(t); }
  }
  const ks = Object.keys(bad); if (!ks.length) console.log('SAFE ZONE OK');
  for (const k of ks) console.log(k.replace(/ \w+ N.*$/, ''), '|', bad[k].why, '| t =', bad[k].t[0] + '..' + bad[k].t[bad[k].t.length - 1]);
  await b.close(); srv.close(); })();
