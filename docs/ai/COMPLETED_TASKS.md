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

## 2026-10-19 — Homepage gold cursor sparkle

- Added a decorative canvas in the desktop home layout using the approved preview's warm gold palette, wave-shaped trail and softly rising dust/stars. Always automatic with mouse movement; no sparkle on/off control. Canvas is pointer-transparent and hidden from accessibility navigation. No dependencies or backend/API changes.
- Applied the subsequently approved gold/ivory preview: each particle has a 20% chance of an ivory fill/glow, while the remaining particles and wave trail retain warm gold. Motion, density and controls are unchanged. Frontend typecheck and diff check passed.
- Bounded particles/trail and capped pixel ratio; animation stops when faded. Touch input and reduced-motion preferences suppress the effect. Scroll/blur/visibility changes clear it; unmount removes listeners and cancels animation.
- Validation: frontend typecheck and diff check passed; a mocked lifecycle check exercised particle drawing, idle stop, reduced-motion suppression and listener/frame cleanup. Browser confirmed the homepage overlay is fixed/pointer-transparent with no console errors. No commit or push.

## 2026-10-19 — Olmos Moments community feed

- Replaced public community category tabs and duplicated article panels with a single responsive, newest-first feed (five posts per page). Added photo/caption cards, real member links, lazy paginated comments, authenticated likes, own-post edit/soft delete and own-comment edit/soft delete using the existing Apollo operations and server ownership guards. New posts require one JPEG/PNG up to 10 MiB and a 3–250 character plain-text caption; the existing required title is derived from the caption. Upload completes before post creation; failed uploads do not create posts and busy forms guard against duplicate submission.
- Preserved the BoardArticle API/schema/storage and IDs. New posts use FREE internally for compatibility; public reads omit the category filter, so existing active records from all four historical categories remain readable. Stored rich editor content is displayed as escaped readable text with its stored primary image, without executing HTML. Legacy detail links still work through their id parameter. No data migration/deletion, sample seeding, backend source change or new dependency.
- Reused the composer for the existing My Page write route, replaced My Articles with a personal Moments feed, updated profile menu labels/navigation and homepage highlights to actual recent posts. Existing Notice and admin moderation remain available. Added en/uz/ru/kr interface translations; user-entered captions remain in their original language. Real @mentions, gift attribution, notifications, multiple photos and infinite scroll are deferred, as agreed for the first phase.
- Validation: frontend typecheck, module SCSS compilation and diff checks passed; 28 existing tests plus six new tests passed. New tests cover safe legacy/plain text, caption/image validation, author controls, all-category/personal-feed queries, real composer File selection/upload failure/success with mocked mutations, and comment create/edit/delete payloads. Live schema validation passed for 48 existing GraphQL documents including the image-upload contract. Browser verified the public empty feed, no legacy tabs, unauthenticated Share redirect with community referrer, no console errors, and the 390px layout with no horizontal overflow; viewport reset afterward.
- The local public feed returned no posts. No authenticated browser upload/create/like/comment write was performed against the user's database; mutation behavior was exercised with mocks. Existing mobile account/My Page limitations outside this community change remain. No commit or push.

## 2026-10-19 — Responsive account form and mobile navigation

- Replaced the mobile login placeholder with one responsive login/signup form for all devices. Scoped account styles retain the ivory/champagne design, stack country/phone fields on small screens, and remove fixed-width form overflow. Added masked passwords with a visibility control, correct autocomplete, native form/Enter submission, existing backend length limits, country-aware E.164 phone validation, existing USER/EXPERT choices and duplicate-submit guards. Removed the old nonfunctional remember/forgot-password controls; no recovery or SMS service was introduced.
- Auth helpers now propagate API errors or missing-token failures to the form, instead of swallowing them and reloading through logOut. Failed requests do not modify a session or redirect; successful token/profile hydration remains unchanged. Return routes are restricted to internal paths and avoid sign-in loops. Development account prerenders reload translation resources so new interface labels are available without stale locale bundles.
- Added an accessible mobile/tablet header and right-side MUI drawer below 1200px (also used for mobile user agents at wider sizes): logo, account shortcut, locale menu, all primary links, authenticated My Page and Logout. Language names stay fixed as requested, and switching locale preserves the route/query. Drawer supports backdrop/Escape/focus restoration and closes on navigation or resizing to desktop. Desktop navigation remains, with a bounded container; scroll listener registration now has cleanup. Banner/hero spacing accounts for the mobile header's reserved height. Added interface translations in en/uz/ru/kr.
- Validation: frontend typecheck, 38 tests, compilation of four affected SCSS modules and diff check passed. Five new account/navigation tests exercise an iPhone-user-agent DOM with real component state: masked/visible password, failed login/no redirect, duplicate-submit blocking, normalized signup/role payloads, auth failures without session writes/reload, safe referrers, mobile links, fixed language names and authenticated account controls. Replaced the old callback-source-extraction phone test with these component-level cases.
- Browser verified 320px/390px login/signup without horizontal overflow, 44px header controls, menu opening/Escape closing, Uzbek navigation and language switching, community navigation, automatic drawer closing at 1280px, desktop navigation fitting at 1280px, and no console errors. Viewport reset. Real account login/signup and logout were not submitted; API writes were mocked. Other previously identified product/profile/homepage mobile limitations are outside this change. No backend source/API/dependency changes, commit or push.


## 2026-10-19 — Mobile product and profile pages
- Reused the working product reviews, expert detail, public member profile, articles and follower/following components on phones, replacing their mobile placeholder branches.
- Shared existing product/profile styling with the mobile layout wrapper and added scoped responsive rules for catalogue cards, detail specifications/reviews/similar products, My Page/public profile menus, profile fields, management cards and upload thumbnails. Phone catalogue/profile menus collapse; existing Apollo mutations, roles and routes remain in place.
- Removed redundant expert/member-product refetch effects; Apollo continues to fetch when query variables change. Added accessible profile input names and translated the new filter/profile menu controls in all four locales.
- Validation: frontend typecheck and all 41 tests passed, including iPhone-UA component tests for profile navigation, expert bio submission and review-author navigation. Browser checks covered 320/390 px public catalogue/detail/member/expert pages and a 768 px catalogue; a temporary synthetic mobile-wrapper fixture verified My Profile fields at 320/768 px and was removed. No real profile updates/uploads or authenticated writes were performed. No commit/push.


