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

## 2026-10-15 — Homepage jewelry hero carousel

- Replaced the frontend homepage's FiberContainer/real-estate hero with HeroBanner on desktop and mobile. Other catalog, authentication and backend behavior is unchanged.
- Added five optimized transparent WebP preview assets under olmos-next/public/img/hero: white ring, updated pear-pendant necklace, earrings, gold ring and bracelet. Assets derive from user-supplied references using image generation; fine jewelry details may differ from originals.
- English hero copy, category-filtered catalog links, subtle 2D floating/pedestal styling, swipe, arrows, dots and 7-second autoplay use the existing Swiper dependency. Hover/focus/tab visibility pause autoplay; pause/resume controls and reduced-motion handling are included. No new dependency or 3D rendering is required by the hero.
- Homepage navigation uses a scoped dark background so existing light navigation text remains legible over the ivory hero.
- Validation: yarn typecheck passed; yarn test:migration passed (8 tests); git diff --check passed. Live homepage returned HTTP 200 with all five hero references and no canvas. In-app browser verified desktop rendering, manual slide selection/next, updated necklace image and automatic advancement. At 390px the hero width and scrollWidth both measured 390px. Full touch-device gesture testing and production build were not performed; no production build was run alongside the existing dev server to avoid modifying its build cache.

## 2026-10-15 — Community, CS and My Page headers

- Added reusable frontend PageBanner and scoped SCSS for the approved Community, CS and My Page previews. Community uses the existing optimized earrings asset; CS has a centered text header; My Page has a compact welcome header and actual profile image/nickname initial.
- LayoutBasic selects these headers only for /community, /cs and /mypage, including mobile. These routes reuse the homepage's seamless ivory/dark-text navbar style. Products, Experts and detail-page banners remain unchanged.
- Existing article tabs, support content, account menus, GraphQL calls and authorization behavior remain unchanged; preview-only sample content was not copied into the application.
- Validation: yarn typecheck passed; yarn test:migration passed (8 tests); git diff --check passed. In-app browser confirmed the new Community, CS and My Page headings render, with Community and CS screenshots inspected. Authenticated profile-image behavior was not exercised in the clean browser session. No commit or push performed.

## 2026-10-15 — Products and Experts headers

- Extended the shared frontend PageBanner to /product and /expert: The Collection with gold-ring/pedestal artwork and Meet Our Experts with the updated pear-pendant necklace/arch. Both use the approved ivory background and dark-text navigation on desktop/mobile. Detail routes remain unchanged.
- Existing catalog filters, expert search/list queries and pagination were retained. No new assets or dependencies were required.
- Validation: yarn typecheck and yarn test:migration (8 tests) passed; git diff --check passed. In-app browser confirmed both headings and jewelry render, and existing catalog filters/expert list remain present. No commit or push performed.

## 2026-10-15 — Database-driven FAQ and category management

- Added separate faqCategories and faqs MongoDB models, validated GraphQL inputs, public queries and ADMIN-only management mutations/queries. Categories support ACTIVE/ARCHIVED; FAQs support DRAFT/PUBLISHED/ARCHIVED, ordering and bounded pagination. Duplicate normalized category names are rejected.
- Public results include only published FAQs belonging to active categories. Archiving preserves records and hides category contents; publishing into an archived category is rejected. Answers render as plain text.
- Replaced the live frontend hardcoded FAQ with Apollo queries, loading/error/empty states, category selection and pagination. Admin CS FAQ now manages categories and questions, search, ordering, publication and archival. CS defaults to FAQ and renders the support content on mobile. Notice content remains outside this change.
- Awaited existing admin profile hydration before rendering protected admin content to prevent premature authorization redirects.
- Validation: backend API and batch typechecks/builds passed; all backend tests passed (3 suites, 27 tests, including 15 FAQ tests); frontend yarn typecheck and migration tests (8) passed. Live GraphQL validation passed for 44 documents. Public empty results and unauthenticated admin rejection were verified. Browser confirmed /cs?tab=faq renders its empty state. Authenticated browser CRUD against the real database was not exercised; no FAQ/category content was seeded. Existing ts-jest hybrid-module warnings remain. Frontend production build was not run alongside the active dev server.
- No commit or push performed.

