# 53 ERP — Architecture & Multi-Tenancy

## Overview
**53 ERP** is a GST-ready, multi-tenant SaaS ERP built for SMBs in the hardware & tools equipment business.

## Tech Stack
- **Frontend**: Next.js (App Router), TypeScript, Tailwind CSS v4, shadcn/ui (Navy professional theme — `#1E3A5F` primary, Plus Jakarta Sans), Lucide Icons
- **ORM**: Prisma ORM (v6)
- **Database**:
  - **Local Dev**: SQLite (`prisma/dev.db` as Control Plane + `prisma/tenants/tenant_<CODE>.db` per customer)
  - **Production Target**: Supabase PostgreSQL

## Module Map
| Module | Pages | API Routes |
|--------|-------|------------|
| Multi-Tenant Control | `/welcome`, `/super-admin`, `/login` | `/api/auth/*`, `/api/super-admin/tenants` |
| Masters | `/masters/company`, `/masters/items`, `/masters/ledgers` | `/api/companies`, `/api/items`, `/api/gst-slabs`, `/api/ledgers` |
| Sales | `/sales/enquiry`, `/sales/quotation`, `/sales/proforma`, `/sales/challan`, `/sales/invoice`, `/sales/return` | `/api/sales`, `/api/sales/[id]`, `/api/sales/pending`, `/api/sales/last-rate`, `/api/sales/rate-history` |
| Purchase | `/purchase/order`, `/purchase/grn`, `/purchase/invoice`, `/purchase/return` | `/api/purchase`, `/api/purchase/[id]`, `/api/purchase/pending`, `/api/purchase/last-rate`, `/api/purchase/rate-history` |
| Inventory | `/inventory`, `/inventory/movements` | `/api/inventory`, `/api/inventory/movements` |
| Reports | `/reports/gstr1`, `/reports/gstr3b`, `/reports/aging` | `/api/reports/gstr1`, `/api/reports/gstr3b`, `/api/reports/aging` |

## Multi-Tenant Control Plane
- **Control Model (`Tenant` in `prisma/schema.prisma`)**:
  - `companyCode`: Unique login suffix (e.g., `APEX`).
  - `databaseUrl`: Isolated database connection for that tenant.
  - `plan`: `MONTHLY` | `ANNUAL`.
  - `status`: `ACTIVE` | `SUSPENDED`.
- **Super-Admin Portal (`/super-admin`)**:
  - Protected by `/super-admin/login` (`POST /api/auth/super-admin`).
  - Provisions new isolated customer databases (`POST /api/super-admin/tenants`).
  - Toggles `ACTIVE` / `SUSPENDED` (`PATCH /api/super-admin/tenants`).
- **Tenant Login (`/login`)**:
  - Common login link accepting `username@COMPANYCODE` (or separate Company Code field) + Password (`POST /api/auth/customer`).
  - Blocks login (`403`) if `status !== 'ACTIVE'`.
  - `getActiveDb()` in `src/lib/tenant-prisma.ts` verifies subscription status on every API request and routes queries to the tenant's isolated database.
