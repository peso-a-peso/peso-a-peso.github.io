#!/bin/bash
# Lo corre GitHub dentro del Android virtual: instala la app de prueba y ejecuta e2e.mjs
set -x
adb wait-for-device
adb install -r app/android/app/build/outputs/apk/debug/app-debug.apk
cd app/test && node e2e.mjs
