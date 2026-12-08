// Prueba de Peso a Peso instalada en un Android de verdad (virtual).
// Maneja la app desde adentro de su WebView y saca capturas. Deja todo en e2e-out/.
import { _android as android } from "playwright-core";
import fs from "fs";

const PKG = "io.github.pesoapeso", ACT = `${PKG}/.MainActivity`, OUT = "e2e-out";
fs.mkdirSync(OUT, { recursive: true });
const res = [], errs = [];
const saveRes = () => fs.writeFileSync(`${OUT}/results.json`, JSON.stringify({ fecha: new Date().toISOString(), resultados: res }, null, 1));
const check = (step, pass, detail) => { res.push({ step, ok: !!pass, detail }); saveRes(); console.log(pass ? "OK   " : "FALLA", step, detail === undefined ? "" : JSON.stringify(detail)); };
const wait = ms => new Promise(r => setTimeout(r, ms));
const [dev] = await android.devices();
const sh = async c => (await dev.shell(c)).toString().trim();
let n = 0;
const shot = async name => { try { await dev.screenshot({ path: `${OUT}/${String(++n).padStart(2, "0")}-${name}.png` }); } catch (e) { console.log("captura", e.message); } };

// Si Android cierra la app por su cuenta (pasa en el Android virtual al reiniciar servicios de Google),
// la volvemos a abrir una vez
let relaunches = 0;
async function launch() {
  try { return await launchOnce(); }
  catch (e) { relaunches++; console.log("reintento de apertura:", e.message.slice(0, 120)); await sh(`am force-stop ${PKG}`); await wait(3000); return await launchOnce(); }
}
async function launchOnce() {
  const t0 = Date.now();
  await sh(`am start -W -n ${ACT}`);
  const wv = await dev.webView({ pkg: PKG }, { timeout: 60000 });
  const page = await wv.page();
  page.on("pageerror", e => errs.push(e.message));
  page.on("console", m => { if (m.type() === "error" && !/net::|Failed to load|Share canceled|dolarapi|bluelytics|argentinadatos/i.test(m.text())) errs.push("console: " + m.text()); });
  await page.waitForFunction(() => typeof S === "object" && document.querySelector("#screen") && document.querySelector("#screen").children.length, null, { timeout: 60000 });
  const ms = Date.now() - t0;
  await wait(1500); await anr();
  return { page, ms };
}
// Si Android muestra "la app no responde" (pasa en el Android virtual, que dibuja sin placa de video),
// lo anotamos, tocamos "Esperar" y seguimos
let anrs = 0;
async function anr() {
  const w = await sh("dumpsys window | grep -c 'Application Not Responding' || true");
  if (+w > 0) {
    anrs++; await shot("cartel-no-responde");
    // Buscar el botón "Wait" en la pantalla y tocarlo por coordenadas
    await sh("uiautomator dump /sdcard/ui.xml >/dev/null 2>&1");
    const xml = await sh("cat /sdcard/ui.xml");
    const m = xml.match(/text="(?:Wait|Esperar)"[^>]*bounds="\[(\d+),(\d+)\]\[(\d+),(\d+)\]"/);
    if (m) await sh(`input tap ${(+m[1] + +m[3]) >> 1} ${(+m[2] + +m[4]) >> 1}`); else await sh("input keyevent 4");
    await wait(2000);
  }
}
// Atrás "de verdad": si el teclado está abierto, Android primero lo cierra
async function back() { await anr(); if (/mInputShown=true/.test(await sh("dumpsys input_method | grep mInputShown"))) { await sh("input keyevent 4"); await wait(700); } await sh("input keyevent 4"); }
async function kill() { await sh(`am force-stop ${PKG}`); await wait(2000); }
// Cada paso tiene 3 minutos como máximo: si algo se cuelga, queda anotado y seguimos
async function step(name, fn) {
  try { await Promise.race([fn(), new Promise((_, no) => setTimeout(() => no(new Error("tardó más de 3 minutos")), 180000))]); }
  catch (e) { check(name, false, "se cortó: " + e.message.slice(0, 300)); await shot("trabado-" + name.replace(/\W+/g, "-")); }
}

let page, ms;
await step("arranque", async () => {
  ({ page, ms } = await launch());
  const info = await page.evaluate(() => ({ nativo: NATIVE, plataforma: PLATFORM, preferencias: !!P.Preferences, archivos: !!P.Filesystem, compartir: !!P.Share, notificaciones: !!P.LocalNotifications, version: navigator.userAgent.match(/Chrome\/[\d.]+/)?.[0] }));
  check("abre como app instalada", info.nativo && info.plataforma === "android" && info.preferencias, { ...info, msHastaVerse: ms });
  check("muestra la bienvenida la primera vez", await page.evaluate(() => !$("#onb").hidden));
  await shot("bienvenida");
});

await step("anotar", async () => {
  await page.evaluate(() => { Object.assign(S.settings, { onboarded: true, seen66: true, seen67: true, seenHome2: true }); $("#onb").hidden = true; save(); render(); });
  await wait(800); await shot("inicio-vacio");
  // Como una persona: con la app vacía se anota con el botón "Anotar el primero"
  await page.click("#screen [data-a=add]"); await wait(1000); await shot("formulario-primero");
  await page.fill("#txAmount", "12500"); await page.press("#txAmount", "Enter"); await wait(1500);
  check("anotar el primero con el formulario", (await page.evaluate(() => S.book.tx.length)) === 1);
  await page.waitForSelector("#qIn", { timeout: 10000 });
  await page.fill("#qIn", "me pagaron 80 mil"); await page.press("#qIn", "Enter"); await wait(1500);
  const tx = await page.evaluate(() => S.book.tx.map(t => [t.type, t.amount]));
  check("anotar con el formulario y con la barra rápida", tx.length === 2 && tx.some(t => t[0] === "expense" && t[1] === 12500) && tx.some(t => t[0] === "income" && t[1] === 80000), tx);
  await shot("dos-anotados");
  const stored = await page.evaluate(async () => ((await P.Preferences.get({ key: KEY })).value || "").length);
  check("se guarda en el almacenamiento de la app", stored > 100, { bytes: stored });
});