## 2026-10-15 — Database-driven Notice management

- Added a Notice Nest module with public listing and ADMIN-only listing/save operations, validated inputs and bounded pagination. The new model lives under libs/schemas and uses the existing notices collection. Legacy noticeTitle/noticeContent/noticeStatus records and their unused schema are preserved; they are excluded from the new workflow, with no data migration or automatic publication.
- New fields: title, plain-text content, status (DRAFT/PUBLISHED/ARCHIVED), isPinned, publishedAt and timestamps. Public reads enforce PUBLISHED independently of requested status; sorting puts pinned notices first and then newest first, with stable ID ordering. First publication time is assigned server-side and retained atomically on later edits/unpublish/archive; text values in the update pipeline use explicit literals.
- Replaced the active frontend static Notice content and admin stub with Apollo integration. Admin supports creation/editing, unsaved preview, pinning, search/status filter, pagination, publication/unpublication and reversible archival. Public CS Notice supports expandable full content, dates/pinned labels, pagination and loading/error/empty states on desktop/mobile. No hardcoded sample notice was seeded.
- Validation: API and batch typechecks/builds passed. Backend 4 suites/38 tests passed (11 new Notice tests); frontend yarn typecheck and 8 migration tests passed. Live validation passed for 47 GraphQL documents; public status override returned only public results and unauthenticated admin access was rejected. Browser verified the public Notice empty state. Authenticated real-database CRUD and full touch-device testing were not performed. Frontend production build was not run beside the existing dev server. Existing ts-jest/tooling warnings remain.
- No commit, push, deployment or existing database content modification performed.

## 2026-10-15 — Multiline admin form height fix

- Fixed the shared MUI OutlinedInput theme: multiline inputs now use automatic height and top alignment instead of the inherited fixed 48px height. This prevents FAQ answers and Notice content from overflowing above their field; single-line input height remains unchanged.
- Validation: frontend yarn typecheck and git diff --check passed. Authenticated browser form rendering was not rechecked. No data changes, commit or push.

## 2026-10-15 — Login/Sign Up jewelry banner

- Added account/join to the existing shared PageBanner with ivory background, dark navigation, white-ring artwork and English account copy. Replaced the desktop form's old joinBg artwork with the existing necklace WebP on an ivory gradient. Login and signup continue sharing the same page/banner; auth handlers were unchanged.
- Validation: frontend yarn typecheck and git diff --check passed; desktop browser confirmed the heading, ring artwork and new side image. Existing mobile login placeholder remains outside this banner-only change. No commit or push.

## 2026-10-15 — Account form palette

- Matched desktop Login/Sign Up colors to the existing site palette: ivory background/inputs, dark text, warm neutral borders and muted gold buttons, links, checkboxes and keyboard focus outlines. Added explicit hover/disabled button colors; auth behavior unchanged.
- Validation: yarn typecheck and git diff --check passed; browser computed styles confirmed ivory inputs/background and gold checked checkbox. No commit or push.

## 2026-10-15 — Uzbek website locale

- Added uz to Next/next-i18next locale configuration, an Uzbek common dictionary and a local SVG flag. Language menu now includes O‘zbekcha, selects via currentTarget consistently and tracks router.locale; removed nested image click handlers and corrected the Korean flag's wrong locale ID.
- Connected shared page banners, homepage hero copy, account labels, footer and CS/FAQ/Notice interface messages to the existing translation system. Existing common dictionary keys have Uzbek equivalents. Stored FAQ/Notice/product/article text is not automatically translated; remaining unrelated hardcoded interface text is outside this localization pass.
- Validation: frontend typecheck and migration tests passed; dictionary coverage and git diff --check passed. Browser verified O‘zbekcha in the menu. The currently running Next dev server did not reload the changed locale config: /uz/cs returned 404. Attempting to stop the existing process was denied by the OS, so a user restart (Ctrl+C, yarn dev) is required before localized-route browser verification. No commit or push.