## 2026-10-19 — Remaining mobile storefront issues with desktop regression checks
- Added the user's standing workflow requirement to frontend AGENTS.md: inspect desktop impact before every mobile change, scope it to phone layouts/breakpoints, then verify both versions.
- Before editing, captured desktop homepage section widths/heights/padding and CS tab dimensions/colors at 1440px. Added breakpoint-only homepage styles to replace inherited fixed 1300px containers with bounded sliders/cards, adapted expert carousel/video spacing, and wrapped long Moments captions on small screens. Homepage desktop measurements matched the baseline after the changes.
- Included the existing live News & Offers and Olmos Moments components in the phone home branch, preserving desktop markup and API behavior. Expanded the CS wrapper selector to phone layouts, with mobile-only spacing/tab sizing; desktop CS measurements matched the baseline.
- Replaced the phone About placeholder with a scoped jewelry introduction and real product/expert/community/support links, reusing existing translations and hero assets. Desktop About content/markup remains unchanged.
- Found the closed chat panel contributing to narrow viewport overflow. Only below 1200px, hide the closed frame, bound the open frame to the viewport and position its close control away from the message input. Added accessible chat toggle name/state without changing its logic; desktop chat button remains 50px.
- Validation: typecheck and all 43 frontend tests passed, including phone/desktop home widget parity and mobile About links. Browser checked homepage widths at 320/390/768px (scrollWidth matched viewport), FAQ expansion, Notice navigation, News & Offers dialog and opening/closing chat without sending messages. Mobile About layout was checked at 320px using a temporary static rendering of the real component; fixture removed. The browser uses a desktop UA at narrow viewport sizes; phone branches are covered separately by component tests. No real-device end-to-end claim, backend/API/source data changes, commit or push. Viewport reset.


## 2026-10-19 — LAN development backend access for phones
- Confirmed that browser API/image settings used localhost:3007, which points to the phone itself when opening the frontend through the Mac's LAN address. Added development-only Next rewrites for GraphQL and uploaded images, with same-origin client URLs. Existing raw URL consumers inherit the corrected Next env values, including profile/product uploads. The upstream remains configured on the server; no LAN IP is hardcoded and no backend CORS/auth rules were broadened.
- Kept Next locale processing active and placed proxy routes before filesystem matching. Verified both unprefixed and /uz/ GraphQL paths. Development WebSockets resolve loopback URLs to the page hostname while keeping their backend port; production and remote configured endpoints retain their prior behavior.
- Desktop-impact check: inspected endpoint consumers before changing configuration, then verified desktop localhost still loads products, all three offers and Moments without console errors. No UI/layout edits in this phase.
- Validation: typecheck and all 47 tests passed. Browser at the LAN origin loaded all three News & Offers cards, eight trend cards and all three Moments images (naturalWidth > 0). LAN product-image HEAD returned HTTP 200; localhost/LAN GraphQL JSON and multipart read-only requests returned Query, including /uz/. No account/data mutations or actual uploads were submitted. The same-network phone should reload its page to receive the new client bundle. No backend source, production configuration, database change, commit or push. Browser viewport reset.


## 2026-10-19 — Opaque mobile header edge for iOS browser chrome
- Inspected desktop impact before editing and changed only MobileNavigation markup/module styles. The fixed outer header now has an opaque ivory background and no backdrop filter; the blur sits on an inner surface inset 1px from the edges. Header and reserved shell both include the top safe-area inset so the 72px controls retain their space.
- Browser verified desktop navbar dimensions/colors/link labels against the pre-change baseline (unchanged), 390px scrolled header top=0/height=72/opaque background/outer filter none/inner blur=12px, working drawer and language menu, and no horizontal overflow at 320px. Typecheck and all five account/navigation tests passed. Real iPhone/Telegram browser chrome requires user-side confirmation; the local browser does not emulate native Safari toolbar tinting. Viewport reset; no commit/push.


## 2026-10-20 — Follow-up iPhone header safe-area handling
- User confirmed that the previous inset-blur workaround did not resolve native iPhone browser chrome bleed. Removed backdrop filtering from the inner surface too; the complete fixed mobile header is now opaque ivory. Preserved the 72px control area plus top safe-area inset and added left/right inset protection.
- Added a single viewport meta through Next Head in _app with initial-scale=1 and viewport-fit=cover, plus a small-screen ivory theme-color hint. Added mobile-only html/body fallback background and landscape/bottom safe-area padding. No zoom restrictions. Desktop viewport layout/body padding/navbar dimensions matched the pre-change baseline at 1440px.
- Validation: typecheck, all five account/navigation tests and diff check passed. Browser verified one updated viewport meta, opaque root/header, no inner or outer backdrop filter, fixed top=0 on scroll, drawer links and no horizontal overflow at 320/390px; no console errors. Viewport reset. Native iPhone/Safari/Telegram toolbar behavior remains unverified locally and requires reopening the page on the user's device; do not treat ordinary viewport testing as native-browser confirmation. No commit/push.


## 2026-10-20 — Desktop About jewelry content cleanup
- Replaced inherited real-estate/lorem-ipsum copy, unsupported award/customer/product statistics, sample partner logos and inactive controls with an Olmos introduction, collection/expert/community links and working support links using the established +82 10 9782 0011 number. No new business claims, payment features or API behavior were introduced.
- Kept the existing About route, shared banner and mobile component. Extracted a small desktop content component and replaced obsolete page-scoped styles with bounded ivory/champagne layouts. Added the introduction and navigation label in all four locales, with development translation reloading on About prerender.
- Validation: typecheck and both existing mobile home/About tests passed. Browser checked English and Uzbek content, actual link targets, absence of legacy copy, and viewport-matched scrollWidth at 390/1440px; viewport reset. The unchanged phone component is covered by its existing rendering test; no native-device claim. No backend source/data change, commit or push.


