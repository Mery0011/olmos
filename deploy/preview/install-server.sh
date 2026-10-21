#!/usr/bin/env bash
# Run as root on the prepared Ubuntu 24.04 preview host. No production env is read.
set -euo pipefail
getent passwd olmos-preview >/dev/null || useradd --create-home --shell /bin/bash olmos-preview
chmod 700 /home/olmos-preview
getent passwd olmos-preview-db >/dev/null || useradd --system --no-create-home --shell /usr/sbin/nologin olmos-preview-db
install -d -m 700 /etc/olmos-preview
install -d -m 750 -o olmos-preview-db -g olmos-preview-db /var/lib/olmos-preview-db
install -d -m 700 -o olmos-preview -g olmos-preview /home/olmos-preview/{api,web,shared,api/releases,web/releases,incoming,shared/uploads}
if [ ! -x /opt/olmos-preview-mongo-8.0.34/mongod ]; then
  preview_tmp=$(mktemp -d)
  trap 'rm -rf "$preview_tmp"' EXIT
  curl --fail --silent --show-error --location https://fastdl.mongodb.org/linux/mongodb-linux-x86_64-ubuntu2404-8.0.34.tgz -o "$preview_tmp/mongo.tgz"
  echo "3e55cdcf7013fbc805d29d8195230df4b23c7688733ee15ad58ac6bc2a416611  $preview_tmp/mongo.tgz" | sha256sum --check --status
  tar -xzf "$preview_tmp/mongo.tgz" -C "$preview_tmp" mongodb-linux-x86_64-ubuntu2404-8.0.34/bin/mongod
  install -d -m 755 /opt/olmos-preview-mongo-8.0.34
  install -m 755 "$preview_tmp/mongodb-linux-x86_64-ubuntu2404-8.0.34/bin/mongod" /opt/olmos-preview-mongo-8.0.34/mongod
fi
cat > /etc/systemd/system/olmos-preview-db.service <<'UNIT'
[Unit]
Description=Isolated Olmos preview database
After=network.target
[Service]
User=olmos-preview-db
Group=olmos-preview-db
ExecStart=/opt/olmos-preview-mongo-8.0.34/mongod --dbpath /var/lib/olmos-preview-db --bind_ip 127.0.0.1 --port 27018 --auth --wiredTigerCacheSizeGB 0.25
Restart=on-failure
MemoryMax=512M
NoNewPrivileges=true
ProtectSystem=strict
ProtectHome=true
PrivateTmp=true
PrivateDevices=true
ReadWritePaths=/var/lib/olmos-preview-db
CapabilityBoundingSet=
IPAddressDeny=any
IPAddressAllow=localhost
[Install]
WantedBy=multi-user.target
UNIT
python3 - <<'PY'
from pathlib import Path
import secrets, os
base=Path('/etc/olmos-preview')
def save(name,content):
 p=base/name
 if p.exists(): return
 fd=os.open(p,os.O_CREAT|os.O_EXCL|os.O_WRONLY,0o600)
 with os.fdopen(fd,'w') as f:f.write(content)
admin=secrets.token_hex(24); app=secrets.token_hex(24)
save('mongo-admin.env',f'MONGO_ADMIN_PASSWORD={admin}\nMONGO_APP_PASSWORD={app}\n')
# Reuse protected credentials on repeat runs, without logging them.
kv=dict(l.split('=',1) for l in (base/'mongo-admin.env').read_text().splitlines())
save('api.env','NODE_ENV=production\nTZ=Asia/Seoul\nHOST_API=127.0.0.1\nPORT_API=13407\nCORS_ORIGIN=http://127.0.0.1:13400\nSECRET_TOKEN='+secrets.token_hex(48)+'\nMONGO_PROD=mongodb://previewapp:'+kv['MONGO_APP_PASSWORD']+'@127.0.0.1:27018/OlmosPreview?authSource=OlmosPreview\n')
save('web.env','NODE_ENV=production\nTZ=Asia/Seoul\nHOSTNAME=127.0.0.1\nPORT=13401\nNEXT_TELEMETRY_DISABLED=1\n')
PY
for component in api web; do
  if [ "$component" = api ]; then preview_entry=dist/apps/olmos-api/main.js; preview_mem=384M; else preview_entry=server.js; preview_mem=512M; fi
  cat > "/etc/systemd/system/olmos-preview-$component.service" <<UNIT
[Unit]
Description=SSH-only Olmos preview $component
After=network.target olmos-preview-db.service
[Service]
User=olmos-preview
Group=olmos-preview
WorkingDirectory=/home/olmos-preview/$component/current
EnvironmentFile=/etc/olmos-preview/$component.env
ExecStart=/usr/local/bin/node $preview_entry
Restart=on-failure
RestartSec=5
MemoryMax=$preview_mem
UMask=0077
NoNewPrivileges=true
ProtectSystem=strict
ProtectHome=read-only
PrivateTmp=true
PrivateDevices=true
ReadWritePaths=/home/olmos-preview/shared /home/olmos-preview/$component/current
InaccessiblePaths=/srv/olmos/shared
CapabilityBoundingSet=
IPAddressDeny=any
IPAddressAllow=localhost
[Install]
WantedBy=multi-user.target
UNIT
done
cat > /etc/sudoers.d/olmos-preview <<'SUDO'
olmos-preview ALL=(root) NOPASSWD: /usr/bin/systemctl restart olmos-preview-api.service, /usr/bin/systemctl stop olmos-preview-api.service, /usr/bin/systemctl restart olmos-preview-web.service, /usr/bin/systemctl stop olmos-preview-web.service
SUDO
chmod 440 /etc/sudoers.d/olmos-preview
visudo -cf /etc/sudoers.d/olmos-preview
cat > /etc/nginx/sites-available/olmos-preview <<'NGINX'
server {
  listen 127.0.0.1:13400;
  server_name 127.0.0.1 localhost;
  client_max_body_size 105m;
  location = /graphql {
    proxy_pass http://127.0.0.1:13407/graphql;
    proxy_set_header Host $http_host;
  }
  location /backend/ {
    proxy_pass http://127.0.0.1:13407/;
    proxy_set_header Host $http_host;
  }
  location = /chat {
    proxy_pass http://127.0.0.1:13407/;
    proxy_http_version 1.1;
    proxy_set_header Upgrade $http_upgrade;
    proxy_set_header Connection "upgrade";
    proxy_set_header Host $http_host;
    proxy_read_timeout 300s;
  }
  location / {
    proxy_pass http://127.0.0.1:13401;
    proxy_http_version 1.1;
    proxy_set_header Host $http_host;
  }
}
NGINX
ln -sfn /etc/nginx/sites-available/olmos-preview /etc/nginx/sites-enabled/olmos-preview
nginx -t
systemctl daemon-reload
systemctl enable --now olmos-preview-db.service
systemctl reload nginx
# App services start only after checked artifacts have been installed.