## 2026-10-15 — Korean/Russian interface translation parity

- Filled Korean and Russian common dictionaries for the existing 119 interface keys, including shared banners, hero copy, account fields, CS states and footer. Uzbek, Korean and Russian dictionaries now cover every English common key.
- Automatic database-content translation is still pending provider/cost approval. No OpenAI/Google integration, API call, key handling or backend source change was made in this phase; admin-entered content remains English.

## 2026-10-15 — Homepage video replacement

- Copied the user-provided OLMOS.mp4 into frontend public/video/olmos.mp4 and updated Advertisement sources for desktop/mobile. Existing muted, autoplay, loop, playsInline and sizing settings were retained. Previous ads.mov is preserved.
- Validation: source copy matches byte-for-byte; git diff --check passed. Browser loaded the new source with readyState 4, 1280x720 dimensions, muted/autoplay/loop all true. No commit or push.

## 2026-10-15 — Hero translation hydration fix

- Disabled namespace/key separator parsing for literal autoplay-status translation keys containing a colon. Applied the same namespace option to the account-role prompt. This prevents SSR/client text disagreement between '4 s' and 'Auto: 4 s' without hiding hydration warnings.
- Validation: four-language literal-key translation checks passed; homepage reload rendered Auto: 4 s and browser error logs were empty. Frontend typecheck and diff checks passed. No commit or push.

## 2026-10-15 — Preserve full homepage video frame

- Replaced fixed desktop/mobile video wrapper heights with responsive 16:9 aspect ratio and changed object-fit from cover to contain. Full source edges and closing captions remain inside the video frame; playback settings are unchanged.
- Validation: git diff --check passed. Browser measured both source and rendered wrapper at 16:9 (1280x720), with object-fit contain. No commit or push.

## 2026-10-15 — Editorial Experts listing

- Replaced listing cards with the approved alternating portrait/text rows using real memberFullName/memberNick, memberImage and memberDesc from the existing GET_EXPERTS query. Even rows reverse their desktop columns; narrow rows stack portrait above text. Missing/broken images use a neutral person placeholder; absent bios show a neutral profile prompt. Preview-only names, biographies and specialties were not seeded or copied into production content.
- Retained expert detail links, like mutation/refetch, views/product counters, search, sorting and pagination; added loading/error/retry presentation and removed the expert listing/card mobile placeholders. Added locale strings for new labels in all four dictionaries, with readable fallback copy for an already-running dev server's translation cache.
- Validation: yarn typecheck, 8 existing migration tests and git diff --check passed. Browser confirmed the real Mery row, missing-photo/bio states, profile links, search no-results and cleared-search recovery; no browser errors were logged. At 390px the expert row measured 346px and stacked correctly. Desktop navigation/footer still overflow at this artificial narrow desktop viewport; they are outside this listing change. Only one real expert exists in the inspected list, so three populated rows and authenticated like toggling were not exercised. No database content changes, commit or push.

## 2026-10-15 — Expert-only profile introduction field

- Added the existing memberDesc field to My Profile as an About me textarea only when the authenticated profile role is EXPERT. Hydrates from the member profile and saves trimmed text through the existing updateMember mutation; non-expert forms omit memberDesc from the payload, preserving their existing stored value. Added four-language label/helper text explaining the introduction is public and entered in English.
- Expert profile updates no longer require optional address/image fields to be filled before saving an introduction; nickname/phone remain required by the existing form flow. Other-role form checks and backend permissions were left unchanged.
- Validation: yarn typecheck, 8 migration tests and git diff --check passed. An isolated render/save test using mocked auth/mutation verified EXPERT visibility and payload, and USER/ADMIN field absence and omission from payload. No real account bio was modified or submitted; authenticated browser saving remains for the user to exercise. No commit or push.

