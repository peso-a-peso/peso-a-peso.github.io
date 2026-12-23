const { chromium, devices } = require('playwright');
(async () => {
  const b = await chromium.launch(); const errs = [];
  const prep = async p => { p.on('pageerror', e => errs.push(e.message)); await p.goto('http://127.0.0.1:8770/'); await p.waitForTimeout(500); await p.evaluate(() => { Object.assign(S.settings, { onboarded: true, cookieOk: true, seen66: true, seen67: true, seenHome2: true }); sampleState(); save(); }); await p.reload(); await p.waitForTimeout(700); };
  // Android en Chrome
  const a = await (await b.newContext({ ...devices['Pixel 7'], deviceScaleFactor: 1 })).newPage(); await prep(a);
  console.log('android:', await a.evaluate(() => document.querySelector('.store-tip')?.innerText.replace(/\s+/g, ' ').slice(0, 90)), await a.evaluate(() => document.querySelector('.store-tip a')?.href));
  await a.screenshot({ path: 'b-android.png' });
  await a.evaluate(() => document.querySelector('[data-a=apktipoff]').click()); await a.waitForTimeout(200);
  console.log('android tras "seguir en la web":', await a.evaluate(() => !!document.querySelector('.store-tip')));
  // Compu: Chrome dispara beforeinstallprompt
  const c = await (await b.newContext({ viewport: { width: 1366, height: 768 } })).newPage(); await prep(c);
  await c.evaluate(() => navigator.serviceWorker.register('sw.js')); await c.waitForTimeout(3000);
  let t = await c.evaluate(() => document.querySelector('.store-tip')?.innerText.replace(/\s+/g, ' ').slice(0, 60));
  if (!t) { await c.evaluate(() => { const e = new Event('beforeinstallprompt'); e.prompt = () => { window.__prompted = true; }; e.userChoice = Promise.resolve({ outcome: 'accepted' }); window.dispatchEvent(e); }); await c.waitForTimeout(200); t = '(simulado) ' + await c.evaluate(() => document.querySelector('.store-tip')?.innerText.replace(/\s+/g, ' ').slice(0, 60)); }
  console.log('compu:', t); await c.screenshot({ path: 'b-pc.png' });
  await c.evaluate(() => document.querySelector('[data-a=pcinstall]').click()); await c.waitForTimeout(300);
  console.log('compu tras instalar: aviso sigue?', await c.evaluate(() => !!document.querySelector('.store-tip')), 'pidió instalar:', await c.evaluate(() => window.__prompted ?? 'real'));
  // iPhone sigue igual
  const i = await (await b.newContext({ ...devices['iPhone 13'], deviceScaleFactor: 1 })).newPage(); await prep(i);
  console.log('iphone:', await i.evaluate(() => document.querySelector('.store-tip')?.innerText.slice(0, 40)));
  // Etiquetas para WhatsApp
  console.log('og:', await i.evaluate(() => [...document.querySelectorAll('meta[property^=og]')].map(m => m.content).join(' | ').slice(0, 200)));
  console.log('errores', errs); await b.close();
})();