## 2026-10-20 — Profile photo upload failure feedback
- MyProfile now displays the existing localized photo-upload error through the shared alert helper for failed requests, GraphQL errors returned with HTTP success, or missing/empty upload paths. Failed uploads retain the previous photo. Cancelled selections do nothing; the captured input is cleared after completion so the same file can be retried. Successful paths update only memberImage through a functional state update.
- Desktop-impact check: both device layouts use this same profile handler; no markup, CSS, layout, GraphQL contract or backend changes. Removed the upload handler's file/path debug logs.
- Validation: typecheck, diff check and four profile tests passed. The new mocked component test covers network rejection, GraphQL rejection, null image result, cancellation and successful retry with the actual selected File. No real upload/profile mutation, commit or push.


## 2026-10-20 — Chat available in mobile public layouts
- Included the existing Chat component in phone branches of Home, Basic and Full layouts (including product detail). Extended only the existing chat base/responsive selectors to mobile-wrap, keeping desktop declarations and chat/API logic intact. No new connection, messaging feature or backend changes.
- Desktop-impact inspection confirmed each layout already rendered Chat only in its desktop branch and that both chat style sets were restricted to pc-wrap. A layout rendering test now verifies exactly one Chat on each of the three layouts for both mobile and desktop.
- Validation: typecheck, all 49 frontend tests and diff check passed. Browser checked existing desktop button dimensions/position (50px, bottom 90px), open/close at 320/390px with viewport-matched scrollWidth and bounded panels, and no console warnings/errors. Browser uses desktop UA; actual phone branch inclusion is covered by component rendering tests. No live messages were sent and no native keyboard/browser-chrome claim is made. Viewport reset; no commit or push.


## 2026-10-20 — Reconnecting chat and safe send handling
- Inspected the Nest gateway: chat uses raw event/data WebSocket frames, not the GraphQL subscription protocol. Removed the incomplete custom WebSocket adapter from Apollo; retained the GraphQL split/link with lazy subscriptions and reconnect enabled. The existing Chat now owns a separate, disposable raw connection for its mounted lifetime, recreated when member identity changes. HTTP GraphQL/auth/upload behavior is unchanged.
- Added capped exponential retry delays (1/2/4/8/16/30 seconds), a 10-second connection timeout, offline pause/online immediate retry, fresh token lookup per connection and timer/listener/socket cleanup on unmount. No automatic message replay or delivery guarantee: the gateway has no acknowledgement/idempotency contract.
- Chat reports connecting/reconnecting/offline states, disables send until connected/nonempty, checks OPEN and catches send exceptions before clearing input. Failed sends retain the draft and show a localized retry message. Malformed/unrelated frames are ignored, incoming messages use functional state updates, and route changes reset/reveal the toggle correctly. Removed obsolete message placeholders/logging and added message list keys. New interface strings are provided in all four locales.
- Desktop-impact inspection: both layouts use the same Chat; connected layout remains the same aside from disabled-button feedback. Browser confirmed live connection/send enablement with an unsent draft, no console errors and a bounded 390px panel; viewport reset. No actual chat messages were transmitted.
- Validation: typecheck, all 53 frontend tests and diff check passed. Four new deterministic tests cover capped backoff, token refresh, no replay, offline/online, timeout, send exceptions, disposal and desktop/iPhone-UA component draft/error/retry handling. Native phone network/keyboard behavior was not claimed as tested. No backend source/data changes, commit or push.


## 2026-10-20 — Chat hydration guard after reported About error
- User reported a text hydration error on About after the chat changes. A fresh browser load did not reproduce the original overlay; server HTML checks matched About introduction resources in all four locales. The new transient chat connection labels were still server-rendered, exposing them to stale/different translation snapshots during development.
- Chat now emits no widget markup on the server or initial client render, then renders after mount. Other About/page content remains server-rendered; no suppressHydrationWarning or whole-page client-only workaround. Socket effects and reconnect logic remain unchanged.
- Extended desktop/iPhone component tests to hydrate real server output with deliberately different server/client connection-label translations and assert no recoverable hydration errors. Typecheck, four chat tests and diff check passed. Fresh/reloaded English and Uzbek About browser checks showed no console errors. Original user-tab error was not independently reproduced; user should hard reload its stale document. No commit/push.


## 2026-10-20 — ESLint configuration and React cleanup
- Added root .eslintrc.json extending next/core-web-vitals without disabled rules. Aligned eslint-config-next to the installed Next 14.2.0 and ESLint to compatible 8.57.1 via Yarn; lint script explicitly includes pages/libs/apollo. No Next/React/runtime package upgrade.
- Named layout wrapper components, replaced the admin navigation anchor with Next Link (preserving a new tab with noopener), removed unused FiberContainer/ScrollControls legacy demos after verifying no consumers, and fixed remaining effect dependencies. Removed redundant refetch effects where Apollo already observes the same query variables; explicit post-mutation refetches remain. Profile/detail setters use functional state updates to avoid dependency loops.
- Validation: typecheck, all 53 frontend tests and yarn lint passed. ESLint reports 0 errors and 74 remaining warnings, all @next/next/no-img-element; these warnings are retained, not suppressed. Browser navigated About/catalogue/experts/account/community at desktop 1440 and narrow 390 with no horizontal overflow or console errors; no CSS/markup image migration was performed. The image measurement comparison matched duplicate logo URLs incorrectly (hidden/mobile/footer), so no blanket image-dimension equality claim is made. Viewport reset. No production build was run alongside the active dev server.
- Automatic approval review rejected a proposed bulk native-img-to-NextImage migration using inferred dimensions due to broad scope/rendering risk. That script did not run and no images were changed. Requested approval for a separately checked, page-by-page image migration; it remains pending. No commit/push.


## 2026-10-21 — Safe Experts URL inquiry parsing
- Added one typed Experts inquiry parser used by both lazy initial state and subsequent route changes. Malformed JSON, null/primitives/repeated parameters fall back to fresh defaults; unsupported sorts/directions, invalid GraphQL Int pagination and incorrectly shaped search values are dropped. Valid backend-supported sorts, search text and pagination are preserved.
- Pagination now passes a structured Next route query and a copied inquiry, preserving special characters without mutating state. No UI/CSS, backend or GraphQL document changes. Desktop/mobile share the same parser.
- Validation: typecheck, all 57 frontend tests, lint (0 errors; existing 74 image warnings) and diff check passed. Four new tests cover malformed and valid inputs, schema-compatible sanitization, the actual page's first render/route updates and pagination with ampersand/hash search text. Browser verified the originally failing /expert?input=not-json displays three actual experts, a subsequent Nolan search returns one expert, 390px has no horizontal overflow and no console errors. Viewport reset; no commit/push.

