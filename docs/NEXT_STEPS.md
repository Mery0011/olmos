# Next steps

> Snapshot: 2026-10-03 (Asia/Seoul), repository HEAD `3e8d2df`. Olmos is the active jewelry-store project. Evidence comes from the visible conversation, repository files, and Git history; earlier session discussions unavailable here are not reconstructed as facts. **Verified** means inspected in source/history, not runtime-tested. **Proposed** means pending implementation or confirmation.

Tomorrow means **2026-10-04, Asia/Seoul**, relative to this snapshot. These tasks are planned; this documentation request does not authorize their implementation now. Priority order below crosses categories; use the category lists to track ownership.

## Overall priority

| Priority | Category | Task | Completion evidence |
| --- | --- | --- | --- |
| P0 | Backend cleanup / documentation | Define product fields, variants, pricing/currency, SKU, stock and catalog permissions; select API cutover strategy | Reviewed contract and decisions recorded |
| P1 | Testing | Establish pre-domain-change API/batch build and test baseline | Commands, exit codes and environment prerequisites recorded |
| P2 | Backend cleanup | Implement product domain and update shared consumers/batch jobs | Consistent types, resolvers, guards, schemas and job behavior |
| P3 | Backend cleanup / testing | Prepare and rehearse data conversion using disposable fixtures | Counts, IDs, references, indexes and rollback verified |
| P4 | Frontend migration | Inventory frontend then migrate catalog, details, forms and admin | Actual routes/documents mapped to implemented contract |
| P5 | Testing | Exercise coordinated backend/frontend compatibility | Integration and browser results recorded |
| P6 | Documentation | Replace proposed mappings with actual implementation evidence | Handoff reflects verified state and remaining work |

## Backend cleanup

1. Confirm catalog-only versus commerce scope, jewelry attributes and role semantics. Do not mechanically translate location/rooms/area into product attributes.
2. Audit remaining legacy symbols, model injection tokens, aggregation collection strings, sorting/filter options, `memberProperties`, `PROPERTY` groups and role guards.
3. Implement the agreed product module/DTO/schema/enum contract; update `ComponentsModule`, member/like/view/comment integrations and notification references where applicable.
4. Update batch schema imports, model injection, cron identifiers and ranking logic. Decide whether agent ranking remains relevant.
5. Create an explicit data migration and rollback strategy. Choose fresh catalog versus valid-record conversion; preserve relationships where retained, and define new indexes.
6. Review production API/batch startup configuration and external deployment path references, including batch `NODE_ENV` handling.

## Frontend migration

1. Locate and inspect the Next.js repository; record actual router, routes, components, GraphQL client and type generation.
2. Apply Olmos branding and agreed jewelry terminology.
3. Migrate query/mutation documents, DTO types, fragments, cache identities and product pages against the new backend.
4. Replace real-estate filters/forms; migrate wishlist/history and admin management. Resolve agent directory and community feature scope.
5. Add tested legacy-route redirects and coordinate release/rollback with the backend.

## Testing

1. Establish separate build baselines: `npm run build -- olmos-api` and `npm run build -- olmos-batch`.
2. Inventory available tests before running `npm test -- --runInBand`; absence of unit tests is not a passing migration result.
3. Run API e2e via `npm run test:e2e -- --runInBand`; run batch separately via `npx jest --config apps/olmos-batch/test/jest-e2e.json --runInBand`. Use an isolated configured database; confirm cron activity cannot affect real data.
4. Add meaningful product contract, authorization, validation, lifecycle, pagination and filter tests when source changes are authorized.
5. Rehearse migration with fixtures covering references, counters, uniqueness conflicts, invalid legacy records and rollback.
6. Run frontend type/build checks and browser flows for browse/detail, auth, uploads, wishlist and admin changes. Add commerce tests only if that scope is selected.

## Documentation

1. Record confirmed decisions, rejected alternatives, exact API/schema changes and deprecation timing.
2. Update frontend tables with verified paths rather than assumed filenames.
3. Record each completed refactor with changed files, test commands/results and limitations.
4. Replace the generic Nest starter README with Olmos setup/deployment guidance under a later authorized documentation task.
5. Refresh reusable prompts and priorities after implementation; keep credentials out of documentation.
