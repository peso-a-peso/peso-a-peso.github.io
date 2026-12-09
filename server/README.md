# Servidor de los espacios compartidos

Es un buzón: cada teléfono deja sus cambios cifrados y busca los de los demás. La llave para leerlos va solo en el link de invitación y nunca llega al servidor. El servidor no puede leer ningún gasto.

Corre en Cloudflare Workers con una base D1. Con el plan gratis alcanza para empezar: 100 mil consultas por día. Cada teléfono con un espacio compartido abierto consulta cada 8 segundos, unas 450 veces por hora de uso. Si se queda corto, el plan pago sale USD 5 por mes y da 10 millones de consultas.

## Probarlo en la compu

```bash
cd server
npm install
npm run db:local
npm run dev
```

Después, en la app (en el navegador), abrir la consola y poner:

```js
localStorage.setItem("pap.syncUrl", "http://127.0.0.1:8787"); location.reload()
```

Prueba completa con varios teléfonos: `node tests/web/compartir.js 8090 8787`, con la web servida en el puerto 8090.

## Ponerlo en internet (una sola vez)

1. Crear una cuenta gratis en https://dash.cloudflare.com/sign-up
2. Crear la base y copiar el `database_id` que devuelve en `wrangler.toml`:
   ```bash
   npx wrangler d1 create peso-a-peso
   ```
3. Crear las tablas y subir el servidor:
   ```bash
   npm run db:remote
   npm run deploy
   ```
4. El servidor queda en una dirección como `https://peso-a-peso.TU-NOMBRE.workers.dev`. Ponerla en `SYNC_URL`, en `index.html`. Hasta que se haga eso, la app no muestra la opción de compartir.

Para los pasos 2 y 3 hace falta un token de Cloudflare con permiso para editar Workers y D1.