## 2026-10-21 — Profile phone validation before update
- MyProfile now validates phone numbers with the existing libphonenumber dependency before calling UPDATE_MEMBER. Invalid text, incomplete numbers and extensions show localized inline feedback and a save error without invoking the mutation. Input uses tel/inputMode/autocomplete; no layout or stylesheet changes.
- Accepts existing Korean national numbers and international numbers with calling codes. Edited valid numbers are normalized to E.164; unchanged legacy phone login identifiers keep their original stored representation. No SMS/ownership verification or backend validation change.
- Validation: typecheck, all 59 frontend tests, lint (0 errors; existing 74 image warnings) and diff check passed. Added helper coverage and actual component tests with desktop USER and iPhone-UA EXPERT fixtures, proving invalid inputs never call the mutation, errors clear after correction, and unchanged/edited valid numbers retain the intended payload. All profile requests were mocked; no real account was changed. Desktop/mobile markup and styles otherwise remain unchanged. No commit/push.

## 2026-10-21 — Read-only signup country on Olmos Moments
- Added optional Member.memberCountry as a server-derived ISO region from the signup phone, using libphonenumber-js/max (existing transitive version 1.13.10 now declared directly in backend package/lock). International and valid legacy Korean numbers are supported; invalid, ambiguous and non-geographic numbers yield null. This describes the phone region, not nationality/current location, and provides no SMS verification.
- Signup overwrites any forged caller country with the derived region. Mongoose marks the field immutable; signup/update GraphQL input DTOs expose no country field and existing profile/admin update allowlists exclude it. Subsequent phone edits preserve the original country. No database backfill, account creation or real profile mutation was performed; old records without a stored signup country show no label because their original signup phone cannot be established safely.
- GET_MEMBER hydrates the optional country into the existing reactive profile. Community feed/detail query authors request country instead of phone. MomentPost and the Share a Moment composer show only a bundled country name below username, without a flag or editable selector. MyProfile is unchanged. Added one scoped, wrapping country text style shared by desktop/mobile; existing layouts/breakpoints remain.
- Validation: frontend typecheck, all 60 frontend tests, all 58 backend unit tests across six suites, API/batch typechecks, 48 live GraphQL documents and diff checks passed. API/batch production builds passed in a disposable source copy with node_modules symlink and no .env; removed the copy, leaving running dev outputs untouched. Live introspection confirms Member output includes country while signup/update inputs do not. Frontend lint has 0 errors and 75 native-image warnings (74 pre-existing plus the composer avatar).
- Tests cover server derivation/spoof resistance, preservation through self/admin phone updates, schema immutability/default null, country-name-only author markup, unknown-country omission, read-only composer author, and unchanged upload/create payload behavior. Browser checked the live Community at desktop 1280 and narrow 390 with four existing posts, no horizontal overflow or console errors; existing accounts have no stored country, so visible country assertions use component fixtures rather than changing accounts. Viewport reset. No commit/push.

## 2026-10-21 — Backfilled existing member countries from current phones
- User accepted using existing stored phone numbers for the small legacy account set, acknowledging these may differ from the original signup phone. Read-only MONGO_DEV audit found eight members: six KR and two UZ, no stored country values, deleted records or undetermined numbers.
- Added manual scripts/backfill-member-country.cjs: read-only by default, explicitly development database only, no Nest startup/jobs. Apply requires an exact expected count and a new absolute backup path. It skips populated countries/deleted members/undetermined numbers, backs up IDs and prior country state (no phone/credentials) with mode 0600 before writes, and conditionally matches ID, unchanged phone, missing prior country and nondeleted status. Raw collection migration deliberately bypasses field immutability without changing ordinary update DTOs/schema protections. Only memberCountry is written; no phone, timestamps or other profile fields are changed by the migration.
- Applied the reviewed eight-member plan to MONGO_DEV after tests passed. Modified and read-back verified eight records. Follow-up dry-run reports alreadyStored=8 and eligible=0. Private rollback snapshot: /private/tmp/olmos-member-country-backfill-2026-10-21.json. No production backfill was performed; do not interpret inferred legacy phone region as verified nationality/current location or proven original signup country.
- Validation: three migration tests passed (eligibility/exclusions, conditional country-only writes, backup-before-write/count guard/no overwrite, concurrent-change failure), script syntax checks, API typecheck and diff check passed. Live GraphQL feed returned four posts with country values; actual Community browser showed South Korea/Uzbekistan below author names with no horizontal overflow or console errors. Existing signup immutability and MyProfile behavior are unchanged. No commit/push.

## 2026-10-21 — Backend phone validation for signup/profile/admin writes
- Added shared libphonenumber-js/max format validation with bounded input length (40 characters), strict phone punctuation/digit input, full parsing, valid-number checks and no extensions. Accepts international calling codes and existing Korean national formats. Kept accepted phone representations unchanged; this does not migrate phone values, send SMS or verify ownership.
- MemberInput and MemberUpdate now apply one custom class-validator decorator through the existing global ValidationPipe. Update phone remains optional when omitted; explicit null/blank/invalid values are rejected. MemberService also rejects invalid signup before password hashing/model writes and validates self/admin phone edits in the existing update allowlist, protecting callers that bypass DTO validation. Validation errors use a clear phone message rather than the duplicate-account catch path.
- Signup country derivation reuses the same parser, preserving the immutable signup-country field and existing backfill behavior. No GraphQL field/type/signature, frontend/UI, schema or dependency changes; no real account was created/updated during verification.
- Validation: API/batch typechecks and production builds passed (builds in a disposable source copy without .env; deleted after validation, leaving dev build outputs untouched). All 65 backend unit tests across seven suites and three migration tests passed; diff check passed. New tests exercise the actual ValidationPipe and service paths for invalid text, empty/short/extended/oversized/non-string/null values, valid international/legacy Korean inputs, omitted phone on unrelated edits, and rejection before persistence/token creation. Existing country immutability tests continue to pass. Frontend checkout remained clean. No commit/push.

