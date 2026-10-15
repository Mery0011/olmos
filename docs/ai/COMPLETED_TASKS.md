# Completed tasks and validation

> Snapshot: 2026-10-03 (Asia/Seoul), repository HEAD `3e8d2df`. Olmos is the active jewelry-store project. Evidence comes from the visible conversation, repository files, and Git history; earlier session discussions unavailable here are not reconstructed as facts. **Verified** means inspected in source/history, not runtime-tested. **Proposed** means pending implementation or confirmation.

## Evidence boundary

The visible session establishes Olmos as the project and requests these six documents. Historical application work is recoverable from Git; its exact attribution to earlier Codex turns cannot be verified. The following refactors are repository-verified, not claimed as application edits made by this documentation turn.

| Completed work | Files/modules | Evidence | Validation status |
| --- | --- | --- | --- |
| Establish Olmos jewelry-store context | `AGENTS.md`, `SKILLS.md` | Commit `4c0a6eb` adds these files | Contents inspected; this commit does not implement domain migration |
| Rename API and batch app trees | `apps/nestar-api` → `apps/olmos-api`; `apps/nestar-batch` → `apps/olmos-batch` | Commit `3e8d2df` | Paths and imports inspected |
| Update Nest project registration | `nest-cli.json` | Same commit | API default root and both project names inspected |
| Update package name and commands | `package.json`, `package-lock.json` | Same commit | Package identity, batch startup, production paths and API e2e path inspected |
| Update compiler output paths | Both `apps/olmos-*/tsconfig.app.json` files | Same commit | New output paths inspected |
| Update API/batch welcome text | API `app.service.ts`; batch `batch.service.ts` | Same commit | Strings inspected; HTTP behavior not exercised |
| Repair renamed cross-app imports | Batch `batch.module.ts`, `batch.service.ts` | Same commit | Olmos API import paths inspected |
| Update e2e expectations and batch suite wiring | Both `apps/olmos-*/test/app.e2e-spec.ts` files | Same commit | Olmos messages inspected; batch suite imports `BatchModule`; tests not run |
| Create migration handoff documentation | Six Markdown files in `docs/` | Current documentation task | File presence, relative links and Git change scope checked |

The rename commit reports 89 changed files, 34 insertions and 34 deletions, including many pure path moves. A file move is not a business-domain refactor.

## Not completed

- `Property` → `Product` modules, DTOs, GraphQL fields, enums and model tokens.
- Real-estate → jewelry schema/data conversion, collection changes, indexes and reference backfills.
- `AGENT` role replacement, member counter changes and jewelry ranking jobs.
- Next.js frontend migration; no frontend source was available.
- Cart, checkout, orders, payments or inventory workflows.
- Deployment and runtime/database verification.

## Validation record

| Check | Result / limitation |
| --- | --- |
| Initial `git status --short` | Clean before documentation creation |
| Git migration history and source inspection | Verified branding/path migration; legacy real-estate contract remains |
| Documentation integrity and change scope | Six requested files created; final checks verify only `docs/` changes |
| Build, unit/e2e tests, lint | Not run during this documentation-only task; no prior passing result available |
| Live GraphQL schema / MongoDB contents | Not inspected |

Existing e2e tests cover welcome endpoints; they do not establish product migration correctness. Batch e2e currently has no teardown hook, unlike API e2e. Avoid using `npm run lint` as a read-only check: its script includes `--fix`.

## 2026-10-05 — Gold jewelry product-domain migration

This entry supersedes the earlier snapshot's pending backend domain migration. Frontend and stored-data migration remain pending.

- Renamed catalog module/resolver/service, DTO files, enum file and schema to Product/Products; updated GraphQL operations and productId arguments. getFavorites/getVisited retain their names and pagination shape.
- Added registered jewelry type/material/karat/gender enums, required material/karat/gender/weight fields and optional update fields. Retained status/counter defaults; removed real-estate fields and filters.
- Added material/karat/gender filters, inclusive fractional-gram weight ranges, weight sorting and admin productTypeList filtering. Preserved regex, error handling and update behavior.
- Changed model/collection to Product/products and the unique index to type/material/karat/title/price. Updated notifications, social groups/lookups, memberProducts counters and batch consumers. Roles, ownership, ranking formulas and schedules remain unchanged.
- Corrected the article resolver's stale catalog log label to getBoardArticle.

