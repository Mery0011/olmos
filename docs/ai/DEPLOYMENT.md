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


## SSH-only preview activation — 2026-10-22

- User selected the private alternative with original dependency versions. Separate preview-deployment branches now build and deploy through GitHub Actions. Successful complete runs: API 39659745994 (74e9b0a), frontend 39659240298 (f3e2b30). No production/master/develop merge performed in this phase.
- Preview API/web and local MongoDB run as separate Unix users under root-owned systemd units. Loopback listeners: gateway 13400, web 13401, API 13407, database 27018. All four ports were independently checked closed from the public interface. Public domain app proxy remains disabled. API/web units are enabled for startup; no reboot test claimed.
- Dedicated preview DB contains sanitized demo identities with new random passwords and fictional phone numbers, existing catalog/public posts and 20 explicitly referenced product/post images, hash-verified. No original member password hashes, phones, addresses or profile images copied. Production environment is inaccessible to the preview UID. Preview application credentials are limited to OlmosPreview, not Atlas.
- Actual network-isolation probe under the preview UID/systemd IP policy denied external TCP while permitting the loopback MongoDB connection. Both application services use that policy.
- Verified over the SSH gateway: demo login/country, independent min/max price and weight filters, HTTP 200 for all 20 media references, authenticated multipart PNG upload/serving and authenticated WebSocket upgrade/message echo. Removed only the generated unreferenced smoke-test image afterward.
- Browser homepage displayed products, News & Offers and Olmos Moments with demo names/countries; no captured error/warning logs on the inspected desktop load. At 390px, homepage had no horizontal overflow or content-load failure. At the default 1280px desktop viewport, horizontal overflow was observed and is not resolved by this deployment-only work. This is not a full route/device or real-iPhone audit.
- Operator access requires an active SSH tunnel to loopback gateway 13400; automated terminal tunnels may stop when a chat turn/session ends. Use the documented operator tunnel for a durable manual preview session. Dedicated CI SSH credentials are repository secrets; regional AWS key is not in GitHub.
- Remaining public release gates: missing apex/api DNS, HTTPS issuance, dedicated production-only Atlas credentials, dependency audit remediation, production-target build/activation and broad end-to-end validation. A closed preview does not clear vulnerable dependencies.


## DNS records saved and verified — 2026-10-22

- User authorized the first DNS step. In the authenticated Gabia DNS UI, preserved existing www A record and added @ and api A records pointing to 54.252.47.39, each TTL 600. Saved successfully; Gabia displays three records.
- Independent queries to authoritative ns.gabia.co.kr and public resolver 1.1.1.1 returned 54.252.47.39 for olmos.kr, api.olmos.kr and www.olmos.kr. The previous missing-DNS gate is resolved. No certificate issuance or public application activation performed in this step.


## HTTPS activation and renewal verification — 2026-10-22

- Obtained one Let's Encrypt ECDSA certificate covering olmos.kr, www.olmos.kr and api.olmos.kr using Certbot webroot validation. Public certificate expires 2027-01-20; private key remains root:root mode 0600 on the server. No private key was copied locally or to GitHub. The ACME account was registered without an email address; no invented contact or newsletter subscription.
- Updated the existing olmos-acme Nginx site with a known-host HTTP-to-HTTPS redirect, retained HTTP ACME challenge handling, and added HTTPS maintenance responses. Unknown HTTP hosts are rejected; default TLS rejects unknown SNI. TLS protocols explicitly restricted to 1.2/1.3 in both default and named TLS server blocks; explicit modern ciphers, session cache and disabled session tickets. No HSTS rollout in this preparation step.
- HTTPS currently returns a plain-text 503 preparation message with no-store and Retry-After headers. This is intentional: neither vulnerable preview apps nor production data are exposed through public domains. Preview remains on loopback/SSH and API/web services remain active.
- Stored previous Nginx configuration in root-owned /var/backups/olmos-tls-* directories before each activation. nginx -t and reload passed. Repository deploy/tls files document the checked configuration, activation/rollback procedure and renewal hook.
- External curl checks with normal trust validation succeeded for all three HTTPS hosts (ssl_verify_result=0, expected HTTP 503). All three HTTP hosts returned 301 to the matching HTTPS URL. Explicit TLS 1.2 succeeded via curl; this macOS curl cannot force TLS 1.3, so a Node HTTPS client independently confirmed TLSv1.3 with certificateVerified=true and the expected 503. A server-side OpenSSL TLS 1.1 attempt returned protocol-version alert 70, confirming rejection.
- certbot.timer is enabled and active. Real renewal simulation with --dry-run --cert-name olmos.kr --run-deploy-hooks passed for all domains; deploy hook validated and reloaded Nginx successfully. Nginx writes its successful validation messages to stderr, which Certbot labels hook error output; the hook and complete command exited successfully. This validates simulation, not a future actual expiry event.
- DNS and HTTPS release gates are resolved. Remaining: least-privilege production-only Atlas user, dependency security remediation, production build/release activation and comprehensive application/device testing. No public app release, package upgrades, production database writes, commit or push in this HTTPS step.