## 2026-10-21 — Hash passwords on member self/admin updates
- Made the existing member update allowlist builder asynchronous and awaited it in both updateMember and updateMemberByAdmin. When an own, defined memberPassword is supplied, validate the existing 5–12 character policy using class-validator's Unicode-aware length helper, then await AuthService.hashPassword before constructing the database update. Submitted hashes/invalid types/null are rejected by the same length/type guard; no plaintext-password update is written. Omitted/undefined password leaves the stored hash untouched; the input object is not mutated. Existing auth, role/specialty and country protections remain unchanged.
- MemberUpdate password validation now skips only undefined, rejecting explicit null instead of allowing it to clear the password. No GraphQL field/type, frontend, dependency or database migration changes. Hash failures stop the entire profile write and token creation.
- Validation: all 75 backend unit tests across eight suites, API/batch typechecks and diff check passed. API/batch production builds passed in a disposable copy without .env; copy removed, original dev build outputs untouched. Ten new tests use the actual bcrypt hashing/comparison and service login flow with mocked persistence: new-password login succeeds, old password fails, hashing occurs once, ordinary edits preserve the existing hash, invalid/null/oversized/prehashed input is rejected, hashing failure causes no partial update, and Unicode length behavior matches the DTO. Both self and admin paths are covered. Frontend checkout stayed clean; no real account/credential changes, commit or push.

## 2026-10-21 — Country names on homepage Olmos Moments
- Homepage CommunityBoards now uses the existing server-stored country and shared name helper to show a country name below each author, without flags or phone-number inference. Unknown countries stay hidden. Existing GraphQL document already provides memberCountry, so no backend/API/data changes were needed.
- Scoped homepage highlight small-text styles now create separate wrapping lines with 1.5 line-height; this prevents the username glyphs from overlapping the new country line. Community feed styles/layout and current mobile grid breakpoints remain unchanged.
- Validation: frontend typecheck, ten existing community/home-support tests and diff check passed. Live homepage verified all three countries directly below username at desktop 1280 and narrow 390, cards within viewport, no mobile horizontal overflow or console errors. Desktop page has an existing 20px horizontal overflow outside the Moments section; no whole-page overflow-free claim or unrelated layout changes. Viewport reset. No commit/push.

## 2026-10-22 — Independent price and weight range bounds
- Fixed the catalog Filter's shared desktop/mobile state: editing Min no longer fills Max, clearing either field retains its counterpart, and clearing both omits only that range. Existing search/type/material/karat/gender filters, Reset and pagination behavior are preserved. One shared range validator blocks negative/nonfinite/reversed bounds and unsupported price fractions/GraphQL Int overflow in both button and form-submit paths; fractional gram bounds and explicit zero remain valid. No style/layout changes.
- Frontend range types and URL parser preserve one-sided bounds and discard empty/invalid ranges. Backend PricesRange/WeightsRange GraphQL fields are now individually nullable/optional (existing fully bounded clients remain compatible). ProductService emits only the supplied inclusive $gte/$lte constraint, skipping empty/null bounds instead of comparing against undefined. No arbitrary upper-limit sentinel, database migration or product-data writes. Deploy backend support before a frontend that sends one-sided ranges.
- Validation: frontend typecheck, all 64 frontend tests, all 81 backend unit tests, API/batch typechecks, frontend lint (0 errors; existing 75 native-image warnings) and diff checks passed. API/batch production builds passed in a disposable copy without .env; copy removed, dev outputs untouched. Added three actual Filter component tests for independent inputs, clearing/reset and invalid-submit prevention; URL parser boundary coverage and six backend aggregation cases cover minimum/maximum/zero/empty/null/omitted bounds. Existing fully bounded filter tests still pass.
- Live browser verified Price Min=100 alone returns 16 products with Max blank; 100–200 and Max=200 alone each return four. Weight Min=1.25 alone sends only start; at 390px, Weight Max=2.75 alone returns five products with Min blank. No browser errors/mobile horizontal overflow; viewport reset. Only read-only product queries were made. No commit/push.


## 2026-10-22 — Pre-deployment signup and upload security fixes; dependency audit
- Public signup now rejects ADMIN/unknown roles both through MemberInput validation and directly in MemberService before password hashing, persistence or token creation. Explicit signup field allowlist ignores forged status/counters/country/operators; default role is USER. Retained existing public USER/EXPERT choices and unchanged admin-managed role updates. No existing accounts or credentials were changed.
- Replaced duplicate resolver upload implementations with a shared helper. Preserved both authenticated GraphQL mutation signatures and uploads/<target>/<generated filename> URLs. Only member/product/article targets are accepted; matching JPEG/PNG metadata and initial signatures, canonical target directories, exclusive file creation and independent 10 MiB/ten-file limits are enforced. Valid upload directories are created when missing. Stream failures propagate; failed batches clean up their own partial/completed files instead of returning a sparse partial-success array. Existing files are not overwritten/deleted on collisions. Signature validation is not full decoding/antivirus or a replacement for upstream parser updates.
- Validation: API/batch typechecks passed; the full then-current backend suite passed 107 tests across ten suites, followed by all three newly added resolver-boundary tests (110 total passing tests across eleven suites). New tests cover privileged/invalid roles, null/default/user/expert signup, forged fields, invalid target variants, valid PNG/JPEG order and bytes, mismatched metadata, spoofed/truncated/chunked signatures, oversize, stream failure, batch rollback, target symlinks, filename collisions, authentication metadata and mutation result/error propagation. Mocked member persistence and temporary filesystem roots only. API/batch production builds passed in a disposable copy without .env; directory removed, original dev build outputs untouched. Existing ts-jest TS151002 configuration warnings remain.
- Ran read-only registry audits in both repositories and a separate backend production-tree audit. Saved counts, interpretation, primary references and prioritized release follow-up in DEPLOY_SECURITY_AUDIT.md. Findings include outdated Next.js, multipart parser and inherited backend/runtime/build dependencies. This task does not claim a clean audit or public-deployment readiness: dependency remediation remains a release gate and requires compatible staged upgrades, not force-fix/major-version overrides. No dependency/lockfile or frontend source changes were made.
- No server/DNS/database changes, real signup/upload requests, deployment, commit or push.


