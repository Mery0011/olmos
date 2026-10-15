Continue the Olmos backend migration from Nestar property concepts to Olmos gold jewelry product concepts while preserving the existing NestJS architecture.

Olmos Backend Migration

Use this skill when changing backend code for the Olmos product migration.

Workflow
Search for affected property/product references before editing.
Preserve the resolver/service/module structure already used by olmos-api.
Keep DTOs, enums, and schemas in their existing folders.
Keep MemberType.USER | EXPERT | ADMIN unchanged.
Use product terminology for catalog behavior and database lookups.
Update social modules consistently when product counters, likes, views, comments, or notifications are involved.
Update batch logic when product ranking or memberProductsaffects rank calculations.
Update docs/ai/COMPLETED_TASKS.mdafter major completed work.