## New Atlas / internal API activation — 2026-10-22

- User chose one database, `Olmos`, on the replacement Atlas cluster `olmoscluster.kc2d1dy.mongodb.net`; this supersedes earlier plans to use `OlmosProduction`. User performed migration. Compass count inspection found 10 collections / 78 documents; no new full content/index hash comparison was performed.
- Added only Lightsail IP `54.252.47.39/32` to the new Atlas project's network access list with explicit action-time user confirmation. Atlas UI showed Active; the existing laptop IP entry was preserved.
- Agent SSH execution is blocked by this session's network policy. User executed the supplied server commands manually. A direct server-side driver probe returned Atlas connection OK, database Olmos, products=16 and members=8.
- Prepared `deploy/internal-api/install.sh` and checked it with `bash -n`. User transferred and executed it on Lightsail. The script promotes the already installed GitHub-built API release for commit 74e9b0a772594ec27594c17be8ba221419c591d7 into a separate internal release, links persistent production uploads, uses the prepared production environment, and configures `olmos-api.service` without changing preview services, batch or public Nginx.
- User-provided output confirms Atlas preflight OK, backend active, HTTP health OK, listener 127.0.0.1:3007, and successful systemd enablement. These remote results are user-executed evidence, not a fresh independent agent SSH observation.
- Installer replaced the production JWT signing secret without displaying it. Database credentials appeared in user screenshots; rotate the exposed database credential before public activation. Never copy those screenshots/secrets into source or logs.
- Public domains remain on the preparation response. Frontend production build/activation, browser API/image/auth smoke checks, database credential rotation, dependency release gates and broader validation remain pending. The existing closed preview's success is not a public release approval.


## Internal frontend preparation — 2026-10-22 (not activated)

- Existing preview frontend embeds loopback gateway 13400, so it cannot be directly promoted to the new Atlas API without changing routing/build configuration. Added a separate frontend GitHub build/stage workflow using same-origin /backend, /graphql and /chat values. Original preview workflow remains intact.
- Added a small WebSocket path resolver used by chat and Apollo: root-relative deployment paths resolve to the current browser host, using wss on HTTPS and ws through an HTTP SSH tunnel. Explicit preview/remote URLs and development resolution retain their behavior. No layouts, mobile styles, dependencies or GraphQL operations changed.
- `olmos-next/deploy/internal-web/install.sh` is a first-install helper for a checked CI artifact, with manifest/checksum checks, separate frontend service on 127.0.0.1:3000 and Nginx gateway on 127.0.0.1:14400. It preserves public maintenance/preview, checks catalog/image reads, and stops the new service/removes new routing on activation failure. This script has not been executed remotely.
- Typecheck and lint passed locally (existing lint warnings remain). Workflow YAML, Bash syntax and embedded Python blocks parse. Actual Linux CI build/staging, installation and browser checks remain pending. GitHub CLI authentication was unavailable in this restricted session; user-terminal commit/push is the next operational step. No public release or production frontend startup claimed.


## Internal frontend CI staged — 2026-10-22

- User committed/pushed frontend dd59355d2d3ba1a5d0ded88091db5c3b157fc62c to preview-deployment. Browser verification of GitHub Actions run 39750142212 shows Success: build=3m7s, stage=23s, total=3m38s. Build includes typecheck, all tests, lint and Linux standalone build.
- Checked frontend artifact was staged through the existing restricted CI SSH account into its incoming directory. Artifact shown by GitHub: internal-web-dd59355d2d3ba1a5d0ded88091db5c3b157fc62c, 86.1MB, artifact digest 76d80e46c00c66c2c650225ab1bb646d12fe2a0cc9f1937ff03bd014566f6619 (GitHub artifact digest; distinct from packaged tar checksum).
- Runtime frontend installation and browser checks remain pending user execution of deploy/internal-web/install.sh. No production frontend activation or public routing change claimed.


## Internal frontend activated — 2026-10-22

