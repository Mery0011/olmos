#!/usr/bin/env python3
"""User-run hidden password entry; no credential is printed or passed in argv."""
import argparse
import getpass
import json
import os
from pathlib import Path
import re
import shutil
import subprocess
import tempfile
import time
from urllib.parse import quote, urlsplit, urlunsplit

HOST = 'olmoscluster.kc2d1dy.mongodb.net'


def replace_password(text, keys, password):
    if not password:
        raise ValueError('Empty password')
    users = set()
    for key in keys:
        pattern = r'^' + key + r'=(.*)$'
        matches = list(re.finditer(pattern, text, flags=re.M))
        if len(matches) != 1:
            raise ValueError('Missing or duplicate database setting')
        value = matches[0].group(1).strip()
        if value[:1] in ('"', "'"):
            if value[-1:] != value[:1]:
                raise ValueError('Invalid database setting quotes')
            value = value[1:-1]
        parsed = urlsplit(value)
        if (parsed.scheme != 'mongodb+srv' or parsed.hostname != HOST or
                parsed.path != '/Olmos' or not parsed.username or parsed.fragment or parsed.port):
            raise ValueError('Unexpected database target')
        users.add(parsed.username)
        uri = urlunsplit((parsed.scheme, f'{parsed.username}:{quote(password, safe="")}@{HOST}',
                          parsed.path, parsed.query, ''))
        text = re.sub(pattern, lambda match: f'{key}="{uri}"', text, flags=re.M)
    if len(users) != 1:
        raise ValueError('Database users differ')
    return text


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--local', action='store_true', help='Update this laptop backend .env only')
    args = parser.parse_args()
    if args.local:
        root = Path(__file__).resolve().parents[2]
        path = root / '.env'
        driver = root / 'node_modules/mongodb'
        keys = ['MONGO_DEV', 'MONGO_PROD']
        private_directory = root / '.deploy-private/password-rotation'
        private_directory.mkdir(parents=True, mode=0o700, exist_ok=True)
        os.chmod(private_directory, 0o700)
    else:
        if os.geteuid() != 0:
            raise ValueError('Run on server with sudo python3')
        path = Path('/srv/olmos/shared/api.env')
        driver = Path('/srv/olmos/backend/current/node_modules/mongodb')
        keys = ['MONGO_PROD']
        private_directory = path.parent
    if path.is_symlink() or not path.is_file() or not driver.is_dir():
        raise ValueError('Expected environment or installed driver not found')
    node = shutil.which('node')
    if not node:
        raise ValueError('Node not found')
    original = path.read_text()
    # Verify targets before asking for any secret.
    replace_password(original, keys, 'validation-only')
    if not os.isatty(0):
        raise ValueError('Use your interactive Terminal for hidden password entry')
    password = getpass.getpass('New Atlas database password (hidden): ')
    if password != getpass.getpass('Repeat new password (hidden): '):
        raise ValueError('Passwords do not match; no changes made')
    updated = replace_password(original, keys, password)
    del password
    metadata = path.stat()
    fd, temporary = tempfile.mkstemp(prefix='.atlas-candidate-', dir=private_directory)
    candidate = Path(temporary)
    try:
        with os.fdopen(fd, 'w') as stream:
            stream.write(updated)
            stream.flush()
            os.fsync(stream.fileno())
        probe = r'''
const {MongoClient} = require(process.env.OLMOS_PROBE_DRIVER);
(async () => {
 const client = new MongoClient(process.env.MONGO_PROD,{serverSelectionTimeoutMS:10000});
 try {
  await client.connect(); const db=client.db('Olmos'); await db.command({ping:1});
  console.log(JSON.stringify({ok:true,products:await db.collection('products').countDocuments(),members:await db.collection('members').countDocuments()}));
 } finally {await client.close();}
})().catch(()=>{console.log(JSON.stringify({ok:false}));process.exitCode=1;});
'''
        env = dict(os.environ)
        env.pop('MONGO_PROD', None)
        env.pop('NODE_OPTIONS', None)
        env['OLMOS_PROBE_DRIVER'] = str(driver)
        result = subprocess.run([node, f'--env-file={candidate}', '-e', probe],
                                env=env, capture_output=True, text=True, timeout=40)
        try:
            report = json.loads(result.stdout)
        except ValueError:
            report = {}
        if result.returncode or report.get('ok') is not True:
            raise ValueError('New credential could not connect; saved settings unchanged. Check Atlas and retry.')
        if path.read_text() != original:
            raise ValueError('Settings changed during validation; nothing replaced')
        backup = private_directory / (path.name + f'.before-password-{time.time_ns()}')
        backup_fd = os.open(backup, os.O_CREAT | os.O_EXCL | os.O_WRONLY, 0o600)
        with os.fdopen(backup_fd, 'w') as stream:
            stream.write(original)
        os.chown(backup, metadata.st_uid, metadata.st_gid)
        os.chown(candidate, metadata.st_uid, metadata.st_gid)
        os.chmod(candidate, 0o600)
        os.replace(candidate, path)
        print('New Atlas credential: OK')
        print('Database: Olmos')
        print('Products:', report['products'])
        print('Members:', report['members'])
        print('Saved settings: updated privately')
    finally:
        candidate.unlink(missing_ok=True)
    if args.local:
        print('Laptop settings updated. Restart local dev backend when needed.')
        return
    subprocess.run(['systemctl', 'restart', 'olmos-api.service'], check=True,
                   stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    for attempt in range(45):
        health = subprocess.run(['curl', '--fail', '--silent', '--max-time', '2',
                                 'http://127.0.0.1:3007/'],
                                stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
        if health.returncode == 0:
            print('Backend restart and HTTP health: OK')
            print('Frontend, JWT secret, uploads and data: unchanged')
            return
        time.sleep(1)
    raise ValueError('New credential saved and verified, but backend health failed. Do not restore the revoked password.')


if __name__ == '__main__':
    try:
        main()
    except (KeyboardInterrupt, EOFError):
        print('\nCancelled. Check whether Atlas password itself was already changed.')
        raise SystemExit(1)
    except (ValueError, OSError, subprocess.SubprocessError) as error:
        # Subprocess/OSError text may contain environment context: never print it.
        print(str(error) if isinstance(error, ValueError) else 'Operation failed; no credentials displayed.')
        raise SystemExit(1)