Changed files (current paths):

| Area | Files |
| --- | --- |
| API catalog | `components/product/product.module.ts`, `product.resolver.ts`, `product.service.ts`, `product.service.spec.ts` |
| API DTOs | `libs/dto/product/product.ts`, `product.input.ts`, `product.update.ts`; `libs/dto/member/member.ts` |
| API enums/config | `libs/enums/product.enum.ts`, `comment.enum.ts`, `like.enum.ts`, `notification.enum.ts`, `view.enum.ts`; `libs/config.ts` |
| API schemas | `schemas/Product.model.ts`, `Member.model.ts`, `Notification.model.ts` |
| API integration | `components/components.module.ts`; `comment/comment.module.ts`, `comment.service.ts`; `like/like.service.ts`; `view/view.service.ts`; `board-article/board-article.resolver.ts` |
| Batch | `src/batch.module.ts`, `batch.service.ts`, `batch.controller.ts`, `lib/config.ts` |
| Handoff | `docs/ai/COMPLETED_TASKS.md` |

API paths in this table are relative to `apps/olmos-api/src`; batch paths are relative to `apps/olmos-batch`. Old catalog paths are removed through renaming. The member statistics editor already uses a dynamic targetKey, so its implementation needed no change; callers now supply memberProducts.

Validation:

| Command/check | Result |
| --- | --- |
| `npx tsc -p apps/olmos-api/tsconfig.app.json --noEmit` | Passed, including after adding tests |
| `npx tsc -p apps/olmos-batch/tsconfig.app.json --noEmit` | Passed |
| `npx nest build olmos-api` | Passed |
| `npx nest build olmos-batch` | Passed |
| `npx jest --runInBand --runTestsByPath apps/olmos-api/src/components/product/product.service.spec.ts` | 5 tests passed: required fields/defaults/index, combined filters, admin filter, favorites and visited joins |
| Case-insensitive `propert|square|barter|bedrooms|location` scan of both apps, plus filename scan | No matches |
| `git diff --check` | Passed |

Decisions: weight bounds use GraphQL Number/Float to accept fractional grams; no new positivity rules or unrelated validators were introduced. Schema remains under src/schemas as explicitly requested. This is a direct API/model replacement with no compatibility aliases and no stored-data conversion.

Limitations and unrelated issues left unchanged:

- Old client operations, existing collection data, member counter keys, notification IDs and stored social group values require a separate coordinated migration. No database connection, data migration, deployment or frontend work occurred.
- Existing agent update logic computes soldAt/deletedAt locally but passes input directly to persistence; this behavior was preserved. Existing regex construction, dynamic statistics keys and update whitelisting were not refactored.
- Initial Jest execution could not load the existing ESM uuid dependency. The focused test mocks only UUID generation, which it does not exercise; runtime UUID behavior was not changed. Existing ts-jest hybrid-module warnings remain.
- Remaining repository matches are in historical docs, AGENTS.md, the backend-migration skill, the valid strictPropertyInitialization compiler option, and dependency metadata in package-lock.json. These are outside the agreed backend zero-leftover check.
- Live GraphQL/HTTP/database integration was not exercised; focused tests use local schema validation and mocked persistence.

## 2026-10-05 — API security and cleanup pass

