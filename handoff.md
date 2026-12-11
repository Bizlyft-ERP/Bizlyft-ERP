# 53 ERP — Project Handoff

## Current Status
- **App**: Next.js (App Router) + TypeScript + Tailwind CSS + Prisma ORM (v6)
- **Local Dev DB**: SQLite (`prisma/dev.db` as Control Plane + `prisma/tenants/tenant_<CODE>.db` per customer)
- **Production Target**: Supabase PostgreSQL
- **Dev Server**: `npm run dev` → `http://localhost:3000`

## Completed Modules
1. **Multi-Tenant SaaS & Subscription Control**:
   - Super-Admin Login: `/super-admin/login` (default local: `admin@53erp.com` / `admin123`)
   - Super-Admin Portal: `/super-admin` (provision customer DBs, toggle `ACTIVE` / `SUSPENDED`)
   - Customer Login: `/login` (`username@COMPANYCODE` suffix)
   - Tenant DB Routing: `getActiveDb()` in `src/lib/tenant-prisma.ts`
2. **Masters**:
   - Company Master (`/masters/company`)
   - Item Master & GST Slabs (`/masters/items`)
   - Ledger Master (`/masters/ledgers` — Customers, Suppliers, General Ledger)
3. **Sales Flow (B2B & B2C GST Billing)**:
   - Dedicated pages: `/sales/enquiry`, `/sales/quotation`, `/sales/proforma`, `/sales/challan`, `/sales/invoice`, `/sales/return`
   - Voucher conversion (`Convert →`) with partial/selective line-item quantity tracking
   - Pending Report (`/api/sales/pending`)
   - Edit & Delete (`/api/sales/[id]`)
   - **Ledger-wise Rate Pickup**: Auto-fills last rate & discount per customer+item; F3 on Rate field opens historical rates popup (`/api/sales/last-rate`, `/api/sales/rate-history`)
4. **UI Framework**: shadcn/ui with Apple HIG theme (oklch colors, Geist font, Radix/Base UI primitives)
5. **Purchase Flow (PO → GRN → Invoice → Return)**:
   - Dedicated pages: `/purchase/order`, `/purchase/grn`, `/purchase/invoice`, `/purchase/return`
   - Shared `PurchaseVoucherPage` component with supplier selection, F3 rate history, conversion flow, input GST
   - APIs: `/api/purchase`, `/api/purchase/[id]`, `/api/purchase/pending`, `/api/purchase/last-rate`, `/api/purchase/rate-history`
6. **Inventory & Warehouse Management**:
   - Stock Overview (`/inventory`): stat cards + items table with low-stock badges
   - Stock Movements (`/inventory/movements`): movement log + manual adjustment form
   - APIs: `/api/inventory`, `/api/inventory/movements`
   - **Note**: Auto stock movements from sales/purchase vouchers not yet wired — manual adjustments only
7. **GST Reports & Credit Aging**:
   - GSTR-1 (`/reports/gstr1`): outward supplies by GST rate, B2B/B2C split
   - GSTR-3B (`/reports/gstr3b`): net liability = output tax − input tax
   - Credit Aging (`/reports/aging`): customer/supplier tabs with 0–30/31–60/61–90/90+ day buckets

## Next Modules to Build
1. **Wire Stock Movements** to sales/purchase vouchers (auto STOCK_OUT on Invoice, auto STOCK_IN on GRN)
2. **Payment Receipts & Vouchers** (receipt against invoice, payment against purchase)
3. **Supabase Migration** (switch `prisma/schema.prisma` provider to `postgresql` with Supabase `DATABASE_URL` & `DIRECT_URL`)

## Documentation Policy
Update `docs/`, `memory.md`, `changelog.md`, and `handoff.md` on every code change or feature addition.
