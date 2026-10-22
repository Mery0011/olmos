#!/usr/bin/env python3
"""Promote a pair of checked GitHub artifacts; restore both release links on failure."""
import hashlib
import json
import os
from pathlib import Path
import posixpath
import pwd
import re
import shutil
import subprocess
import sys
import tarfile
import time
import urllib.request

BASE = Path('/srv/olmos')
SERVICES = {'api': 'olmos-api.service', 'web': 'olmos-web.service'}
ROOTS = {'api': BASE / 'backend', 'web': BASE / 'frontend'}
BACKUPS = Path('/var/backups/olmos-releases')


def digest(path):
    result = hashlib.sha256()
    with Path(path).open('rb') as source:
        for chunk in iter(lambda: source.read(1024 * 1024), b''):
            result.update(chunk)
    return result.hexdigest()


def validate_bundle(bundle):
    manifest = json.loads((bundle / 'release.json').read_text())
    for component, repository in [('api', 'Mery0011/olmos'), ('web', 'Mery0011/olmos-next')]:
        entry = manifest[component]
        if entry.get('repository') != repository or not re.fullmatch(r'[0-9a-f]{40}', entry.get('commit', '')):
            raise ValueError('Unexpected artifact repository/commit')
        if not re.fullmatch(r'[0-9]+', str(entry.get('run', ''))):
            raise ValueError('Invalid GitHub run')
        if not re.fullmatch(r'[0-9a-f]{64}', entry.get('sha256', '')) or digest(bundle / (component + '.tar.gz')) != entry['sha256']:
            raise ValueError('Artifact checksum mismatch')
    return manifest


def validate_members(members):
    total = 0
    if len(members) > 200000:
        raise ValueError('Too many archive entries')
    for member in members:
        name = posixpath.normpath(member.name)
        if member.name.startswith('/') or name == '..' or name.startswith('../'):
            raise ValueError('Unsafe archive path')
        if name.split('/')[0].startswith('.env'):
            raise ValueError('Environment files must not be deployed')
        if not (member.isdir() or member.isfile() or member.issym() or member.islnk()):
            raise ValueError('Special archive entries are not allowed')
        if member.issym() or member.islnk():
            target = posixpath.normpath(posixpath.join(posixpath.dirname(name) if member.issym() else '', member.linkname))
            if member.linkname.startswith('/') or target == '..' or target.startswith('../'):
                raise ValueError('Unsafe archive link')
        total += member.size
    if total > 2 * 1024 ** 3:
        raise ValueError('Archive expands beyond release limit')


def extract(archive, destination):
    if sys.version_info < (3, 12):
        raise RuntimeError('Use the prepared Ubuntu Python 3.12 runtime')
    with tarfile.open(archive, 'r:gz') as source:
        validate_members(source.getmembers())
        source.extractall(destination, filter='data')


def switch(link, target):
    temporary = link.with_name('.current-promotion-' + str(os.getpid()))
    try:
        temporary.symlink_to(target)
        os.replace(temporary, link)
    finally:
        temporary.unlink(missing_ok=True)


def control(component):
    subprocess.run(['systemctl', 'restart', SERVICES[component]], check=True, stdout=subprocess.DEVNULL)


def request_json(url, query, variables=None):
    payload = json.dumps({'query': query, 'variables': variables or {}}).encode()
    request = urllib.request.Request(url, data=payload, headers={'Content-Type': 'application/json'})
    with urllib.request.urlopen(request, timeout=10) as response:
        result = json.load(response)
    if result.get('errors'):
        raise RuntimeError('GraphQL check failed (response details withheld)')
    return result['data']


def wait_api():
    for _ in range(45):
        try:
            with urllib.request.urlopen('http://127.0.0.1:3007/', timeout=2) as response:
                if response.status == 200:
                    return
        except OSError:
            pass
        time.sleep(1)
    raise RuntimeError('API health timed out')


def catalog_check(url):
    data = request_json(url, 'query ReleaseCatalog($input:ProductsInquiry!){getProducts(input:$input){list{_id productImages} metaCounter{total}}}',
                        {'input': {'page': 1, 'limit': 1, 'search': {}}})
    products = data['getProducts']['list']
    if not products:
        raise RuntimeError('No active catalog product returned')
    checked = request_json(url, 'query ReleaseCart($input:CartProductsInput!){getCartProducts(input:$input){_id productPrice productStatus}}',
                           {'input': {'productIds': [products[0]['_id']]}})['getCartProducts']
    if len(checked) != 1 or checked[0]['productStatus'] != 'ACTIVE':
        raise RuntimeError('New cart API contract failed')
    return products[0]['productImages']


def order_guard_check():
    req = urllib.request.Request('http://127.0.0.1:3007/graphql', data=b'{"query":"query{getMyOrders{_id}}"}', headers={'Content-Type': 'application/json'})
    with urllib.request.urlopen(req, timeout=10) as response:
        guarded = json.load(response)
    messages = [error.get('message', '') for error in guarded.get('errors', [])]
    if 'Bearer Token is not provided!' not in messages or (guarded.get('data') or {}).get('getMyOrders') is not None:
        raise RuntimeError('Order authentication boundary failed')


def web_check(origin, build_id):
    for route in ['/', '/cart', '/checkout', '/orders']:
        passed = False
        for _ in range(45 if route == '/' else 3):
            try:
                with urllib.request.urlopen(origin + route, timeout=5) as response:
                    html = response.read().decode()
                match = re.search(r'<script[^>]+id="__NEXT_DATA__"[^>]*>(.*?)</script>', html, re.S)
                if match and json.loads(match.group(1)).get('buildId') == build_id:
                    passed = True
                    break
            except (OSError, ValueError):
                pass
            time.sleep(1)
        if not passed:
            raise RuntimeError('Frontend build identity/route check failed: ' + route)


