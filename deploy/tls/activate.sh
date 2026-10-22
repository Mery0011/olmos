#!/bin/bash
# Run as root with the checked config and renewal hook paths as arguments.
set -euo pipefail
if [ "$#" -ne 2 ] || [ "$EUID" -ne 0 ]; then
  echo 'Usage (root): activate.sh config.conf renewal-hook.sh' >&2
  exit 1
fi
test -s /etc/letsencrypt/live/olmos.kr/fullchain.pem
test -s /etc/letsencrypt/live/olmos.kr/privkey.pem
backup=$(mktemp -d /var/backups/olmos-tls-XXXXXXXX)
cp -a /etc/nginx/sites-available/olmos-acme "$backup/olmos-acme"
install -m 644 "$1" /etc/nginx/sites-available/olmos-acme
if ! /usr/sbin/nginx -t; then
  cp -a "$backup/olmos-acme" /etc/nginx/sites-available/olmos-acme
  exit 1
fi
if ! /usr/bin/systemctl reload nginx; then
  cp -a "$backup/olmos-acme" /etc/nginx/sites-available/olmos-acme
  /usr/sbin/nginx -t
  /usr/bin/systemctl reload nginx
  exit 1
fi
install -d -m 755 /etc/letsencrypt/renewal-hooks/deploy
install -m 755 "$2" /etc/letsencrypt/renewal-hooks/deploy/olmos-nginx
printf 'TLS gateway activated; previous Nginx config: %s\n' "$backup/olmos-acme"
