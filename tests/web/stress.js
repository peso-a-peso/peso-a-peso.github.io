// Prueba de estrés de Peso a Peso. Uso: node stress.js <puerto> [fase]
const { chromium } = require('playwright');
const PORT = process.argv[2], ONLY = process.argv[3];
const URL = `http://127.0.0.1:${PORT}/`;
const KEY = 'cuentasclaras.v2';
const R = {}; const log = (k, v) => { R[k] = v; console.log(k, '→', typeof v === 'string' ? v : JSON.stringify(v)); };

async function fresh(b, opts = {}) {
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, locale: 'es-AR', ...opts });
  const p = await ctx.newPage(); const errs = [];
  p.on('pageerror', e => errs.push(process.env.STACK ? e.stack.slice(0, 600) : e.message.slice(0, 200)));
  p.on('console', m => { if (m.type() === 'error' && !/favicon|Failed to load|net::|dolarapi|bluelytics|argentinadatos/i.test(m.text())) errs.push('console: ' + m.text().slice(0, 200)); });
  p.on('dialog', d => d.accept());
  await p.goto(URL); await p.waitForTimeout(500);
  return { ctx, p, errs };
}
const seed = p => p.evaluate(() => { Object.assign(S.settings, { onboarded: true, seen66: true, seen67: true, seenHome2: true }); sampleState(); const biz = newBook('business', 'Mi local', 'food'); S.books.push(biz); S.active = biz.id; sampleState(); S.active = S.books[0].id; save(); });