## 2026-10-22 — Separate production database, verified backups and persistent images
- User requested the next deployment stage after recommending a copy of existing data into a separate production database. Confirmed an empty OlmosProduction target on the existing Atlas cluster. Used official MongoDB Database Tools 100.19.1 after validating its distribution SHA-256; created a gzip mongodump archive, ran a namespace-mapped restore dry run, rechecked target emptiness, then restored Olmos.* into OlmosProduction.* without --drop.
- Copied 78 documents across ten collections (8 members, 16 products, 4 posts, 4 notices, FAQ/category, likes/views and empty comments/follows). Read-back hashes matched complete documents, collection options and index definitions, preserving ObjectIds/dates/password hashes and references. Source hashes were unchanged before/after backup and restoration. No Nest startup or scheduled jobs were executed.
- Changed only the ignored local .env MONGO_PROD database path after successful verification. Independent connection through the saved setting confirmed OlmosProduction with eight members and 16 products. MONGO_DEV, NODE_ENV=development and all other settings remain unchanged. Logical database separation is complete; credentials are still shared and a least-privilege production account/server network access remain follow-up work.
- Backups are local under .deploy-private/production-preparation-1792605681814/, protected by 0700 directory/0600 file permissions and the new .gitignore exclusion. Official database backup, full 87-file upload archive, checksums/index/file manifests, private prior environment rollback copy and tool logs are retained. Read every archived upload and verified its size/hash; all 23 referenced images exist. This is not an off-device backup policy or a transaction/oplog point-in-time snapshot; stable source hashes bracketed the dump.
- Copied only the 23 referenced images to the new Lightsail /srv/olmos/shared/uploads directory, preserving existing relative paths. Verified the transfer archive and every final image hash; no existing destination was overwritten. Removed remote staging artifacts and the temporary local SSH key copy. No database backup/connection secrets were sent to the server. Server runtime/services, release symlinks and public HTTP image checks remain pending.
- Rechecked authoritative DNS: www points at the Lightsail IP; apex and api records remain missing. Added DEPLOYMENT.md with actual infrastructure/data status, private backup/recovery handling, deployment sequence and dependency release gates. No application source/schema/dependency changes, public deployment, commit or push.


## 2026-10-22 — Lightsail runtime, private production environment and firewall preparation
- Committed/pushed the preceding database/upload preparation documentation and private-backup ignore rule to backend modification as ada87f4 before continuing, as requested.
- Installed checksum-verified official Node.js v24.22.1 Linux x64, pinned PM2 7.1.0, Yarn Classic 1.22.22, Ubuntu Nginx 1.24.0-2ubuntu7.18, certificate/xz packages and logrotate. npm lifecycle scripts were disabled for the global tools. Package-triggered automatic service startup was blocked during installation and the temporary policy was removed.
- Nginx is active/enabled with a validated loopback-only readiness configuration on 127.0.0.1:8080; /healthz returns JSON 200 and all other paths 503. Public default site was disabled before service activation. Created app release/log directories without touching persistent uploaded images. Configured and debug-validated daily shared-log rotation.
- Created separate 0600 production API/batch/frontend env files under shared storage, excluding MONGO_DEV, with explicit production mode, Seoul timezone, ports 3007/3008/3000, HTTPS CORS/API/WSS URLs and a new production-only JWT secret. No full local .env, database backup or credentials were printed/committed. A read-only server-side connection through the production env using mongodb 6.20.0 verified the target database and 8 members/16 products; removed temporary probe dependencies afterward. Atlas credentials are still shared with development pending a dedicated production DB user.
- Prepared PM2's official ubuntu systemd startup unit, saved the empty process list and successfully restarted the empty daemon under systemd; active/enabled, zero apps. No production app or scheduled job was launched. Enabled default-deny UFW after preserving SSH, permitting only TCP 22/80/443 on IPv4/IPv6, and verified fresh SSH access. Lightsail-level firewall remains uninspected.
- Final checks passed for runtime versions, Nginx config/health, PM2/Nginx active+enabled states, empty process list, private environment modes, logrotate and socket bindings. DNS still lacks apex/api A records. App compatibility on pinned Node, dependency release gates, dedicated DB credentials, public HTTPS/proxy, Actions and application deployment remain pending. No reboot, frontend source/schema/dependency changes or public app exposure.


## 2026-10-22 — ACME HTTP readiness; dependency upgrade proposal awaiting approval
- Continued independent HTTPS preparation: installed Ubuntu Certbot/Nginx plugin, verified enabled certificate-renewal timer, and added validated public HTTP ACME-only Nginx config. Known domains serve /.well-known/acme-challenge from a dedicated webroot; root/other paths return 503 and unknown hosts are rejected. Existing local health listener remains. No app proxy or HTTPS listener has been enabled.
- External www.olmos.kr challenge probe returned 200 and the exact expected body, confirming port-80 reachability. Removed the temporary public probe and local SSH key copy after checks. No certificate/account issuance was attempted while apex/api DNS remained absent. Pending user action at Gabia was requested after native Chrome control returned a permission denial; any browser can save those records.
- Read official framework/upload documentation and registry peer metadata; prepared DEPENDENCY_UPGRADE_PLAN.md with concrete versions/removals and validation/rollback scope. Automatic approval review rejected the first proposed frontend upgrade/removal action before execution because broad major-version changes and source deletion required explicit approval. Verified frontend package/lock/source checkout is unchanged. No workaround was attempted; isolated-copy execution of the same upgrades was not used to bypass the rejection. Asked for approval; user asked for a recommendation, which was answered in favor of staged upgrades, so dependency changes remain unapproved/pending.
- No production-data changes, application dependency/source changes, public app deployment, commit or push. DNS, HTTPS issuance, dedicated production DB credentials, approved dependency remediation and Actions remain outstanding.


## 2026-10-22 — Private preview build and isolated server preparation

