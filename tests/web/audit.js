// Revisión: pantalla chica, euros, modo oscuro. Uso: node review.js <puerto> <outdir>
const { chromium } = require('playwright');
const fs = require('fs');
const [port, out] = [process.argv[2], process.argv[3]];
const URL = `http://127.0.0.1:${port}/`;
fs.mkdirSync(out, { recursive: true });

const CONFIGS = [
  { name: 'ars-light-390', w: 390, h: 844, cur: 'ARS', theme: 'light', style: 'bordo' },
  { name: 'ars-dark-320', w: 320, h: 568, cur: 'ARS', theme: 'dark', style: 'bordo', taps: false },
  { name: 'eur-light-320', w: 320, h: 568, cur: 'EUR', theme: 'light', style: 'bordo' },
  { name: 'ars-dark-320', taps: false, w: 320, h: 568, cur: 'ARS', theme: 'dark', style: 'bordo' },
  { name: 'eur-dark-aurora-360', taps: false, w: 360, h: 640, cur: 'EUR', theme: 'dark', style: 'aurora' },
  { name: 'eur-dark-noir-320', taps: false, w: 320, h: 568, cur: 'EUR', theme: 'dark', style: 'noir' },
  { name: 'eur-dark-mineral-320', taps: false, w: 320, h: 568, cur: 'EUR', theme: 'dark', style: 'mineral' },
  { name: 'eur-dark-classic-320', taps: false, w: 320, h: 568, cur: 'EUR', theme: 'dark', style: 'classic' },
];

// Corre dentro de la página: busca desbordes y contraste bajo en lo visible
const CHECK = () => {
  const W = innerWidth, issues = [];
  const root = document.querySelector('dialog[open]') || document.querySelector('.story') || document.querySelector('.overlay:not([hidden])') || document.body;
  if (document.scrollingElement.scrollWidth > W + 1) issues.push(`scroll horizontal de la página: ${document.scrollingElement.scrollWidth}px`);
  const scrollAnc = el => { for (let p = el.parentElement; p; p = p.parentElement) { const cs = getComputedStyle(p); if (/(auto|scroll|hidden)/.test(cs.overflowX) && p !== document.body && p !== document.documentElement) return p; } return null; };
  const lum = c => { const m = c.match(/[\d.]+/g); if (!m) return null; const [r, g, b] = m.slice(0, 3).map(v => { v /= 255; return v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; }); return .2126 * r + .7152 * g + .0722 * b; };
  const alpha = c => { const m = c.match(/[\d.]+/g); return m && m.length > 3 ? +m[3] : 1; };
  const bgOf = el => { for (let p = el; p; p = p.parentElement) { const cs = getComputedStyle(p); if (cs.backgroundImage !== 'none') return null; const bc = cs.backgroundColor; if (alpha(bc) > .9) return bc; } return getComputedStyle(document.body).backgroundColor; };
  const seen = new Set();
  for (const el of root.querySelectorAll('*')) {
    const r = el.getBoundingClientRect();
    if (!r.width || !r.height) continue;
    const cs = getComputedStyle(el);
    if (cs.visibility === 'hidden' || +cs.opacity === 0) continue;
    if (el.closest('svg') && el.tagName !== 'svg') continue;
    const label = (el.className && typeof el.className === 'string' ? '.' + el.className.split(' ')[0] : el.tagName.toLowerCase()) + ' «' + (el.textContent || '').trim().slice(0, 40) + '»';
    if (r.right > W + 1 || r.left < -1) {
      const sa = scrollAnc(el);
      if (!sa || sa.getBoundingClientRect().right > W + 1) { if (!el.closest('.st-bg') && !el.closest('.hero-card') && !el.closest('.spend')) issues.push(`se sale de la pantalla (${Math.round(r.left)}–${Math.round(r.right)}): ${label}`); }
    }
    // texto que no entra en su caja sin puntos suspensivos
    if (el.children.length === 0 && el.textContent.trim() && el.scrollWidth > el.clientWidth + 2 && cs.textOverflow !== 'ellipsis' && !['INPUT', 'SELECT', 'TEXTAREA'].includes(el.tagName) && cs.display !== 'inline')
      issues.push(`texto cortado (${el.scrollWidth}>${el.clientWidth}): ${label}`);
    // contraste
    const own = [...el.childNodes].some(n => n.nodeType === 3 && n.textContent.trim());
    if (own && !seen.has(el)) {
      seen.add(el);
      if (el.closest('.story') || el.closest('[aria-hidden="true"]') || el.closest('.hero-card') || el.closest('.story-promo')) continue;
      const bg = bgOf(el); if (!bg) continue;
      if (cs.filter && cs.filter !== 'none') continue;
      const a = lum(cs.color), b = lum(bg); if (a == null || b == null) continue;
      const ratio = (Math.max(a, b) + .05) / (Math.min(a, b) + .05);
      const op = +cs.opacity * (el.closest('.ptile.out,.imp-row.off,.fut,[disabled]') ? 0 : 1);
      if (op && ratio < 3) issues.push(`contraste bajo ${ratio.toFixed(2)} (${cs.color} sobre ${bg}): ${label}`);
    }
  }
  return issues;
};

