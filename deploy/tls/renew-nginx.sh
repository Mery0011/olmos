#!/bin/sh
# Certbot deploy hook: use renewed certificate only after configuration validates.
set -eu
/usr/sbin/nginx -t
/usr/bin/systemctl reload nginx
