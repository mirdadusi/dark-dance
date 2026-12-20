#!/bin/bash
# Build the small Android client directly with SDK tools. No Gradle cache or daemon.
set -euo pipefail
cd "$(dirname "$0")"
mobile="$(cd .. && pwd)"
out="$mobile/../mobile-builds"
mkdir -p "$out"
tmp="$(mktemp -d "${TMPDIR:-/tmp}/dance-android.XXXXXXXX")"
trap 'rm -rf "$tmp"' EXIT
sdk="${ANDROID_HOME:-${ANDROID_SDK_ROOT:-}}"
api="${ANDROID_JAR:-$sdk/platforms/android-35/android.jar}"
tools="${BUILD_TOOLS:-$sdk/build-tools/35.0.0}"
xa="/Library/Frameworks/Xamarin.Android.framework/Versions/Current/lib/xamarin.android/xbuild/Xamarin/Android"
if [[ -x "$tools/aapt2" ]]; then
    aapt="$tools/aapt2"
    dex=("$tools/d8")
    sign=("$tools/apksigner")
elif [[ -x "$xa/Darwin/aapt2" ]]; then
    aapt="$xa/Darwin/aapt2"
    dex=(java -cp "$xa/r8.jar" com.android.tools.r8.D8)
    sign=(java -jar "$xa/apksigner.jar")
else
    echo "Install Android build-tools 35 or set BUILD_TOOLS to their location." >&2
    exit 2
fi
if [[ ! -s "$api" ]]; then
    echo "Supply ANDROID_JAR with the Android API 35 public stubs (see README)." >&2
    exit 2
fi
mkdir -p "$tmp"/{assets,classes,gen,res/values,res/drawable-nodpi}
cp ../../LICENSE ../../PHILOSOPHY.md ../../THIRD_PARTY_NOTICES.md "$tmp/assets/"
cp theme.xml "$tmp/res/values/styles.xml"
cp ../icons/crest-512.png "$tmp/res/drawable-nodpi/crest.png"
"$aapt" compile --dir "$tmp/res" -o "$tmp/res.zip"
"$aapt" link -I "$api" -A "$tmp/assets" --manifest AndroidManifest.xml --java "$tmp/gen" \
    -o "$tmp/base.apk" "$tmp/res.zip"
javac -encoding UTF-8 --release 8 -classpath "$api" -d "$tmp/classes" \
    GameActivity.java "$tmp/gen/tech/inspaired/darkdance/R.java"
jar cf "$tmp/classes.jar" -C "$tmp/classes" .
"${dex[@]}" --lib "$api" --min-api 26 --release --output "$tmp" "$tmp/classes.jar"
(cd "$tmp" && zip -q base.apk classes.dex)
if [[ -x "$tools/zipalign" ]]; then
    "$tools/zipalign" -f 4 "$tmp/base.apk" "$tmp/aligned.apk"
    mv "$tmp/aligned.apk" "$tmp/base.apk"
fi

# This is a local test build. Never place production signing material in the project.
key="${DD_DEBUG_KEYSTORE:-$tmp/development.jks}"
if [[ ! -r "$key" ]]; then
    keytool -genkeypair -keystore "$key" -storepass android -keypass android \
        -alias androiddebugkey -keyalg RSA -keysize 2048 -validity 3650 \
        -dname "CN=Android Debug,O=Dark Dance,C=US"
fi
"${sign[@]}" sign --ks "$key" --ks-key-alias androiddebugkey --ks-pass pass:android \
    --out "$tmp/dance.apk" "$tmp/base.apk"
"${sign[@]}" verify --verbose "$tmp/dance.apk"
"$aapt" dump badging "$tmp/dance.apk" | grep -E "^(package:|sdkVersion|targetSdkVersion|uses-permission|launchable-activity)"
python3 verify.py "$tmp/dance.apk"
cp "$tmp/dance.apk" "$out/Dark-Dance-Android-debug.apk"
echo "Android build complete."