## 2026-10-15 — Hero autoplay cleanup on navigation

- Removed the legacy Swiper Autoplay module from HeroBanner and retained Swiper/A11y for slides, manual navigation and swipe. Hero advancement now uses a React-owned four-second timeout, cleared on slide changes, pause/focus/visibility changes and unmount; the callback ignores destroyed instances. This avoids the old module's delayed access to deleted swiper.params after leaving Home.
- Existing pause/resume, visibility and reduced-motion controls remain in place. No dependency version or node_modules source was changed.
- Validation: yarn typecheck, 8 migration tests, 4 new controlled-clock hero lifecycle tests and git diff --check passed. Browser confirmed automatic slide progression and manual navigation, two Home-to-Experts transitions and no error logs after waiting beyond the timer interval. No commit or push.

## 2026-10-16 — Expert specialty selection

- Added nullable expertSpecialty to the member model, GraphQL output/update input and frontend member/profile types. Enum options are BRIDAL, EVERYDAY and SPECIAL_OCCASION; role remains EXPERT. Existing records require no migration or assigned default specialty.
- Expert-only My Profile selector saves via updateMember and hydrates from getMember. Non-expert forms omit the new field. Member updates validate allowed enum values and match the stored EXPERT role atomically when specialty is included, including admin writes; submitted memberType cannot grant specialty access.
- Experts listing renders the selected advisor label above the name, with the existing Expert label as fallback. Added four-language labels and included specialty in existing member GraphQL selections. No real profile was assigned or changed by this task.
- Validation: API and batch typechecks/builds passed; backend 47 tests passed (including 9 new specialty cases), frontend 12 tests passed, isolated frontend profile checks passed for EXPERT/USER/ADMIN visibility and payloads, and live validation passed for 47 GraphQL documents. Authenticated browser selection/save remains for the user to exercise. No commit or push.
- Prior small adjustment: homepage autoplay interval/status labels were reduced from four to three seconds; four hero lifecycle tests passed with the new interval.

## 2026-10-16 — Expert specialty display names

- Changed the three selector/listing labels to Gold Expert, Jewelry Stylist and Gift Expert, with translations in all four locales. Retained existing specialty wire identifiers to preserve saved selections without a database migration. No role or permissions changes, commit or push.

## 2026-10-16 — Expert detail jewelry banner

- Extended the existing PageBanner to /expert/detail with Expert Profile heading, ivory/dark navigation styling, necklace artwork and Home / Experts / Expert Profile breadcrumbs. Added the profile title in all four locales. Existing expert data/reviews/products remain unchanged.
- Validation: yarn typecheck and git diff --check passed; browser inspected Nolan's detail page and confirmed the new title, artwork and navbar. No commit or push.

## 2026-10-16 — Remaining public page banners

- Added shared ivory PageBanner variants for community/detail, member and about, with earrings/bracelet/gold-ring artwork and dark seamless navigation. Community detail includes a Community breadcrumb link. Added localized banner strings and About's server-side translation props.
- Replaced the two About content banner images (legacy header1/aboutBanner) with existing white-ring/necklace assets; adjusted their fit/background to the jewelry palette. Other About body text/statistics and feature content were intentionally left unchanged by this banner-only request.
- Removed LayoutBasic's superseded legacy image switch, shadowed header fallback and render-time authHeader state update; all current withLayoutBasic pages now have explicit shared banner variants. Unused old assets/styles were retained.
- Validation: yarn typecheck, 12 frontend tests and git diff --check passed. Browser verified About and a real Member profile heading/artwork. Community-detail banner wiring was checked in source; no real article detail was exercised. No commit or push.

## 2026-10-16 — Brand button and active-control colors

