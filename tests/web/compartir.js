// Espacios compartidos: 3 teléfonos anotando en el mismo espacio.
// Necesita el servidor de prueba (cd server && npm run dev). Uso: node compartir.js <puerto web> <puerto servidor>
const { chromium } = require('playwright');
const [port, sport] = [process.argv[2] || 8090, process.argv[3] || 8787];
const BASE = `http://127.0.0.1:${port}/index.html`;
const SYNC = `http://127.0.0.1:${sport}`;
let fails = 0;
const ok = (cond, msg) => { console.log(`${cond ? 'OK  ' : 'FALLA'} ${msg}`); if (!cond) fails++; };
const sleep = ms => new Promise(r => setTimeout(r, ms));

(async () => {
  const browser = await chromium.launch();
  const phone = async (name) => {
    const ctx = await browser.newContext({ viewport: { width: 390, height: 800 } });
    await ctx.addInitScript(u => localStorage.setItem('pap.syncUrl', u), SYNC);
    const p = await ctx.newPage();
    p.on('pageerror', e => { console.log(`[${name}] error de página: ${e.message}`); fails++; });
    p.ctx = ctx; p.nm = name;
    return p;
  };
  const ready = async p => { await p.goto(BASE); await p.waitForFunction(() => typeof S !== 'undefined' && S.books && typeof Sync !== 'undefined'); };
  const onboard = p => p.evaluate(() => { S.settings.onboarded = true; S.settings.seen66 = S.settings.seen67 = S.settings.seenHome2 = true; save(); document.querySelector('#onb').hidden = true; render(); });
  const syncAll = ps => Promise.all(ps.map(p => p.evaluate(() => Sync.all())));
  const snap = p => p.evaluate(() => { const b = S.books.find(x => x.share) || S.book; const o = {}; for (const k of [...BOOK_KEYS]) o[k] = [...b[k]].map(x => JSON.stringify(x)).sort(); return JSON.stringify({ name: b.name, kind: b.kind, o }); });

  // Teléfono A: con datos, comparte
  const A = await phone('A'); await ready(A); await onboard(A);
  await A.evaluate(() => { sampleState(); save(); render(); });
  const nA = await A.evaluate(() => S.tx.length);
  await A.evaluate(() => openShare(S.active));
  await A.fill('#shName', 'Stefano');
  await A.click('#shGo');
  await A.waitForSelector('#shLink', { timeout: 20000 });
  const link = await A.inputValue('#shLink');
  ok(/#unir=[A-Za-z0-9_-]+\.[A-Za-z0-9_-]{43}$/.test(link), `A compartió (${nA} movimientos) y tiene link`);
  await A.screenshot({ path: '/tmp/claude-0/s/468122620216/scratchpad/compartir-A.png' });

  // El servidor no ve nada legible
  const { execSync } = require('child_process');
  const desc = await A.evaluate(() => S.tx.find(t => t.desc).desc);
  const dump = execSync(`cd ../../server && WRANGLER_SEND_METRICS=false npx wrangler d1 execute peso-a-peso --local --json --command "SELECT data FROM ops ORDER BY seq DESC LIMIT 50" 2>/dev/null`).toString();
  ok(dump.length > 100 && !dump.includes(desc) && !dump.includes('Stefano'), `el servidor solo tiene datos cifrados (no aparece “${desc}” ni el nombre)`);

  // Teléfono B: ya usaba la app, abre el link
  const B = await phone('B'); await ready(B); await onboard(B);
  await B.goto(link.replace('https://peso-a-peso.github.io/', BASE));
  await B.waitForSelector('#jnName', { timeout: 10000 });
  await B.fill('#jnName', 'Mamá');
  await B.click('#jnGo');
  await B.waitForFunction(() => S.book.share && S.book.tx.length > 0, null, { timeout: 30000 });
  ok((await B.evaluate(() => S.books.length)) === 2, 'B tiene su espacio personal y el compartido');
  ok(await snap(B) === await snap(A), 'B ve exactamente lo mismo que A');
  ok(!(await B.evaluate(() => location.hash)), 'el link se borra de la barra de direcciones');

  // Teléfono C: se une pegando el link
  const C = await phone('C'); await ready(C); await onboard(C);
  await C.evaluate(() => openBooks());
  await C.click('[data-a="joinopen"]');
  await C.fill('#jnLink', `Mirá: ${link} sumate`);
  await C.fill('#jnName', 'Juan');
  await C.click('#jnGo');
  await C.waitForFunction(() => S.book.share && S.book.tx.length > 0, null, { timeout: 30000 });
  ok(await snap(C) === await snap(A), 'C ve exactamente lo mismo que A');

  // Los tres anotan a la vez
  await B.evaluate(() => { S.tx.push({ id: uid(), type: 'expense', amount: 1234, date: today(), catId: S.cats.find(c => c.type === 'expense').id, desc: 'Pan de B', tags: [], pay: 'cash' }); save(); });
  await C.evaluate(() => { const t = S.tx[0]; t.amount = 777; t.desc = 'Editado por C'; save(); });
  const delId = await A.evaluate(() => { const t = S.tx[S.tx.length - 1]; S.tx = S.tx.filter(x => x !== t); save(); return t.id; });
  await A.evaluate(() => { S.book.name = 'Familia'; save(); });
  await sleep(1500);
  for (let i = 0; i < 3; i++) { await syncAll([A, B, C]); }
  const [sa, sb, sc] = [await snap(A), await snap(B), await snap(C)];
  ok(sa === sb && sb === sc, 'después de anotar los tres a la vez, los tres ven lo mismo');
  ok(await A.evaluate(() => S.tx.some(t => t.desc === 'Pan de B' && t.by === 'Mamá')), 'A ve el gasto de B con el nombre “Mamá”');
  ok(await B.evaluate(() => S.tx.some(t => t.desc === 'Editado por C' && t.amount === 777)), 'B ve la edición de C');
  ok(await C.evaluate(id => !S.tx.some(t => t.id === id), delId), 'C ve el borrado de A');
  ok(await C.evaluate(() => S.book.name === 'Familia'), 'el cambio de nombre llega a todos');
  await A.evaluate(() => { R = { tab: 'home', sub: null }; render(); });
  ok(await A.evaluate(() => document.body.innerText.includes('Mamá')), 'en la lista de A se ve quién anotó');

  // Mismo elemento editado en dos teléfonos: queda uno solo, igual en todos
  await B.evaluate(() => { S.tx[1].desc = 'Versión B'; save(); });
  await C.evaluate(() => { S.tx[1].desc = 'Versión C'; save(); });
  await sleep(1000);
  for (let i = 0; i < 3; i++) { await syncAll([A, B, C]); }
  const d = await Promise.all([A, B, C].map(p => p.evaluate(() => S.tx[1] && S.tx.find(t => t.id === S.tx[1].id).desc)));
  ok(d[0] === d[1] && d[1] === d[2] && /Versión [BC]/.test(d[0]), `misma cosa editada en dos teléfonos: todos quedan con “${d[0]}”`);

  // Sin internet
  await B.ctx.setOffline(true);
  await B.evaluate(() => { S.tx.push({ id: uid(), type: 'expense', amount: 50, date: today(), catId: S.cats.find(c => c.type === 'expense').id, desc: 'Sin señal', tags: [], pay: 'cash' }); save(); });
  await B.evaluate(() => Sync.all());
  ok(await B.evaluate(() => Sync.status[S.book.share.id].err === 'offline'), 'B sin internet: queda marcado “sin conexión”');
  await B.ctx.setOffline(false);
  await syncAll([B]); await syncAll([A]);
  ok(await A.evaluate(() => S.tx.some(t => t.desc === 'Sin señal')), 'cuando B vuelve a tener internet, A recibe lo que anotó');

  // Se reabre la app: sigue todo igual y no se duplican los pagos mensuales
  await B.reload(); await B.waitForFunction(() => typeof Sync !== 'undefined' && Sync.dev);
  await syncAll([B]); await syncAll([A, C]);
  ok(await snap(B) === await snap(A), 'B cierra y abre la app: sigue igual que A');
  const dup = await A.evaluate(() => { const s = new Set(); let d = 0; for (const t of S.tx) if (t.recId) { const k = t.recId + t.date.slice(0, 7); if (s.has(k)) d++; s.add(k); } return d; });
  ok(dup === 0, 'los pagos mensuales no se duplican');

  // Pantalla de compartido en B
  await B.evaluate(() => openShare(S.active));
  await B.waitForSelector('#shLink');
  const txt = await B.evaluate(() => document.querySelector('dialog[open]').innerText);
  ok(/Stefano/.test(txt) && /Mamá \(vos\)/.test(txt) && /Juan/.test(txt), 'B ve quiénes están: Stefano, Mamá (vos) y Juan');
  await B.screenshot({ path: '/tmp/claude-0/s/468122620216/scratchpad/compartir-B.png' });
  await B.keyboard.press('Escape');

  // B está editando un gasto que A borra: B no se rompe al guardar
  const victim = await B.evaluate(() => { const t = S.tx[2]; openTx(t.id); return t.id; });
  await A.evaluate(id => { S.tx = S.tx.filter(t => t.id !== id); save(); }, victim);
  await sleep(1000); await syncAll([A]); await syncAll([B]);
  await B.evaluate(() => document.querySelector('dialog[open] form').requestSubmit());
  await sleep(300);
  ok(await B.evaluate(id => !S.tx.some(t => t.id === id) && document.querySelector('#toast').textContent.includes('se borró'), victim), 'B guarda un gasto que A borró mientras lo editaba: avisa y no se rompe');

  // Teléfono nuevo: instala desde el link, hace la bienvenida y se une
  const N = await phone('N'); await N.goto(BASE + '#unir=' + link.split('#unir=')[1]);
  await N.waitForFunction(() => typeof S !== 'undefined' && !document.querySelector('#onb').hidden);
  for (let i = 0; i < 8 && !(await N.$('[data-a="onbdone"][data-v="empty"]')); i++) {
    const kind = await N.$('[data-a="onbkind"][data-v="personal"]');
    if (kind) await kind.click(); else await N.click('#onb [data-a="onbnext"]');
  }
  await N.click('[data-a="onbdone"][data-v="empty"]');
  await N.waitForSelector('#jnName', { timeout: 10000 });
  await N.fill('#jnName', 'Abuela'); await N.click('#jnGo');
  await N.waitForFunction(() => S.book.share && S.book.tx.length > 0, null, { timeout: 30000 });
  ok(await snap(N) === await snap(A), 'teléfono nuevo: hace la bienvenida, se une y ve lo mismo');
  await N.ctx.close();

  // A deja de compartir para todos
  await A.evaluate(() => openShare(S.active));
  await A.click('[data-a="shareend"]');
  await A.click('#askOk');
  await A.waitForFunction(() => !S.book.share);
  await syncAll([B, C]);
  ok(await B.evaluate(() => !S.books.some(b => b.share) && S.books.some(b => b.name === 'Familia' && b.tx.length > 0)), 'A deja de compartir: B se queda con una copia y ya no está conectado');

  // Negocio grande: 30 mil movimientos
  const G = await phone('G'); await ready(G); await onboard(G);
  await G.evaluate(() => {
    const b = newBook('business', 'Kiosco', 'food'); S.books.push(b); S.active = b.id;
    const cats = b.cats.filter(c => c.type === 'income');
    for (let i = 0; i < 30000; i++) b.tx.push({ id: uid() + i, type: 'income', amount: 100 + i % 900, date: addDay(today(), -(i % 700)), catId: cats[i % cats.length].id, desc: 'Venta ' + i, tags: [], pay: 'cash', time: '10:00' });
    save(); render();
  });
  let t0 = Date.now();
  await G.evaluate(() => openShare(S.active)); await G.fill('#shName', 'Dueño'); await G.click('#shGo');
  await G.waitForSelector('#shLink', { timeout: 120000 });
  const tShare = Date.now() - t0;
  const glink = await G.inputValue('#shLink');
  const H = await phone('H'); await ready(H); await onboard(H);
  t0 = Date.now();
  await H.goto(glink.replace('https://peso-a-peso.github.io/', BASE));
  await H.waitForSelector('#jnName'); await H.fill('#jnName', 'Empleado'); await H.click('#jnGo');
  await H.waitForFunction(() => S.book.share && S.book.tx.length === 30000, null, { timeout: 120000 });
  const tJoin = Date.now() - t0;
  ok(await snap(H) === await snap(G), `negocio con 30 mil ventas: compartir ${(tShare / 1000).toFixed(1)} s, unirse ${(tJoin / 1000).toFixed(1)} s, mismos datos`);
  ok(await H.evaluate(() => S.book.kind === 'business' && S.book.rubro === 'food' && S.book.name === 'Kiosco'), 'el que se une ve el negocio como negocio');
  t0 = Date.now(); await H.evaluate(() => Sync.all()); const tIdle = Date.now() - t0;
  ok(tIdle < 1500, `una vuelta sin cambios con 30 mil movimientos tarda ${tIdle} ms`);
  await G.ctx.close(); await H.ctx.close();

  // Un link inválido
  const D = await phone('D'); await ready(D); await onboard(D);
  await D.goto(link.replace('https://peso-a-peso.github.io/', BASE));
  await D.waitForSelector('#jnName'); await D.fill('#jnName', 'Otro'); await D.click('#jnGo');
  await D.waitForFunction(() => document.querySelector('#jnErr') && document.querySelector('#jnErr').textContent, null, { timeout: 15000 });
  ok((await D.evaluate(() => S.books.length)) === 1, 'un link que ya no anda muestra un error y no deja espacios vacíos');

  await browser.close();
  console.log(fails ? `\n${fails} FALLAS` : '\nTodo en verde');
  process.exit(fails ? 1 : 0);
})();
