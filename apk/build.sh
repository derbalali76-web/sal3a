#!/usr/bin/env bash
# يبني APK واحداً (goldpro أو portal) — يُستدعى من .github/workflows/android-apk.yml
set -euo pipefail
APP="$1"; VCODE="${2:-1}"
cd "$(dirname "$0")"
read -r APPID APPNAME URL ICON < <(node -e '
  const a=require("./apps.json")[process.argv[1]];
  if(!a){console.error("unknown app");process.exit(1)}
  console.log([a.appId,a.appName.replace(/ /g," "),a.url,a.icon].join(" "));' "$APP")
APPNAME="${APPNAME//$' '/ }"
HOST="$(node -e 'console.log(new URL(process.argv[1]).host)' "$URL")"

cat > capacitor.config.json <<JSON
{
  "appId": "$APPID",
  "appName": "$APPNAME",
  "webDir": "www",
  "server": { "url": "$URL", "androidScheme": "https", "allowNavigation": ["$HOST"] },
  "android": { "allowMixedContent": false }
}
JSON

rm -rf android
npx cap add android
npx cap sync android

RES=android/app/src/main/res
rm -rf "$RES/mipmap-anydpi-v26"
for d in mdpi:48 hdpi:72 xhdpi:96 xxhdpi:144 xxxhdpi:192; do
  dir="$RES/mipmap-${d%%:*}"; sz="${d##*:}"
  mkdir -p "$dir"
  convert "$ICON" -resize "${sz}x${sz}" "$dir/ic_launcher.png"
  cp "$dir/ic_launcher.png" "$dir/ic_launcher_round.png"
  cp "$dir/ic_launcher.png" "$dir/ic_launcher_foreground.png"
done

# شاشة البداية: أيقونة التطبيق على خلفية بيضاء بدل شعار Capacitor
for f in $(find "$RES" -name splash.png); do
  dim="$(identify -format '%wx%h' "$f")"; w="${dim%x*}"; h="${dim#*x}"
  s=$(( (w<h?w:h)/3 ))
  convert -size "$dim" xc:white \( "$ICON" -resize "${s}x${s}" \) -gravity center -composite "$f"
done

# الكاميرا (تصوير السلعة) — نافذة اختيار الملف تطلبها
sed -i 's#<uses-permission android:name="android.permission.INTERNET" />#<uses-permission android:name="android.permission.INTERNET" />\n    <uses-permission android:name="android.permission.CAMERA" />#' android/app/src/main/AndroidManifest.xml

# رقم النسخة = رقم التشغيل في GitHub Actions
sed -i -E "s/versionCode [0-9]+/versionCode $VCODE/; s/versionName \"[^\"]*\"/versionName \"1.$VCODE\"/" android/app/build.gradle

(cd android && ./gradlew --no-daemon assembleRelease)
cp android/app/build/outputs/apk/release/app-release-unsigned.apk "../$APP-unsigned.apk"