const phases = {
  // 1. Montañas de datos: cuánto aguanta antes de trabarse
  async volumen(b) {
    const { p, errs, ctx } = await fresh(b); await seed(p);
    for (const N of [10000, 30000, 60000, 100000]) {
      const r = await p.evaluate(N => {
        const base = S.book.tx.slice(); const out = [];
        for (let i = 0; i < N; i++) { const t = base[i % base.length]; out.push({ ...t, id: 'v' + i, date: new Date(Date.now() - (i % 1825) * 864e5).toISOString().slice(0, 10), desc: (t.desc || 'x') + ' ' + i }); }
        S.book.tx = out; Store.warned = false;
        let a = performance.now(); save(); const tSave = performance.now() - a;
        const saved = (localStorage.getItem('cuentasclaras.v2') || '').length;
        const tm = {}; for (const tab of ['home', 'tx', 'stats', 'settings']) { a = performance.now(); R = { tab, sub: null }; render(); tm[tab] = Math.round(performance.now() - a); }
        a = performance.now(); const q = document.querySelector('#screen input[type=search], #screen .search input'); let tSearch = null;
        if (q) { R = { tab: 'tx', sub: null }; render(); const s = document.querySelector('#screen input[type=search], #screen .search input'); s.value = 'Super'; s.dispatchEvent(new Event('input', { bubbles: true })); tSearch = Math.round(performance.now() - a); }
        return { MB: +(JSON.stringify(S).length / 1048576).toFixed(1), guardadoOK: saved === JSON.stringify(S).length, msGuardar: Math.round(tSave), msPantallas: tm, msBuscar: tSearch };
      }, N);
      await p.waitForTimeout(700);
      const toast = await p.evaluate(() => [...document.querySelectorAll('.toast')].map(t => t.textContent).join(' | '));
      log(`volumen ${N} movimientos`, { ...r, aviso: toast || null });
    }
    // recarga con lo que haya quedado guardado
    const t0 = Date.now(); await p.reload(); await p.waitForTimeout(300); const n = await p.evaluate(() => S.books.reduce((a, b) => a + b.tx.length, 0));
    log('volumen: abrir de nuevo', { ms: Date.now() - t0, movimientosCargados: n });
    log('volumen errores', errs); await ctx.close();
  },

  // 2. Mono loco: miles de toques y textos al azar por toda la app
  async mono(b) {
    for (const [name, opts] of [['tel-chico', { viewport: { width: 320, height: 568 } }], ['compu', { viewport: { width: 1366, height: 768 }, hasTouch: false }]]) {
      const { p, errs, ctx } = await fresh(b, opts); await seed(p);
      const junk = ['', '0', '-500', '1e309', '99999999999999', 'NaN', '<img src=x onerror=alert(1)>', '😀💸🔥'.repeat(20), 'a'.repeat(5000), '12,5', '1.000.000,50', 'super 2000 ayer', 'me pagaron 50 lucas', '   ', "'; DROP TABLE x;--", '٣٤٥', '‮9999'];
      let acts = 0, stuck = 0; const t0 = Date.now();
      let rnd = 12345; const rand = n => { rnd = (rnd * 1103515245 + 12345) % 2147483648; return rnd % n; };
      while (acts < 3000 && Date.now() - t0 < 240000) {
        acts++;
        const r = rand(10);
        try {
          if (r < 6) { // tocar algo visible
            const n = await p.evaluate(() => { const els = [...document.querySelectorAll('button, [data-a], a:not([href]), a[href^="#"], input[type=checkbox], input[type=radio], select, summary')].filter(e => { const r = e.getBoundingClientRect(); return r.width && r.height && !e.closest('[hidden]') && !/^(wipe|reset|download|share|export|backup|lockset|biolock|pinset)/.test(e.dataset.a || ''); }); window.__els = els; return els.length; });
            if (!n) { stuck++; continue; }
            await p.evaluate(i => { const e = window.__els[i]; if (e.tagName === 'SELECT') { e.selectedIndex = Math.floor(Math.random() * e.options.length); e.dispatchEvent(new Event('change', { bubbles: true })); } else e.click(); }, rand(n));
          } else if (r < 9) { // escribir basura en un campo
            await p.evaluate(v => { const ins = [...document.querySelectorAll('input:not([type=checkbox]):not([type=radio]):not([type=file]), textarea')].filter(e => e.getBoundingClientRect().width); if (!ins.length) return; const e = ins[Math.floor(Math.random() * ins.length)]; e.value = v; e.dispatchEvent(new Event('input', { bubbles: true })); e.dispatchEvent(new Event('change', { bubbles: true })); if (Math.random() < .4 && e.form) e.form.requestSubmit?.(); }, junk[rand(junk.length)]);
          } else { // atrás / cerrar
            await p.evaluate(() => { const d = document.querySelector('dialog[open]'); if (d && Math.random() < .7) d.close(); else history.back(); });
          }
        } catch (e) { if (!/Execution context was destroyed|navigation/.test(e.message)) errs.push('acción: ' + e.message.slice(0, 120)); await p.waitForTimeout(200); }
        if (!p.url().startsWith(URL) || p.url().includes('.html')) { await p.goto(URL); await p.waitForTimeout(300); }
        if (acts % 250 === 0) {
          const ok = await p.evaluate(() => ({ screen: !!document.querySelector('#screen')?.children.length, json: (() => { try { const s = JSON.parse(localStorage.getItem('cuentasclaras.v2')); return s.version === 3 && s.books.length > 0; } catch { return false; } })(), bad: S.books.flatMap(b => b.tx).filter(t => !(t.amount > 0) || !isFinite(t.amount) || !/^\d{4}-\d{2}-\d{2}$/.test(t.date)).length }));
          if (!ok.screen || !ok.json || ok.bad) errs.push(`estado roto tras ${acts} acciones: ${JSON.stringify(ok)}`);
        }
      }
      // ¿sigue viva después de todo eso? Recargar y anotar normal
      await p.reload(); await p.waitForTimeout(600);
      const alive = await p.evaluate(() => { document.querySelectorAll('dialog[open]').forEach(d => d.close()); S.settings.homeCards = null; R = { tab: 'home', sub: null }; render(); const n = S.book.tx.length; const i = document.querySelector('#qIn'); if (!i) return 'sin barra rápida (puede estar oculta por ajustes)'; i.value = 'pan 1500'; quickSave(); return S.book.tx.length === n + 1 ? 'anota bien' : 'NO anotó'; });
      const maxAmt = await p.evaluate(() => Math.max(...S.books.flatMap(b => b.tx).map(t => t.amount)));
      log(`mono ${name}`, { acciones: acts, segundos: Math.round((Date.now() - t0) / 1000), despues: alive, montoMasGrande: maxAmt, errores: [...new Set(errs)].slice(0, 15) });
      await ctx.close();
    }
  },

  // 3. Valores extremos por la entrada rápida y por el formulario
  async extremos(b) {
    const { p, errs, ctx } = await fresh(b); await seed(p);
    const cases = ['super 99999999999999999', 'super 1e308', 'super 0,001', 'super -50', 'super 1.000.000.000', '😀 500', 'a'.repeat(140) + ' 10', '<script>alert(1)</script> 50', 'pan 100 29/02/2027', 'pan 100 31/04', 'pan 100 hace 9999 dias', 'cuotas 12 tele 999999 en 60 cuotas', 'u$s 100000000', '#' + 'x'.repeat(100) + ' 5'];
    const res = await p.evaluate(cases => cases.map(c => { try { R = { tab: 'home', sub: null }; render(); const i = document.querySelector('#qIn'); i.value = c; updQuick(); const n = S.book.tx.length; quickSave(); document.querySelectorAll('dialog[open]').forEach(d => d.close()); const t = S.book.tx.length > n ? S.book.tx.find(x => !window.__seen?.has(x.id)) : null; window.__seen = new Set(S.book.tx.map(x => x.id)); const last = S.book.tx.reduce((a, x) => a && a.id > x.id ? a : x, null); return [c.slice(0, 40), S.book.tx.length > n ? `anotado ${last.amount} ${last.date} «${last.desc.slice(0, 30)}»` : 'rechazado']; } catch (e) { return [c.slice(0, 40), 'ERROR ' + e.message]; } }), cases);
    res.forEach(([c, r]) => log('extremo: ' + c, r));
    // ¿se rompe el dibujo con montos gigantes?
    const draw = await p.evaluate(() => { S.book.tx.push({ id: 'zz1', type: 'expense', amount: 9.99e15, date: today(), catId: S.cats[0].id, desc: 'gigante', tags: [], pay: '' }); save(); const o = {}; for (const t of ['home', 'tx', 'stats']) { R = { tab: t, sub: null }; render(); o[t] = /NaN|Infinity|undefined/.test(document.querySelector('#screen').innerText) ? 'muestra NaN/Infinity/undefined' : 'ok'; } return o; });
    log('extremo: pantallas con monto gigante', draw);
    const sw = await p.evaluate(() => document.documentElement.scrollWidth > innerWidth + 1 ? 'se desborda horizontal' : 'ok'); log('extremo: ancho con monto gigante', sw);
    const xss = await p.evaluate(() => !!window.__xss); log('extremo: se ejecutó código inyectado', xss);
    log('extremos errores', errs); await ctx.close();
  },

  // 4. Datos rotos en el teléfono: ¿arranca? ¿pierde lo que había?
  async corrupto(b) {
    const variants = { 'basura': '}{no es json', 'cortado a la mitad': null, 'null': 'null', 'version rara': '{"version":99}', 'tipos cambiados': '{"version":3,"books":[{"tx":"hola","cats":5}],"settings":"x"}', 'montos texto': '{"version":3,"active":"a","books":[{"id":"a","tx":[{"amount":"500","date":"ayer"},{"amount":-3},{"amount":1e400}]}]}' };
    for (const [name, raw0] of Object.entries(variants)) {
      const { p, errs, ctx } = await fresh(b); await seed(p);
      const good = await p.evaluate(() => localStorage.getItem('cuentasclaras.v2'));
      const raw = raw0 ?? good.slice(0, Math.floor(good.length / 2));
      await p.evaluate(r => localStorage.setItem('cuentasclaras.v2', r), raw);
      await p.reload(); await p.waitForTimeout(700);
      await p.waitForTimeout(500); const st = await p.evaluate(() => ({ pantalla: (document.querySelector('#screen')?.innerText || document.body.innerText).slice(0, 60).replace(/\s+/g, ' '), libros: S.books.length, movs: S.books.reduce((a, b) => a + b.tx.length, 0) }));
      const after = await p.evaluate(() => localStorage.getItem('cuentasclaras.v2'));
      const keys = await p.evaluate(r => Object.keys(localStorage).filter(k => localStorage.getItem(k) === r), raw);
      log(`corrupto: ${name}`, { ...st, loViejoSeConservo: keys.length ? keys : false, aviso: await p.evaluate(() => [...document.querySelectorAll('.toast')].map(t => t.textContent).join(' | ').slice(0, 80)), errores: errs.slice(0, 3) });
      await ctx.close();
    }
  },

  // 5. Dos ventanas abiertas a la vez (compu): ¿se pisan?
  async ventanas(b) {
    const ctx = await b.newContext({ viewport: { width: 1200, height: 800 } });
    const a = await ctx.newPage(); await a.goto(URL); await a.waitForTimeout(500); await seed(a); await a.reload(); await a.waitForTimeout(400);
    const c = await ctx.newPage(); await c.goto(URL); await c.waitForTimeout(500);
    const n0 = await a.evaluate(() => S.book.tx.length);
    await a.evaluate(() => { R = { tab: 'home', sub: null }; render(); const i = document.querySelector('#qIn'); i.value = 'ventana A 111'; quickSave(); });
    await c.evaluate(() => { R = { tab: 'home', sub: null }; render(); const i = document.querySelector('#qIn'); i.value = 'ventana B 222'; quickSave(); });
    await a.waitForTimeout(300);
    const saved = await a.evaluate(() => JSON.parse(localStorage.getItem('cuentasclaras.v2')).books[0].tx.map(t => t.desc).filter(d => /ventana/i.test(d)));
    log('ventanas: guardado tras anotar en A y luego en B', { antes: n0, quedaron: saved });
    await ctx.close();
  },

  // 6. Uso prolongado: memoria y velocidad tras mucho ir y venir
  async maraton(b) {
    const { p, errs, ctx } = await fresh(b); await seed(p);
    const cdp = await ctx.newCDPSession(p); await cdp.send('HeapProfiler.enable');
    const heap = async () => { await cdp.send('HeapProfiler.collectGarbage'); return Math.round((await p.evaluate(() => performance.memory.usedJSHeapSize)) / 1048576 * 10) / 10; };
    const h0 = await heap(); const out = [];
    for (let round = 1; round <= 5; round++) {
      const ms = await p.evaluate(() => { const a = performance.now(); const tabs = Object.keys(SCREENS), subs = Object.keys(SUBS); for (let i = 0; i < 400; i++) { if (i % 2) { R = { tab: tabs[i % tabs.length], sub: null }; } else { if (subs[i % subs.length] === 'group') GID = (S.groups[0] || {}).id; R = { tab: 'settings', sub: subs[i % subs.length], from: 'settings' }; } render(); if (i % 40 === 0) { S.active = S.books[(i / 40) % 2].id; } } return Math.round(performance.now() - a); });
      out.push({ vuelta: round, ms400pantallas: ms, memoriaMB: await heap() });
    }
    log('maratón', { memoriaInicialMB: h0, vueltas: out, nodosEnPagina: await p.evaluate(() => document.getElementsByTagName('*').length), errores: errs.slice(0, 5) });
    // 500 anotaciones rápidas seguidas por la UI
    const t0 = Date.now(); let ok = 0;
    for (let i = 0; i < 500; i++) { ok += await p.evaluate(i => { R = { tab: 'home', sub: null }; if (i % 50 === 0) render(); const el = document.querySelector('#qIn'); if (!el) { render(); } const e = document.querySelector('#qIn'); const n = S.book.tx.length; e.value = `cafe ${100 + i}`; quickSave(); return S.book.tx.length - n; }, i); }
    log('maratón: 500 anotaciones seguidas', { anotadas: ok, segundos: (Date.now() - t0) / 1000, enMemoria: await p.evaluate(() => S.book.tx.length), guardadas: await p.evaluate(() => JSON.parse(localStorage.getItem('cuentasclaras.v2')).books.find(b => b.id === S.active).tx.length) });
    await ctx.close();
  },

  // 7. Fechas límite: fin de año, bisiesto, cambio de hora
  async fechas(b) {
    for (const [name, iso, tz] of [['31 dic 23:59', '2026-12-31T23:59:30', 'America/Argentina/Buenos_Aires'], ['29 feb bisiesto', '2028-02-29T12:00:00', 'America/Argentina/Buenos_Aires'], ['cambio de hora Madrid', '2027-03-28T01:59:50', 'Europe/Madrid'], ['1 enero', '2027-01-01T00:00:10', 'America/Argentina/Buenos_Aires']]) {
      const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, timezoneId: tz }); const p = await ctx.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message.slice(0, 150)));
      await p.clock.install({ time: new Date(iso + (tz.startsWith('Europe') ? '+01:00' : '-03:00')) });
      await p.goto(URL); await p.clock.runFor(800); await seed(p);
      const r = await p.evaluate(() => { const o = {}; for (const t of Object.keys(SCREENS)) { R = { tab: t, sub: null }; render(); if (/NaN|Invalid Date|undefined/.test(document.querySelector('#screen').innerText)) o[t] = 'texto raro'; } return { hoy: today(), raros: o }; });
      await p.clock.runFor(60000); const r2 = await p.evaluate(() => { R = { tab: 'home', sub: null }; render(); return today(); });
      log(`fechas ${name}`, { ...r, unMinutoDespues: r2, errores: errs.slice(0, 3) }); await ctx.close();
    }
  },
};

(async () => {
  const b = await chromium.launch();
  for (const [k, f] of Object.entries(phases)) { if (ONLY && ONLY !== k) continue; try { await f(b); } catch (e) { log('FALLA DE LA PRUEBA ' + k, e.message.slice(0, 300)); } }
  await b.close();
  require('fs').writeFileSync(`stress-${ONLY || 'all'}.json`, JSON.stringify(R, null, 1));
})();
