# Dónde quedamos (23/12/2026)

**Versión 6.9.0** (rama `claude/web-lista`; se publica al pasarla a `main`): privacidad, términos, 404 propia, `robots.txt`,
`sitemap.xml`, título y datos para Google, reglas de seguridad del navegador (CSP), aviso de cookies, formularios que marcan
el error en el campo, contraste revisado en todos los estilos, íconos más livianos y apertura rápida con mala señal.
Se revisa todo con `node tests/web/sitio.js`.

- **Contador de visitas:** está hecho y apagado. Crear una cuenta en goatcounter.com y poner el código en `ANALYTICS` (`index.html`).
  Al prenderlo, actualizar "Contador de visitas" en `privacidad.html`.
- **Google:** dar de alta el sitio en Search Console y mandar `sitemap.xml`.
- **Clave de firma de Android:** `prueba.keystore` y su contraseña son públicas. Antes de repartir más el APK, pasar a la clave
  definitiva (secretos KEYSTORE_*). Cambiarla obliga a desinstalar: avisar antes que hagan una copia de seguridad.

# Antes (8/12/2026, a la noche)

**Versión:** 6.8.8, publicada en https://peso-a-peso.github.io y como APK en
https://github.com/peso-a-peso/peso-a-peso.github.io/releases/download/android/PesoAPeso.apk

## Hecho
- App de Android (Capacitor 9) que se arma sola en GitHub Actions con cada cambio (`.github/workflows/android.yml`).
- **Prueba en Android 6.8.8: 18 de 18 pasos en verde** (abrir, anotar, datos tras cerrar, botón atrás, copia, modo oscuro, negocio, 30 mil movimientos).
- Prueba automática en un Android 14 virtual (`.github/workflows/android-test.yml`, `app/test/e2e.mjs`).
  Resultados, capturas y registro de Android en https://github.com/peso-a-peso/peso-a-peso.github.io/releases/tag/android-test
- Pruebas de estrés y revisión completa de la web: todo en verde. Están en `tests/web/`
  (`bash tests/web/correr-todo.sh`, necesita `npm install` dentro de `tests/web`).
- Un solo link para todos: en Android ofrece bajar el APK, en iPhone explica "Agregar a inicio", en la compu ofrece instalar.
- Vista previa del link para WhatsApp (`og.jpg`).
- Modo oscuro en Android: sigue al teléfono al arrancar y con la app abierta (plugin nativo `Tema`).

## Pendiente
- **Logo nuevo**: ver `docs/logo/brief.md`. Conectar Recraft en https://claude.ai/customize/connectors
  (`https://mcp.recraft.ai/mcp`) y abrir una sesión nueva.
- En el Android virtual (sin placa de video) a veces aparece el cartel de "no responde" al arrancar.
  Confirmar en un teléfono real que no pase.
- Probar en teléfonos reales (iPhone y Android) una semana. Mensajes de WhatsApp en `docs/difusion/mensajes-whatsapp.md`.
- ~~Mail de contacto~~: hecho el 10/12/2026, soporte.pesoapeso (arroba) gmail.com (en `CONTACT` de `index.html` y en `privacidad.html`).
- Google Play: cuenta (USD 25), clave definitiva (secretos KEYSTORE_* del workflow), prueba cerrada 12 personas / 14 días.
- App Store de iPhone: más adelante (USD 99/año).

## Para retomar
Abrir una sesión nueva con este repositorio y decir: "seguimos con Peso a Peso, leé docs/notas-para-seguir.md".
Si ya está conectado Recraft: "seguimos con el logo de Peso a Peso" (todo en `docs/logo/brief.md`).
