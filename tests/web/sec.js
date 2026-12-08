const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 390, height: 844 } });
  let fired = [];
  await p.exposeFunction('__pwn', w => fired.push(w));
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto('http://127.0.0.1:8770/'); await p.waitForTimeout(700);
  // Texto malicioso en todos los campos que escribe una persona
  const X = n => `<img src=x onerror=__pwn('${n}')>"'><svg onload=__pwn('${n}s')>`;
  await p.evaluate(X0 => { const X = n => X0.replace(/NAME/g, n);
    Object.assign(S.settings, { currency: 'ARS', onboarded: true, seen66: true, seen67: true, seenHome2: true }); sampleState();
    S.book.name = X('book');
    S.cats.forEach((c, i) => { c.name = X('cat' + i); });
    S.tx.slice(0, 30).forEach((t, i) => { t.desc = X('tx' + i); t.tags = [X('tag' + i).replace(/\s/g, '')]; });
    S.goals.forEach((g, i) => { g.name = X('goal' + i); });
    S.debts.forEach((d, i) => { d.who = X('debt' + i); d.note = X('dnote' + i); });
    S.groups.forEach((g, i) => { g.name = X('grp' + i); g.members.forEach((m, j) => m.name = X('mem' + i + j)); g.exps.forEach((e, j) => e.desc = X('gexp' + i + j)); });
    S.accts.forEach((a, i) => { a.name = X('acct' + i); });
    S.rec.forEach((r, i) => { r.desc = X('rec' + i); });
    save(); }, X('NAME'));
  await p.reload(); await p.waitForTimeout(800);
  const views = await p.evaluate(() => [...Object.keys(SCREENS).map(t => [t, null]), ...Object.keys(SUBS).map(s => ['settings', s])]);
  for (const [t, sub] of views) {
    await p.evaluate(([t, sub]) => { if (sub === 'group') GID = (S.groups[0] || {}).id; R = { tab: t, sub, from: sub ? 'settings' : null }; render(); }, [t, sub]);
    await p.waitForTimeout(150);
    // abrir algunas hojas de detalle
    const n = await p.evaluate(() => document.querySelectorAll('#screen [data-a][data-id]').length);
    for (let i = 0; i < Math.min(n, 4); i++) { await p.evaluate(i => document.querySelectorAll('#screen [data-a][data-id]')[i]?.click(), i); await p.waitForTimeout(150); await p.evaluate(() => document.querySelectorAll('dialog[open]').forEach(d => d.close())); }
  }
  // Historias y compartir
  await p.evaluate(() => { R = { tab: 'stats', sub: null }; render(); }); await p.evaluate(() => document.querySelector('[data-a="story"]')?.click()); await p.waitForTimeout(800);
  console.log('pantallas', views.length, '| código inyectado que se ejecutó:', [...new Set(fired)].slice(0, 20), '| errores:', errs.slice(0, 5));
  await b.close();
})();
