"""Check the first-party client and bundled notices in APK and AAB outputs."""
from pathlib import Path
import struct
import sys
import xml.etree.ElementTree as ET
import zipfile

root = Path(__file__).resolve().parents[2]
android = "{http://schemas.android.com/apk/res/android}"
source = ET.parse(Path(__file__).with_name("AndroidManifest.xml")).getroot()


def check(ok, reason):
    if not ok:
        raise SystemExit("Android verification failed: " + reason)


def check_manifest(path):
    manifest = ET.parse(path).getroot()
    check(manifest.get("package") == "tech.inspaired.velthrain", "package name")
    for key in ["versionName", "versionCode"]:
        check(manifest.get(android + key) == source.get(android + key), key)
    sdk = manifest.find("uses-sdk")
    check(sdk.get(android + "targetSdkVersion") == "36", "Android 16 target")
    check(sdk.get(android + "minSdkVersion") == "26", "minimum SDK")
    app = manifest.find("application")
    check(app.get(android + "label") == "Velthrain", "launcher label")
    check(app.get(android + "debuggable", "false") == "false", "debuggable")
    check(app.get(android + "allowBackup") == "false", "backup policy")
    check(app.get(android + "usesCleartextTraffic") == "false", "HTTPS-only policy")
    check([n.get(android + "name") for n in manifest.findall("uses-permission")]
          == ["android.permission.INTERNET"], "unexpected permission")
    print("Verified", manifest.get("package"), manifest.get(android + "versionName"),
          "build", manifest.get(android + "versionCode"), "target API 36.")


path = Path(sys.argv[1])
bundle = path.suffix == ".aab"
prefix = "base/" if bundle else ""
with zipfile.ZipFile(path) as archive:
    check(archive.testzip() is None, "corrupt ZIP")
    dex = archive.read("base/dex/classes.dex" if bundle else "classes.dex")
    check(b"https://relax.inspaired.tech/velthrain/" in dex, "client endpoint")
    check(b"https://relax.inspaired.tech/velthrain/privacy.html" in dex and
          b"mailto:mirda.dusi@gmail.com" in dex, "privacy and support links")
    agent = "VelthrainAndroid/" + source.get(android + "versionName")
    check(agent.encode("ascii") in dex, "client version in WebView agent")
    check(b"dd-native-settings" in dex and b"VelthrainNative" in dex, "native settings bridge")
    check(b"addJavascriptInterface" not in dex, "unrestricted JavaScript interface")
    names = archive.namelist()
    check(not any(n.lower().endswith(".so") for n in names),
          "native library requires ABI and 16 KB page size review")
    check(any(n.startswith(prefix + "res/drawable") and n.endswith("/crest.png") for n in names),
          "loading screen crest")
    check(not any(n.lower().endswith((".jks", ".keystore", ".p12", ".pfx", ".key", ".pem"))
                  for n in names), "unexpected signing material")
    for notice in ("LICENSE", "PHILOSOPHY.md", "THIRD_PARTY_NOTICES.md"):
        check(archive.read(prefix + "assets/" + notice) == (root / notice).read_bytes(), notice)
    if bundle:
        check("base/resources.pb" in names and "base/manifest/AndroidManifest.xml" in names, "base module")
        check(not any(n.upper().endswith((".SF", ".RSA", ".DSA", ".EC")) for n in names),
              "expected unsigned bundle")
        check_manifest(sys.argv[2])
    else:
        table = archive.getinfo("resources.arsc")
        check(table.compress_type == zipfile.ZIP_STORED, "compressed resources")
        archive.fp.seek(table.header_offset + 26)
        name, extras = struct.unpack("<HH", archive.fp.read(4))
        check((table.header_offset + 30 + name + extras) % 4 == 0, "use zipalign from Android SDK")
print("Validated resources, notices, endpoint and archive integrity.")
