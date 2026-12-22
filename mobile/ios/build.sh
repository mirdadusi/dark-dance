#!/bin/bash
# Simulator build for Apple Silicon and an optional unsigned arm64 iPhone compile check.
set -euo pipefail
cd "$(dirname "$0")"
out="${DD_BUILD_DIR:-$(cd ../.. && pwd)/mobile-builds}"
node ../../tools/housekeeping.mjs --build
node ../../tools/notices.mjs --check
mkdir -p "$out"
tmp="$(mktemp -d "${TMPDIR:-/tmp}/velthrain-ios.XXXXXXXX")"
trap 'rm -rf "$tmp"' EXIT
build() {
    local sdk="$1"
    local app="$tmp/$sdk/Velthrain.app"
    # actool needs a simulator runtime even for the iPhone target. Macs with only
    # the SDKs can package the same PNG resources directly for local testing.
    local assets=()
    if ! xcrun simctl list runtimes available | grep '^iOS ' >/dev/null; then
        assets=("EXCLUDED_SOURCE_FILE_NAMES=Assets.xcassets")
    fi
    xcodebuild -quiet -project Velthrain.xcodeproj -target Velthrain \
        -configuration Release -sdk "$sdk" SYMROOT="$tmp/sym" OBJROOT="$tmp/obj" \
        CONFIGURATION_BUILD_DIR="$tmp/$sdk" CLANG_MODULE_CACHE_PATH="$tmp/Clang" \
        MODULE_CACHE_DIR="$tmp/Clang" ARCHS=arm64 ONLY_ACTIVE_ARCH=NO CODE_SIGNING_ALLOWED=NO \
        GCC_GENERATE_DEBUGGING_SYMBOLS=NO \
        "${assets[@]+"${assets[@]}"}" build
    # Keep the source checkout and temporary object paths out of the release.
    if LC_ALL=C grep -aFq -e "$PWD/" -e "$tmp/" -e '/Users/' -e '/var/folders/' "$app/Velthrain"; then
        echo "Executable still contains local build paths." >&2
        exit 1
    fi
    if [[ ! -f "$app/Assets.car" ]]; then
        cp ../icons/crest-512.png "$app/Crest.png"
        for pair in Icon60@2x:120 Icon60@3x:180 Icon76@2x:152 Icon83.5@2x:167; do
            sips -Z "${pair#*:}" ../icons/crest-512.png --out "$app/${pair%:*}.png" >/dev/null
        done
        plutil -insert CFBundleIcons -json '{"CFBundlePrimaryIcon":{"CFBundleIconFiles":["Icon60"]}}' "$app/Info.plist"
        plutil -insert 'CFBundleIcons~ipad' -json '{"CFBundlePrimaryIcon":{"CFBundleIconFiles":["Icon60","Icon76","Icon83.5"]}}' "$app/Info.plist"
        plutil -remove UILaunchScreen.UIColorName "$app/Info.plist"
    fi
    plutil -lint "$app/Info.plist"
    plutil -lint "$app/PrivacyInfo.xcprivacy"
    [[ -s "$app/Assets.car" || -s "$app/Crest.png" ]]
    local version
    version="$(plutil -extract CFBundleShortVersionString raw Info.plist)"
    for symbol in 'https://relax.inspaired.tech/velthrain/' 'mailto:mirda.dusi@gmail.com' "VelthrainiOS/$version" VelthrainNative dd-native-settings; do
        LC_ALL=C grep -aFq "$symbol" "$app/Velthrain"
    done
    [[ "$(plutil -extract NSPrivacyAccessedAPITypes.0.NSPrivacyAccessedAPIType raw "$app/PrivacyInfo.xcprivacy")" == NSPrivacyAccessedAPICategoryUserDefaults ]]
    [[ "$(plutil -extract NSPrivacyAccessedAPITypes.0.NSPrivacyAccessedAPITypeReasons.0 raw "$app/PrivacyInfo.xcprivacy")" == CA92.1 ]]
    for key in CFBundleVersion CFBundleShortVersionString; do
        [[ "$(plutil -extract "$key" raw "$app/Info.plist")" == "$(plutil -extract "$key" raw Info.plist)" ]]
    done
    for notice in LICENSE PHILOSOPHY.md THIRD_PARTY_NOTICES.md; do
        cmp "../../$notice" "$app/$notice"
    done
    [[ "$(plutil -extract DTPlatformName raw "$app/Info.plist")" == "$sdk" ]]
    [[ "$(plutil -extract CFBundleIdentifier raw "$app/Info.plist")" == tech.inspaired.velthrain ]]
    [[ "$(plutil -extract CFBundleDisplayName raw "$app/Info.plist")" == Velthrain ]]
    [[ "$(plutil -extract WKAppBoundDomains.0 raw "$app/Info.plist")" == relax.inspaired.tech ]]
    xcrun vtool -show-build "$app/Velthrain" | grep -E "platform|minos"
}
build iphonesimulator
sim="$tmp/iphonesimulator/Velthrain.app"
codesign --force --sign - --timestamp=none "$sim"
codesign --verify --deep --strict --verbose "$sim"
archive="$tmp/Velthrain-iOS-Simulator.zip"
ditto -c -k --norsrc --keepParent "$sim" "$archive"
unzip -tq "$archive"
ditto -x -k "$archive" "$tmp/check"
codesign --verify --deep --strict --verbose "$tmp/check/Velthrain.app"
mv "$archive" "$out/"
echo "Simulator app ready."
if [[ "${1:-}" == "--check-device" ]]; then
    build iphoneos
    echo "Physical iPhone and iPad target compiled without a developer identity."
fi
