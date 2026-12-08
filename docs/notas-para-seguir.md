# Dónde quedamos (8/12/2026)

**Versión:** 6.8.8, publicada en https://peso-a-peso.github.io y como APK en
https://github.com/peso-a-peso/peso-a-peso.github.io/releases/download/android/PesoAPeso.apk

## Hecho
- App de Android (Capacitor 9) que se arma sola en GitHub Actions con cada cambio (`.github/workflows/android.yml`).
- Prueba automática en un Android 14 virtual (`.github/workflows/android-test.yml`, `app/test/e2e.mjs`).
  Resultados, capturas y registro de Android en https://github.com/peso-a-peso/peso-a-peso.github.io/releases/tag/android-test
- Pruebas de estrés y revisión completa de la web: todo en verde.
- Un solo link para todos: en Android ofrece bajar el APK, en iPhone explica "Agregar a inicio", en la compu ofrece instalar.
- Vista previa del link para WhatsApp (`og.jpg`).
- Modo oscuro en Android: sigue al teléfono al arrancar y con la app abierta (plugin nativo `Tema`).

## Pendiente
- **Logo nuevo**: ver `docs/logo/brief.md`. Conectar Recraft en https://claude.ai/customize/connectors
  (`https://mcp.recraft.ai/mcp`) y abrir una sesión nueva.
- En el Android virtual (sin placa de video) a veces aparece el cartel de "no responde" al arrancar.
  Confirmar en un teléfono real que no pase.
- Probar en teléfonos reales (iPhone y Android) una semana. Mensajes de WhatsApp listos en la conversación.
- Mail de contacto: `CONTACT` en `index.html` y la sección comentada en `privacidad.html`.
- Google Play: cuenta (USD 25), clave definitiva (secretos KEYSTORE_* del workflow), prueba cerrada 12 personas / 14 días.
- App Store de iPhone: más adelante (USD 99/año).
