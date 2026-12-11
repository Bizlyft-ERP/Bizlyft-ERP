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

## Next Modules to Build
1. **Inventory & Warehouse Management** (stock balances, stock movements, reorder alerts)
2. **Purchasing** (PO → GRN → Stock-in, input GST)
3. **GST Reports & AR/AP** (GSTR-1/3B summaries, customer credit aging)
4. **Supabase Migration** (switch `prisma/schema.prisma` provider to `postgresql` with Supabase `DATABASE_URL` & `DIRECT_URL`)

## Documentation Policy
Update `docs/`, `memory.md`, `changelog.md`, and `handoff.md` on every code change or feature addition.
