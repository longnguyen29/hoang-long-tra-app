#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"
sdk=${ANDROID_HOME:-${ANDROID_SDK_ROOT:?Set ANDROID_HOME}}
bt="$sdk/build-tools/35.0.0"
jar="$sdk/platforms/android-35/android.jar"
mkdir -p out/classes out/dex
"$bt/aapt2" compile --dir res -o out/res.zip
"$bt/aapt2" link -o out/base.apk --manifest AndroidManifest.xml -I "$jar" out/res.zip
javac --release 8 -cp "$jar" -encoding UTF-8 -d out/classes src/*.java
"$bt/d8" --lib "$jar" --min-api 29 --output out/dex out/classes/vn/hoanglong/recorder/*.class
(cd out/dex && zip -q -j ../base.apk classes.dex)
"$bt/zipalign" -f 4 out/base.apk out/aligned.apk
if [[ ! -f out/debug.jks ]]; then
  keytool -genkeypair -keystore out/debug.jks -storepass android -keypass android -alias hl -keyalg RSA -validity 3650 -dname "CN=Hoang Long Test"
fi
"$bt/apksigner" sign --ks out/debug.jks --ks-pass pass:android --out out/HoangLongSync.apk out/aligned.apk
"$bt/apksigner" verify --verbose out/HoangLongSync.apk
