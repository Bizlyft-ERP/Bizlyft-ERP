# Bizlyft — Feature Checklist

> Last updated: 2026-12-11

## Legend
- [x] Done
- [ ] Pending

---

## 1. Multi-Tenant SaaS & Auth

- [x] Control Plane DB (`Tenant` model with `companyCode`, `databaseUrl`, `plan`, `status`)
- [x] Super-Admin Login (`/super-admin/login`) — full-screen landing page
- [x] Super-Admin Portal (`/super-admin`) — provision customer DBs, toggle ACTIVE/SUSPENDED
- [x] Splash Page (`/welcome`) — default landing with Customer Login & Super Admin cards
- [x] Customer Login (`/login`) — full-screen landing page with Company Code + Username + Password
- [x] Customer Auth API (`/api/auth/customer`) — validates against control-plane, hashed password
- [x] Tenant DB Routing (`getActiveDb()`) — enforces subscription status per API request
- [x] Session management (JWT cookie, 7-day expiry)
- [x] Logout / session destroy endpoint (`POST /api/auth/logout`) — clears cookie, redirects to `/welcome`
- [x] Tenant Dashboard (`/super-admin/dashboard`) — per-customer stats, invoice counts, DB size, days left
- [x] Activity Log (`/super-admin/activity`) — login/document/tenant events with filters and pagination
- [x] Announcement Banner — super-admin pushes notices to tenants, dismissible in layout
- [x] Super-admin route protection — middleware + API guards + conditional sidebar (customers cannot access admin pages)
- [ ] Password reset / forgot password flow
- [ ] Role-based access within a tenant (admin vs staff vs read-only)
- [ ] Tenant expiry auto-suspend (cron / scheduled check)

## 2. Masters

### 2a. Company Master (`/masters/company`)
- [x] Create / Edit company details (legal name, trade name, GSTIN, PAN, state, bank)
- [x] Invoice prefix setting
- [x] Form extracted to `CompanyForm.tsx` with help text
- [ ] Company logo upload
- [ ] Multiple bank accounts

### 2b. Item Master & GST Slabs (`/masters/items`)
- [x] CRUD for items (SKU, name, HSN code, unit, pricing)
- [x] GST Slab management (CGST/SGST/IGST rates)
- [x] Unit conversion (alternate unit + conversion factor)
- [x] Form extracted to `ItemForm.tsx` + `GstSlabForm` with help text
- [ ] Item categories / groups
- [ ] Item images
- [ ] Barcode / QR code generation
- [ ] Minimum stock level / reorder point per item
- [ ] Batch / serial number tracking

### 2c. Ledger Master (`/masters/ledgers`)
- [x] CRUD for Customers, Suppliers, General Ledger accounts
- [x] GSTIN, PAN, state code, address, phone, email fields
- [x] Credit limit & credit days
- [x] Opening balance (DR/CR)
- [x] Inter-State / Intra-State checkbox (auto-passes to vouchers)
- [x] Supply column in table (Inter-State / Intra-State badge)
- [x] Form extracted to `LedgerForm.tsx` with help text
- [x] Ledger-wise rate pickup (`LedgerItemRate` model)
- [ ] Contact person details (multiple contacts per ledger)
- [ ] Ledger-wise outstanding balance view
- [ ] Ledger statement / account activity report

## 3. Sales Flow (B2B & B2C GST Billing)

- [x] Sales Enquiry (`/sales/enquiry`)
- [x] Sales Quotation (`/sales/quotation`)
- [x] Proforma Invoice (`/sales/proforma`)
- [x] Sales Challan (`/sales/challan`)
- [x] Sales Invoice (`/sales/invoice`)
- [x] Sales Return / Credit Note (`/sales/return`)
- [x] B2B / B2C channel toggle
- [x] Voucher conversion flow (Enquiry → Quotation → Proforma → Challan → Invoice)
- [x] Partial / selective line-item quantity conversion tracking
- [x] Pending report (`/api/sales/pending`)
- [x] Edit & Delete with converted quantity restoration
- [x] CGST+SGST (intra-state) vs IGST (inter-state) auto-calculation
- [x] Inter-State flag auto-set from Ledger Master
- [x] Ledger-wise rate pickup (auto-fills last rate & discount per customer+item)
- [x] F3 rate history popup (up to 20 historical rates)
- [x] Auto stock movements on Invoice save (STOCK_OUT) and Return (STOCK_IN)
- [ ] PDF invoice generation / print
- [ ] E-way bill integration
- [ ] Email invoice to customer
- [ ] Payment status tracking (Paid / Partial / Unpaid)
- [ ] Sales order (separate from quotation)
- [ ] Discount at voucher level (overall discount)
- [ ] Transport / shipping details on challan
- [ ] Terms & conditions on invoice
- [ ] Digital signature on invoice

## 4. Purchase Flow (PO → GRN → Invoice → Return)