def assert_loopback():
    for port in ['3000', '3007']:
        result = subprocess.run(['ss', '-H', '-ltn', 'sport = :' + port], check=True, capture_output=True, text=True).stdout
        if '127.0.0.1:' + port not in result or re.search(r'(?:0\.0\.0\.0|\*|\[::\]):' + port, result):
            raise RuntimeError('Application listener must remain loopback-only')


def promote(bundle):
    if os.geteuid() != 0:
        raise RuntimeError('Run this promotion with sudo python3')
    manifest = validate_bundle(bundle)
    previous, destinations = {}, {}
    for component, root in ROOTS.items():
        link = root / 'current'
        if not link.is_symlink():
            raise RuntimeError('An installed current release is required')
        previous[component] = link.resolve(strict=True)
        if previous[component].parent != root / 'releases':
            raise RuntimeError('Unexpected current release location')
        subprocess.run(['systemctl', 'is-active', '--quiet', SERVICES[component]], check=True)
    assert_loopback()
    if shutil.disk_usage(BASE).free < 3 * 1024 ** 3:
        raise RuntimeError('At least 3 GiB free disk is required')
    suffix = time.strftime('%Y%m%dT%H%M%SZ', time.gmtime()) + '-' + str(os.getpid())
    account = pwd.getpwnam('ubuntu')
    for component, root in ROOTS.items():
        entry = manifest[component]
        destination = root / 'releases' / ('public-' + entry['commit'] + '-' + str(entry['run']) + '-' + suffix)
        destination.mkdir(mode=0o750)
        destinations[component] = destination
        extract(bundle / (component + '.tar.gz'), destination)
        if component == 'api':
            for item in ['dist/apps/olmos-api/main.js', 'node_modules', 'package.json']:
                if not (destination / item).exists():
                    raise RuntimeError('Incomplete API artifact')
            if (destination / 'uploads').exists() or (destination / 'uploads').is_symlink():
                raise RuntimeError('API artifact must not replace shared uploads')
            (destination / 'uploads').symlink_to(BASE / 'shared/uploads')
        else:
            identity = json.loads((destination / 'deployment-manifest.json').read_text())
            if identity.get('commit') != entry['commit'] or str(identity.get('run')) != str(entry['run']):
                raise RuntimeError('Frontend artifact identity mismatch')
            if any(identity.get(key) != value for key, value in [('api', '/backend'), ('graphql', '/graphql'), ('ws', '/chat')]):
                raise RuntimeError('Artifact was built for a private preview instead of public domains')
            for item in ['server.js', '.next/BUILD_ID', '.next/static', 'public', 'next-i18next.config.js']:
                if not (destination / item).exists():
                    raise RuntimeError('Incomplete standalone frontend')
            (destination / '.next/cache').mkdir(mode=0o750, exist_ok=True)
        for current, directories, files in os.walk(destination, followlinks=False):
            os.chown(current, account.pw_uid, account.pw_gid, follow_symlinks=False)
            for item in directories + files:
                os.chown(Path(current) / item, account.pw_uid, account.pw_gid, follow_symlinks=False)
    recovery = BACKUPS / suffix
    recovery.mkdir(parents=True, mode=0o700)
    (recovery / 'release.json').write_text(json.dumps({'previous': {k: str(v) for k, v in previous.items()}, 'next': {k: str(v) for k, v in destinations.items()}, 'artifacts': manifest}, indent=2))
    changed = []
    try:
        switch(ROOTS['api'] / 'current', destinations['api'])
        changed.append('api')
        control('api')
        wait_api()
        catalog_check('http://127.0.0.1:3007/graphql')
        # Assert order queries are protected without creating an order or using an account.
        order_guard_check()
        switch(ROOTS['web'] / 'current', destinations['web'])
        changed.append('web')
        control('web')
        build_id = (destinations['web'] / '.next/BUILD_ID').read_text().strip()
        web_check('http://127.0.0.1:3000', build_id)
        assert_loopback()
        web_check('https://olmos.kr', build_id)
        from urllib.parse import quote
        for image in catalog_check('https://olmos.kr/graphql'):
            if not image.startswith('uploads/') or '..' in image.split('/'):
                raise RuntimeError('Unexpected public image reference')
            with urllib.request.urlopen('https://olmos.kr/backend/' + quote(image, safe='/'), timeout=10) as response:
                if response.status != 200:
                    raise RuntimeError('Public image check failed')
    except BaseException:
        failures = []
        for component in reversed(changed):
            try:
                switch(ROOTS[component] / 'current', previous[component])
                control(component)
            except Exception:
                failures.append(component)
        if failures:
            print('ROLLBACK NEEDS ATTENTION: ' + ', '.join(failures), file=sys.stderr)
        else:
            print('Previous application releases restored. Database and uploads were not restored or deleted.', file=sys.stderr)
        raise
    print('Public deployment: OK')
    for component in ['api', 'web']:
        print(component + ': ' + manifest[component]['commit'])
    print('Cart, checkout, orders, catalog and images: HTTP checks OK')
    print('Order authentication guard: OK; no test order created')
    print('Shared credentials/uploads, Nginx and batch: unchanged')
    print('Recovery record: ' + str(recovery / 'release.json'))


if __name__ == '__main__':
    try:
        if len(sys.argv) != 2:
            raise RuntimeError('Usage: sudo python3 promote.py /path/to/release-bundle')
        promote(Path(sys.argv[1]).resolve(strict=True))
    except Exception as error:
        print('Promotion stopped: ' + str(error), file=sys.stderr)
        raise SystemExit(1)
