#!/bin/bash
# Build the small Android client directly with SDK tools. No Gradle cache or daemon.
set -euo pipefail
cd "$(dirname "$0")"
mobile="$(cd .. && pwd)"
mode="${1:---apk}"
if [[ $# -gt 1 || ( "$mode" != --apk && "$mode" != --bundle ) ]]; then
    echo "Usage: $0 [--apk | --bundle]" >&2
    exit 2
fi
out="${DD_BUILD_DIR:-$mobile/../mobile-builds}"
node ../../tools/housekeeping.mjs --build
node ../../tools/notices.mjs --check
mkdir -p "$out"
tmp="$(mktemp -d "${TMPDIR:-/tmp}/velthrain-android.XXXXXXXX")"
trap 'rm -rf "$tmp"' EXIT
sdk="${ANDROID_HOME:-${ANDROID_SDK_ROOT:-}}"
api="${ANDROID_JAR:-$sdk/platforms/android-36/android.jar}"
tools="${BUILD_TOOLS:-$sdk/build-tools/36.0.0}"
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
    echo "Install Android build-tools 36 or set BUILD_TOOLS to their location." >&2
    exit 2
fi
if [[ ! -s "$api" ]]; then
    echo "Supply ANDROID_JAR with the Android API 36 public stubs (see README)." >&2
    exit 2
fi
"$aapt" dump badging "$api" > "$tmp/platform"
grep -q "^sdkVersion:'36'" "$tmp/platform" || { echo "Expected Android 16 SDK platform 36." >&2; exit 2; }
link_options=()
if [[ "$mode" == --bundle ]]; then
    if [[ ! -s "${BUNDLETOOL_JAR:-}" ]]; then
        echo "Set BUNDLETOOL_JAR to the verified standalone bundletool JAR. See mobile/README.md." >&2
        exit 2
    fi
    link_options=(--proto-format)
fi
mkdir -p "$tmp"/{assets,classes,gen,res/values,res/drawable-nodpi}
cp ../../LICENSE ../../PHILOSOPHY.md ../../THIRD_PARTY_NOTICES.md "$tmp/assets/"
cp theme.xml "$tmp/res/values/styles.xml"
cp ../icons/crest-512.png "$tmp/res/drawable-nodpi/crest.png"
"$aapt" compile --dir "$tmp/res" -o "$tmp/res.zip"
"$aapt" link ${link_options[@]+"${link_options[@]}"} -I "$api" -A "$tmp/assets" --manifest AndroidManifest.xml --java "$tmp/gen" \
    -o "$tmp/base.apk" "$tmp/res.zip"
javac -encoding UTF-8 --release 8 -classpath "$api" -d "$tmp/classes" \
    GameActivity.java DeviceSettings.java "$tmp/gen/tech/inspaired/velthrain/R.java"
jar cf "$tmp/classes.jar" -C "$tmp/classes" .
"${dex[@]}" --lib "$api" --min-api 26 --release --output "$tmp" "$tmp/classes.jar"
if [[ "$mode" == --bundle ]]; then
    # Bundle modules use protocol-buffer resources, with dex and manifest in
    # separate directories. Do not copy the debug APK or its signature.
    mkdir -p "$tmp/module/manifest" "$tmp/module/dex"
    unzip -q "$tmp/base.apk" -d "$tmp/module"
    mv "$tmp/module/AndroidManifest.xml" "$tmp/module/manifest/"
    mv "$tmp/classes.dex" "$tmp/module/dex/"
    (cd "$tmp/module" && zip -q -r -X "$tmp/base.zip" manifest dex res assets resources.pb)
    java -jar "$BUNDLETOOL_JAR" build-bundle --modules="$tmp/base.zip" --output="$tmp/game.aab"
    java -jar "$BUNDLETOOL_JAR" validate --bundle="$tmp/game.aab"
    java -jar "$BUNDLETOOL_JAR" dump manifest --bundle="$tmp/game.aab" > "$tmp/manifest.xml"
    python3 verify.py "$tmp/game.aab" "$tmp/manifest.xml"
    cp "$tmp/game.aab" "$out/Velthrain-unsigned.aab"
    echo "Validated unsigned bundle. Sign with your Play upload key before submission."
    exit 0
fi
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
        -dname "CN=Android Debug,O=Velthrain,C=US"
fi
"${sign[@]}" sign --ks "$key" --ks-key-alias androiddebugkey --ks-pass pass:android \
    --out "$tmp/velthrain.apk" "$tmp/base.apk"
"${sign[@]}" verify --verbose "$tmp/velthrain.apk"
"$aapt" dump badging "$tmp/velthrain.apk" | grep -E "^(package:|sdkVersion|targetSdkVersion|uses-permission|launchable-activity)"
python3 verify.py "$tmp/velthrain.apk"
cp "$tmp/velthrain.apk" "$out/Velthrain-Android-debug.apk"
echo "Android build complete."