- JWT signing now explicitly selects `_id`, `memberType`, `memberStatus`, `memberNick`, `memberFullName`, and `memberImage`. Passwords, phone, address/description, authentication metadata, counters/rank, timestamps, document internals and any other member fields are excluded. Standard JWT issuance/expiry claims still come from JwtService.
- Removed member-bearing console logs and database error-detail logs that could contain submitted data. The global interceptor logs GraphQL field names and response timing rather than request/response bodies; global GraphQL errors are no longer printed.
- Product owner/admin updates use an explicit whitelist and `$set`; computed soldAt/deletedAt override client input. Ownership, counters, rank and arbitrary update operators cannot enter the update document.
- Member updates explicitly whitelist profile fields; self-service cannot set roles/status/counters/rank. Existing admin flows retain memberType/memberStatus writes; counters/rank remain internal because the existing admin DTO exposes neither.
- Shared escapeRegExp protects all four user-text regex construction sites (product, agents, admin members, articles). Comment search has no user-text regex construction.
- Missing single items and unmatched update/delete targets now use NotFoundException. Login uses UnauthorizedException for missing/deleted accounts or wrong passwords, ForbiddenException for blocked accounts. Disallowed follow requests use BadRequestException. Message texts are unchanged; ambiguous internal/create failures remain server errors.
- Aggregate list queries return `{ list: [], metaCounter: [] }` when no aggregate wrapper exists; existing wrappers and total counters remain intact. Favorites/history also tolerate absent wrappers.
- CORS uses trimmed comma-separated CORS_ORIGIN entries, defaults to localhost:3000 outside production, and permits no browser origins when unset in production. GraphQL playground/introspection are disabled in production.
- Upload middleware limits each file to 10 MiB (10 * 1024 * 1024 bytes) and preserves the existing 10-file request limit and format validation.
- Added root `.env.example` with placeholder values for all seven environment variables read by API/batch: NODE_ENV, PORT_API, PORT_BATCH, CORS_ORIGIN, MONGO_DEV, MONGO_PROD, SECRET_TOKEN. No real environment file or secret was read or modified.

Files changed (API paths relative to `apps/olmos-api/src`):

| Area | Files |
| --- | --- |
| Authentication/logging | `components/auth/auth.service.ts`; `components/auth/guards/auth.guard.ts`, `roles.guard.ts`, `without.guard.ts`; `components/member/member.resolver.ts`; `libs/interceptor/Logging.interceptor.ts` |
| Services | `components/product/product.service.ts`, `member/member.service.ts`, `board-article/board-article.service.ts`, `comment/comment.service.ts`, `follow/follow.service.ts`, `like/like.service.ts`, `view/view.service.ts` |
| Configuration | `libs/config.ts`, `main.ts`, `app.module.ts`; root `.env.example` |
| Tests/handoff | `components/auth/hardening.spec.ts`; `docs/ai/COMPLETED_TASKS.md` |

Validation: both requested `npx tsc ... --noEmit` checks and both `npx nest build ...` commands passed. Focused hardening plus existing product tests passed: 2 suites, 12 tests. Tests cover payload selection, owner/admin product protection and computed timestamps, member write permissions, literal regex matching, empty aggregate lists, credential/block exceptions and single-item not-found behavior. `git diff --check` passed. Static checks confirmed environment-example coverage and unchanged domain schema/DTO/enum and operation files. Existing ts-jest hybrid-module warnings remain. Live database/HTTP/CORS/upload integration was not exercised.

Payload consumer audit: guards read memberType, resolvers/decorator callers read `_id` and memberNick, and WebSocket logic reads memberNick and broadcasts the decoded payload. No backend consumer explicitly requires a removed claim. The decorator adds authorization from the request header separately. Frontends decoding JWT or using WebSocket memberData must use member queries for removed fields. Existing issued tokens retain their previous payload until expiry; no token revocation was performed.

Frontend effects: regex-looking searches now mean literal text; self-update role/status writes are ignored; product counters/ownership and lifecycle timestamps cannot be client-controlled. Errors retain Message text but may have different GraphQL codes. Configure production CORS_ORIGIN for actual frontend origins. Production schema inspection/playground is unavailable, and uploads above 10 MiB are rejected.

Remaining findings, deliberately not changed:

