"""Verify the install requirements and client endpoint in a signed test APK."""
import sys
import struct
import zipfile
from pathlib import Path

with zipfile.ZipFile(sys.argv[1]) as apk:
    assert apk.testzip() is None
    assert b'https://relax.inspaired.tech/dark-dance/' in apk.read('classes.dex')
    assert all(not name.endswith(('.jks','.keystore','.pem')) for name in apk.namelist())
    root = Path(__file__).resolve().parents[2]
    for notice in ('LICENSE', 'PHILOSOPHY.md', 'THIRD_PARTY_NOTICES.md'):
        assert apk.read('assets/' + notice) == (root / notice).read_bytes(), notice
    table = apk.getinfo('resources.arsc')
    assert table.compress_type == zipfile.ZIP_STORED
    apk.fp.seek(table.header_offset + 26)
    name, extras = struct.unpack('<HH',apk.fp.read(4))
    assert (table.header_offset + 30 + name + extras) % 4 == 0, 'Use zipalign from Android SDK'
print("Validated resources, endpoint and archive integrity.")
