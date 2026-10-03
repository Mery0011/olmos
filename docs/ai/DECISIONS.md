# Migration decisions and open architecture questions

> Snapshot: 2026-10-03 (Asia/Seoul), repository HEAD `3e8d2df`. Olmos is the active jewelry-store project. Evidence comes from the visible conversation, repository files, and Git history; earlier session discussions unavailable here are not reconstructed as facts. **Verified** means inspected in source/history, not runtime-tested. **Proposed** means pending implementation or confirmation.

Only explicit instructions and choices evidenced in the repository are recorded as established. Source-observed architecture does not establish the historical reason it was chosen; rationale below is the practical migration implication.

## Established decisions and retained architecture

| Decision | Status / evidence | Rationale or implication | Risks | Alternatives |
| --- | --- | --- | --- | --- |
| Olmos is the active jewelry-store project | Explicit user instruction; `AGENTS.md` | Gives this migration one project identity and domain | Branding can obscure remaining real-estate behavior | None within the requested scope |
| Rename API and batch applications to Olmos | Implemented in `3e8d2df` | Aligns package, Nest projects, scripts, imports and build outputs | External CI/process managers may still use old paths | Keep old names temporarily with aliases |
| Retain separate API and batch apps in a Nest monorepo | Observed, preserved by rename | Avoids changing service boundaries during branding | Batch imports API internals directly | Extract shared models/types into a library; separate repositories |
| Preserve domain behavior during branding | Observed: most renamed files have no content changes | Limits the branding change to identity and paths | Real-estate terms remain visible and functional | Combine branding and domain rewrite, with a larger regression surface |
| Retain code-first GraphQL with Apollo | Observed in `app.module.ts` | Current decorated DTOs/resolvers remain the contract source | Renaming classes/fields can break consumers | Schema-first GraphQL or a versioned API |
| Retain MongoDB/Mongoose and explicit collection names | Observed in schemas/database modules | Avoids an implicit storage migration during folder renaming | Old collections and group values persist | Explicit collection/data migration or compatibility models |
| Retain `USER` / `AGENT` / `ADMIN` roles for now | Observed enums and guards | Keeps existing authorization behavior during rebrand | `AGENT` does not define a jewelry-store permission model | Admin-only catalog management or a deliberate seller/staff role |
| Produce documentation only in this task | Explicit user requirement | Creates a reviewable handoff without changing runtime behavior | Planned changes remain unfinished | Implement later under a separate source-change request |
| Record verified work separately from proposals | Documentation method | Prevents unavailable session history or absent frontend source becoming invented completion claims | Earlier unprovided decisions may be missing | Incorporate additional session evidence when supplied |

## Proposed decisions — not implemented or approved architecture

| Proposal / question | Why consider it | Risks | Alternatives / prerequisite |
| --- | --- | --- | --- |
| Adopt `Product` terminology across backend and frontend | Matches the jewelry domain | API, persistence and cache breakage | Temporary legacy facade; coordinated cutover |
| Define the product contract before replacing property fields | Jewelry attributes have different semantics | Premature SKU/variant choices can constrain catalog growth | Simple products first or product-plus-variant model; confirm requirements |
| Choose one contract transition strategy | Frontend and backend must agree on operation/type/enum names | Dual APIs can drift; abrupt cutover breaks old clients | Deprecation facade or coordinated backend/frontend release |
| Preserve IDs for records legitimately converted | Keeps related likes/comments/views resolvable | Real-estate records may not be valid jewelry products | Seed a fresh jewelry catalog; archive original data |
| Review community features and agent rankings | Their store relevance is unknown | Removing them may lose desired behavior; retaining them adds scope | Retain with revised meaning or remove after a usage audit |
| Define currency, price precision, SKU uniqueness and stock semantics | Required for a usable catalog | Incorrect money/stock modeling leads to inconsistent transactions | Minor-unit integer or decimal representation; define currency rules first |
| Decide whether store transactions belong in this phase | Existing modules do not establish checkout/order behavior | Unplanned payment/order work substantially expands scope | Catalog-only phase followed by commerce implementation |

See [NEXT_STEPS.md](NEXT_STEPS.md) for decision order. No ADR claiming a completed product schema, seller role, checkout design, or compatibility layer is justified by current evidence.
