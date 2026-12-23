// Copia la app web (raíz del repo) a app/www y le suma el puente de Capacitor.
import { cpSync, mkdirSync, rmSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
const app = join(dirname(fileURLToPath(import.meta.url)), "..");
const root = join(app, "..");
const www = join(app, "www");
rmSync(www, { recursive: true, force: true });
mkdirSync(www, { recursive: true });
for (const f of ["fonts", "icon.svg", "icon-192.png", "favicon.ico", "privacidad.html", "terminos.html", "paginas.css"]) cpSync(join(root, f), join(www, f), { recursive: true });
cpSync(join(app, "node_modules/@capacitor/core/dist/capacitor.js"), join(www, "capacitor.js"));
let html = readFileSync(join(root, "index.html"), "utf8");
// El puente va antes que el código de la app. En la app no hacen falta el manifiesto ni el modo sin conexión.
html = html.replace("<head>", '<head>\n<script src="capacitor.js"></script>');
html = html.replace(/<link rel="manifest"[^>]*>\n?/, "");
html = html.replace(/<script>if \("serviceWorker" in navigator[^<]*<\/script>\n?/, "");
// Las reglas de seguridad del navegador son para la web; adentro de la app manda Capacitor.
html = html.replace(/<meta http-equiv="Content-Security-Policy"[^>]*>\n?/, "");
writeFileSync(join(www, "index.html"), html);
console.log("www listo");
