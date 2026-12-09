# Peso a Peso

App para llevar tus cuentas: anotá gastos e ingresos, mirá cuánto podés gastar hoy, dividí gastos con amigos y llevá la caja de tu negocio. Pensada para Argentina: dólar, inflación, cuotas, aguinaldo y fiados.

**Abrir la app:** https://peso-a-peso.github.io/

Tus datos quedan en tu teléfono: no hay cuentas ni contraseñas. Solo los espacios que compartas con otros teléfonos pasan por un servidor, cifrados de punta a punta (ver `server/`). Ver [privacidad y aviso legal](https://peso-a-peso.github.io/privacidad.html).

## Cómo está hecha

- `index.html`: toda la app en un solo archivo (HTML, CSS y JavaScript, sin dependencias).
- `fonts/`: tipografías Fraunces y Geist.
- `manifest.webmanifest`, `icon*.png`, `icon.svg`: para instalarla en el teléfono desde el navegador.
- `sw.js`: permite abrirla sin conexión. Siempre busca primero la versión nueva.
- `privacidad.html`: política de privacidad y aviso legal pública.
- `server/`: el servidor de los espacios compartidos (Cloudflare). Solo guarda datos cifrados. Cómo ponerlo en internet: `server/README.md`.

Se publica sola con GitHub Pages desde la rama `main`.

## Pendiente antes de lanzar en tiendas

- Completar el mail de contacto en `index.html` (constante `CONTACT`) y en `privacidad.html`.

© 2026 Peso a Peso. Todos los derechos reservados.
