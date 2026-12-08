#!/bin/bash
# Lo corre GitHub dentro del Android virtual: instala la app de prueba y ejecuta e2e.mjs
set -x
mkdir -p app/test/e2e-out
adb wait-for-device
adb install -r app/android/app/build/outputs/apk/debug/app-debug.apk
adb logcat -c
(cd app/test && timeout 1500 node e2e.mjs); code=$?
adb logcat -d -v time > app/test/e2e-out/logcat-completo.txt
grep -E "Capacitor|chromium|AndroidRuntime|pesoapeso|FATAL" app/test/e2e-out/logcat-completo.txt | tail -n 600 > app/test/e2e-out/logcat.txt
# Detalle de lo que hacía la app cuando Android la vio trabada
adb root >/dev/null 2>&1; sleep 3
adb pull /data/anr app/test/e2e-out/anr >/dev/null 2>&1 || true
exit $code
