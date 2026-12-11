# Bizlyft — Project Memory

## Key Decisions
- **Domain**: SMB Business Management Equipment ERP.
- **Tax**: Indian GST (HSN codes, CGST/SGST/IGST slabs, GSTIN, place of supply).
- **Sales Channels**: Unified B2B & B2C billing (no Counter POS, no Tool Rental/Repair).
- **Database**:
  - Production target: **Supabase** (PostgreSQL).
  - Current local dev: **SQLite** (`prisma/dev.db` as Control Plane + `prisma/tenants/tenant_<CODE>.db` per tenant).
- **Multi-Tenancy**:
  - Super-Admin (`/super-admin`) creates isolated customer databases and toggles `ACTIVE` / `SUSPENDED` subscription status.
  - Customers log in via `/login` using `username@COMPANYCODE` (or separate Company Code suffix).
- **UI**: Apple Human Interface Guidelines (translucent `#F5F5F7` sidebar, `#FBFBFD` canvas, `#007AFF` accents, segmented controls, tabular numbers).

## Completed
- Next.js (App Router) + TypeScript + Tailwind CSS + Prisma v6 scaffolded.
- **Masters**: Company Master, Item Master & GST Slabs, Ledger Master (Customers, Suppliers, General Ledger).
- **Multi-Tenant Auth**: Super-Admin login (`/super-admin/login`), Super-Admin portal (`/super-admin`), Customer login (`/login`), and `getActiveDb()` tenant isolation.
- **Sales Flow**: 6 dedicated voucher pages (`/sales/enquiry`, `/sales/quotation`, `/sales/proforma`, `/sales/challan`, `/sales/invoice`, `/sales/return`) with B2B/B2C GST calculation, partial/selective voucher conversion, Pending Report, Edit/Delete, and collapsible sidebar navigation.
- **Docs**: `docs/ARCHITECTURE.md`, `docs/MASTERS.md`, `docs/SALES.md`, `AGENTS.md`, `memory.md`, `changelog.md`.

## Next Up
- Inventory & Warehouse Management (stock balances, stock movements, reorder alerts).
- Purchasing (PO → GRN → Stock-in).
- Unified B2B & B2C GST Billing & Invoicing.