- User chose SSH-only preview with unchanged dependencies; the proposed major upgrades remain unapproved. GitHub CLI authentication confirmed for the repository owner. Created separate preview-deployment branches in both repositories; master/develop were not changed.
- First GitHub build runs passed: backend 39658177071 and frontend 39658190141. Frontend typecheck, regression tests, lint and standalone build ran in CI; backend typechecks, tests and API build ran in CI. Added opt-in standalone output and HOST_API binding without changing local defaults or package/lock files.
- Prepared dedicated preview Unix/DB users, a loopback MongoDB 8.0.34 verified against the official archive SHA-256, root-owned environment files and isolated systemd/Nginx configuration. Seeded a new local OlmosPreview database with sanitized demo members, not original passwords/phones/profile photos. Prepared exactly 20 catalog/post-referenced images and verified their hashes. Production data was read only during seed preparation.
- Automatic approval review rejected a proposed whole-folder media copy because it could include personal images. Replaced it with an explicit referenced-product/post-only archive; no member images copied.
- Deployment helper validates release identity, artifact checksum and archive containment; restores the previous release after failed startup. Three focused tests passed on server Python 3.12 (local macOS Python is older and cannot run this helper). GitHub deploy steps and private SSH credentials prepared; first app activation and browser checks still pending at this entry.


### Private preview activation verification

- Both GitHub build+deploy jobs succeeded (API 39659745994, frontend 39659240298). First API deployment exposed a root-owned parent-directory permission issue; corrected installer ownership and redeployed successfully.
- API/web services active+enabled and all app/database sockets loopback-only. Verified public ports closed, production env inaccessible, effective outbound filtering and local DB connectivity.
- Smoke checks passed: demo login/country, four independent price/weight range variants, 20 image URLs, real authenticated multipart upload and WebSocket echo. Test upload cleaned up.
- Desktop homepage content/chat loaded; mobile 390px homepage had no horizontal overflow/content failure. Desktop 1280px overflow remains an observed UI limitation; no UI or dependency changes made in this phase. See DEPLOYMENT.md for scope and remaining public release gates.


## 2026-10-22 — Public DNS and HTTPS preparation completed

- Saved missing @/api A records in Gabia; authoritative/public DNS returned the server IP for apex/www/api.
- Issued and activated the three-host Let's Encrypt certificate, HTTP redirects and HTTPS preparation-only responses. Existing SSH-only preview stays isolated; no public app proxy or database change.
- Added deploy/tls activation/config/renewal-hook sources. Validated shell syntax, live Nginx configuration/reload, certificate SANs/expiry/private-key mode, external trusted HTTPS connections and renewal dry-run including the reload hook. No application source/dependency changes, so application type/build tests were not repeated for this server-configuration phase.
- See DEPLOYMENT.md for actual results and remaining production/security gates.


## 2026-10-22 — Replacement Atlas and internal backend activation

- Saved and visually verified Active Atlas access for Lightsail 54.252.47.39/32 after user confirmation. Preserved existing IP access.
- User updated the server API environment to the new cluster's single Olmos database. User-run read-only driver probe returned 16 products / 8 members.
- Added `deploy/internal-api/install.sh` for separate loopback API activation from the previously checked GitHub CI artifact, preserving preview, shared media and public maintenance routing. Includes configuration/Atlas preflight, first-install guards, health/bind verification, startup enablement, JWT secret replacement, and failed-activation cleanup without database rollback.
- Local validation: `bash -n deploy/internal-api/install.sh` passed. Agent could not SSH due session network policy. User-run installer output reports backend active, Atlas Olmos, HTTP health OK and 127.0.0.1:3007 listener. No independent remote retest or boot test claimed.
- Frontend/public release remains pending. Exposed Atlas credential rotation and existing dependency security release gates remain unresolved.


## 2026-10-22 — Internal frontend deployment preparation

- Prepared a separate GitHub internal frontend build/stage workflow, same-origin WebSocket resolution for production/tunnel hosts, and a checked first-install script with internal-only gateway and rollback. No desktop/mobile design or dependency changes.
- Local checks: frontend typecheck passed; all 66 tests passed after adapting the chat test harness to load the actual new helper; lint passed with existing warnings; installer Bash/embedded Python syntax and workflow YAML parsed; git diff whitespace check passed. Linux build, GitHub staging, remote installation and browser verification are pending user-terminal push/activation because agent network/CLI authentication is unavailable.


## 2026-10-22 — Internal frontend runtime activation

- GitHub run 39750142212 for frontend dd59355 succeeded (build and stage). User then installed the checked artifact through the supplied first-install script.
- User-run output verifies checksum/configuration, nginx syntax, catalog and first-product image reads, frontend HTTP health, active service and 127.0.0.1:14400 internal gateway. Service enablement succeeded.
- Public maintenance and original preview preserved. Browser/auth/chat/mobile checks, exposed database credential rotation and dependency security release gates remain pending; internal activation is not a public release.


## 2026-10-22 — User-requested dependency rollback

- User chose to continue with old versions. Restored only the seven uncommitted frontend upgrade files to dd59355; frontend git status is clean and committed internal-deployment work is retained.
- Restored installed dependencies from the original lockfile using offline Yarn with cached packages. Read-back versions: Next 14.2.0, TypeScript 4.9.5, Axios 0.27.2. Typecheck passed; all 66 tests passed.
- No server restart/release change or database write. Existing dependency security findings remain unresolved; no clean audit claimed. Exposed Atlas credential rotation remains a separate pending deployment task.


## 2026-10-22 — Server Atlas credential update

- User executed the prepared hidden-input helper. Reported result: new Atlas credential OK, 16 products / 8 members, server API env updated and backend restart/HTTP health OK. No data/upload/JWT/frontend changes.
- Local connection/Compass updates and a post-rotation browser check remain pending. Old dependency versions retained by explicit user request; no clean dependency audit claimed.


## 2026-10-22 — Olmos public-domain cutover

- Revised readiness polling after an initial successful syntax check/rollback. Operator rerun passed HTTPS/redirect/API/media/WSS checks and activated public routing. Backup /var/backups/olmos-public-o8IvhN2X/olmos-acme retained.
- Agent independently verified public https://olmos.kr homepage and 16-product catalog, loaded data/media, guest chat connection, no captured console warnings/errors, and 390px homepage without horizontal overflow. Screenshot /private/tmp/olmos-public-live.jpg. No app source/dependency/data changes in cutover.
- Known remaining items: retained old dependency security findings, existing desktop overflow, comprehensive production-domain authenticated/device testing, routine backups/monitoring, and future production promotion automation. Public online status does not mean all security findings are resolved.

