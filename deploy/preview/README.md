# SSH-only preview

This deployment keeps the existing package versions. It is a restricted test environment, not a public production release or a clean dependency audit.

- Only `preview-deployment` pushes run the preview workflows. The build job has no SSH secrets; the dependent deploy job downloads that exact run's checked artifact.
- CI builds on Ubuntu 24.04 / Node 24.22.1. Frontend uses Yarn 1.22.22 and an opt-in standalone artifact. Backend packages only the API plus production dependencies. The batch scheduler is not deployed.
- A dedicated `olmos-preview` Unix user owns releases. It cannot read the prepared production environment in `/srv/olmos/shared`. Its restricted CI SSH key disables forwarding and interactive PTYs; the regional AWS key is never stored in GitHub.
- Root-owned systemd units use localhost-only listeners, loopback-only network access, memory caps and no capabilities. A separate local MongoDB with its own DB-only application credential contains sanitized demo members, catalog/posts and only their referenced media. No original passwords, phone numbers or profile photos are included.
- `deploy.py` checks release identities and SHA-256, safely extracts archives using Python 3.12's data filter, and restores the previous release pointer if startup/HTTP health fails. Database changes are not rolled back automatically.
- `install-server.sh` prepares a new preview host; inspect before running as root. `init-db.cjs` refuses a populated database. Never use these scripts to replace production data. The initial seed and login credentials stay in ignored private files.
- GitHub repository secrets: `PREVIEW_SSH_KEY` (dedicated preview key), `PREVIEW_KNOWN_HOSTS` (verified server host key).

Open a tunnel from the operator's computer, using the existing user-provided Lightsail key with appropriate local file permissions:

```sh
ssh -N -L 127.0.0.1:13400:127.0.0.1:13400 -i /path/to/private-key.pem ubuntu@54.252.47.39
```

Then visit http://127.0.0.1:13400. Public app ports remain closed; public domain activation, certificates, production DB credential separation and dependency remediation are separate release gates.

Run deployment-helper fixture tests with Python 3.12+:

```sh
python3 deploy/preview/test_deploy.py
```