(async () => {
  const browser = await chromium.launch();
  const report = {};
  let shots = 0, clicks = 0;
  for (const cfg of CONFIGS.filter(c => !process.argv[4] || c.name === process.argv[4])) {
    const ctx = await browser.newContext({ viewport: { width: cfg.w, height: cfg.h }, deviceScaleFactor: 1, colorScheme: cfg.theme, locale: 'es-AR', hasTouch: true });
    const page = await ctx.newPage();
    const errs = [];
    page.on('pageerror', e => errs.push('pageerror: ' + e.message));
    page.on('console', m => { if (m.type() === 'error' && !/favicon|Failed to load resource|net::/.test(m.text())) errs.push('console: ' + m.text()); });
    page.on('dialog', d => d.dismiss());
    await page.goto(URL);
    await page.waitForTimeout(400);
    await page.evaluate(c => {
      S = freshState(); hydrate(S);
      Object.assign(S.settings, { currency: c.cur, theme: c.theme, style: c.style, onboarded: true, seen66: true, seen67: true, seenHome2: true, iosTipOff: true });
      sampleState();
      const biz = newBook('business', 'Mi local', 'food'); S.books.push(biz); S.active = biz.id; sampleState(); S.active = S.books[0].id;
      save();
    }, cfg);
    await page.reload(); await page.waitForTimeout(700);
    await page.evaluate(() => { document.querySelectorAll('dialog[open]').forEach(d => d.close()); });
    const screens = await page.evaluate(() => ({ tabs: Object.keys(SCREENS), subs: Object.keys(SUBS), books: S.books.map(b => b.id) }));
    const issues = report[cfg.name] = {};
    const add = (where, list) => { list = [...new Set(list)]; if (list.length) issues[where] = [...(issues[where] || []), ...list]; };
    for (const bookId of screens.books) {
      const views = [...screens.tabs.map(t => ({ tab: t, sub: null })), ...screens.subs.map(s => ({ tab: 'settings', sub: s }))];
      for (const v of views) {
        const name = `${bookId === screens.books[0] ? 'personal' : 'negocio'}/${v.sub || v.tab}`;
        const snap = await page.evaluate(([v, bookId]) => {
          document.querySelectorAll('dialog[open]').forEach(d => d.close()); document.querySelectorAll('.story').forEach(s => s.remove());
          S.active = bookId; if (v.sub === 'group') GID = (S.groups[0] || {}).id;
          R = { tab: v.tab, sub: v.sub, from: v.sub ? 'settings' : null }; render(); window.scrollTo(0, 0); return JSON.stringify(S);
        }, [v, bookId]);
        await page.waitForTimeout(650);
        add(name, await page.evaluate(CHECK));
        await page.screenshot({ path: `${out}/${cfg.name}__${name.replace('/', '_')}.png`, fullPage: true }); shots++;
        // tocar cada botón de la pantalla
        const n = cfg.taps === false ? 0 : await page.evaluate(() => document.querySelectorAll('#screen [data-a], #appbar [data-a]').length);
        for (let i = 0; i < n; i++) {
          const info = await page.evaluate(i => { const b = document.querySelectorAll('#screen [data-a], #appbar [data-a]')[i]; if (!b) return null; b.scrollIntoView({ block: 'center' }); return b.dataset.a + (b.dataset.s ? ':' + b.dataset.s : '') + (b.dataset.v ? ':' + b.dataset.v : ''); }, i);
          if (!info || /^(back|month|go|tab|reset|wipe|export|backup|share|del|lockset|download)/.test(info)) continue;
          try { await page.evaluate(i => document.querySelectorAll('#screen [data-a], #appbar [data-a]')[i].click(), i); clicks++; } catch (e) { continue; }
          await page.waitForTimeout(260);
          const opened = await page.evaluate(() => !!document.querySelector('dialog[open]') || !!document.querySelector('.story'));
          if (opened) {
            add(`${name} → ${info}`, await page.evaluate(CHECK));
            const key = `${cfg.name}__${name.replace('/', '_')}__${info.replace(/[^a-z0-9]/gi, '_')}`;
            if (!fs.existsSync(`${out}/${key}.png`)) { await page.screenshot({ path: `${out}/${key}.png` }); shots++; }
          }
          await page.evaluate(([snap, v, bookId]) => {
            document.querySelectorAll('dialog[open]').forEach(d => d.close()); document.querySelectorAll('.story').forEach(s => s.remove());
            restore(snap); S.active = bookId; if (v.sub === 'group') GID = (S.groups[0] || {}).id; R = { tab: v.tab, sub: v.sub, from: v.sub ? 'settings' : null }; render();
          }, [snap, v, bookId]);
          await page.waitForTimeout(60);
        }
        if (errs.length) { add(name, errs.splice(0)); }
        fs.writeFileSync(`${out}/partial-${cfg.name}.json`, JSON.stringify(issues, null, 1));
      }
    }
    await ctx.close();
    console.log(cfg.name, 'pantallas con avisos:', Object.keys(issues).length);
  }
  await browser.close();
  fs.writeFileSync(`${out}/report-${process.argv[4] || 'all'}.json`, JSON.stringify(report, null, 1));
  console.log('capturas', shots, 'toques', clicks);
})();
