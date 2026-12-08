# Logo de Peso a Peso: brief para Recraft

Al dueño de la app no le convence el logo actual (una P crema con una moneda camel sobre fondo bordó).
El 8/12/2026 dibujé bocetos a mano porque Recraft no estaba conectado: `opciones-2026-12-08.png`
(código en `bocetos.py`). Todavía no eligió ninguno.

| Opción | Idea | Nota |
|---|---|---|
| A | P + moneda (actual) | Simple, pero no dice "plata" ni "ahorro" |
| B | Tres pilas de monedas que crecen | La que mejor cuenta "peso a peso"; mi recomendación |
| B2 | Pilas + moneda que llega arriba | Más cargada |
| C | Moneda con $ | Clarísima, pero muy común entre apps de plata |
| D | Dos monedas apoyadas | Se pierde en tamaño chico |

Descartadas: signo $ solo (genérico), P con barras (cargada), moneda en ranura (parece ícono de perfil),
moneda con tilde (parece app de tareas). Una P sola en un círculo se lee como cartel de estacionamiento.

## Brief para la primera tanda en Recraft

```
Subject:     ícono de app de finanzas personales y de pequeños negocios (Argentina) llamada "Peso a Peso":
             la idea de ir sumando de a poco (monedas que se apilan / crecen). Una sola idea por generación.
Style:       vector_illustration, plano, geométrico, sin texto, sin degradados complejos en el dibujo
Palette:     fondo bordó #5c1524 (degradé #7a1f33 → #3e0d18), dibujo crema #f3e4cc y camel #e2b293
Background:  cuadrado redondeado bordó (ícono de app) y también versión con fondo transparente
Output:      SVG
Size:        1024 x 1024
Variants:    6 a 8 (pilas que crecen, moneda + P, monedas apiladas en escalera, alcancía mínima, $ estilizado)
```

## Dónde va el logo cuando se elija

- `index.html`: la constante `LOGO` (marca en la app) y `<link rel="icon">`
- `icon.svg`, `icon-192.png`, `icon-512.png` (web, iPhone, manifest)
- `og.jpg` (vista previa en WhatsApp; se arma desde `scratchpad/og.html`, rehacer con el logo nuevo)
- Android: `app/assets/icon-only.png`, `icon-foreground.png`, `icon-background.png` y después
  `npx @capacitor/assets generate --android` dentro de `app/` (con Node 24)
