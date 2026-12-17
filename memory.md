# Bizlyft — Project Memory

## Key Decisions
- **Brand**: Bizlyft — Lifting Your Business
- **Domain**: Multi-tenant, GST-ready ERP for SMBs (B2B & B2C billing; no POS; no tool rental/repair).
- **Tax**: Indian GST (HSN codes, CGST/SGST/IGST slabs, GSTIN, place of supply).
- **Sales Channels**: Unified B2B & B2C billing.
- **Database**:
  - Production target: **Vercel + Turso** (cloud) or **SQL Server Express** (self-hosted).
  - Current local dev: **SQLite** (`prisma/dev.db` as Control Plane + `prisma/tenants/tenant_<CODE>.db` per tenant).
- **GitHub**: `Bizlyft-ERP/Bizlyft-ERP` (private repo).
- **Multi-Tenancy**:
  - Super-Admin (`/super-admin`) creates isolated customer databases and toggles `ACTIVE` / `SUSPENDED` subscription status.
  - Customers log in via `/login` using `username@COMPANYCODE` (or separate Company Code suffix).
- **UI**: Apple Human Interface Guidelines (translucent `#F5F5F7` sidebar, `#FBFBFD` canvas, `#007AFF` accents, segmented controls, tabular numbers).

## Completed
- Next.js (App Router) + TypeScript + Tailwind CSS + Prisma v6 scaffolded.
- **Masters**: Company Master, Item Master & GST Slabs (with min/max stock levels), Ledger Master.
- **Multi-Tenant Auth**: Super-Admin login, portal, customer login, `getActiveDb()` tenant isolation, Edge Runtime middleware guards.
- **Sales Flow**: 6 voucher pages with B2B/B2C GST, voucher conversion, Pending Report, Edit/Delete, F3 rate history.
- **Purchase Flow**: PO → GRN → Invoice → Return with supplier selection, conversion flow, input GST.
- **Inventory**: Stock overview, movements, manual adjustments, auto stock movements, min/max stock alerts (`/inventory/alerts`).
- **GST Reports**: GSTR-1, GSTR-3B, Credit Aging.
- **Super-Admin**: Tenant dashboard, activity log, announcements, dedicated sidebar, auth guards.
- **Docs**: Full documentation suite in `docs/`, plus `deployment_plan.md`, `plan.md` (report engine).

## Next Up
- Payment Receipts & Vouchers (receipt against invoice, payment against purchase).
- Report Engine Phase 1 (`@react-pdf/renderer` templates).
- Deployment (Vercel + Turso or self-hosted with Coolify).
