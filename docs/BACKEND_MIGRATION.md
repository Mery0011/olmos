# Nestar → Olmos: backend migration

> Snapshot: 2026-10-03 (Asia/Seoul), repository HEAD `3e8d2df`. Olmos is the active jewelry-store project. Evidence comes from the visible conversation, repository files, and Git history; earlier session discussions unavailable here are not reconstructed as facts. **Verified** means inspected in source/history, not runtime-tested. **Proposed** means pending implementation or confirmation.

## Original and new projects

| Aspect | Nestar (original) | Olmos (current / intended) |
| --- | --- | --- |
| Domain | Real-estate platform, inferred from property listings, agents, locations, beds and rooms | Jewelry store, explicitly established by the user and `AGENTS.md` |
| Backend | NestJS TypeScript monorepo with API and batch apps | Same architecture retained; application names migrated |
| API | Code-first GraphQL through NestJS Apollo; REST welcome endpoint; WebSocket chat | Existing API mechanisms retained; jewelry contract pending |
| Persistence | MongoDB through Mongoose | Existing models/collections retained; jewelry data migration pending |
| Frontend | Next.js, as specified by the user; source not present here | Next.js migration planned in [FRONTEND_MIGRATION.md](FRONTEND_MIGRATION.md) |

**Goal:** convert the inherited real-estate backend into an Olmos jewelry catalog and store backend while making API, persistence, permissions, and batch jobs consistent. Branding is complete in the inspected migration commit; domain conversion is not complete. Cart, checkout, payments, orders, and inventory behavior have not been established or implemented in the inspected modules.

## Naming changes — verified

| Old | Current | Evidence |
| --- | --- | --- |
| Package `nestar` | `olmos` | `package.json`, `package-lock.json` |
| `apps/nestar-api` | `apps/olmos-api` | Git commit `3e8d2df`, `nest-cli.json` |
| `apps/nestar-batch` | `apps/olmos-batch` | Same commit and Nest project registration |
| `dist/apps/nestar-*` | `dist/apps/olmos-*` | App TypeScript output paths and production scripts |
| Nestar welcome messages | Olmos welcome messages | API/batch services and e2e expectations |
| Batch imports from Nestar API | Imports from `../../olmos-api/src/...` | Batch module and service |

`start:dev:batch` and `test:e2e` use the new app paths. Default Nest startup/build resolves to the Olmos API.

## Module changes

The folder rename preserved business modules: `MemberModule`, `AuthModule`, `PropertyModule`, `BoardArticleModule`, `LikeModule`, `ViewModule`, `CommentModule`, and `FollowModule`. `DatabaseModule` and `SocketModule` remain. Notice and notification schemas exist, but corresponding feature modules are not imported by `ComponentsModule`.

Proposed: replace `PropertyModule` with `ProductModule`, including resolver, service, DTOs, enums, schema, model injection tokens, aggregation helpers, and batch consumers. Retain authentication/member infrastructure subject to a role audit. Determine whether community articles, follows, and chat belong in the jewelry-store scope before removing them. Do not claim these replacements have occurred.

## GraphQL changes

No GraphQL domain rename is present in `3e8d2df`; `autoSchemaFile: true` generates the schema from decorators. Current operations include `createProperty`, `getProperty`, `updateProperty`, `getProperties`, `getAgentProperties`, `likeTargetProperty`, and the property admin operations. Types still include `Property`, `Properties`, `PropertyInput`, `PropertyUpdate`, and inquiry types.

`createProperty`, `updateProperty`, and `getAgentProperties` require `AGENT`; admin operations require `ADMIN`. Product equivalents require a deliberate authorization decision. Keep signup/login/member and shared community operations unless their behavior changes. See the proposed operation mapping in [FRONTEND_MIGRATION.md](FRONTEND_MIGRATION.md).

## MongoDB collections and schemas

| Model | Explicit collection | Current state / proposed action |
| --- | --- | --- |
| `Property` | `properties` | Real-estate schema; propose `Product` / `products` with a separate data conversion plan |
| `Member` | `members` | Retained; review `AGENT`, `memberProperties`, and ranking semantics |
| `Like`, `View`, `Comment` | `likes`, `views`, `comments` | Retained; migrate `PROPERTY` group values and references if product conversion proceeds |
| `Follow`, `BoardArticle` | `follows`, `boardArticles` | Retained; decide store relevance |
| `Notice`, `Notification` | `notices`, `notifications` | Schema files exist; notification groups still include `PROPERTY` |

The current property schema requires type, location, address, title, price, square area, beds, rooms, images, and owner `memberId`; it also includes counters, rank, barter/rent flags and lifecycle timestamps. Its unique index is `{ propertyType, propertyLocation, propertyTitle, propertyPrice }`. Property types are `APARTMENT`, `VILLA`, `HOUSE`; statuses are `ACTIVE`, `SOLD`, `DELETE`.

Proposed product fields: title, description, images, category, price and currency, material, SKU, stock and variant attributes. Exact field names, requiredness, jewelry categories, price representation and variant model remain undecided. Beds/rooms/area/address must not be mechanically relabeled as jewelry attributes. Replace the uniqueness rule only after defining SKU/variant identity.

No collection rename, data backfill, enum conversion, index replacement, or database verification was performed. Both database modules choose `MONGO_PROD` only when `NODE_ENV === 'production'`, otherwise `MONGO_DEV`. Environment values were not inspected; actual database names and contents are unknown.

## Compatibility notes

- Branding/path changes preserve the inspected GraphQL and MongoDB domain contract; deployment commands and artifact paths must use Olmos names.
- Renaming TypeScript models does not itself rename MongoDB collections. Plan copy/backfill, reference preservation, index validation, and rollback separately.
- Future operation, argument (`propertyId` → `productId`), type, field, and enum changes break existing frontend documents unless coordinated or adapted.
- A GraphQL alias changes a response key only; it cannot make an unavailable product operation or argument work.
- Audit `$lookup` collection strings, likes/views/comments/notifications, member counters, and batch ranking together. Preserve ObjectId relationships where data is retained.
- Production batch startup does not set `NODE_ENV` in its script; verify the deployment environment before assuming it selects production MongoDB.
- No build, application tests, schema introspection, database migration, or deployment was run during this documentation task.
