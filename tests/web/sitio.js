// Revisa lo que ve Google y quien recibe el link: páginas, links, imágenes, 404, seguridad, avisos y formularios.
// Sirve los archivos del repo como si fueran https://peso-a-peso.github.io, con las reglas de seguridad reales. Uso: node sitio.js
const { chromium } = require('playwright'); const fs = require('fs'), path = require('path'), { execSync } = require('child_process');
const AXE = fs.readFileSync(require.resolve('axe-core/axe.min.js'), 'utf8');
const ROOT = path.join(__dirname, '../..'), SITE = 'https://peso-a-peso.github.io/';
const MIME = { html: 'text/html', css: 'text/css', js: 'text/javascript', svg: 'image/svg+xml', png: 'image/png', jpg: 'image/jpeg', ico: 'image/x-icon', woff2: 'font/woff2', webmanifest: 'application/manifest+json', txt: 'text/plain', xml: 'application/xml' };
let bad = 0; const ok = (name, pass, extra = '') => { if (!pass) bad++; console.log(`${pass ? 'OK   ' : 'FALLA'} ${name}${extra && !pass ? ' → ' + extra : ''}`); };
const read = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
const PAGES = ['index.html', 'privacidad.html', 'terminos.html', '404.html'];

async function site(b, opt = {}) {
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, serviceWorkers: 'block', ...opt.ctx }); const log = { errs: [], visits: [], ext: [] };
  await ctx.route('**/*', r => {
    const u = new URL(r.request().url());
    if (/goatcounter\.com$/.test(u.hostname)) { log.visits.push(u.href); return r.fulfill({ status: 200, contentType: 'image/gif', body: '' }); }
    if (u.origin + '/' !== SITE) { log.ext.push(u.hostname); return r.abort(); }
    let f = decodeURIComponent(u.pathname.slice(1)) || 'index.html', status = 200;
    if (!fs.existsSync(path.join(ROOT, f))) { f = '404.html'; status = 404; }
    let body = fs.readFileSync(path.join(ROOT, f));
    if (f === 'index.html' && opt.analytics) body = body.toString().replace('const ANALYTICS = "";', `const ANALYTICS = "${opt.analytics}";`);
    r.fulfill({ status, contentType: MIME[f.split('.').pop()] || 'text/plain', body });
  });
  const p = await ctx.newPage(); p.on('pageerror', e => log.errs.push(e.message));
  p.on('console', m => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) log.errs.push(m.text()); });
  return { ctx, p, log };
}
const ready = p => p.evaluate(() => { Object.assign(S.settings, { currency: 'ARS', onboarded: true, seen66: true, seen67: true, seenHome2: true }); sampleState(); save(); });

