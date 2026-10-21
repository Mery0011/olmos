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