- [x] Purchase Order (`/purchase/order`)
- [x] Goods Receipt Note (`/purchase/grn`)
- [x] Purchase Invoice (`/purchase/invoice`)
- [x] Purchase Return / Debit Note (`/purchase/return`)
- [x] Supplier selection with GSTIN and state auto-fill
- [x] Voucher conversion flow (PO → GRN → Invoice)
- [x] Partial / selective line-item conversion tracking
- [x] Pending report (`/api/purchase/pending`)
- [x] Edit & Delete
- [x] Input GST calculation (CGST+SGST / IGST)
- [x] Inter-State flag auto-set from Ledger Master
- [x] Ledger-wise rate pickup & F3 rate history
- [x] Auto stock movements on GRN/Invoice (STOCK_IN) and Return (STOCK_OUT)
- [ ] PDF purchase order generation / print
- [ ] Payment status tracking (Paid / Partial / Unpaid)
- [ ] Purchase approval workflow

## 5. Inventory & Warehouse

- [x] Stock Overview dashboard (`/inventory`) — stat cards + items table
- [x] Low stock alert badges
- [x] Stock Movements log (`/inventory/movements`) — type/item filters
- [x] Manual stock adjustment form (`StockAdjustmentForm.tsx`)
- [x] Auto stock movements wired to vouchers (Invoice, GRN, Returns)
- [x] Reverse movements on edit/delete
- [x] Min / max stock alerts with notifications (`/inventory/alerts`) — Out of Stock, Low Stock, Overstock detection
- [ ] Multiple warehouse / godown support
- [ ] Warehouse-wise stock view
- [ ] Stock transfer between warehouses
- [ ] Minimum / maximum stock alerts with notifications
- [ ] Stock valuation report (FIFO / weighted average)

## 6. GST Reports

- [x] GSTR-1 Summary (`/reports/gstr1`) — outward supplies by GST rate, B2B/B2C split
- [x] GSTR-3B Summary (`/reports/gstr3b`) — net liability (output − input tax)
- [x] Credit Aging (`/reports/aging`) — customer/supplier tabs, 0–30/31–60/61–90/90+ buckets
- [x] GSTR-1 JSON export (for GST portal upload) — Export JSON button on GSTR-1 page
- [x] GSTR-2A/2B reconciliation — supplier GSTIN match rate, ITC breakdown
- [x] HSN-wise summary report — outward supplies grouped by HSN/SAC
- [x] Monthly / quarterly tax summary — FY view with quarterly subtotals
- [ ] E-filing status tracking

## 7. Payments & Receipts

- [ ] Receipt voucher (payment received against sales invoice)
- [ ] Payment voucher (payment made against purchase invoice)
- [ ] Partial payment tracking
- [ ] Payment mode (Cash / Bank / UPI / Cheque)
- [ ] Bank reconciliation
- [ ] Outstanding balance per ledger
- [ ] PDC (Post Dated Cheque) management

## 8. Accounting & Ledger

- [ ] Journal entries
- [ ] Day book / cash book
- [ ] Trial balance
- [ ] Profit & Loss statement
- [ ] Balance sheet
- [ ] Ledger account statement

## 9. UI / UX & Design System

- [x] Navy professional theme (`#1E3A5F` primary, `#059669` accent, `#F8FAFC` bg)
- [x] Plus Jakarta Sans typography
- [x] Dark navy sidebar with unique icons per nav item
- [x] KPI dashboard with live stock data, low-stock alerts, quick-access cards
- [x] Dense layout (8/10 density, 3/10 motion)
- [x] CSS tokens (`--color-success`, `--color-warning`)
- [x] Form help text on all fields
- [x] Extracted forms to separate files for maintainability
- [x] Full-screen auth pages (no sidebar on login)
- [x] Dark mode toggle — navy-themed dark palette with sidebar toggle, localStorage + system preference
- [ ] Responsive mobile layout
- [x] Loading skeletons / spinner states — TableSkeleton & CardSkeleton components across all pages
- [x] Toast notifications for save/delete actions — Sonner toasts on all forms and vouchers
- [ ] Keyboard shortcuts (beyond F3)
- [ ] Search / command palette

## 10. Infrastructure & DevOps

- [x] SQLite local dev database
- [x] Prisma ORM v6 with schema models
- [x] Next.js App Router with TypeScript
- [x] shadcn/ui component library
- [ ] Supabase PostgreSQL migration
- [ ] Environment variable management (.env.production)
- [ ] CI/CD pipeline
- [ ] Automated tests (unit + integration)
- [ ] Error monitoring (Sentry or similar)
- [ ] Deployment (Vercel / Railway / Docker)
- [ ] Backup & restore for tenant databases
- [x] Rate limiting on auth endpoints — 10 attempts / 15 min per IP, 429 with Retry-After

---

## Summary

| Category | Done | Pending |
|----------|------|---------|
| Multi-Tenant & Auth | 13 | 3 |
| Masters | 15 | 10 |
| Sales Flow | 15 | 9 |
| Purchase Flow | 12 | 3 |
| Inventory | 7 | 5 |
| GST Reports | 7 | 1 |
| Payments & Receipts | 0 | 7 |
| Accounting & Ledger | 0 | 6 |
| UI/UX & Design | 12 | 3 |
| Infrastructure | 5 | 6 |
| **Total** | **86** | **53** |
