const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, locale: 'es-AR' }); const p = await ctx.newPage();
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto('http://127.0.0.1:8770/'); await p.waitForTimeout(800);
  await p.evaluate(() => { Object.assign(S.settings, { currency: 'ARS', onboarded: true, seen66: true, seen67: true, seenHome2: true }); S.tx.push({ id: 'x1', type: 'expense', amount: 100, catId: S.cats[0].id, desc: '', date: today(), tags: [], pay: '' }); save(); });
  await p.reload(); await p.waitForTimeout(800);
  await p.fill('#qIn', 'cobré el sueldo 850000'); await p.press('#qIn', 'Enter'); await p.waitForTimeout(800);
  console.log('tx', await p.evaluate(() => S.tx.map(t => t.type + ' ' + t.amount)));
  await p.close(); const p2 = await ctx.newPage(); await p2.goto('http://127.0.0.1:8770/'); await p2.waitForTimeout(900);
  console.log('tras volver:', await p2.evaluate(() => S.tx.map(t => t.type + ' ' + t.amount)), errs);
  await b.close();
})();
