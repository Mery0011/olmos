# Olmos Backend Agent Instruction

Olmos is a NestJS GraphQL monorepo built for a jewelry store platform.

## Read First

Before changing code, read the current AI handoff docs:

- `docs/ai/BACKEND_MIGRATION.md`
- `docs/ai/DECISIONS.md`
- `docs/ai/COMPLETED_TASKS.md`
- `docs/ai/NEXT_STEPS.md`

Use those files as the source of truth for AI agent related migration history, accepted decisions, remaining work and validation status.

## Project Shape

- Backend apps are `olmos-api` and `olmos-batch`.
- Keep the existing NestJS resolver/service/module pattern based on MVC and DI.
- Keep DTOs, enums, schemas under `apps/olmos-api/src/libs`.
- Keep shared modules reusable: auth, member, like, view, comment, follow, board article, socket.

## Domain Rules

- Use Olmos/product terminology for the main catalog entity.
- Do not reintroduce property (Nestar real estate) fields.
- Keep `MemberType.USER`, `MemberType.EXPERT` and `MemberType.ADMIN` unchanged.
- Experts are staff who add products and advise customers, not product owners. Preserve existing product/member associations and authorization behavior during pure naming refactors.
- Product enum values are:
  - `productType`: `RING`, `EARRINGS`, `NECKLACE`, `BRACELET`
  - `productMaterial`: `YELLOW_GOLD`, `WHITE_GOLD`, `ROSE_GOLD`
  - `productKarat`: `14K`, `18K`, `22K`, `24K`
  - `productGender`: `MALE`, `FEMALE`

## Workflow

1. Analyze before editing.
2. Keep changes small and consistent with existing project patterns.
3. Do not remove working logic unless it is replaced safely.
4. Update `docs/ai/COMPLETED_TASKS.md` after major completed work.
5. Add or update focused tests when behavior changes.

## Validation

Use these checks for backend work:

```bash
npx tsc -p apps/olmos-api/tsconfig.app.json --noEmit
npx tsc -p apps/olmos-batch/tsconfig.app.json --noEmit
npx nest build olmos-api
npx nest build olmos-batch
```