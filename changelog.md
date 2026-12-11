# Changelog

## [0.3.0] - 2026-12-11
### Added
- **shadcn/ui Migration**: Migrated all pages and sidebar to shadcn/ui components with Apple HIG theme (oklch color system, Geist font).
- **Ledger-wise Rate Pickup** (`LedgerItemRate` model):
  - Auto-upserts last rate & discount per ledger+item on every voucher save (POST & PATCH).
  - Auto-fills rate & discount when selecting items for a known customer, with History icon indicator.
  - **F3 Rate History Popup**: Press F3 on the Rate field to view up to 20 historical rates from past vouchers for that customer+item. Click a row to apply.
  - APIs: `GET /api/sales/last-rate`, `GET /api/sales/rate-history`.

## [0.2.0] - 2026-12-11
### Added
- **Sales & GST Billing** (`/sales/*`, `/api/sales/*`):
  - Dedicated pages for all 6 sales vouchers: `/sales/enquiry`, `/sales/quotation`, `/sales/proforma`, `/sales/challan`, `/sales/invoice`, and `/sales/return`.
  - **Voucher Conversion & Pending Report** (`/api/sales/pending`): Partial and selective line-item conversion tracking (`convertedQty`) with remaining quantity reporting.
  - **Edit & Delete** (`/api/sales/[id]`): Update existing vouchers or delete them while automatically restoring `convertedQty` on source items.
  - Automatic **CGST + SGST** (intra-state) vs. **IGST** (inter-state) calculation per line item.
  - Added **Sales Flow** links and a **collapsible sidebar** toggle (`w-64` / `w-16`) in `src/components/Sidebar.tsx`.
  - Added `docs/SALES.md` and updated `memory.md` and `changelog.md`.

## [0.1.0] - 2026-12-11
### Added
- **Project Scaffold**: Initialized Next.js (App Router), TypeScript, Tailwind CSS, and Prisma ORM (v6) with SQLite for local development.
- **Masters Module**:
  - **Company Master** (`/masters/company`, `/api/companies`): Legal/trade name, GSTIN, PAN, state code/name, bank details, and invoice prefix.
  - **Item Master & GST Slabs** (`/masters/items`, `/api/items`, `/api/items/[id]`, `/api/gst-slabs`): Hardware/tool SKUs, HSN codes, GST slabs (CGST/SGST/IGST), unit conversions, pricing, and Edit/Delete actions.
  - **Ledger Master** (`/masters/ledgers`, `/api/ledgers`, `/api/ledgers/[id]`): Unified directory for `CUSTOMER`, `SUPPLIER`, and `GENERAL_LEDGER` accounts with credit limits, opening balances, and Edit/Delete actions.
- **Multi-Tenant SaaS & Subscription Control**:
  - **Super-Admin Portal** (`/super-admin`, `/super-admin/login`, `/api/super-admin/tenants`): Provision isolated customer databases (`prisma/tenants/tenant_<CODE>.db`) and toggle `ACTIVE` / `SUSPENDED` subscription status.
  - **Customer Login** (`/login`, `/api/auth/login`): Common login link supporting `username@COMPANYCODE` suffix.
  - **Tenant Isolation**: `getActiveDb()` in `src/lib/tenant-prisma.ts` enforces subscription status and routes queries to the active tenant's database.
- **Documentation**: Added `docs/ARCHITECTURE.md`, `docs/MASTERS.md`, `AGENTS.md`, `memory.md`, and `changelog.md`.
