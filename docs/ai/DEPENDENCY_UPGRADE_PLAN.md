# Proposed dependency remediation before deployment

Status: proposal only, 2026-10-22. No dependency/source changes have been applied. Automatic approval review rejected the attempted frontend upgrade/removal because it spans major package versions and removes a source file; explicit approval of this concrete scope is required before implementation. Existing production database/images and server runtime remain unchanged.

## Frontend: proposed concrete scope

| Package | Existing | Target |
|---|---|---|
| next | 14.2.0 | 15.5.28 |
| eslint-config-next | 14.2.0 | 15.5.28 |
| typescript | 4.9.5 | 5.9.3 |
| axios | ^0.27.2 | 1.20.0 |

Keep React/ReactDOM 18.2.0, Pages Router, layouts, styles, translations, existing GraphQL operations and the current UI. Next 15 explicitly supports React 18 with Pages Router; there is no App Router conversion or React 19 migration in this scope.

Remove these proven unused direct dependencies: react-scripts, view, @cahil/utils, @pmndrs/branding, @react-three/drei, @react-three/fiber, @types/three, three, valtio, next-images, @toast-ui/react-editor, @toast-ui/editor-plugin-color-syntax, @toast-ui/editor-plugin-table-merged-cell and @apollo/react-components. Repository searches cover application source, configuration and scripts: the 3D demos were removed earlier, scripts run Next rather than Create React App, and next.config.js does not use next-images. The remaining Toast UI viewer file has no importing consumer.

Remove only that unused libs/components/community/TViewer.tsx file with the Toast UI dependencies. Active Olmos Moments uses the existing escaped text/photo feed and remains unchanged. If any removal is found to have an actual consumer during validation, retain it and remediate its chain separately rather than changing working features.

Regenerate yarn.lock using Yarn. Add only targeted compatible transitive updates where an actual remaining advisory requires them; do not force incompatible major-version overrides to silence audit output.

## Backend: proposed compatible security upgrade scope

- Nest core/common/platform-express/platform-ws/websockets/testing: 10 -> 11.2.7. Keep the Nest resolver/service/module architecture and existing enums/GraphQL API.
- Nest GraphQL/Apollo adapter: 12.2.2 -> 13.4.5; Apollo Server 4 -> 5.5.1, with the compatible Express 5 integration. CLI 11.0.24 and schematics 11.1.0; retain TypeScript 5.9.x rather than forcing TypeScript 6/7.
- Select compatible config/JWT/Mongoose/schedule/axios Nest modules using their declared peer ranges. Retain Mongoose major 8 (patched 8.24.6) and the current schemas/collections, preventing a database/schema migration.
- Replace graphql-upload 13 with graphql-upload-minimal 1.6.4, a CommonJS-compatible GraphQL multipart middleware/scalar with busboy 1.6 instead of the old busboy/dicer/fs-capacitor chain. Preserve both mutation names, arguments, result URLs, shared storage safeguards and existing UI.
- Update axios to 1.20.0 and ws to 8.22.0. Remove unused @nestjs/platform-socket.io only after confirming the raw WsAdapter remains the actual chat transport.
- If Apollo's CSRF guard requires a preflight header for multipart, add Apollo-Require-Preflight consistently to Apollo upload link and manual profile/product upload requests, then validate actual HTTP multipart behavior. Do not disable CSRF to get uploads working.
- Pin CI/runtime to the installed supported Node v24.22.1. Do not start the batch scheduler or connect tests to either real database.

## Validation and rollback

