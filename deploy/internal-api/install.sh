#!/usr/bin/env bash
# Activate an existing GitHub-built API artifact on loopback only.
# Run manually as root on the prepared Lightsail host. Never starts batch/Nginx.
set -euo pipefail
umask 077
[[ $EUID == 0 ]] || { echo 'Run with sudo bash.'; exit 1; }
source_release=$(readlink -f /home/olmos-preview/api/current)
expected_commit=74e9b0a772594ec27594c17be8ba221419c591d7
[[ $source_release == /home/olmos-preview/api/releases/$expected_commit-* ]] || {
  echo 'Unexpected CI release; inspect before deploying.'; exit 1;
}
test -f "$source_release/dist/apps/olmos-api/main.js"
test -d "$source_release/node_modules/mongodb"
test -d /srv/olmos/shared/uploads
test -f /srv/olmos/shared/api.env
test ! -e /srv/olmos/backend/current
test ! -L /srv/olmos/backend/current
test ! -e /etc/systemd/system/olmos-api.service
if ss -H -ltn 'sport = :3007' | /usr/bin/grep -q .; then
  echo 'Port 3007 is already in use; nothing changed.'; exit 1
fi
test "$(stat -c %a /srv/olmos/shared/api.env)" = 600

# Check settings without printing credentials or making database writes.
PROBE_DRIVER="$source_release/node_modules/mongodb" /usr/local/bin/node --env-file=/srv/olmos/shared/api.env <<'NODE'
const {MongoClient} = require(process.env.PROBE_DRIVER);
(async () => {
  const target = new URL(process.env.MONGO_PROD);
  if (process.env.NODE_ENV !== 'production' || process.env.PORT_API !== '3007' ||
      target.hostname !== 'olmoscluster.kc2d1dy.mongodb.net' || target.pathname !== '/Olmos') {
    throw new Error('Invalid configuration');
  }
  const client = new MongoClient(process.env.MONGO_PROD, {serverSelectionTimeoutMS:8000});
  try { await client.connect(); await client.db('Olmos').command({ping:1}); }
  finally { await client.close(); }
  console.log('Atlas preflight: OK');
})().catch(() => {console.error('Atlas/config preflight failed; nothing installed.');process.exitCode=1;});
NODE

release_id="internal-$(date -u +%Y%m%dT%H%M%S)-$$"
destination="/srv/olmos/backend/releases/$release_id"
backup="/srv/olmos/shared/api.env.before-$release_id"
cp -p /srv/olmos/shared/api.env "$backup"
install -d -m 750 -o ubuntu -g ubuntu "$destination"
activated=false
success=false
cleanup() {
  if [[ $success != true && $activated == true ]]; then
    systemctl disable --now olmos-api.service >/dev/null 2>&1 || true
    if [[ $(readlink /srv/olmos/backend/current) == "$destination" ]]; then
      rm /srv/olmos/backend/current
    fi
    rm -f /etc/systemd/system/olmos-api.service
    systemctl daemon-reload
    cp -p "$backup" /srv/olmos/shared/api.env
    echo 'Startup failed. New service stopped and previous settings restored.'
    echo 'No database restore or data deletion was performed.'
  fi
}
trap cleanup EXIT

# Only CI artifact payloads are copied. Preview uploads and env are excluded.
cp -a "$source_release/dist" "$source_release/node_modules" "$source_release/package.json" "$destination/"
ln -s /srv/olmos/shared/uploads "$destination/uploads"
chown -R ubuntu:ubuntu "$destination/dist" "$destination/node_modules" "$destination/package.json"

activated=true
python3 - <<'PY'
from pathlib import Path
import os, re, secrets
p=Path('/srv/olmos/shared/api.env')
text=p.read_text()
for key,value in [('HOST_API','127.0.0.1'),('SECRET_TOKEN',secrets.token_hex(48))]:
    text=re.sub(r'^'+key+r'=.*(?:\n|$)', '', text, flags=re.M)
    text=text.rstrip('\n')+'\n'+key+'="'+value+'"\n'
st=p.stat()
tmp=p.with_name('api.env.internal-next')
fd=os.open(tmp,os.O_CREAT|os.O_EXCL|os.O_WRONLY,0o600)
with os.fdopen(fd,'w') as f: f.write(text)
os.chown(tmp,st.st_uid,st.st_gid)
os.replace(tmp,p)
PY
ln -s "$destination" /srv/olmos/backend/current
cat > /etc/systemd/system/olmos-api.service <<'UNIT'
[Unit]
Description=Olmos Atlas API (loopback only)
After=network-online.target
Wants=network-online.target
[Service]
User=ubuntu
Group=ubuntu
WorkingDirectory=/srv/olmos/backend/current
EnvironmentFile=/srv/olmos/shared/api.env
ExecStart=/usr/local/bin/node --max-old-space-size=256 dist/apps/olmos-api/main.js
Restart=on-failure
RestartSec=5
MemoryMax=384M
UMask=0027
NoNewPrivileges=true
ProtectSystem=strict
ProtectHome=true
PrivateTmp=true
PrivateDevices=true
ReadWritePaths=/srv/olmos/shared/uploads
CapabilityBoundingSet=
[Install]
WantedBy=multi-user.target
UNIT
chmod 644 /etc/systemd/system/olmos-api.service
systemd-analyze verify /etc/systemd/system/olmos-api.service
systemctl daemon-reload
systemctl start olmos-api.service
healthy=false
for attempt in $(seq 1 45); do
  if curl --fail --silent --max-time 2 http://127.0.0.1:3007/ >/dev/null; then
    healthy=true; break
  fi
  sleep 1
done
[[ $healthy == true ]]
systemctl is-active --quiet olmos-api.service
ss -H -ltn 'sport = :3007' | /usr/bin/grep -q '127.0.0.1:3007'
if ss -H -ltn 'sport = :3007' | /usr/bin/grep -Eq '0\.0\.0\.0:3007|\*:3007|\[::\]:3007'; then
  echo 'Unexpected public bind; rolling back.'; exit 1
fi
systemctl enable olmos-api.service
success=true
echo 'Backend: active'
echo 'Atlas database: Olmos'
echo 'HTTP health: OK'
echo 'Listener: 127.0.0.1:3007 (internal only)'
echo 'Production JWT secret: replaced without displaying it'
echo 'Preview, batch and public Nginx configuration: unchanged'
