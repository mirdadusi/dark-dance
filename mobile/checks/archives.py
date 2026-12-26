"""Reject stale test launchers before adding their bytes to the project ZIP."""
import os
from pathlib import Path
import plistlib
import re
import subprocess
import sys
import xml.etree.ElementTree as ET
import zipfile

mobile = Path(__file__).resolve().parents[1]
identifier = "tech.inspaired.velthrain"


def require(condition, message):
    if not condition:
        raise ValueError(message)


def check_version(version, code, name, build):
    require((version, code) == (name, build),
            f"found {version} ({code}), expected {name} ({build})")


def android(path):
    sdk = os.getenv("ANDROID_HOME") or os.getenv("ANDROID_SDK_ROOT")
    tools = os.getenv("BUILD_TOOLS") or (sdk and sdk + "/build-tools/36.0.0")
    xamarin = Path("/Library/Frameworks/Xamarin.Android.framework/Versions/Current/lib/"
                   "xamarin.android/xbuild/Xamarin/Android/Darwin/aapt2")
    aapt = Path(tools) / "aapt2" if tools and (Path(tools) / "aapt2").is_file() else xamarin
    require(aapt.is_file(), "set BUILD_TOOLS to the Android SDK build-tools directory")
    badging = subprocess.check_output([aapt, "dump", "badging", path], text=True)
    package = dict(re.findall(r"(\w+)='([^']*)'", badging.splitlines()[0]))
    source = ET.parse(mobile / "android/AndroidManifest.xml").getroot()
    ns = "{http://schemas.android.com/apk/res/android}"
    require(package["name"] == identifier, "Android package identifier")
    check_version(package["versionName"], package["versionCode"],
                  source.get(ns + "versionName"), source.get(ns + "versionCode"))
    require(re.findall(r"^uses-permission: name='([^']+)'", badging, re.M)
            == ["android.permission.INTERNET"], "unexpected Android permissions")
    # Reuse the native build's DEX, alignment, resources, endpoint and notice checks.
    subprocess.run([sys.executable, mobile / "android/verify.py", path], check=True)


def ios(path):
    with zipfile.ZipFile(path) as archive:
        def read(name):
            return archive.read("Velthrain.app/" + name)

        source = plistlib.loads((mobile / "ios/Info.plist").read_bytes())
        info = plistlib.loads(read("Info.plist"))
        check_version(info["CFBundleShortVersionString"], info["CFBundleVersion"],
                      source["CFBundleShortVersionString"], source["CFBundleVersion"])
        require(info["CFBundleIdentifier"] == identifier and
                info["DTPlatformName"] == "iphonesimulator", "expected Velthrain simulator build")
        require(info["WKAppBoundDomains"] == ["relax.inspaired.tech"], "app-bound domain")
        require(plistlib.loads(read("PrivacyInfo.xcprivacy")) ==
                plistlib.loads((mobile / "ios/PrivacyInfo.xcprivacy").read_bytes()), "privacy manifest")
        executable = read("Velthrain")
        agent = "VelthrainiOS/" + source["CFBundleShortVersionString"]
        for token in (agent, "https://relax.inspaired.tech/velthrain/", "VelthrainNative", "dd-native-settings"):
            require(token.encode() in executable, "missing " + token)
        for notice in ("LICENSE", "PHILOSOPHY.md", "THIRD_PARTY_NOTICES.md"):
            require(read(notice) == (mobile.parent / notice).read_bytes(), "stale " + notice)
        require(archive.testzip() is None, "corrupt ZIP")


failed = False
for path in map(Path, sys.argv[1:]):
    try:
        require(path.is_file() and not path.is_symlink(), "expected a regular file")
        if path.suffix == ".apk":
            android(path)
        else:
            ios(path)
        print(f"Checked {path.name} against native sources and notices.")
    except (OSError, ValueError, IndexError, KeyError, zipfile.BadZipFile,
            plistlib.InvalidFileException, subprocess.CalledProcessError) as error:
        print(f"{path.name}: {error}", file=sys.stderr)
        failed = True
sys.exit(int(failed))