(async () => {
  const b = await chromium.launch();
  // Archivos
  const map = [...read('sitemap.xml').matchAll(/<loc>(.*?)<\/loc>/g)].map(m => m[1]);
  ok('sitemap: todas las páginas existen', map.length === 3 && map.every(u => fs.existsSync(path.join(ROOT, u.slice(SITE.length) || 'index.html'))));
  ok('robots.txt apunta al sitemap', read('robots.txt').includes(SITE + 'sitemap.xml'));
  const files = execSync('git ls-files -co --exclude-standard', { cwd: ROOT }).toString().trim().split('\n').filter(f => fs.existsSync(path.join(ROOT, f)));
  const SECRET = /AKIA[0-9A-Z]{16}|AIza[\w-]{35}|gh[pousr]_\w{36}|github_pat_\w{40}|sk-[\w-]{20,}|xox[bp]-[\w-]{10,}|-----BEGIN [A-Z ]*PRIVATE KEY|eyJ[\w-]{20,}\.eyJ/;
  const leaks = files.filter(f => /\.(html|js|mjs|json|css|yml|md|gradle|java|xml|txt)$/.test(f) && SECRET.test(read(f)));
  ok('sin claves ni secretos en el código', !leaks.length, leaks.join(', '));
  ok('el mail no está a la vista de los robots de spam', PAGES.every(f => !/[\w.]+@gmail\.com/.test(read(f))));
  const big = files.filter(f => /^[^/]+\.(png|jpg)$/.test(f) && fs.statSync(path.join(ROOT, f)).size > 100 * 1024); ok('imágenes livianas (menos de 100 KB)', !big.length, big.join(', '));
  // Páginas
  const { p, log } = await site(b); const titles = new Set(), links = new Set();
  for (const f of PAGES) for (const [w, scheme] of [[320, 'light'], [390, 'dark'], [1280, 'light']]) {
    await p.setViewportSize({ width: w, height: 800 }); await p.emulateMedia({ colorScheme: scheme });
    await p.goto(SITE + (f === 'index.html' ? '' : f)); await p.waitForTimeout(500);
    const i = await p.evaluate(() => ({ title: document.title, desc: document.querySelector('meta[name=description]')?.content || '', can: document.querySelector('link[rel=canonical]')?.href, og: document.querySelector('meta[property="og:image"]')?.content, h1: document.querySelectorAll('h1').length,
      over: document.documentElement.scrollWidth > innerWidth, alt: [...document.images].filter(x => !x.hasAttribute('alt') || !x.complete || !x.naturalWidth).length, links: [...document.querySelectorAll('a[href]')].map(a => a.href) }));
    const at = `${f} ${w}px ${scheme}`;
    ok(`${at}: entra en la pantalla e imágenes bien`, !i.over && !i.alt, JSON.stringify(i));
    await p.addScriptTag({ content: AXE }); await p.waitForTimeout(300);
    const v = await p.evaluate(() => axe.run(document, { runOnly: ['wcag2a', 'wcag2aa'] }).then(r => r.violations.map(v => v.id + ': ' + v.nodes[0].target)));
    ok(`${at}: contraste y accesibilidad`, !v.length, v.join(' | '));
    if (w === 320) {
      titles.add(i.title); i.links.forEach(l => links.add(l));
      if (f !== '404.html') ok(`${f}: título, descripción e imagen para Google y WhatsApp`, i.title.length <= 65 && i.desc.length > 70 && i.desc.length <= 160 && i.can && i.og, `${i.title.length} / ${i.desc.length}`);
    }
  }
  ok('cada página tiene su propio título', titles.size === PAGES.length);
  // Links: los internos tienen que existir
  for (const [, l] of PAGES.map(read).join('\n').matchAll(/(?:href|src)="(?!https?:|mailto:|data:|#|\$)([^"$]+)"/g)) links.add(new URL(l, SITE).href);
  const dead = [...links].filter(l => l.startsWith(SITE) && !fs.existsSync(path.join(ROOT, new URL(l).pathname.slice(1) || 'index.html'))); ok(`links internos (${links.size} links en total)`, !dead.length, dead.join(', '));
  const r404 = await p.goto(SITE + 'una/pagina/que-no-existe'); await p.waitForTimeout(300);
  ok('404 propia, también en direcciones largas', r404.status() === 404 && await p.evaluate(() => document.fonts.size > 0 && getComputedStyle(document.querySelector('.btn')).borderRadius === '99px'));
  await p.click('.btn'); await p.waitForTimeout(500); ok('el botón de la 404 vuelve a la app', p.url() === SITE);
  // Primera visita
  await p.setViewportSize({ width: 320, height: 568 }); await p.waitForTimeout(200);
  ok('botón principal a la vista en un teléfono chico', await p.evaluate(() => { const r = document.querySelector('[data-a=onbnext]').getBoundingClientRect(); return r.bottom <= innerHeight && r.height >= 44; }));
  await p.click('.onb-legal [data-a=terms]'); ok('términos desde la bienvenida', await p.evaluate(() => document.querySelector('dialog[open] h3').textContent === 'Términos y condiciones')); await p.click('dialog[open] .btn[data-close]');
  // Quien ya la usaba ve el aviso una sola vez
  await p.setViewportSize({ width: 390, height: 844 }); await ready(p); await p.reload(); await p.waitForTimeout(600);
  ok('aviso de cookies visible', await p.isVisible('.cookie-tip')); await p.click('[data-a=cookieok]'); await p.reload(); await p.waitForTimeout(600); ok('aviso de cookies no vuelve', !(await p.isVisible('.cookie-tip')));
  ok('sin cookies de verdad', !(await p.context().cookies()).length); ok('analítica apagada: ningún envío', !log.visits.length);
  // Formularios: marcan el campo, avisan y no guardan
  const forms = [
    ['movimiento sin monto', 'openTx()', {}, 'txAmount'], ['movimiento gigante', 'openTx()', { txAmount: '9999999999999' }, 'txAmount'],
    ['pendiente sin nombre', 'openDebt()', {}, 'deWho'], ['pendiente sin monto', 'openDebt()', { deWho: 'Ana' }, 'deAmount'],
    ['vencimiento anterior', 'openDebt()', { deWho: 'Ana', deAmount: '10', deDate: '2026-12-10', deDue: '2026-12-01' }, 'deDue'],
    ['WhatsApp incompleto', 'openDebt(null,"in")', { deWho: 'Ana', deAmount: '10', dePhone: '123' }, 'dePhone'],
    ['meta sin objetivo', 'openGoal()', { geName: 'Viaje' }, 'geTarget'], ['pago mensual sin monto', 'openRec(S.rec[0].id)', { reAmount: '' }, 'reAmount'], ['pago mensual día 45', 'openRec(S.rec[0].id)', { reDay: '45' }, 'reDay'],
  ];
  for (const [name, open, vals, field] of forms) {
    await p.evaluate(o => { document.querySelectorAll('dialog[open]').forEach(d => d.close()); (0, eval)(o); }, open); await p.waitForTimeout(150);
    const before = await p.evaluate(() => JSON.stringify([S.tx.length, S.debts, S.goals, S.rec]));
    for (const [k, v] of Object.entries(vals)) await p.fill('#' + k, v);
    await p.click('dialog[open] button[type=submit]'); await p.waitForTimeout(80);
    const st = await p.evaluate(f => ({ inv: document.getElementById(f)?.getAttribute('aria-invalid'), foc: document.activeElement.id, msg: [...document.querySelectorAll('dialog[open] .err')].map(e => e.textContent).join(''), seen: [...document.querySelectorAll('dialog[open] .err')].some(e => { const r = e.getBoundingClientRect(); return e.textContent && r.top >= 0 && r.bottom <= innerHeight; }), now: JSON.stringify([S.tx.length, S.debts, S.goals, S.rec]) }), field);
    ok(`formulario: ${name}`, st.inv === 'true' && st.foc === field && !!st.msg && st.seen && st.now === before, JSON.stringify({ ...st, now: 0 }));
  }
  await p.fill('#reDay', '10'); ok('el error se va al corregir', await p.evaluate(() => !document.querySelector('[aria-invalid]') && !document.querySelector('#reErr').textContent));
  await p.click('dialog[open] button[type=submit]'); ok('corregido, guarda', await p.evaluate(() => S.rec[0].day === 10 && !document.querySelector('dialog[open]')));
  ok('las consultas salen solo a servicios conocidos', log.ext.every(h => ['dolarapi.com', 'api.bluelytics.com.ar', 'api.argentinadatos.com'].includes(h)), [...new Set(log.ext)].join(', '));
  ok('sin errores ni bloqueos de seguridad', !log.errs.length, log.errs.slice(0, 3).join(' | '));
  // Con el contador prendido: nada sale sin permiso
  const an = await site(b, { analytics: 'prueba' }); await an.p.goto(SITE); await an.p.waitForTimeout(400); await ready(an.p); await an.p.reload(); await an.p.waitForTimeout(500);
  ok('contador: nada antes de aceptar', !an.log.visits.length); await an.p.click('[data-a=statsok]'); await an.p.waitForTimeout(200);
  ok('contador: una sola visita al aceptar, sin datos de la app', an.log.visits.length === 1 && [...new URL(an.log.visits[0]).searchParams.keys()].join() === 'p,t,r,rnd', an.log.visits.join());
  await an.p.evaluate(() => openPrivacy()); await an.p.click('dialog[open] [data-a=statsno]'); await an.p.reload(); await an.p.waitForTimeout(500); ok('contador: se puede apagar y no pregunta otra vez', an.log.visits.length === 1 && !(await an.p.isVisible('.cookie-tip')));
  ok('contador: sin errores', !an.log.errs.length, an.log.errs.join(' | '));
  await b.close(); console.log(bad ? `\n${bad} fallas` : '\nTODO OK'); process.exitCode = bad ? 1 : 0;
})();
