const { chromium } = require('playwright');
const phrases = process.argv.slice(2);
(async () => {
  const b = await chromium.launch(); const p = await b.newPage();
  await p.goto('http://127.0.0.1:8770/'); await p.waitForTimeout(700);
  await p.evaluate(() => { Object.assign(S.settings, { currency: 'ARS', onboarded: true }); });
  for (const ph of phrases) console.log(ph.padEnd(42), JSON.stringify(await p.evaluate(x => { const r = parseQuick(x); return [r.type, r.amount, catById(r.catId).name, r.desc, r.date]; }, ph)));
  await b.close();
})();
