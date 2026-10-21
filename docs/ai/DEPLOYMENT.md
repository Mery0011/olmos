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
- This is logical database separation on one cluster. Credentials are currently shared with the development connection; a dedicated least-privilege production database user should be provisioned before public release, and server-to-Atlas network access still needs verification. Do not print connection strings or put them in frontend/GitHub source.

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
- Remote staging archive/manifest were removed after verification. Database backups and local environment secrets were not copied to the server. Temporary local SSH key copy was removed; the original downloaded key is unchanged. Host key is pinned in the private local known_hosts file.

## Next steps

1. Link persistent shared uploads into future app releases; never replace this directory during deployment.
2. Resolve dependency release gates in DEPLOY_SECURITY_AUDIT.md before exposing the app publicly. The application role/storage fixes alone do not clear the dependency audit.
3. Prepare server runtime, process management, reverse proxy, production-only database credentials, server env files and network access. Production secrets stay outside release artifacts; set NODE_ENV=production explicitly for API AND batch.
4. Add/save missing DNS records, then issue HTTPS certificates and configure raw WebSocket forwarding and upload request limits.
5. Add separate frontend/backend GitHub Actions. Build with the correct production API/WSS URLs, align CI/server Node versions, serialize deployments, keep previous releases and verify health before activation. Backend precedes frontend for the one-sided filter contract. Avoid self-hosted builds on the 2 GB instance.
6. Test login, signup, uploads, catalog/filter, community, CS, chat and both desktop/mobile. Keep exactly one batch scheduler instance and configure its intended timezone.

References: https://www.mongodb.com/docs/database-tools/mongodump/ and https://www.mongodb.com/docs/database-tools/mongorestore/
