# Pre-deployment security audit — 2026-10-22

Status: the two identified application flaws are fixed locally and covered by regression tests. Dependency audit is complete, but dependency remediation is still required before public production release. No deployment or package upgrades were performed.

## Application fixes

- Public signup accepts USER and EXPERT only, preserving both choices in the current frontend. ADMIN/unknown roles are rejected by the DTO and independently by MemberService before hashing/writing/token creation. Missing/null role defaults to USER. Persistence uses an explicit field allowlist. Existing accounts and admin-only role updates are unchanged. EXPERT signup is still public by the existing product policy; change that separately if staff enrollment must become invite/admin-only.
- Both authenticated upload mutations use one storage helper. Only member/product/article targets are allowed. Matching JPEG/PNG extension and MIME metadata plus the expected initial file signature are required. Generated filenames, canonical target directory checks, exclusive file creation, a 10 MiB per-file stream cap, a ten-file batch cap, stream-error propagation and batch cleanup are implemented. No existing uploads were rewritten.
- Signature validation is not full image decoding, antivirus scanning, rate limiting or a fix for vulnerabilities in the upstream multipart parser. Apply dependency remediation and reverse-proxy request limits before release.

## Registry audit snapshot

Commands: backend `npm audit --json` and `npm audit --omit=dev --json`; frontend `yarn audit --json` (Yarn Classic). Exit codes are nonzero because advisories were found, not because the registry was unreachable. No `audit fix`, forced upgrade or incompatible dependency override was applied.

| Scope | Critical | High | Moderate | Low |
|---|---:|---:|---:|---:|
| Backend, all | 4 | 83 | 25 | 2 |
| Backend, production dependency tree | 2 | 28 | 16 | 0 |
| Frontend, Yarn dependency paths | 43 | 402 | 315 | 64 |

Frontend results contain 321 distinct advisory IDs across 84 package names. Yarn path counts and npm vulnerable-package counts use different counting methods; do not add them together or equate them with independently exploitable application flaws. The frontend currently lists legacy build tools such as react-scripts under dependencies, so this is not a pure browser-runtime count. Registry data and counts can change.

## Required dependency follow-up

| Priority | Area | Finding / next work |
|---|---|---|
| Release gate | Next.js 14.2.0 | Audit reports cache/middleware/image-optimization issues. Migrate incrementally to a maintained patched line, align eslint-config-next and compatible Node/TypeScript/React packages, and verify all locales, Pages Router SSR/hydration, GraphQL uploads, desktop/mobile and production builds. Do not claim every App Router advisory affects this Pages Router application. |
| Release gate | graphql-upload 13 -> fs-capacitor/busboy/dicer | Multipart parser findings remain below the new storage helper; helper limits are not a parser patch. Upgrade or replace using a Nest/Apollo-compatible integration and test real multipart HTTP requests in isolation. |
| High | Nest 10 / Apollo 4 / Express dependency tree | Review the actual request-path exposure and upgrade compatible packages; inherited proxy-addr, GraphQL-tools, multer and related advisories are reported. Do not force incompatible major versions via overrides. |
| High | axios / ws / i18next-fs-backend | Update to patched compatible releases and verify HTTP, raw WebSocket chat, GraphQL subscriptions and locale loading. |
| Separate build/runtime cleanup | react-scripts / old editor / build tool chains | Confirm unused direct dependencies and remove only proven unused packages; upgrade editor/sanitizer and retained tools with behavior/build tests. Do not ship development tools in the production artifact. |

## References

- https://cheatsheetseries.owasp.org/cheatsheets/File_Upload_Cheat_Sheet.html
- https://nextjs.org/blog/nextjs-security-update-october-14-2026
- https://github.com/advisories/GHSA-wm7h-9275-46v2 (dicer parser)
- https://github.com/advisories/GHSA-9q82-xgwf-vj6h (Apollo)
- https://github.com/advisories/GHSA-jqcg-44mw-7w3h (proxy-addr)

The Next.js release announcement lists 15.5.28 and 16.4.1 patches for its October 14 update; this report does not assert either clears every current advisory or is a drop-in upgrade for this project. Verify registry advisories at the time of the upgrade.

## Verification and operational limits

Focused tests use mocked member persistence and temporary filesystem upload roots. No real signup, account change, production database access, live upload, server configuration change, commit or push. Full backend test/typecheck/build results are recorded in COMPLETED_TASKS.md after completion. Frontend package and lock files are unchanged.