- Changed shared MUI primary colors to muted gold with darker hover and readable ivory text; removed the generic button text override so semantic error colors work. Updated Community comment/reply controls, product/expert review buttons, My Page product controls, Follow, chat send, filter modal, CS tabs/categories and admin action/tab accents. Explicitly marked permanent product/article deletion buttons as error controls; warning/error palettes remain unchanged.
- Validation: yarn typecheck, 12 frontend tests and git diff --check passed. Browser confirmed gold CS tab/category and Apply filters colors with no logged errors on the inspected public pages. Authenticated admin/profile flows were checked in source, not submitted. No API/data changes, commit or push.

## 2026-10-16 — Remaining black action controls

- Matched My Profile update/password buttons, remaining Add Product next buttons, Community active categories, My Page/Member selected menu items and About dark CTA controls to the existing muted-gold palette. Added darker button hover and neutral disabled styling where applicable. Preserved text, routing, API and account behavior.
- Validation: yarn typecheck, in-memory desktop SCSS compilation (with the existing project-root import convention) and git diff --check passed. No commit or push.

## 2026-10-16 — Lighter gold controls

- Lightened filled gold buttons and selected controls to champagne #d9c5a3 with #cbb38b hover and dark #342e27 labels/icons. Retained darker text-only gold accents and semantic error colors.
- Validation: yarn typecheck, desktop SCSS compilation and git diff --check passed; browser confirmed light backgrounds and dark text on CS tab/category controls. No commit or push.

## 2026-10-16 — Transparent menu icons

- Replaced My Page and Member sidebar image/custom SVG icons with existing MUI outlined icons in a consistent 18px dark tone. Removed selected-state white image variants and redundant red portrait decorations on expert listing links; preserved menu routes, role visibility, follows and logout handlers. Existing champagne selection backgrounds remain.
- Validation: yarn typecheck and git diff --check passed. Authenticated My Page visual verification remains for the user. No dependency changes, commit or push.

## 2026-10-16 — Ivory jewelry footer

- Replaced duplicated mobile/desktop footer markup with one responsive four-column footer matching the approved screenshot: dark logo, brand copy, Collections, Customer Care and Connect; removed the old newsletter, city lists and placeholder links. Added localized footer copy in all four locales and retained automatic copyright year.
- Updated phone and support links to tel:+821097820011. Collection links use existing valid type filters; Diamonds uses the existing diamond text search because no DIAMOND product type exists. FAQ/Notices route to their real CS tabs. Social icons remain display-only until real Instagram/Telegram URLs are supplied.
- Replaced legacy desktop/mobile footer wrapper styles with minimal shared wrapper sizing; new scoped module owns responsive layout. No backend or catalog schema changes.
- Validation: yarn typecheck, 12 frontend tests, desktop/mobile/module SCSS compilation and git diff --check passed. Browser verified four-column layout, correct phone links and Diamonds navigation populating search with diamond (currently no matching products). No commit or push.

## 2026-10-16 — Database-driven homepage News & Offers

