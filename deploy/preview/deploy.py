#!/usr/bin/python3
"""Install a checked CI artifact into the SSH-only preview. Run as olmos-preview."""
import hashlib
import os
from pathlib import Path
import re
import shutil
import subprocess
import sys
import tarfile
import time
import urllib.request

BASE = Path('/home/olmos-preview')


def validate(component, release):
    if component not in ('api', 'web') or not re.fullmatch(r'[0-9a-f]{40}-[0-9]+', release):
        raise ValueError('Invalid release identity')


def extract(archive, destination):
    with tarfile.open(archive, 'r:gz') as source:
        # Python 3.12 data filter rejects traversal, outside links and device files.
        source.extractall(destination, filter='data')


def switch(link, target):
    temporary = link.with_name('current.next')
    temporary.unlink(missing_ok=True)
    temporary.symlink_to(target)
    os.replace(temporary, link)


def control(component, action):
    subprocess.run(['sudo', '/usr/bin/systemctl', action, f'olmos-preview-{component}.service'], check=True)


def healthy(component):
    url = 'http://127.0.0.1:' + ('13407/' if component == 'api' else '13401/')
    for _ in range(45):
        try:
            with urllib.request.urlopen(url, timeout=2) as response:
                if response.status == 200:
                    return True
        except (OSError, ValueError):
            pass
        time.sleep(1)
    return False


def deploy(component, release):
    validate(component, release)
    archive = BASE / 'incoming' / f'{component}-{release}.tar.gz'
    expected = archive.with_suffix('.gz.sha256').read_text().split()[0]
    with archive.open('rb') as payload:
        digest = hashlib.file_digest(payload, 'sha256').hexdigest()
    if not re.fullmatch(r'[0-9a-f]{64}', expected) or digest != expected:
        raise ValueError('Artifact checksum mismatch')
    directory = BASE / component / 'releases' / release
    directory.mkdir(mode=0o700)  # Existing releases are never overwritten.
    try:
        extract(archive, directory)
        entry = directory / ('dist/apps/olmos-api/main.js' if component == 'api' else 'server.js')
        if not entry.is_file():
            raise ValueError('Missing entry point')
        if component == 'api':
            if (directory / 'uploads').exists():
                raise ValueError('Artifact must not contain uploads')
            (directory / 'uploads').symlink_to(BASE / 'shared/uploads')
        else:
            (directory / '.next/cache').mkdir(parents=True, exist_ok=True)
    except Exception:
        shutil.rmtree(directory)
        raise
    current = BASE / component / 'current'
    previous = current.resolve() if current.is_symlink() else None
    switch(current, directory)
    try:
        control(component, 'restart')
        if not healthy(component):
            raise RuntimeError('Preview health check failed')
    except Exception:
        if previous:
            switch(current, previous)
            control(component, 'restart')
        else:
            current.unlink(missing_ok=True)
            control(component, 'stop')
        raise
    archive.unlink()
    archive.with_suffix('.gz.sha256').unlink()
    print(f'Healthy private preview: {component} {release}')


if __name__ == '__main__':
    if len(sys.argv) != 3:
        sys.exit('Usage: olmos-preview-deploy api|web COMMIT-RUN')
    deploy(*sys.argv[1:])
