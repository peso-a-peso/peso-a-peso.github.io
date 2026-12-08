const { chromium, devices } = require('playwright');
(async () => {
  const b = await chromium.launch();
  // 1) instalable en compu (Chrome/Edge)
  const c = await b.newContext({ viewport: { width: 1366, height: 768 } }); const p = await c.newPage();
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto('http://localhost:8770/'); await p.waitForTimeout(1500);
  const cdp = await c.newCDPSession(p);
  console.log('instalable:', JSON.stringify(await cdp.send('Page.getInstallabilityErrors')));
  console.log('manifest:', JSON.stringify((await cdp.send('Page.getAppManifest')).errors));
  await p.evaluate(async () => { await navigator.serviceWorker.register('sw.js'); await navigator.serviceWorker.ready; }); await p.reload(); await p.waitForTimeout(800); console.log('sw activo:', await p.evaluate(() => !!navigator.serviceWorker.controller));
  await p.evaluate(() => { Object.assign(S.settings, { onboarded: true, seen66: true, seen67: true, seenHome2: true }); sampleState(); const biz = newBook('business', 'Mi local', 'food'); S.books.push(biz); S.active = biz.id; sampleState(); save(); });
  await p.reload(); await p.waitForTimeout(800);
  for (const t of ['home', 'tx', 'stats']) { await p.evaluate(t => { document.querySelectorAll('dialog[open]').forEach(d => d.close()); R = { tab: t, sub: null }; render(); }, t); await p.waitForTimeout(300); await p.screenshot({ path: `desk-${t}.png` }); }
  await p.evaluate(() => document.querySelector('[data-a="add"],#fab,.fab')?.click()); await p.waitForTimeout(400); await p.screenshot({ path: 'desk-add.png' });
  // offline tras instalar
  await c.setOffline(true); await p.reload(); await p.waitForTimeout(800); console.log('offline ok:', await p.evaluate(() => typeof S === 'object' && S.books.length));
  console.log('errores escritorio', errs);
  // 2) iPhone Safari vs pantalla de inicio
  const ic = await b.newContext({ ...devices['iPhone 13'], deviceScaleFactor: 1 }); const ip = await ic.newPage();
  await ip.goto('http://localhost:8770/'); await ip.waitForTimeout(800);
  await ip.evaluate(() => { Object.assign(S.settings, { onboarded: true, seen66: true, seen67: true, seenHome2: true }); save(); }); await ip.reload(); await ip.waitForTimeout(700);
  await ip.screenshot({ path: 'ios-safari.png' });
  console.log('aviso iPhone:', await ip.evaluate(() => document.querySelector('.store-tip')?.innerText.replace(/\s+/g, ' ')));
  await b.close();
})();