- User executed deploy/internal-web/install.sh on Lightsail. User-provided output confirms CI artifact checksum/configuration OK, nginx configuration validation successful, GraphQL catalog and first product image reads OK, frontend active, HTTP health OK, internal gateway 127.0.0.1:14400 and successful systemd enablement. These are user-executed remote results, not independent agent SSH observations.
- Public preparation responses and separate sanitized preview remain unchanged. Full browser/auth/chat/device verification against the Atlas-backed internal deployment is still pending an operator SSH tunnel to gateway 14400. No public release or reboot test claimed.


## Atlas-backed deployment browser smoke check — 2026-10-22

- User opened the operator SSH tunnel for gateway 14400. Agent independently loaded http://127.0.0.1:14400 in the in-app browser: homepage products, News & Offers, Moments and countries loaded; catalog showed 16 products; community showed four posts/countries; FAQ loaded its product question; login form rendered. No captured error/warning console entries on inspected routes. Did not submit credentials, likes, posts, uploads or view-count detail pages.
- Guest chat connected and received online-client count; this verifies connection/read behavior, not authenticated sending/reconnection. No broken completed img elements observed on homepage/catalog/community; CSS backgrounds were not exhaustively enumerated.
- Homepage 390px viewport had scrollWidth=390 and no content-load failure. Desktop 1280px had scrollWidth=1300, confirming the previously known 20px overflow, left unchanged by deployment work. Viewport override reset. Mobile screenshot: /private/tmp/olmos-atlas-mobile.jpg.
- Actual real-member login, authenticated upload/chat flows and full route/device coverage remain pending. Public maintenance is unchanged; dependency security gates and exposed database credential rotation remain unresolved.


## Atlas credential rotation prepared — 2026-10-22 (pending user action)

- User authorized rotation after choosing to retain existing dependency versions. Opened the current database user's Atlas Edit User dialog; no credential was entered/generated/submitted by the agent. Password entry/submission requires user handoff. Existing roles/access were not changed.
- Added deploy/internal-api/rotate-atlas-password.py and three passing focused unit tests. User-run helper prompts twice with hidden terminal input, percent-encodes passwords, checks exact Olmos/new-cluster targets, validates the new credential through read-only driver queries before atomic env replacement, keeps a private backup, and restarts/health-checks only the internal API. It does not restore a revoked credential on failed runtime health. Optional --local updates the laptop MONGO_DEV/MONGO_PROD and keeps candidate/backup files under ignored .deploy-private/password-rotation. No credential values appear in source, argv or normal output.
- Remote execution, new Atlas password, saved server/local settings and post-rotation health remain unverified until user completes the handoff. No live credential or database change performed in preparation.


## Server Atlas password rotation verified by operator — 2026-10-22

- User ran the hidden-input credential helper on Lightsail. Operator output confirms new credential connection OK, database Olmos, products=16/members=8, private settings replacement and successful API restart/HTTP health. Frontend/JWT/uploads/data unchanged. This is user-executed evidence; no credential was supplied to the agent.
- Laptop .env and saved Compass connection still need matching user-side updates. Explicit rejection of the previous credential and renewed browser login after restart have not been independently tested. Dependency security findings remain because the user chose old package versions.


## Local/Compass and post-rotation read checks — 2026-10-22

- User-run --local helper confirmed the new credential, 16 products / 8 members and private update of laptop MONGO_DEV/MONGO_PROD. User subsequently reported updating Compass's saved connection.
- Agent read Compass OlmosNew/Olmos and clicked Refresh: 10 collections, 16 products and 8 members remained visible with no connection error. This is a fresh read, not an independently forced reconnect or saved-secret inspection.
- Agent opened Atlas-backed internal catalog through the user's tunnel after the server restart: Total 16 products available, loading completed, no broken completed img elements and no captured warning/error console entries. No data writes or new credentials read by agent.
- Public maintenance and old dependency versions remain unchanged. No negative authentication test of the revoked password or public release claimed.


## Public cutover prepared — 2026-10-22 (pending operator execution)

- After password rotation/user-reported local and Compass updates, user requested public-domain activation while explicitly retaining old dependency versions. Prepared deploy/tls/olmos-public.conf and activate-public.sh. No public configuration has been applied by the agent; SSH execution remains blocked by session policy.
- Config preserves ACME HTTP validation, HTTP-to-HTTPS redirects, unknown-host rejection, TLS 1.2/1.3 and the existing certificate. Routes apex/www to loopback frontend, GraphQL/images/chat to loopback API, and api.olmos.kr to explicit API endpoints. Includes modest per-IP GraphQL/chat limits, standard response headers, chat access-log exclusion and blocks the unused Next image optimizer. These controls do NOT patch the previously audited vulnerable dependency tree.
- Activation script checks existing services/loopback binds, backs up the prior public gateway, runs remote nginx -t before reload, then checks HTTPS/HTTP redirect for all three hosts, read-only catalog/images and secure WebSocket handshakes. Failure restores previous routing without changing data/app releases.
- Local validation: Bash syntax, embedded Node syntax and basic configuration structure checked. No local nginx binary available; real Nginx parsing, server-side checks and external browser/TLS checks remain pending. No clean audit or completed public release claimed.


