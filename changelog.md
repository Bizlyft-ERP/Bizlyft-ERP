# Changelog

## [1.0.0] - 2026-12-17
### Changed
- **Rebrand**: Renamed from "53 ERP" to "Bizlyft" across all 26 files (source, docs, config)
- **Tagline**: "Bizlyft — Lifting Your Business"
- **Subtitle**: "Hardware & Tools" → "Business Management"
- **Package name**: `erp-temp` → `bizlyft`
- **Gitignore**: Added `prisma/dev.db` to prevent database from being committed
- **GitHub**: Pushed to `Bizlyft-ERP/Bizlyft-ERP` (private repo)

### Added
- **Deployment plan** (`deployment_plan.md`): Full comparison of free hosting options (Vercel + Turso, Render, Cloudflare, Firebase, Railway, Fly.io); self-hosted option with Crystal Reports + SQL Server Express; Coolify as self-hosted PaaS
- **Report engine plan** (`plan.md`): Added Crystal Reports (Option E) with multi-tenant template management, pre-requisites for all phases, scaling considerations

## [0.9.0] - 2026-12-11
### Added
- **Stock Alerts** (`/inventory/alerts`): Min/max stock level monitoring with Out of Stock, Low Stock, and Overstock detection; clickable KPI filter cards; alert details table
- **Max Stock Level**: New `maxStockLevel` field on Item model and form (0 = no max limit)

## [0.8.2] - 2026-12-11
### Changed
- **Dedicated super-admin sidebar**: Admin pages now render their own sidebar with only admin nav (Portal, Tenant Stats, Activity Log, Announcements); customer-facing sidebar no longer shows any admin links
- **Super-admin layout**: Portal and login pages render full-screen without sidebar; admin sub-pages use dedicated sidebar with "Super Admin" header

## [0.8.1] - 2026-12-11
### Added
- **Super-admin auth guards**: Middleware (`src/middleware.ts`) blocks customer access to admin pages and APIs; `/api/auth/me` endpoint for session role checks

## [0.8.0] - 2026-12-11
### Added
- **Tenant Dashboard** (`/super-admin/dashboard`): Per-customer stats — invoice count, items, ledgers, DB size, subscription days left
- **Activity Log** (`/super-admin/activity`): Track logins, document creation, tenant provisioning across all tenants with filter and pagination
- **Announcement Banner**: Super-admin creates notices (info/warning/maintenance/update) pushed to all or specific tenants; dismissible banners in main layout

## [0.7.0] - 2026-12-11
### Added
- **GSTR-1 JSON export**: Download GST portal-ready JSON with B2B, B2CS, and HSN sections from the GSTR-1 page
- **GSTR-2A/2B reconciliation**: Purchase ITC reconciliation by supplier GSTIN with match rate progress bar
- **HSN-wise summary report**: Outward supplies grouped by HSN/SAC code with quantity and tax breakdown
- **Monthly/quarterly tax summary**: Financial year view with output tax, input tax (ITC), net payable per month and quarterly subtotals

## [0.6.1] - 2026-12-11
### Added
- **Rate limiting on auth endpoints**: In-memory sliding window (10 attempts / 15 min per IP) on `/api/auth/customer`, `/api/auth/super-admin`, and `/api/auth/login`; returns 429 with Retry-After header

## [0.6.0] - 2026-12-11
### Added
- **Dark mode toggle**: Navy-themed dark palette with localStorage persistence and system preference detection; toggle in sidebar footer
- **Loading skeletons**: Animated shimmer placeholders replace "Loading..." text on Dashboard, Items, Ledgers, Company, and Super Admin pages
- **Toast notifications**: Sonner-powered success/error toasts on all save and delete actions across forms, vouchers, and tenant management

## [0.5.4] - 2026-12-11
### Added
- **Logout** (`POST /api/auth/logout`): Clears session cookie and redirects to `/welcome`
- **Logout button** in sidebar footer with LogOut icon

## [0.5.3] - 2026-12-11
### Added
- **Splash Page** (`/welcome`): Full-screen landing page with Bizlyft branding, feature pills (GST Invoicing, Inventory, GSTR Reports, Multi-Tenant), and two login cards linking to Customer Login and Super Admin Login

## [0.5.2] - 2026-12-11
### Added
- **Inter-State/Intra-State flag on Ledger Master**: `isInterState` Boolean field on Ledger model with checkbox in LedgerForm
- **Auto-pass to vouchers**: When a customer/supplier is selected in Sales or Purchase vouchers, the inter-state flag from the ledger auto-sets the IGST/CGST+SGST toggle
- **Supply column in Ledger table**: Shows "Inter-State" or "Intra-State" badge per ledger

