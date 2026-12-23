const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, colorScheme: 'light' }); const p = await ctx.newPage();
  const errs = []; p.on('pageerror', e => errs.push(e.message)); p.on('console', m => m.type() === 'error' && errs.push(m.text()));
  const bad = []; p.on('response', r => { if (r.status() >= 400) bad.push(r.status() + ' ' + r.url()); });
  await p.goto('http://127.0.0.1:8770/'); await p.waitForTimeout(1200);
  console.log('title', await p.title(), '| manifest', await p.evaluate(() => !!document.querySelector('link[rel=manifest]')));
  await p.screenshot({ path: 'gh-onb.png' });
  await p.evaluate(() => { Object.assign(S.settings, { currency: 'ARS', onboarded: true, seen66: true, seen67: true, seenHome2: true }); sampleState(); save(); });
  await p.reload(); await p.waitForTimeout(800);
  for (const t of ['home', 'tx', 'stats', 'settings']) { await p.evaluate(t => { R = { tab: t, sub: null }; render(); }, t); await p.waitForTimeout(250); }
  console.log('footer:', await p.evaluate(() => [...document.querySelectorAll('.note')].map(n => n.textContent).find(t => /Peso a Peso \d/.test(t))));
  await p.click('[data-a="privacy"]'); await p.waitForTimeout(400);
  console.log('privacy:', await p.evaluate(() => document.querySelector('dialog[open] h3').textContent + ' | legal=' + document.querySelector('dialog[open]').textContent.includes('Aviso legal') + ' | contacto=' + document.querySelector('dialog[open]').textContent.includes('Contacto')));
  await p.screenshot({ path: 'gh-priv.png' });
  await p.evaluate(() => document.querySelector('dialog[open]').close());
  await p.evaluate(() => { R = { tab: 'home', sub: null }; render(); }); await p.waitForTimeout(400); await p.screenshot({ path: 'gh-home.png' });
  const fonts = await p.evaluate(async () => { await document.fonts.ready; return [...document.fonts].filter(f => f.status === 'loaded').map(f => f.family + (f.style === 'italic' ? ' it' : '')); });
  console.log('fonts', [...new Set(fonts)]);
  const pr = await (await ctx.newPage()); await pr.goto('http://127.0.0.1:8770/privacidad.html'); console.log('privacidad.html', await pr.title());
  console.log('errores', errs.filter(e => !/dolarapi|bluelytics|argentinadatos|Failed to load resource/.test(e)), '| 4xx', bad.filter(u => !/dolarapi|bluelytics|argentinadatos/.test(u)));
  await b.close();
})();
