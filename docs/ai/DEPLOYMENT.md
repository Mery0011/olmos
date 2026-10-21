# Olmos deployment handoff

Updated: 2026-10-22 (Asia/Seoul). This records actual preparation, not a completed public deployment.

## Infrastructure

- Lightsail Ubuntu 24.04.4 LTS, x86_64, 2 GB plan, static IPv4 54.252.47.39, SSH user ubuntu.
- Initial read-only check found approximately 56 GB free disk, no Node/Nginx/PM2/app services and no swap. Ubuntu UFW was inactive; Lightsail firewall rules have not been inspected through AWS.
- Authoritative DNS recheck: only www.olmos.kr has A=54.252.47.39. Apex olmos.kr and api.olmos.kr still lack A records. Add/save @ and api records at Gabia before certificates/public traffic.

## Production data preparation

- Source: existing MongoDB Atlas database Olmos. New target: OlmosProduction on the same cluster.
- Copied with official MongoDB Database Tools 100.19.1 (macOS arm64 distribution, verified against MongoDB's published SHA-256 metadata). Used mongodump gzip archive and mongorestore namespace mapping Olmos.* -> OlmosProduction.* with explicit source namespace selection, stop-on-error, and a dry run before restoration. Target was confirmed to have zero collections both before backup and immediately before restoration; no --drop or overwrite operation.
- Ten collections, 78 documents: members=8, products=16, boardArticles=4, notices=4, faqs=1, faqCategories=1, likes=19, views=25, follows=0, comments=0.
- Full document content (including IDs, dates, password hashes and relationship fields), collection options and index definitions were hashed/read back and matched. Source hashes remained unchanged throughout the operation. No account reset, source mutation, API startup or batch job execution.
- Local ignored .env changed only MONGO_PROD to the new database. NODE_ENV remains development; MONGO_DEV and all other settings are unchanged. An independent connection through the saved MONGO_PROD successfully read the new database and verified member/product counts.
- This is logical database separation on one cluster. Credentials are currently shared with the development connection; a dedicated least-privilege production database user should still be provisioned before public release. Server-to-Atlas access through the production setting was subsequently verified during runtime preparation. Do not print connection strings or put them in frontend/GitHub source.

## Private backups and recovery

- Local backup directory: /Users/mery/Desktop/olmos/.deploy-private/production-preparation-1792605681814/ (directory mode 0700; files 0600; excluded by .gitignore).
- database.archive.gz is the official compressed source database backup; source-manifest.json records counts, hashes, collection options, indexes and file hashes without database document payloads.
- uploads.tar.gz contains all 87 local files, verified by reading every archived file and comparing path, size and SHA-256 against its manifest. All 23 distinct upload references found in source data exist. server-uploads.tar.gz includes only those 23 referenced files for deployment.
- verification.json contains checksums and successful database/file verification results. .env.before is a sensitive local rollback copy; never share it. Temporary database-tool credential configuration is removed after the procedure.
- Backups currently exist only on this computer. An off-server, access-controlled backup and restore policy is still needed before production is treated as durable. Application rollback must not automatically replace production data with this initial development snapshot.
- To recover, inspect the backup first and use MongoDB Database Tools with a private credential config and explicit namespace mapping into a NEW EMPTY recovery database. Preserve the active production database; do not blindly use --drop. Verify counts/content/indexes before changing the application connection. Never rerun the initial copy against a populated target.

## Persistent server uploads

- Copied only the 23 database-referenced images to /srv/olmos/shared/uploads on Lightsail. Original relative member/product/article paths are preserved, so stored database URLs require no changes.
- Transfer archive checksum and every extracted/final image SHA-256 were verified. The new destination was checked absent before activation; existing server files were not overwritten. Files are 0644; app/shared directories are owned by ubuntu with mode 0750. The API will serve uploads as ubuntu; direct Nginx static serving would need explicit traversal permissions.
- App builds/releases must link their uploads path to this shared directory. No backend/frontend service is running yet, so public image HTTP checks are still pending.
- Remote staging archive/manifest were removed after verification. During image transfer, database backups and the full local .env were not copied to the server; the separate production environment setup below was performed later. Temporary local SSH key copy was removed; the original downloaded key is unchanged. Host key is pinned in the private local known_hosts file.

## Server runtime preparation — 2026-10-22

- Installed official Node.js v24.22.1 Linux x64 under /opt/node-v24.22.1-linux-x64, validating its archive against nodejs.org SHASUMS256.txt. /usr/local/bin exposes node/npm/npx/pm2/yarn. CI and production artifacts should use the same Node version and Linux x64 environment; application compatibility/build checks on that version remain part of deployment validation.
- Installed pinned PM2 7.1.0 and Yarn Classic 1.22.22 with dependency lifecycle scripts disabled. Installed Ubuntu Nginx 1.24.0-2ubuntu7.18, certificate/xz packages and logrotate from Ubuntu repositories. Temporarily blocked package-triggered service starts and removed that policy afterward; no default Nginx site was exposed.
- Nginx preparation configuration is /etc/nginx/sites-available/olmos-preparation, enabled with a symlink. It listens ONLY on 127.0.0.1:8080: /healthz returns JSON 200; other paths return 503. nginx -t passed and the service is active/enabled. This is a local readiness endpoint, not a public reverse proxy or HTTPS configuration.
- Prepared ubuntu-owned /srv/olmos/backend/releases, /srv/olmos/frontend/releases and /srv/olmos/shared/logs. The shared uploads folder is preserved. No current release symlink or app artifacts have been installed.
- Prepared /srv/olmos/shared/api.env, batch.env and frontend.env as ubuntu-owned 0600 files, outside all release directories. API/batch explicitly use NODE_ENV=production, TZ=Asia/Seoul and OlmosProduction; API port is 3007, batch 3008, frontend 3000. API CORS permits HTTPS apex/www origins. A fresh random production JWT secret was generated separately from development. No MONGO_DEV was copied into server environment files. Secrets stay out of GitHub source and logs; the public API/WSS build values must also be provided to the frontend CI build.
- Verified the server connection using the same mongodb 6.20.0 driver version currently installed locally, loaded with Node's --env-file option. Read-only queries returned OlmosProduction with 8 members and 16 products. Temporary probe dependencies were removed afterward. Existing shared Atlas credentials were retained for preparation; create a production-only user before public release.
- Generated/enabled the official PM2 systemd startup unit pm2-ubuntu for ubuntu. Saved an empty process list, stopped the initial daemon and successfully started it through systemd. Both Nginx and PM2 are active/enabled; PM2 manages zero apps. No batch job was started and no server reboot was performed to claim boot testing.
- Enabled UFW with default deny incoming/allow outgoing after checking sshd uses port 22 and allowing SSH first. Only TCP 22, 80 and 443 are permitted for IPv4/IPv6. New SSH connections succeeded after activation. App ports and Nginx's local readiness listener are not publicly permitted. AWS Lightsail-level firewall rules remain unverified.
- Added /etc/logrotate.d/olmos for daily rotation of shared *.log files, seven rotations, compression and copytruncate under ubuntu; debug validation passed. Ubuntu's packaged Nginx rotation remains in place.
- Final checks: pinned runtime versions, nginx -t, local JSON health response, systemd active/enabled states, empty PM2 list, private environment modes and listening sockets. No public HTTP/HTTPS listener or application process is running. DNS recheck still shows only www A record.

## HTTP certificate preparation — 2026-10-22

- Installed Ubuntu Certbot 2.9.0 and the Nginx plugin; certbot.timer is enabled. No certificate/account has been requested yet because apex/api DNS is not present.
- Added /etc/nginx/sites-available/olmos-acme and enabled it after nginx -t passed. Public HTTP port 80 now serves ONLY the ACME challenge webroot /var/www/olmos-acme for olmos.kr/www/api; all other paths return 503 while the app is undeployed. Unknown Host values are rejected with 444. The previous local readiness endpoint on 127.0.0.1:8080 remains available. HTTPS port 443 is not listening yet.
- Verified external HTTP reachability at www.olmos.kr/.well-known/acme-challenge/ using a temporary readiness file: status 200 and exact expected response body. This verifies the effective port-80 route through Lightsail/UFW/Nginx; AWS firewall configuration itself and port 443 are still unverified. Removed the temporary probe file afterward.
- Authoritative Gabia DNS still has no apex A and no api A record. Native Chrome control failed because Computer Use permissions are not granted, so user action in the Gabia web panel was requested; any browser can be used. Browser preference is not a technical requirement of the deployment.
- Dependency remediation is still a release gate. Automatic approval review rejected the proposed frontend major-version upgrade/removals as too broad without explicit approval; no package, lockfile or application source change was executed. DEPENDENCY_UPGRADE_PLAN.md records exact proposed frontend/backend versions, proven unused dependency removals, compatibility tests and rollback plan. User asked which alternative is preferable; recommended approving the staged upgrade, but that question is not approval. Wait for explicit approval before these changes.

## Next steps

1. Link persistent shared uploads into future app releases; never replace this directory during deployment.
2. Resolve dependency release gates in DEPLOY_SECURITY_AUDIT.md before exposing the app publicly. The application role/storage fixes alone do not clear the dependency audit.
3. Provision least-privilege production database credentials; keep secrets outside release artifacts. Runtime/process management/env files and server database access are prepared, but production apps and reverse proxy activation are pending.
4. Add/save missing DNS records, then issue HTTPS certificates and configure raw WebSocket forwarding and upload request limits.
5. Add separate frontend/backend GitHub Actions. Build with the correct production API/WSS URLs, align CI/server Node versions, serialize deployments, keep previous releases and verify health before activation. Backend precedes frontend for the one-sided filter contract. Avoid self-hosted builds on the 2 GB instance.
6. Test login, signup, uploads, catalog/filter, community, CS, chat and both desktop/mobile. Keep exactly one batch scheduler instance and configure its intended timezone.

References: https://www.mongodb.com/docs/database-tools/mongodump/ and https://www.mongodb.com/docs/database-tools/mongorestore/
