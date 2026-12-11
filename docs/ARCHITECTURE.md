# 53 ERP — Architecture & Multi-Tenancy

## Overview
**53 ERP** is a GST-ready, multi-tenant SaaS ERP built for SMBs in the hardware & tools equipment business.

## Tech Stack
- **Frontend**: Next.js (App Router), TypeScript, Tailwind CSS v4, shadcn/ui (Apple HIG theme), Lucide Icons
- **ORM**: Prisma ORM (v6)
- **Database**:
  - **Local Dev**: SQLite (`prisma/dev.db` as Control Plane + `prisma/tenants/tenant_<CODE>.db` per customer)
  - **Production Target**: Supabase PostgreSQL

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
  - Common login link accepting `username@COMPANYCODE` (or separate Company Code field) + Password (`POST /api/auth/login`).
  - Blocks login (`403`) if `status !== 'ACTIVE'`.
  - `getActiveDb()` in `src/lib/tenant-prisma.ts` verifies subscription status on every API request and routes queries to the tenant's isolated database.