- Member password updates are still stored without hashing; signup hashes passwords, but the profile/admin update flows do not.
- Guards trust token status/roles until expiry and do not reread current database account status. JWT verification failures still propagate library errors.
- The upload target is interpolated into a filesystem path without an explicit destination allow-list. Existing validation checks extensions rather than enforcing the imported MIME allow-list or inspecting image contents. Source-stream size errors and partial-file cleanup need a separate upload-flow review; the multi-upload resolver catches failures and can return partial results.
- Signup still accepts the existing memberType field; article/comment updates still use their existing raw-input flows. No additional operation or permission redesign was included.
- JWT secret configuration has no startup validation. Pagination/search-length limits, dynamic stats-key validation and WebSocket message logging were not changed.

## 2026-10-09 — Nestar-next → Olmos-next frontend Product migration

Frontend repository: `/Users/mery/Desktop/olmos-next`. This entry supersedes the earlier snapshot's statement that no frontend source was available and its proposed Property-operation mapping. The implemented backend contract was checked in source and against the running development GraphQL schema on port 3007.

Implemented:

- Preserved Next.js 14 Pages Router, Apollo client/upload integration, MUI, SCSS, list/metaCounter pagination and USER/AGENT/ADMIN roles. Renamed catalog types, components, GraphQL documents, route consumers and matching stylesheet selectors from Property/Properties to Product/Products. Shared member selections and state now use memberProducts; social groups use PRODUCT.
- Product cards, homepage sections, catalog/detail, member/agent listings, wishlist/history, owner forms and admin tables now use jewelry type/material/karat/gender/weight. Removed estate fields from GraphQL documents, product types, search payloads and owner forms. Weight accepts fractional grams; GraphQL karat names are K14/K18/K22/K24 and display labels are 14K/18K/22K/24K.
- Catalog filters support typeList/materialList/karatList/genderList/pricesRange/weightsRange/text. Price ranges honor backend GraphQL Int bounds; weight ranges accept fractions. Price/weight sorting and pagination preserve URL state. Malformed JSON falls back safely; legacy filters are discarded while compatible text/price/pagination are retained.
- Owner create/edit forms send explicit ProductInput fields, numeric price/weight and optional description with backend length rules. Updates add only _id to that payload; ownership/counters/rank/lifecycle dates are excluded. Existing owner/admin status operations retain their roles. Admin type/status filters combine without overwriting each other.
- Product multipart uploads use target product, correctly size their files/map arrays, preserve the five-image frontend limit, check JPEG/PNG and 10 MiB per file, and report upload errors/partial results. Backend upload resolvers do not create destinations; the previously absent empty `/Users/mery/Desktop/olmos/uploads/product` directory was created with approval. No backend source or database migration was performed.
- JWT types now describe only retained identity claims. Full profile information is hydrated with getMember after login/signup/reload and profile updates; existing userVar, token storage and authorization headers remain. Loading state prevents premature account redirects; temporary member-query failure does not log out a valid session.
- New routes: /product, /product/detail?id=..., /_admin/products. Legacy routes redirect temporarily (307), preserving query parameters. Mypage translates myProperties/addProperty/propertyId to myProducts/addProduct/productId. Navigation, metadata, package name, existing translations and native SVG wordmarks use Olmos. Currency values and dollar display are retained.
- Catalog/detail, product cards and product-management/account markup are shared with mobile in place of inherited placeholders; supplemental SCSS adds responsive rules. Agent/community/follow/chat operations and routes remain.
- Added reusable frontend commands: yarn typecheck, yarn test:migration and yarn validate:graphql. Added scripts/validate-graphql.cjs, scripts/validate-routes.cjs and tests/product-migration.test.cjs.

Validation:

| Check | Result |
| --- | --- |
| Initial TypeScript baseline | Passed; existing user edit in AGENTS.md preserved |
| `yarn typecheck` after implementation phases | Passed |
| `yarn test:migration` | 7 tests passed: legacy/malformed URL inputs, jewelry enums/fractional weights, invalid ranges, karat labels/image fallback, redirect configuration, minimal-JWT member hydration |
| `yarn validate:graphql --smoke` against localhost:3007 | 38 documents validated, zero errors (36 Apollo documents plus two upload operations); unfiltered catalog, combined jewelry filters with fractional weights and no-match search returned valid list responses |
| `yarn build` | Passed; all 73 static pages generated |
| `yarn node scripts/validate-routes.cjs` against temporary production server on port 3010 | Passed: four 307 redirects including ID/input preservation, five page requests returned HTTP 200 |
| `git diff --check` | Passed |

