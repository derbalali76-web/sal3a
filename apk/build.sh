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
  "android": { "allowMixedContent": false, "adjustMarginsForEdgeToEdge": "force" }
}
JSON

rm -rf android
npx cap add android
npx cap sync android

RES=android/app/src/main/res

# 🌐 اسم التطبيق حسب لغة الهاتف (إن وُجد labels في apps.json)
node -e '
  const fs=require("fs"),a=require("./apps.json")[process.argv[1]],res=process.argv[2];
  if(!a.labels)process.exit(0);
  const esc=t=>t.replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/\x27/g,"\\\x27");
  for(const [lang,name] of Object.entries(a.labels)){
    const dir=res+"/values"+(lang==="default"?"":"-"+lang);
    if(lang==="default"){
      const f=dir+"/strings.xml"; let x=fs.readFileSync(f,"utf8");
      x=x.replace(/(<string name="app_name">)[^<]*/,"$1"+esc(name)).replace(/(<string name="title_activity_main">)[^<]*/,"$1"+esc(name));
      fs.writeFileSync(f,x);
    }else{
      fs.mkdirSync(dir,{recursive:true});
      fs.writeFileSync(dir+"/strings.xml",`<?xml version="1.0" encoding="utf-8"?>\n<resources>\n    <string name="app_name">${esc(name)}</string>\n    <string name="title_activity_main">${esc(name)}</string>\n</resources>\n`);
    }
  }' "$APP" "$RES"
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

# الكاميرا (تصوير السلعة) + الميكروفون (التعرّف على الصوت بمحرّك الهاتف)
sed -i 's#<uses-permission android:name="android.permission.INTERNET" />#<uses-permission android:name="android.permission.INTERNET" />\n    <uses-permission android:name="android.permission.CAMERA" />\n    <uses-permission android:name="android.permission.RECORD_AUDIO" />\n    <uses-permission android:name="android.permission.MODIFY_AUDIO_SETTINGS" />\n    <queries><intent><action android:name="android.speech.RecognitionService" /></intent></queries>#' android/app/src/main/AndroidManifest.xml

# رقم النسخة = رقم التشغيل في GitHub Actions
sed -i -E "s/versionCode [0-9]+/versionCode $VCODE/; s/versionName \"[^\"]*\"/versionName \"1.$VCODE\"/" android/app/build.gradle

(cd android && ./gradlew --no-daemon assembleRelease)
cp android/app/build/outputs/apk/release/app-release-unsigned.apk "../$APP-unsigned.apk"
