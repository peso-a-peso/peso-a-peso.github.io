const { chromium } = require('playwright'); const fs = require('fs');
(async () => {
  const b = await chromium.launch(); const ctx = await b.newContext({ acceptDownloads: true, viewport: { width: 390, height: 844 } }); const p = await ctx.newPage();
  const errs = []; p.on('pageerror', e => errs.push(e.message)); p.on('dialog', d => d.accept());
  await p.goto('http://127.0.0.1:8770/'); await p.waitForTimeout(600);
  await p.evaluate(() => { Object.assign(S.settings, { currency: 'ARS', onboarded: true, seen66: true, seen67: true, seenHome2: true }); sampleState(); const biz = newBook('business', 'Mi local', 'food'); S.books.push(biz); S.active = biz.id; sampleState(); S.active = S.books[0].id; save(); });
  await p.reload(); await p.waitForTimeout(600);
  const before = await p.evaluate(() => JSON.stringify(JSON.parse(localStorage.getItem('cuentasclaras.v2')).books.map(b => [b.name, b.tx.length, b.tx.reduce((s, t) => s + t.amount, 0).toFixed(2), b.goals.length, b.debts.length, b.groups.length, (b.products || []).length, (b.accts || []).length])));
  const [dl] = await Promise.all([p.waitForEvent('download'), p.evaluate(() => exportJson())]);
  const path = 'backup-test.json'; await dl.saveAs(path); console.log('archivo:', dl.suggestedFilename(), (fs.statSync(path).size / 1024).toFixed(0) + ' KB');
  // borrar todo y restaurar
  await p.evaluate(() => { localStorage.clear(); }); await p.reload(); await p.waitForTimeout(600);
  await p.evaluate(() => { Object.assign(S.settings, { onboarded: true, seen66: true, seen67: true, seenHome2: true }); document.querySelector('#onb') && (document.querySelector('#onb').hidden = true); save(); render(); });
  await p.setInputFiles('#impFile', path); await p.waitForTimeout(800);
  await p.evaluate(() => { const b = [...document.querySelectorAll('dialog[open] .btn.primary, #ask .btn.primary')].find(e => e.offsetParent); b && b.click(); }); await p.waitForTimeout(800);
  const after = await p.evaluate(() => JSON.stringify(JSON.parse(localStorage.getItem('cuentasclaras.v2')).books.map(b => [b.name, b.tx.length, b.tx.reduce((s, t) => s + t.amount, 0).toFixed(2), b.goals.length, b.debts.length, b.groups.length, (b.products || []).length, (b.accts || []).length])));
  console.log('antes  ', before); console.log('después', after); console.log(before === after ? 'COPIA OK: todo igual' : 'DIFERENCIA'); console.log('errores', errs);
  // archivo roto
  fs.writeFileSync('bad.json', '{"hola": 1'); await p.setInputFiles('#impFile', 'bad.json'); await p.waitForTimeout(500);
  console.log('archivo roto →', await p.evaluate(() => document.querySelector('.toast')?.textContent), '| datos intactos:', await p.evaluate(() => S.tx.length > 0));
  await b.close();
})();