## Public activation attempt rolled back — 2026-10-22

- User executed the initial public activation script. Nginx syntax validation passed; a later activation check failed and the operator output confirms the previous public configuration was restored. No domain-OK line printed, so the failure happened before the first host's HTTPS/HTTP pair completed. Exact status/root cause was not reported by the original script.
- Added bounded HTTPS readiness polling after asynchronous Nginx reload, explicit response status and failed-step diagnostics. An old-worker maintenance response is a plausible explanation, not yet verified as the actual cause. Existing automatic rollback remains. Two isolated mocked-curl tests pass: transient 503->200 succeeds, persistent 502 fails with status. Bash syntax and whitespace checks pass. Retry and real status remain pending operator execution.


## Public activation completed — 2026-10-22

- User executed the revised public activation script. Operator output confirms nginx syntax valid; apex/www/api HTTPS=200 and HTTP redirect=301; GraphQL=200 on all three; first-product images and secure WebSocket handshakes OK; public routing active and application ports still loopback-only. Previous configuration: /var/backups/olmos-public-o8IvhN2X/olmos-acme. App releases, credentials, data and preview were not changed by cutover.
- Independent external in-app browser verification loaded https://olmos.kr with HTTPS and no warning/interstitial, homepage catalog sections/News & Offers/Moments with real data, guest chat connection/client count, then public /product with Total 16 products available. No captured error/warning logs on these inspected loads and no broken completed img elements.
- Public homepage at 390px had scrollWidth=390; viewport override reset. Prior 1280px desktop overflow remains known and was not fixed in deployment. Saved desktop proof: /private/tmp/olmos-public-live.jpg.
- Public site no longer requires the operator SSH tunnel. Production-domain real login, new signup, live uploads, authenticated chat sending and full device/route coverage have not been verified by this public read-only smoke check. Existing internal login was user-verified earlier.
- User explicitly chose old dependency versions and subsequently requested public release. Previously reported dependency findings remain unresolved: HTTPS, proxy limits and blocking unused image optimization are compensating controls, not a clean audit. No dependency remediation claimed.
- GitHub CI builds/stages checked artifacts; production services currently point to explicitly activated releases. Future preview-deployment pushes do not automatically promote production current symlinks or restart production services.

## Commerce release promotion prepared — 2026-10-23

- User requested deploying the shopping bag/order simulation. Current application commits are backend `486d901bffd906297a1977bbe33575f569c85659` and frontend `caf3fe4a6d2e9104fc191851da61e7904db30a51`. GitHub backend run 39826509242 completed successfully; frontend Actions still showed only the previous dd59355 builds. Public-compatible internal-web workflow paths omitted storefront files. Expanded paths to pages/libs/apollo/styles/public/config/tests/build manifests and enabled workflow_dispatch; private-preview URLs remain unsuitable for public promotion.
- Added `deploy/production/promote.py`: validates both artifact checksums/repository/commit identities, rejects unsafe archive paths/links and top-level env payloads, prepares separate immutable release directories, preserves shared uploads and existing environment/service/Nginx settings, then switches API before frontend. Captures previous release targets under `/var/backups/olmos-releases` and restores both app links/restarts on failed activation. Database data is never restored or deleted as rollback; the new orders schema can create its collection/indexes when the new API starts.
- Checks exact Next build IDs on home/cart/checkout/orders, new cart GraphQL catalog contract, the expected unauthenticated order guard, loopback binds, public HTTPS and product images. Does not create a production test order, use an account, charge a card or dispatch anything. Existing demo-only order persistence remains despite realistic prototype copy.
- Prepared laptop orchestration at `/Users/mery/Documents/Codex/olmos-deploy-commerce.py`: user-side SSH preflight; English deploy commits; safe all-branch sync/push; waits for exact-SHA successful GitHub API/public-web artifacts; verifies downloaded checksums; transfers only artifacts/manifest/promoter via pinned SSH and invokes root promotion. No secrets are uploaded into GitHub or included in artifacts. Use `--check` for read-only local preflight.
- Agent execution remains blocked by session `.git`/SSH restrictions. Operator execution and external browser/device verification remain pending; preparation is not a completed production deployment. Do not rerun first-install scripts against existing production services.
