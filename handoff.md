# Bizlyft — Project Handoff

## Current Status
- **App**: Next.js (App Router) + TypeScript + Tailwind CSS + Prisma ORM (v6)
- **Design System**: Navy palette (`#1E3A5F` primary, `#059669` accent, `#F8FAFC` bg), Plus Jakarta Sans, dense layout (8/10)
- **Local Dev DB**: SQLite (`prisma/dev.db` as Control Plane + `prisma/tenants/tenant_<CODE>.db` per customer)
- **Production Target**: Vercel + Turso (cloud) or Self-hosted (SQL Server Express + Crystal Reports)
- **GitHub**: `Bizlyft-ERP/Bizlyft-ERP` (private)
- **Dev Server**: `npm run dev` → `http://localhost:3000`

## Completed Modules
1. **Multi-Tenant SaaS & Subscription Control**:
   - Splash Page: `/welcome` (default landing with Customer Login & Super Admin cards)
   - Super-Admin Login: `/super-admin/login` (default local: `admin@bizlyft.com` / `admin123`)
   - Super-Admin Portal: `/super-admin` (provision customer DBs, toggle `ACTIVE` / `SUSPENDED`)
   - Customer Login: `/login` (`username@COMPANYCODE` suffix)
   - Tenant DB Routing: `getActiveDb()` in `src/lib/tenant-prisma.ts`
2. **Masters** (forms extracted to `src/components/forms/` with help text on every field):
   - Company Master (`/masters/company`) → `CompanyForm.tsx`
   - Item Master & GST Slabs (`/masters/items`) → `ItemForm.tsx` + `GstSlabForm`
   - Ledger Master (`/masters/ledgers`) → `LedgerForm.tsx` — includes **Inter-State (IGST) checkbox** that auto-passes to Sales/Purchase vouchers
3. **Sales Flow (B2B & B2C GST Billing)**:
   - Dedicated pages: `/sales/enquiry`, `/sales/quotation`, `/sales/proforma`, `/sales/challan`, `/sales/invoice`, `/sales/return`
   - Voucher conversion (`Convert →`) with partial/selective line-item quantity tracking
   - Pending Report (`/api/sales/pending`)
   - Edit & Delete (`/api/sales/[id]`)
   - **Ledger-wise Rate Pickup**: Auto-fills last rate & discount per customer+item; F3 on Rate field opens historical rates popup (`/api/sales/last-rate`, `/api/sales/rate-history`)
4. **UI Framework**: shadcn/ui with Navy professional theme (`#1E3A5F` primary, Plus Jakarta Sans, Radix/Base UI primitives)
5. **Purchase Flow (PO → GRN → Invoice → Return)**:
   - Dedicated pages: `/purchase/order`, `/purchase/grn`, `/purchase/invoice`, `/purchase/return`
   - Shared `PurchaseVoucherPage` component with supplier selection, F3 rate history, conversion flow, input GST
   - APIs: `/api/purchase`, `/api/purchase/[id]`, `/api/purchase/pending`, `/api/purchase/last-rate`, `/api/purchase/rate-history`
6. **Inventory & Warehouse Management**:
   - Stock Overview (`/inventory`): stat cards + items table with low-stock badges
   - Stock Movements (`/inventory/movements`): movement log + manual adjustment form
   - Stock Alerts (`/inventory/alerts`): min/max stock level monitoring with Out of Stock, Low Stock, Overstock detection
   - APIs: `/api/inventory`, `/api/inventory/movements`, `/api/inventory/alerts`
   - Auto stock movements wired: Invoice/GRN → STOCK_IN/OUT, with reverse on edit/delete
   - Shared helper: `src/lib/stock-movements.ts`
7. **GST Reports & Credit Aging**:
   - GSTR-1 (`/reports/gstr1`): outward supplies by GST rate, B2B/B2C split
   - GSTR-3B (`/reports/gstr3b`): net liability = output tax − input tax
   - Credit Aging (`/reports/aging`): customer/supplier tabs with 0–30/31–60/61–90/90+ day buckets

## Next Modules to Build
1. **Payment Receipts & Vouchers** (receipt against invoice, payment against purchase)
2. **Report Engine Phase 1** (`@react-pdf/renderer` built-in templates for invoices, challans, POs)
3. **Deployment** (Vercel + Turso for cloud, or self-hosted with Coolify + SQL Server Express)

## Documentation Policy
Update `docs/`, `memory.md`, `changelog.md`, and `handoff.md` on every code change or feature addition.