1. Preserve the current clean Git baseline; keep independent frontend/backend phases reviewable. Do not use force upgrades or suppress failed peer compatibility checks.
2. Run typechecks after each phase, existing 64 frontend tests and 110 backend tests, then targeted real HTTP GraphQL multipart/schema/CSRF/auth tests against isolated fixtures.
3. Build API/batch and frontend in disposable outputs so active local dev artifacts are not overwritten. Validate production builds on the pinned Node version and Linux target before deployment.
4. Use the in-app browser (which is separate from native Chrome control) to check desktop/mobile homepage, account, product/profile, community and translations, including hydration and overflow. Do not change CSS unless a verified compatibility defect needs a narrowly scoped fix.
5. Repeat runtime dependency audits, distinguish actionable runtime findings from unused/build-only chains, and record unresolved release gates truthfully. An audit count is not proof that every application path is exploitable or safe.
6. Keep current deployed state unchanged until builds/checks pass. Existing source and lockfiles remain available in Git; do not roll back or overwrite production data as part of package rollback. Commit/push/deploy only within the user's authorization.

## Independent deployment work

DNS apex/api records are still pending user action because native Chrome control permission is unavailable. Nginx/Certbot/ACME preparation can proceed independently, but certificate issuance requires domain reachability. A production-only Atlas user remains pending management-account access; never ask the user to paste credentials into chat.

## Primary references

- https://nextjs.org/blog/next-15 (React 18 with Pages Router)
- https://nextjs.org/blog/nextjs-security-update-october-14-2026 (maintained patched lines)
- https://github.com/flash-oss/graphql-upload-minimal
- https://www.apollographql.com/docs/apollo-server/migration
- Package versions and peer dependencies were checked against registry.npmjs.org before preparing this proposal.


## 2026-10-22 — User requested remediation; frontend phase started

- User explicitly requested resolving the remaining security issues after internal deployment/login verification. Began the previously documented phased remediation; production services and data remain untouched.
- Frontend package manifest now requests Next/eslint-config-next ^15.5.28, TypeScript 5.9.3 and Axios ^1.20.0. Removed the documented unused direct dependencies and sole unreferenced Toast UI viewer after repeating the import scan. Kept React 18, Pages Router, styles and existing GraphQL operations.
- Added Apollo upload preflight header. Profile upload retains its preflight header as a string and lets the browser set the multipart boundary (no forced Content-Type). Product uploader already provides preflight.
- Yarn metadata retrieval failed in the agent's restricted network environment. New packages have NOT been installed, yarn.lock has NOT been regenerated, and no new-version build/audit success is claimed. User-terminal dependency installation is needed before upgraded-version validation.
- Backend upgrades and Atlas credential rotation remain pending; exposed credentials must be changed by the user without sending them into chat.


## Frontend installed-version checks — 2026-10-22

- After user-terminal Yarn install, read back installed Next 15.5.28, eslint-config-next 15.5.28, TypeScript 5.9.3 and Axios 1.20.0. Yarn lockfile regenerated by user installation. Upgraded-version typecheck passed.
- First test run: 50 passed / 16 failed, all failures caused by missing jsdom after removing react-scripts (tests previously depended on its transitive jsdom). Added jsdom 30.1.3 explicitly as a devDependency, checked against upstream release/package metadata; supports the installed local Node 26 and CI Node 24.22.1. This new devDependency still needs user-terminal install before rerunning the full suite.
- New hooks linter misidentified SwiperCore.use static plugin registration as a React hook; retained runtime behavior and documented a one-line rules-of-hooks exception at that exact call. Lint rerun passes with existing image warnings. Internal frontend workflow paths now include package/lock and pages/libs changes so future security updates build/stage.
- No upgraded production build, renewed security audit, server release replacement, backend upgrade or database password rotation claimed yet.


## 2026-10-22 — User stopped dependency upgrades

- User explicitly chose to continue with the old versions. Restored the seven uncommitted frontend upgrade files to HEAD dd59355, including package.json/yarn.lock, the unused viewer, upload headers, lint exception and workflow paths. Existing committed same-origin deployment changes are preserved. No backend packages or deployed services were changed.
- This supersedes the pending frontend upgrade phase. Existing dependency security findings remain unresolved; no clean audit or public-release readiness is claimed. Database credential rotation remains separate pending work.
