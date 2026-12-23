const { chromium } = require('playwright'); const fs = require('fs');
const AXE = fs.readFileSync(require.resolve('axe-core/axe.min.js'), 'utf8');
(async () => {
  const b = await chromium.launch(); const agg = {};
  // El estilo de la marca (bordo) y los otros que se pueden elegir en Ajustes, en claro y oscuro
  await Promise.all(['bordo', 'aurora', 'classic', 'noir', 'mineral'].flatMap(st => ['light', 'dark'].map(async theme => {
    const name = st + '-' + theme, p = await b.newPage({ viewport: { width: 390, height: 844 }, colorScheme: theme });
    await p.goto('http://127.0.0.1:8770/'); await p.waitForTimeout(600);
    await p.evaluate(([t, st]) => { Object.assign(S.settings, { currency: 'ARS', theme: t, style: st, bordo5: true, onboarded: true, seen66: true, seen67: true, seenHome2: true }); sampleState(); save(); }, [theme, st]);
    await p.reload(); await p.waitForTimeout(700); await p.addScriptTag({ content: AXE });
    const views = [['home', null], ['tx', null], ['stats', null], ['settings', null], ['settings', 'budgets'], ['settings', 'goals'], ['settings', 'groups']];
    for (const [t, sub] of views) {
      await p.evaluate(([t, sub]) => { R = { tab: t, sub, from: sub ? 'settings' : null }; render(); scrollTo(0, 0); }, [t, sub]); await p.waitForTimeout(900);
      const res = await p.evaluate(() => axe.run(document, { runOnly: ['wcag2a', 'wcag2aa'] }).then(r => r.violations.map(v => ({ id: v.id, impact: v.impact, help: v.help, n: v.nodes.length, ex: v.nodes.slice(0, 2).map(n => n.target.join(' ') + ' :: ' + (n.failureSummary || '').split('\n')[1]) }))));
      for (const v of res) { const k = v.id; agg[k] = agg[k] || { impact: v.impact, help: v.help, n: 0, where: new Set(), ex: v.ex }; agg[k].n += v.n; agg[k].where.add(name + ':' + (sub || t)); }
    }
    // el formulario de nuevo movimiento
    await p.evaluate(() => openTx()); await p.waitForTimeout(500);
    const res = await p.evaluate(() => axe.run(document.querySelector('dialog[open]'), { runOnly: ['wcag2a', 'wcag2aa'] }).then(r => r.violations.map(v => ({ id: v.id, impact: v.impact, help: v.help, n: v.nodes.length, ex: v.nodes.slice(0, 2).map(n => n.target.join(' ')) }))));
    for (const v of res) { const k = v.id; agg[k] = agg[k] || { impact: v.impact, help: v.help, n: 0, where: new Set(), ex: v.ex }; agg[k].n += v.n; agg[k].where.add(name + ':formulario'); }
    await p.close();
  })));
  if (!Object.keys(agg).length) console.log('sin problemas de accesibilidad');
  for (const [k, v] of Object.entries(agg)) console.log(`${v.impact.padEnd(8)} ${k} (${v.n}) — ${v.help}\n   en: ${[...v.where].join(', ')}\n   ej: ${v.ex.join(' || ').slice(0, 300)}`);
  await b.close();
})();
