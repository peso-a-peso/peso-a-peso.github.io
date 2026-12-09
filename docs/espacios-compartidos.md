# Espacios compartidos: varios teléfonos con las mismas cuentas

*9/12/2026: **hecho y probado**, falta ponerlo en internet. La opción de compartir aparece en la app recién cuando el servidor esté en internet y su dirección esté en `SYNC_URL` (`index.html`). Pasos en `server/README.md`.*

**Cómo quedó:**
- Ajustes → "Compartir con otros teléfonos", o Espacios → editar → "Compartir con otros teléfonos". Se pone tu nombre y sale un link para mandar por WhatsApp.
- El que recibe el link lo abre, pone su nombre y listo. En la app de Android: Espacios → "Unirme a un espacio compartido" y pegar el link.
- Cada movimiento nuevo muestra quién lo anotó.
- El espacio abierto se actualiza cada 8 segundos y los demás espacios, cada minuto. Sin internet se sigue usando y se manda todo cuando vuelve la conexión.
- "Dejar este espacio": a vos te queda una copia. "Dejar de compartir para todos": se borra del servidor y a cada uno le queda una copia.
- Para sacar a alguien: dejar de compartir y volver a compartir. El link viejo deja de andar.
- Pruebas: `tests/web/compartir.js`, con 3 teléfonos anotando a la vez, sin internet, con un teléfono nuevo y con un negocio de 30 mil ventas. Todas en verde.

**Lo que falta o se puede mejorar:**
- QR para invitar (por ahora es solo con link).
- Si dos teléfonos venden el mismo producto al mismo tiempo, el stock puede quedar mal por una unidad, porque gana el último cambio.
- Permisos por persona (por ejemplo, un empleado que no vea la ganancia).
- Cuando la app de Android esté en Google Play, que el link abra directamente la app.

---

*Propuesta original:*

## La idea

Una familia o un negocio con 5 teléfonos. Todos anotan en el mismo espacio y ven lo mismo: los gastos de todos, el saldo y la caja del día. Cuando alguien anota un gasto, aparece en los otros teléfonos.

## Por qué hoy no se puede

Hoy Peso a Peso guarda todo **solo en el teléfono**. No hay cuentas ni servidor. Para que 5 teléfonos vean lo mismo, los cambios tienen que pasar por algún lado. **Hace falta un servidor**, aunque sea uno chico y gratis al principio.

Lo bueno es que la app ya está armada en **espacios** ("Personal", "Mi negocio"…), y cada movimiento tiene su propio número de identificación. Eso es justo lo que se necesita para compartir. No hay que rehacer la app: se agrega la opción de **compartir un espacio**.

## Cómo lo usaría la gente

1. En un espacio (por ejemplo "Familia" o "Kiosco"), tocás **Compartir espacio**.
2. La app arma un **link o un QR** de invitación. Lo mandás por WhatsApp.
3. La otra persona abre el link con Peso a Peso instalada, pone su nombre ("Mamá", "Juan", "Caja 2") y listo: ya ve el espacio.
4. Desde ahí, lo que anota cualquiera aparece en todos los teléfonos en unos segundos.
5. Cada movimiento muestra **quién lo anotó**.
6. Sin internet se sigue usando igual. Los cambios se mandan cuando vuelve la conexión.

**No hace falta mail ni contraseña.** El link de invitación funciona como llave. El espacio "Personal" de cada uno sigue siendo privado y queda solo en su teléfono. Solo se comparte el espacio que vos elegís.

## Cuidar la promesa de privacidad

Hoy la app promete "nosotros no vemos tus datos". Esa promesa se puede mantener con **cifrado de punta a punta**:

- La llave del espacio va dentro del link de invitación y **nunca llega al servidor**.
- El servidor solo guarda datos cifrados, que para él son ilegibles. Nadie que entre al servidor puede leer los gastos, ni siquiera nosotros.
- La contra: si todos los teléfonos pierden la llave (por ejemplo, todos borran la app), el espacio no se puede recuperar. Por eso las copias de seguridad siguen existiendo.

Igual hay que cambiar los textos de privacidad (en `privacidad.html` y dentro de la app) para explicar que los espacios compartidos sí pasan por un servidor, cifrados. También hay que actualizar el formulario de "Seguridad de los datos" de Google Play.

## Qué hay que construir

| Parte | Qué es | Tamaño |
|---|---|---|
| Servidor | Un lugar donde los teléfonos dejan y buscan cambios cifrados. Se puede usar un servicio que ya lo trae hecho (Supabase o Cloudflare) | Chico |
| Sincronizar | Cada cambio (anotar, editar, borrar) se guarda como un paso y se manda a los demás. Si dos personas editan lo mismo, gana el último cambio | Mediano: es lo más delicado |
| Invitar | Link y QR de invitación, pantalla para unirse y para ponerse un nombre | Chico |
| Miembros | Ver quién está en el espacio, sacar a alguien (y cambiar la llave para que no pueda volver a entrar) | Chico |
| Quién anotó qué | Nombre de la persona en cada movimiento, filtro por persona | Chico |
| Pruebas | 5 teléfonos anotando a la vez, sin internet, con conflictos | Mediano |
| Textos legales | Privacidad, aviso en la app y Google Play | Chico |

Para más adelante, si hace falta en negocios: **permisos por persona**. Por ejemplo, que un empleado pueda cargar ventas pero no vea la ganancia del mes.

## Costos

- **Supabase** o **Cloudflare** tienen planes gratis que alcanzan para miles de espacios al principio, porque los datos de cada uno son chicos.
- Si la app crece mucho, el costo arranca en unos USD 5 a 25 por mes.

## Qué necesito de vos para arrancar

1. **Elegir el servicio.** Recomiendo **Cloudflare**: es gratis, rápido en Argentina y alcanza para un servidor tan simple. Supabase también sirve.
2. **Crear la cuenta** en ese servicio (es gratis) y darme acceso a esta sesión. Te va a aparecer un formulario seguro para pegar la clave. **No la pegues en el chat.**
3. **Confirmar el cifrado de punta a punta.** Recomiendo que sí, así seguimos pudiendo decir "no vemos tus datos".

Con eso armo todo en una rama aparte y lo pruebo con varios teléfonos simulados antes de publicarlo.
