# Next.js frontend migration plan

> Snapshot: 2026-10-03 (Asia/Seoul), repository HEAD `3e8d2df`. Olmos is the active jewelry-store project. Evidence comes from the visible conversation, repository files, and Git history; earlier session discussions unavailable here are not reconstructed as facts. **Verified** means inspected in source/history, not runtime-tested. **Proposed** means pending implementation or confirmation.

No Next.js source is present in this workspace. The user identifies the frontend as Next.js; router version, actual route paths, component filenames, GraphQL client and generated-type tooling are unknown. The mappings below describe old responsibilities and proposed targets, not verified frontend files.

## Step-by-step plan

1. Locate the Nestar frontend repository. Inventory routes, property/agent components, GraphQL documents, enum references, generated types, cache policies, authentication, upload and WebSocket consumers.
2. Capture the existing backend schema and confirm jewelry product fields, catalog roles, retained community scope and cutover strategy. Do not point rewritten product queries at the current property-only backend.
3. Update package/display branding, page metadata, navigation, assets and environment configuration to Olmos. Record actual files once inspected.
4. Add product types, form validation and query documents against the implemented backend contract. Regenerate client types if tooling exists. Preserve pagination wrappers intentionally.
5. Replace property listings/details with product catalog/details; replace property filters and forms with jewelry attributes. Build loading, empty, error and invalid-input states.
6. Migrate account favorites/history and administration. Resolve the agent-versus-staff/seller decision before changing route permissions.
7. Update cache entity type names, IDs, fragments, variables, refetch operations and persisted queries if used. Test authentication, images, likes and comment references.
8. Add redirects from verified legacy routes; migrate bookmarks and internal links. Choose redirect permanence based on release strategy.
9. Run frontend type checking/build and integration/browser tests against a staging Olmos backend. Release only when schema and frontend contracts match; retain the chosen rollback path.

## Page/component responsibility mapping — proposed

| Nestar responsibility (paths unverified) | Olmos target | Migration work |
| --- | --- | --- |
| Home with property highlights | Jewelry storefront home | Product collections/highlights, jewelry copy and imagery |
| Property listing page / property card | Product catalog / product card | Title, image, price, category, material; remove room/area/location details |
| Property detail page | Product detail page | Jewelry attributes, available variants and stock if implemented |
| Property search/filter panel | Catalog search/filter panel | Category, material and price filters; remove beds/rooms/area filters |
| Agent directory / agent profile | Staff/seller pages only if needed | Confirm store model; remove or redirect if out of scope |
| Agent property dashboard | Authorized catalog management | New permissions and product CRUD forms |
| Property create/edit form | Product create/edit form | New schema and validation, SKU/variant/image fields |
| Favorites / visited properties | Wishlist / recently viewed products | Product result types and reference migration |
| Member/login/signup/account pages | Customer/account pages | Retain auth flow; adjust role labels and member counters |
| Admin property/member pages | Admin product/customer management | Product operations and role-aware controls |
| Articles/comments/follows/chat | Retained community/support UI if selected | Audit scope and `PROPERTY` references |
| No verified cart/checkout pages | Optional future cart/checkout | New functionality requiring backend support; not a rename |

## GraphQL query/mutation rename plan — proposed

All old operation names below are verified in backend resolvers. New names are candidates and do not currently exist.

| Current operation | Proposed operation | Contract considerations |
| --- | --- | --- |
| `getProperty` | `getProduct` | `propertyId` → `productId`; `Property` → `Product` |
| `getProperties` | `getProducts` | `PropertiesInquiry` → `ProductsInquiry`; jewelry filters and sort keys |
| `createProperty` | `createProduct` | `PropertyInput` → `ProductInput`; remove real-estate required fields |
| `updateProperty` | `updateProduct` | `PropertyUpdate` → `ProductUpdate`; define mutable product fields |
| `getAgentProperties` | `getManagedProducts` | Replace `AgentPropertiesInquiry`; role and ownership semantics unresolved |
| `likeTargetProperty` | `likeTargetProduct` | `propertyId` → `productId`; migrate `PROPERTY` group values |
| `getAllPropertiesByAdmin` | `getAllProductsByAdmin` | `AllPropertiesInquiry` → `AllProductsInquiry` |
| `updatePropertyByAdmin` | `updateProductByAdmin` | Product update input and authorization |
| `removePropertyByAdmin` | `removeProductByAdmin` | `productId`; determine lifecycle/stock implications |
| `getFavorites` | Keep name provisionally | Return `Products`, update selections/cache |
| `getVisited` | Keep name provisionally | Return `Products`, update history references |
| `getAgents` | Replace or remove after role decision | `AgentsInquiry` and directory purpose must be reviewed |
| `signup`, `login`, `getMember`, `updateMember` | Keep names provisionally | Review roles and member field selections |
| `imageUploader`, `imagesUploader` | Keep names provisionally | Verify upload arguments, authorization and image paths |

Update named client documents, fragments and generated types as well as server root field names. Proposed `Properties` → `Products` should preserve `list` / `metaCounter` only if the backend deliberately retains that pagination shape. A client response alias can bridge presentation names while using the legacy API, but cannot replace arguments, input types or field semantics.

## UI terminology

| Current term / field | Proposed UI | Notes |
| --- | --- | --- |
| Nestar | Olmos | Branding, metadata and navigation |
| Property / properties | Product / jewelry | Domain-wide wording |
| Property title/price/images/description | Product name/price/photos/description | Final GraphQL field naming pending |
| Agent | Staff or seller, if required | Do not infer a new permission role from a label |
| Favorites | Wishlist | Underlying current query may remain `getFavorites` |
| Visited properties | Recently viewed products | Update object references |
| Apartment/villa/house | Jewelry categories | Define categories; no one-to-one enum conversion |
| Beds/rooms/square area/address/rent/barter | Remove from catalog UI | Add material, size, weight or variants only after product requirements |
| `memberProperties` | Managed-product count, if retained | Requires backend counter semantics and migration |
