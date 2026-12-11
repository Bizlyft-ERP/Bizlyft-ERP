<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->

<!-- BEGIN:53-erp-agent-rules -->

## 53 ERP — Project & Agent Guidelines

- **Domain**: Multi-tenant, GST-ready ERP for Hardware & Tools Equipment SMBs (B2B & B2C billing; no POS; no tool rental/repair).
- **Multi-Tenancy**:
  - Control Plane (`Tenant` model in `prisma/schema.prisma`) manages `companyCode`, `databaseUrl`, `plan`, and `status` (`ACTIVE` | `SUSPENDED`).
  - All tenant API routes MUST use `getActiveDb()` from `src/lib/tenant-prisma.ts` to enforce subscription status and route queries to the active tenant's database.
- **UI Design**: Follow Apple Human Interface Guidelines (clean `#FBFBFD` canvas, translucent `#F5F5F7` sidebar, `#007AFF` accents, segmented controls, tabular numbers for currency/GST).
- **Documentation**: Update `docs/` (`docs/ARCHITECTURE.md`, `docs/MASTERS.md`, `docs/SALES.md`, etc.), `memory.md`, `changelog.md`, and `handoff.md` on every code change or feature addition.

<!-- END:53-erp-agent-rules -->