Limitations: no connected browser was available (browser discovery returned an empty list), so visual QA and browser interactions were not exercised. No dedicated test AGENT/ADMIN credentials were supplied; live signup/login/profile update/product create-update-delete/like-comment/upload/admin authorization flows were not executed. JWT hydration was tested with mocked member transport, not a real login. HTTP page checks do not prove client interactions or visual layout. Existing build warnings about i18next initialization and outdated Browserslist data remain. Real-estate promotional/banner artwork outside catalog cards and inherited noncatalog mobile placeholders are outside this incremental pass. No deployment, live data conversion, checkout, orders, payments or inventory functionality was introduced.


## 2026-10-15 — Expert staff naming refactor

- Renamed the staff role to `MemberType.EXPERT = 'EXPERT'`, preserving `USER` and `ADMIN`. Current repository instructions and the backend migration skill now reflect this explicit decision; earlier snapshots above retain their historical wording.
- Final GraphQL contract for the separate frontend repository: `getExperts(input: ExpertsInquiry): Members` and `getExpertProducts(input: ExpertProductsInquiry): Products`. Both existing `input` arguments remain required; return types, pagination, input fields and member/product field names are unchanged. No singular staff lookup existed, so no new lookup was introduced. Nested inquiry input names (`AISearch`, `APISearch`) remain unchanged for compatibility.
- Updated role guards/decorators, staff queries and aggregation filters, sort configuration (`availableExpertSorts`), existing focused-test calls, and batch ranking identifiers (`batchTopExperts`, `BATCH_TOP_EXPERTS`). The member schema already references MemberType dynamically and requires no direct schema edit.
- Experts represent staff who add products and advise customers. Existing member/product associations, authorization checks, ranking formulas and cron schedules are unchanged; changing association or ownership semantics is outside this pure rename.
- Created a manual mongosh role-conversion script in scripts; it is not executed. Repository schemas/writes show the role persisted in members.memberType only. No other collection requiring the role conversion was identified. JWT role claims require session renewal after coordinated cutover; old tokens are not rewritten by a database migration.
- No matching application file/folder names existed to rename. The AI instruction filename remains intact. This checkout contains no frontend routes/components/styles/locales; the separate frontend repository must mirror the contract before release.

Changed files (API paths relative to apps/olmos-api/src):

| Area | Files |
| --- | --- |
| API contract | `libs/enums/member.enum.ts`, `libs/dto/member/member.input.ts`, `libs/dto/product/product.input.ts`, `libs/config.ts` |
| API consumers | `components/member/member.resolver.ts`, `member.service.ts`; `components/product/product.resolver.ts`, `product.service.ts`; `components/auth/hardening.spec.ts` |
| Batch | `apps/olmos-batch/src/batch.controller.ts`, `batch.service.ts`, `lib/config.ts` |
| Instructions/handoff | Root instruction file, `skills/backend-migration/SKILL.md`, this completion log |
| Migration | New manual staff-role script under `scripts/` |

Validation: both app-specific `npx tsc -p ... --noEmit` checks passed; `npm run build -- olmos-api` and `npm run build -- olmos-batch` passed. Existing hardening/product test suites passed (2 suites, 12 tests). Existing ts-jest hybrid-module warnings remain. `git diff --check` passed. No database, deployment, secret, product schema, product field, or product/property naming changes were made.

Remaining legacy-word matches are limited to dated migration history, AI-instruction wording/filename references, and the deliberately retained migration source value and script filename. These are historical or non-domain references, not live backend identifiers. Frontend location and additional live-database role copies outside repository-defined collections are unknown; no assumptions were made about either.
