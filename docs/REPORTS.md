# Bizlyft — Reports Module

## GSTR-1 Summary (`/reports/gstr1`)
- **Outward supplies** report grouped by GST rate slab.
- **Filters**: Month and Year selectors.
- **Columns**: GST Rate, Taxable Value, CGST, SGST, IGST, Total Tax, Invoice Count.
- **B2B / B2C Split**: Separates registered (B2B, with GSTIN) from unregistered (B2C) supplies.

## GSTR-3B Summary (`/reports/gstr3b`)
- **Net liability** calculation: Output Tax (from sales) minus Input Tax (from purchases).
- **Filters**: Month and Year selectors.
- **Sections**: Output Tax Summary, Input Tax Credit Summary, Net Tax Payable.
- Breaks down CGST, SGST, and IGST separately.

## Credit Aging (`/reports/aging`)
- **Customer and Supplier tabs** for outstanding balances.
- **Age buckets**: 0–30 days, 31–60 days, 61–90 days, 90+ days.
- Color-coded severity (green → yellow → orange → red).
- Shows total outstanding per ledger with drill-down into bucket amounts.

## APIs
- `GET /api/reports/gstr1?month=...&year=...` — GSTR-1 outward supplies summary
- `GET /api/reports/gstr3b?month=...&year=...` — GSTR-3B net liability
- `GET /api/reports/aging?type=CUSTOMER|SUPPLIER` — credit aging buckets