await step("cerrar del todo y volver a abrir", async () => {
  await kill();
  ({ page, ms } = await launch());
  const st = await page.evaluate(() => ({ movimientos: S.book.tx.length, bienvenida: !$("#onb").hidden }));
  check("los datos siguen después de cerrar la app", st.movimientos === 2 && !st.bienvenida, { ...st, msHastaVerse: ms });
  await shot("despues-de-cerrar");
});

await step("botón atrás", async () => {
  await page.evaluate(() => openTx(null, { type: "expense" })); await wait(800); await shot("formulario-abierto");
  await back(); await wait(900);
  check("atrás cierra el formulario", await page.evaluate(() => !document.querySelector("dialog[open]")));
  await page.evaluate(() => { R = { tab: "stats", sub: null }; render(); }); await wait(500);
  await back(); await wait(900);
  check("atrás vuelve al inicio", await page.evaluate(() => R.tab === "home"));
  await back(); await wait(1500);
  const focus = await sh("dumpsys window | grep -E 'mCurrentFocus|mFocusedApp' | head -2");
  check("atrás en el inicio minimiza la app", !focus.includes(`${PKG}/`) || /Launcher|launcher/.test(focus), focus.slice(0, 160));
  ({ page } = await launch());
  check("al volver sigue todo", (await page.evaluate(() => S.book.tx.length)) === 2);
});

await step("copia de seguridad", async () => {
  await page.evaluate(() => { const b = document.createElement("button"); b.dataset.a = "expJson"; b.hidden = true; document.body.append(b); b.click(); });
  await wait(3000); await shot("compartir-copia");
  const files = await sh(`run-as ${PKG} ls cache`);
  check("crea el archivo de copia y abre Compartir", /peso-a-peso-copia-.*\.json/.test(files), files.split("\n").filter(f => /copia/.test(f)));
  await sh("input keyevent 4"); await wait(1200);
});

await step("modo oscuro", async () => {
  await sh("cmd uimode night yes"); await wait(2500);
  await wait(1500);
  check("pasa a oscuro con la app abierta", await page.evaluate(() => { const [r, g, b] = getComputedStyle(document.body).backgroundColor.match(/[\d.]+/g).map(Number); return r + g + b < 200; }), await page.evaluate(() => getComputedStyle(document.body).backgroundColor));
  await shot("oscuro-sin-reiniciar");
  await kill(); ({ page } = await launch());
  check("abre en oscuro si el teléfono está en oscuro", await page.evaluate(() => { const [r, g, b] = getComputedStyle(document.body).backgroundColor.match(/[\d.]+/g).map(Number); return r + g + b < 200; }), await page.evaluate(() => getComputedStyle(document.body).backgroundColor));
  await shot("modo-oscuro");
  await kill();
  await sh("cmd uimode night no"); await wait(1500);
  ({ page } = await launch()); await wait(1500);
  check("vuelve a abrir en claro", await page.evaluate(() => { const [r, g, b] = getComputedStyle(document.body).backgroundColor.match(/[\d.]+/g).map(Number); return r + g + b > 500; }));
});

await step("negocio y pantallas", async () => {
  await page.evaluate(() => { sampleState(); const biz = newBook("business", "Mi local", "food"); S.books.push(biz); S.active = biz.id; sampleState(); save(); });
  await wait(1000);
  for (const t of ["home", "tx", "stats", "settings"]) { await page.evaluate(t => { document.querySelectorAll("dialog[open]").forEach(d => d.close()); R = { tab: t, sub: null }; render(); window.scrollTo(0, 0); }, t); await wait(700); await shot("negocio-" + t); }
  const subs = await page.evaluate(async () => { const out = []; for (const s of Object.keys(SUBS)) { try { if (s === "group") GID = (S.groups[0] || {}).id; R = { tab: "settings", sub: s, from: "settings" }; render(); } catch (e) { out.push(s + ": " + e.message); } } R = { tab: "home", sub: null }; render(); return out; });
  check("todas las pantallas se dibujan", !subs.length, subs);
});

await step("muchos datos", async () => {
  const r = await page.evaluate(async () => {
    const base = S.book.tx.slice(), out = [];
    for (let i = 0; i < 30000; i++) { const t = base[i % base.length]; out.push({ ...t, id: "v" + i, date: new Date(Date.now() - (i % 1825) * 864e5).toISOString().slice(0, 10) }); }
    S.book.tx = out; const a = performance.now(); await save(); return { msGuardar: Math.round(performance.now() - a), MB: +(JSON.stringify(S).length / 1048576).toFixed(1) };
  });
  await wait(2000); await kill();
  ({ page, ms } = await launch());
  const cnt = await page.evaluate(() => S.books.reduce((a, b) => a + b.tx.length, 0));
  check("guarda y abre con 30 mil movimientos", cnt >= 30000, { ...r, msAbrir: ms, movimientos: cnt });
  await shot("30-mil");
});

// Dato, no falla: en el Android virtual (sin placa de video) a veces aparece al arrancar. Confirmar en un teléfono real.
check("dato: carteles de 'no responde' y reaperturas en el Android virtual", true, { carteles: anrs, reaperturas: relaunches });
check("sin errores de la app en toda la prueba", !errs.length, [...new Set(errs)].slice(0, 20));
saveRes();
await dev.close();
process.exit(res.every(r => r.ok) ? 0 : 1);
