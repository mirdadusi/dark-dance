"""Sign a verified Velthrain Play upload on macOS with JDK 17. See mobile/play."""
import argparse
import hashlib
import os
from pathlib import Path
import secrets
from subprocess import DEVNULL, PIPE, run
import sys
import tempfile
import xml.etree.ElementTree as ET


def require(condition, reason):
    if not condition:
        raise SystemExit(reason)


def digest(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()


parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument('--create-key', action='store_true', help='First upload only. Never replace a key.')
args = parser.parse_args()
require(sys.platform == 'darwin', 'This helper requires macOS Keychain.')
os.umask(0o077)
root = Path(__file__).resolve().parents[1]
source = root / 'mobile-builds' / 'Velthrain-unsigned.aab'
android = root / 'mobile' / 'android'
build = ET.parse(android / 'AndroidManifest.xml').getroot().get(
    '{http://schemas.android.com/apk/res/android}versionCode')
require(build and build.isdigit(), 'Review the Android version code.')
dest = source.with_name('Velthrain-' + build + '-upload.aab')
require(not dest.exists() and not dest.is_symlink(), 'This version already has an upload. Check its build number.')
bundletool = Path(os.environ.get('BUNDLETOOL_JAR', ''))
require(bundletool.is_file() and digest(bundletool) ==
        'a099cfa1543f55593bc2ed16a70a7c67fe54b1747bb7301f37fdfd6d91028e29',
        'Set BUNDLETOOL_JAR to the verified standalone bundletool 1.18.3.')
tools = Path(os.environ['JAVA_HOME']) / 'bin'
java = [tools / 'java', '-jar', bundletool]
folder = Path.home() / 'Library/Application Support/Velthrain/Play'
key = folder / 'upload.p12'
alias = 'velthrain-upload'
certificate = folder / 'upload-certificate.pem'
service = 'tech.inspaired.velthrain.play-upload'
security = '/usr/bin/security'
login = Path.home() / 'Library/Keychains/login.keychain-db'
lookup = [security, 'find-generic-password', '-s', service, '-a', alias]
require(login.is_file(), 'Unlock your macOS login keychain first.')

with tempfile.TemporaryDirectory(dir=dest.parent) as tmp:
    bundle = Path(tmp) / 'candidate.aab'
    bundle.write_bytes(source.read_bytes())
    manifest = Path(tmp) / 'manifest.xml'
    with manifest.open('wb') as out:
        run([*java, 'dump', 'manifest', '--bundle', bundle], check=True, stdout=out)
    run([sys.executable, android / 'verify.py', bundle, manifest], check=True)
    if args.create_key:
        require(not key.exists() and not key.is_symlink() and not certificate.exists(),
                'Existing upload material found. Refusing to replace it.')
        require(run([*lookup, login], stdout=DEVNULL, stderr=DEVNULL).returncode == 44,
                'Existing keychain entry or unavailable keychain. Check before proceeding.')
        folder.mkdir(parents=True, mode=0o700, exist_ok=True)
        require(not folder.is_symlink() and folder.stat().st_mode & 0o077 == 0,
                'Use a private directory for signing.')
        password = secrets.token_hex(32)
        # Pass the secret via standard input, never a command-line argument.
        command = f'add-generic-password -s {service} -a {alias} -w {password} "{login}"\n'
        run([security, '-i'], input=command, text=True, stdout=DEVNULL, stderr=DEVNULL, check=True)
    result = run([*lookup, '-w', login], stdout=PIPE, check=True)
    stored = result.stdout.decode().strip()
    require(stored and (not args.create_key or secrets.compare_digest(password, stored)),
            'Unable to confirm the saved Keychain password.')
    store = ['-keystore', key, '-storetype', 'PKCS12', '-storepass:env', 'VELTHRAIN_SIGNING_SECRET']

    def with_store(tool, *params):
        run([tools / tool, *store, *params],
            env={**os.environ, 'VELTHRAIN_SIGNING_SECRET': stored}, check=True)

    if args.create_key:
        with_store('keytool', '-genkeypair', '-alias', alias, '-keyalg', 'RSA', '-keysize', '4096',
                   '-validity', '10000', '-dname', 'CN=Velthrain Upload')
        with_store('keytool', '-exportcert', '-alias', alias, '-rfc', '-file', certificate)
    require(key.is_file() and not key.is_symlink(), 'Restore the correct upload keystore first.')
    signed = Path(tmp) / 'signed.aab'
    with_store('jarsigner', '-signedjar', signed, bundle, alias)
    with_store('jarsigner', '-verify', '-strict', signed, alias)
    run([*java, 'validate', '--bundle', signed], check=True)
    os.link(signed, dest)
    print('Verified Play bundle', dest.name, digest(dest))