- Replaced the old hardcoded travel/festival Events cards and mobile placeholder with the approved responsive jewelry layout and a public getHomepageNotices query. Cards use stored Notice title, summary, timing, image and plain-text full content; View Details opens an accessible dialog. Empty published results hide the section, failures offer Retry, and loading uses skeletons. No mock fallback cards or automatically published samples.
- Extended the existing Notice model/DTO/input and admin editor with optional homepage opt-in, NEW_COLLECTION/SPECIAL_OFFER/EXPERT_SESSION category, local image path, summary, timing label, order and start/end dates. Curated reads enforce PUBLISHED + opt-in and inclusive start/exclusive end windows, ordered stably and limited to three. Homepage refreshes every minute; expired homepage windows do not remove a notice from CS. Admin times are entered locally and stored as UTC instants. Existing clients omitting homepage settings retain stored metadata; existing notices are not opted in automatically.
- Admin Add Notice offers three optional draft starting points with the user-supplied artwork, including the exact Special Offer title 'A gift of Friday'. Starting points only populate an unsaved editor; an admin must review, save and publish. Artwork is optimized from Desktop event1/event2/event3 into public/img/events/olmos-collection.jpg, olmos-friday.jpg and olmos-experts.jpg; originals remain untouched. Existing local/upload image paths are supported; no new upload endpoint or arbitrary external image requests were added.
- Added bounds, complete-settings, image-path and date validation; update-pipeline values are explicit literals. Homepage query is public; Notice write/admin permissions remain ADMIN only. New interface labels are translated in en/uz/kr/ru; admin-entered content and text embedded in artwork remain English.
- Validation: both backend application typechecks and builds passed; backend 53 tests passed (six additional homepage publication/filter/security cases). Frontend typecheck passed; 12 existing tests and eight new helper/component-render/editor tests passed, covering draft-only templates, safe URLs, dates, no hardcoded fallback, escaped API content and loading/error states. Live validation passed for 48 GraphQL documents; public homepage query returned zero records and unauthenticated admin query was rejected. Browser confirmed empty-state section hiding and no console errors. SCSS compilation and both repositories' diff checks passed.
- No real Notice/account data was created or modified. Authenticated browser publish/edit/archive flows and populated live-card interactions were not exercised against the user's database. To display cards: /_admin/cs/notice → Add Notice → choose a starting point → review content/settings → PUBLISHED → Save. No commit or push.

## 2026-10-18 — Product upload selection reset fix

- Snapshot the selected FileList into an array before asynchronous upload. Validation, multipart operations/map/files and returned-image counts now use the stable snapshot, preventing the input reset from turning a successful upload into a false partial-upload error. Real partial results still show an error and preserve existing product images.
- Validation: frontend typecheck and three regression tests passed (single image after reset, multi-image mappings after reset, real partial response); git diff --check passed. Requests were mocked; no live authenticated upload or product write was performed. No backend source changes, commit or push.

## 2026-10-18 — Matching Trend and Popular product image frames

- Unified homepage Trend/Popular card widths at 300px (bounded by available mobile width), with a 4:3 image frame and centered, nonrepeating cover backgrounds. Removed fixed card/slider heights that could squeeze or clip content; responsive mobile slide widths match. Other product sections and upload assets were left unchanged.
- Validation: frontend typecheck, desktop/mobile SCSS compilation and git diff --check passed. Browser measured the same product image at 300x225 in both sections, background-size cover and background-position 50% 50%. No commit or push.

## 2026-10-19 — Top Products image-frame parity

- Matched Top Products to the previously approved Trend/Popular image rules on desktop/mobile: 300px cards bounded by available width, 4:3 image frames, centered nonrepeating cover backgrounds and automatic card/slider heights.
- Validation: typecheck, desktop/mobile SCSS compilation and diff check passed; browser measured Trend, Popular and Top image frames at 300x225 with cover and 50% 50% positioning. No commit or push.

## 2026-10-19 — Signup country picker and phone format validation

- Added a country/calling-code picker to the existing desktop signup form, using libphonenumber-js for country-aware validation and E.164 normalization before the existing signup request. International input can select its country automatically; changing the picker clears the previous number. Invalid numbers block signup and show localized feedback. Country names are bundled English labels; interface/help text is localized in en/uz/kr/ru. Removed credential-bearing input logs from the join page.
- This is format validation only: no SMS provider, paid service, OTP flow or phone-ownership verification was added. Backend/API and existing stored phone values are unchanged. Legacy local-format phone strings are not migrated or canonicalized server-side; cross-format uniqueness remains a backend follow-up. The pre-existing mobile login placeholder remains outside this phase.
- Validation: frontend typecheck, all 28 tests (including five new phone/signup cases), module SCSS compilation and diff check passed. Browser verified the default KR picker, UZ selection, invalid-number feedback and automatic KR selection from international input. No actual signup, account/database change, commit or push.
