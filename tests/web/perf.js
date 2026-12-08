const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 390, height: 844 } });
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  const t0 = Date.now(); await p.goto('http://127.0.0.1:8770/'); await p.waitForLoadState('load'); console.log('carga inicial', Date.now() - t0, 'ms');
  await p.waitForTimeout(500);
  for (const N of [1000, 5000, 15000]) {
    const r = await p.evaluate(N => {
      S = freshState(); hydrate(S); Object.assign(S.settings, { currency: 'ARS', onboarded: true, seen66: true, seen67: true, seenHome2: true }); sampleState();
      const base = S.tx.slice(); const out = [];
      for (let i = 0; i < N; i++) { const t = base[i % base.length]; const d = new Date(Date.now() - (i % 1095) * 864e5).toISOString().slice(0, 10); out.push({ ...t, id: 'p' + i, date: d, desc: (t.desc || 'Compra') + ' ' + (i % 50) }); }
      S.book.tx = out; save();
      const bytes = localStorage.getItem('cuentasclaras.v2').length;
      const tm = {}; for (const tab of ['home', 'tx', 'stats']) { const a = performance.now(); R = { tab, sub: null }; render(); tm[tab] = Math.round(performance.now() - a); }
      return { bytes, tm };
    }, N);
    console.log(N, 'movimientos →', (r.bytes / 1024).toFixed(0), 'KB guardados; dibujar pantallas (ms):', JSON.stringify(r.tm));
  }
  // Límite real de localStorage en este navegador
  const lim = await p.evaluate(() => { const k = '__t'; let s = 'x'.repeat(1024 * 256), n = 0; try { while (true) { localStorage.setItem(k, s.repeat(++n)); } } catch { } localStorage.removeItem(k); return (n - 1) * 256; });
  console.log('espacio disponible aprox:', lim, 'KB');
  // Qué pasa si se llena: ¿avisa?
  const full = await p.evaluate(() => { const orig = Storage.prototype.setItem; Storage.prototype.setItem = function () { throw new DOMException('QuotaExceededError', 'QuotaExceededError'); }; let shown = ''; try { S.tx.push({ id: 'z', type: 'expense', amount: 1, catId: S.cats[0].id, desc: 'z', date: today(), tags: [], pay: '' }); save(); } catch (e) { shown = 'excepción: ' + e.message; } Storage.prototype.setItem = orig; return shown || 'sin aviso al usuario (falló en silencio)'; });
  console.log('si se llena el espacio:', full);
  console.log('errores', errs.slice(0, 3));
  await b.close();
})();