## [0.5.1] - 2026-12-11
### Added
- **Customer Login Landing Page** (`/login`): Full-screen branded login with Company Code, Username, Password fields; password visibility toggle; links to Super Admin
- **Super Admin Login Landing Page** (`/super-admin/login`): Redesigned full-screen login matching navy theme; links back to Customer Login
- **Customer Auth API** (`/api/auth/customer`): Authenticates tenant users against control-plane DB with hashed password verification
- Auth layout overlays (`login/layout.tsx`, `super-admin/login/layout.tsx`) for sidebar-free full-screen login experience

## [0.5.0] - 2026-12-11
### Changed
- **Full UI/UX Redesign**: Replaced Apple HIG blue theme with professional navy/billing palette:
  - **Primary**: `#1E3A5F` navy (was `#007AFF` blue)
  - **Accent**: `#059669` green for success/paid states
  - **Background**: `#F8FAFC` slate white
  - **Typography**: Plus Jakarta Sans (was Geist/system fonts)
- **Dark Navy Sidebar**: `#1E3A5F` background with white text, better icon differentiation per nav item
- **Dashboard Overhaul**: New KPI dashboard with live stock counts, low-stock alerts, and quick-access cards (was just 3 master links)
- **Design System**: Added `--color-success` and `--color-warning` CSS tokens; density 8/10, motion 3/10

## [0.4.2] - 2026-12-11
### Improved
- **Form Extraction**: All master forms moved to dedicated files under `src/components/forms/` for maintainability:
  - `CompanyForm.tsx`, `ItemForm.tsx` + `GstSlabForm`, `LedgerForm.tsx`, `StockAdjustmentForm.tsx`
- **Shared FormField**: New `src/components/ui/form-field.tsx` with `hint` prop for consistent help text.
- **Help Text**: Every form field now has descriptive help text — covers all masters, sales voucher, and purchase voucher fields including line item column headers, inter-state toggle, and customer/supplier selectors.

## [0.4.1] - 2026-12-11
### Added
- **Auto Stock Movements**: Voucher saves now auto-create inventory movements inside the same transaction:
  - Sales Invoice → `STOCK_OUT`, Sales Return → `STOCK_IN`
  - GRN / Purchase Invoice → `STOCK_IN`, Purchase Return → `STOCK_OUT`
  - Edit (PATCH) reverses old movements and re-creates; Delete reverses movements and restores balances.
- **Shared helper**: `src/lib/stock-movements.ts` with `createStockMovements()` and `reverseStockMovements()`.

## [0.4.0] - 2026-12-11
### Added
- **Purchase Module** (`/purchase/*`, `/api/purchase/*`):
  - Dedicated pages: `/purchase/order` (PO), `/purchase/grn` (GRN), `/purchase/invoice`, `/purchase/return`.
  - Shared `PurchaseVoucherPage` component mirroring sales with supplier selection, F3 rate history, and conversion flow (PO → GRN → Invoice).
  - Input GST (CGST+SGST / IGST) calculation per line item.
  - APIs: `GET/POST /api/purchase`, `PATCH/DELETE /api/purchase/[id]`, `GET /api/purchase/pending`, `GET /api/purchase/last-rate`, `GET /api/purchase/rate-history`.
- **Inventory Module** (`/inventory/*`, `/api/inventory/*`):
  - Stock Overview dashboard with Total Items, Total Stock Units, Low Stock Alerts stat cards.
  - Stock Movements log with type/item filters and manual adjustment form.
  - APIs: `GET /api/inventory`, `GET/POST /api/inventory/movements`.
- **Reports Module** (`/reports/*`, `/api/reports/*`):
  - GSTR-1 Summary: outward supplies by GST rate with B2B/B2C split.
  - GSTR-3B Summary: net liability (output tax − input tax) with CGST/SGST/IGST breakdown.
  - Credit Aging: customer/supplier outstanding in 0–30/31–60/61–90/90+ day color-coded buckets.
  - APIs: `GET /api/reports/gstr1`, `GET /api/reports/gstr3b`, `GET /api/reports/aging`.
- **Sidebar**: Added Purchase Flow, Inventory, and Reports navigation groups.
- **Schema**: Added `PurchaseDocument`, `PurchaseDocumentItem`, `StockMovement`, `StockBalance` models.
- **Documentation**: Added `docs/PURCHASE.md`, `docs/INVENTORY.md`, `docs/REPORTS.md`; updated `docs/ARCHITECTURE.md`, `docs/MASTERS.md`.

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