## 2026-10-23 — Shopping bag and explicitly demo-only Visa checkout

- User selected no real payment and $15 shipping. Added persistent bag/quantity controls and header/product-detail entry points, `/cart`, authenticated `/checkout`, and owner-only `/orders` list/detail in the existing frontend architecture. Added four-locale copy, scoped responsive styles and a narrow-phone header adjustment. Demo Visa has no card inputs; all checkout/order screens disclose no real payment/delivery.
- Added API OrderModule, bounded cart catalog read, order DTOs/schema/service/resolver, authoritative USD minor-unit totals and fixed 1500-cent shipping. Orders snapshot products, persist only DEMO_CONFIRMED / DEMO_VISA / isDemo=true, check an active member and enforce owner reads. Unique member/request IDs prevent duplicate orders; stale totals, forged payment fields, invalid addresses/phones/quantities, duplicate items and unavailable products are rejected. No payment gateway, stock/status changes, batch jobs or existing-data migration.
- Validation: frontend 72 tests, backend 122 tests / 13 suites, frontend and API/batch typechecks, lint (native-image warnings), standalone Next build and API/batch builds passed. Builds used disposable source copies without .env. Contract test generated the actual GraphQL schema and checked frontend operations without a database. UI tests exercise actual React checkout, success/failure/retry, duplicate-submit prevention, login, persistence and mobile navigation.
- Browser visual/device verification remains unperformed: policy denied both local fixture/server listeners with EPERM. No real MongoDB reads/writes, real payment, production service/config changes, commit/push or deploy. See COMMERCE.md for the contract, tests, limitations and promotion order. Deployed site remains unchanged.

## 2026-10-23 — Realistic demo checkout presentation requested by user

- Updated the existing local prototype to use “Pay now”, then “Payment confirmed” / “Your order will be sent today.” only after a successful order response. Removed visible demo labels on bag/checkout/history, retaining demo-only backend records and no real payment or dispatch behavior. Added four-locale copy and updated the existing checkout success assertions. No CSS, API, dependencies, deployment or data changes.
- Validation: frontend typecheck and all six focused commerce tests passed. Interactive browser/device review remains unavailable under the previously recorded local-listener restriction.

## 2026-10-23 — Checked production update and rollback preparation

- Verified current application commits are on GitHub. Backend Actions run 39826509242 succeeded. Public-compatible frontend workflow did not include storefront changes in its trigger paths; added the missing source/build paths and manual dispatch.
- Added production artifact promotion with immutable releases, exact artifact/hash/build checks, API-first activation, authenticated-order guard smoke check, public route/catalog/image reads and two-service rollback. Keeps env, credentials, uploads, Nginx and batch unchanged. Added laptop one-command orchestration with safe English commits/all-branch sync and exact-SHA GitHub build waiting/download checks.
- Local read-only orchestration preflight passed; production promotion tests cover artifact hashes/identity, archive traversal/links/env rejection, atomic links, exact route build IDs, full rollback after frontend failure and rejecting a missing order schema as an auth check. No live deployment, SSH execution, production order or payment performed by the agent; operator execution remains required by the session restrictions. Details in DEPLOYMENT.md.

## 2026-11-12 — Isolate shopping bags by account

- Confirmed the reported bug in an isolated simulation: the ownerless `olmos.cart.v1` browser entry survived logout and appeared for the next signed-in account.
- Replaced the shared bag with `olmos.cart.v2:member:<memberId>` and a separate guest key. The shared cart store follows Apollo identity changes, switches all subscribed consumers immediately, restores each account's bag on return/reload and hides guest items while session identity is loading. Mutations also resolve the current owner before writing.
- Old v1 data has no reliable owner and is intentionally not imported into any new bag. Guest bags are separate and are not automatically merged on login. Persistence remains local to this browser; no server-side cart or cross-device synchronization was added.
- Preserved cross-tab updates for the active owner's key and isolated memory fallbacks when browser storage is denied or full. No GraphQL/API, database, payment, CSS, desktop/mobile markup or dependency changes.
- Validation: frontend typecheck passed; all 78 frontend tests passed; lint passed with existing native-image warnings; whitespace check passed. New regressions cover A/logout/B/A, guest separation, reload, legacy storage, cross-tab isolation, session hydration, denied/full storage and shared desktop/mobile bag-link counts. Updated the mobile navigation harness to use actual Apollo reactive variables. These are automated DOM/logic checks, not a new visual browser/device review.
- Changes are local only. No commit, push, production deployment or production account/order mutation was performed.

## 2026-11-12 — Cross-tab authentication and checkout session binding

- Confirmed a separate stale-tab issue: another tab could replace the shared access token while the old tab retained its previous Apollo member identity and bag.
- Added an app-level authentication listener for storage changes and resumed/focused/visible tabs. A different account or logout clears the old member immediately and reloads the tab, resetting forms, private caches and live connections. Same-account token renewal does not force a reload; listeners are removed on cleanup.
- Checkout now captures the current member's unexpired session, rechecks identity/token after asynchronous retry-ID preparation, and passes expected member/token context to the Apollo auth link. The link rejects a mismatched session before forwarding to the transport. This covers requests initiated before the storage event is delivered. JWT decoding here is only a client identity check; server signature verification remains authoritative.
- A disposed checkout cannot submit after asynchronous preparation or apply a late success. A response received after a token/account switch cannot show confirmation or subtract quantities from either bag. Session-change feedback is translated in all four locales.
- Validation: frontend typecheck and all 90 frontend tests passed; lint passed with existing native-image warnings; whitespace checks passed. Tests exercise actual auth listeners, Apollo link forwarding, checkout components and earlier desktop/mobile navigation/bag behavior with mocked storage/network. No new visual browser/device check or real account/order submission is claimed.
- Existing account-scoped cart edits are retained. No backend runtime/API contract, database, CSS/layout, dependency, commit, push or production deployment change.
