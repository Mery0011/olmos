# Session prompts and reusable handoff prompts

> Snapshot: 2026-10-03 (Asia/Seoul), repository HEAD `3e8d2df`. Olmos is the active jewelry-store project. Evidence comes from the visible conversation, repository files, and Git history; earlier session discussions unavailable here are not reconstructed as facts. **Verified** means inspected in source/history, not runtime-tested. **Proposed** means pending implementation or confirmation.

## Useful instructions preserved from the visible session

These are excerpts from the available user messages. Earlier prompts are unavailable and are not invented.

> “we are working on Olmos.”

> “Each file must summarize the current Nestar → Olmos migration state.”

> “Do not change application source code. Only create documentation files. Be precise and technical. Use markdown tables where useful.”

The full documentation request requires backend state, decisions with risks/alternatives, a Next.js migration plan, completed tasks with validation, tomorrow's prioritized work, and reusable prompts. These requirements are captured across the six files.

## Next-session context prompt

```text
We are working on Olmos, a jewelry-store platform migrated from Nestar.
Read AGENTS.md and all six files under docs/, then inspect Git status and the current implementation.
The documented baseline is HEAD 3e8d2df: application branding/path renames are complete,
but Property, AGENT, real-estate DTOs/enums and MongoDB collections remain.
Revalidate this baseline; do not assume proposals in the docs are implemented.
Report verified state, unresolved decisions and the next concrete task.
Do not expose .env values. Do not make source changes in this initial audit.
```

## Backend contract design prompt

```text
Design the Nestar Property → Olmos Product migration using the current repository and docs.
Produce a concrete contract proposal covering jewelry attributes, variants, SKU identity,
price/currency representation, stock, statuses, catalog-management roles and pagination.
Map resolvers, arguments, DTOs, fields, enums, model tokens, member counters, related references
and batch jobs. Compare coordinated cutover with a temporary legacy GraphQL facade.
Explain compatibility, risks and alternatives; mark decisions that need product input.
Document the proposal without changing application source or live database data.
```

## Backend implementation prompt — use after contract agreement

```text
Implement the agreed Olmos product contract documented in docs/DECISIONS.md.
First confirm the document contains an explicit final contract, then inspect the affected source.
Replace legacy property concepts across modules, GraphQL, DTOs, schema, enums, guards,
aggregation helpers and batch consumers. Preserve unrelated member/auth/community behavior
according to the agreed scope. Follow the selected compatibility strategy.
Run meaningful build and contract/authorization tests. Report changed files and actual results.
Do not run a migration against a live database or deploy. Update docs to reflect verified work.
```

## Database migration design prompt

```text
Inspect the current MongoDB schemas and prepare an Olmos data migration plan.
Resolve fresh jewelry catalog versus valid legacy-record conversion before mapping fields.
Cover collection names, ObjectIds, member counters, likes/views/comments/notification groups,
aggregation lookups, indexes, duplicate handling, dry-run counts and rollback.
Develop and test against disposable fixtures only. Do not use or print live credentials,
connect to production, or claim schema renaming automatically migrates stored data.
```

## Frontend inventory and migration prompt

```text
In the actual Next.js frontend repository, read its local instructions and the Olmos migration docs.
Inventory real routes, components, GraphQL documents, cache/type generation and authentication.
Replace the proposed frontend mappings with verified file paths before implementation.
Migrate branding, catalog/details, filters/forms, wishlist/history and authorized product management
against the implemented Olmos schema. Resolve agent/community scope using recorded decisions.
Update operations, arguments, fragments, enum values and cache policies together.
Validate type checking, build and browser flows. Report remaining backend dependencies explicitly.
```

## Validation prompt

```text
Validate the current Nestar → Olmos migration without changing application source.
Check both Nest applications, configuration paths, generated GraphQL contract and available tests.
Use an isolated database for integration tests and account for scheduled batch jobs.
Avoid auto-fixing lint commands. Record exact commands, exit codes, prerequisites,
failures and untested behavior. Distinguish branding success from jewelry-domain correctness.
Update COMPLETED_TASKS.md and NEXT_STEPS.md using evidence only.
```

## Documentation refresh prompt

```text
Update only the six migration Markdown files in docs/ using visible session evidence,
current source and Git history. Separate verified changes, proposals and unknowns.
Keep Olmos as the active project, preserve useful decisions/risks/alternatives,
and record actual validation results. Use Asia/Seoul dates for tomorrow's tasks.
Do not invent frontend filenames or unavailable prompts; do not change source or .env.
Verify links and confirm Git changes are confined to the requested documentation.
```
