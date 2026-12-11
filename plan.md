# Bizlyft — Report & Print Engine Plan

## Goal
Provide customizable, per-tenant document printing (invoices, challans, purchase orders, GRN, credit/debit notes) with a browser-based drag-and-drop designer for multi-industry customers.

---

## Phase 1 — Built-in Templates (`@react-pdf/renderer`)

**Effort**: ~1 week
**Cost**: Free (MIT license)

### What it delivers
- 2-3 built-in invoice/challan templates covering 80% of hardware SMB needs
- PDF generation in the browser — download, email, WhatsApp-ready
- GST-compliant: Original/Duplicate/Triplicate copies, HSN summary table, tax breakdowns
- Per-tenant config stored in DB: logo, company details, footer text, terms & conditions, font size, column visibility
- Print button on every sales/purchase document page

### Templates to build
1. **Standard Tax Invoice** — compact single-page, item table + tax summary
2. **Detailed Tax Invoice** — multi-page with bank details, terms, notes section
3. **Delivery Challan** — no tax columns, delivery address prominent

### Tech
- `@react-pdf/renderer` for PDF generation (React components → PDF)
- Template config JSON per tenant in control plane DB
- `/api/documents/[id]/pdf` endpoint returning PDF buffer
- Print preview modal with template selector

---

## Phase 2 — Drag-and-Drop Report Designer

**Effort**: ~3-4 weeks
**When**: Once paying customers request custom formats

### Option A — Stimulsoft Reports.JS (Recommended)
- **What**: Fully JS-native report designer + viewer + export engine
- **Cost**: ~$2,000/year license
- **Pros**:
  - Embeds directly in React — no separate server
  - Visual drag-and-drop designer customers can use in the browser
  - Templates saved as JSON → store per-tenant in DB
  - Exports to PDF, Excel, HTML, Word
  - Built-in barcodes, QR codes, charts, subreports
  - Cross-band headers/footers, page breaks, conditional formatting
- **Cons**:
  - Commercial license required
  - ~500KB bundle size addition
- **Integration**: Embed `StiDesigner` component in a `/settings/report-designer` page; save/load templates via API

### Option B — GrapesJS + @react-pdf/renderer (Custom Build)
- **What**: Open-source drag-and-drop editor adapted for document design
- **Cost**: Free (BSD license)
- **Pros**:
  - No licensing cost
  - Full control over UX and features
- **Cons**:
  - GrapesJS is a web page builder, not a report designer — needs significant adaptation for page-based documents, repeating rows, data binding, page breaks
  - 4-6 weeks of custom development vs. 1 week with Stimulsoft
  - Ongoing maintenance burden
- **Verdict**: Only if licensing cost is a hard blocker

### Option C — JasperReports (Java Microservice)
- **What**: Open-source Java report engine + separate microservice
- **Cost**: Free engine; JasperReports Server Pro for web designer is $10k+/year (TIBCO enterprise)
- **Pros**:
  - Mature, battle-tested engine (20+ years)
  - Handles complex reports (subreports, cross-tabs, charts)
- **Cons**:
  - Requires a separate Java/Spring Boot microservice + Docker container
  - Desktop designer only (Jaspersoft Studio / Eclipse) — customers cannot design in-browser without the expensive Server Pro license
  - Adds infrastructure complexity (Java runtime alongside Node.js)
  - ~2-3 weeks for backend integration alone, still no web designer
- **Verdict**: Wrong fit for a JS-native SaaS with browser-based customization needs

### Option D — Bold Reports (Syncfusion)
- **What**: Embedded report designer + viewer, React components
- **Cost**: ~$1,000/year (bundled with Syncfusion Essential Studio)
- **Pros**:
  - React-native components, decent web designer
  - Server-side rendering for complex reports
- **Cons**:
  - Requires a .NET backend for the report processing server
  - Less mature than Stimulsoft for standalone embedding
- **Verdict**: Viable if already using Syncfusion components; otherwise Stimulsoft is simpler

---

## Recommendation

**Start with Phase 1** — ship `@react-pdf/renderer` templates immediately. They cost nothing, integrate natively, and cover the majority of use cases.

**Move to Phase 2 (Stimulsoft)** when customers demand custom layouts. The $2k/year license pays for itself vs. 4-6 weeks of building a custom designer, and it embeds cleanly in the existing Next.js + React stack with no additional servers.

---

## Decision Log

| Date | Decision | Reason |
|------|----------|--------|
| 2026-12-11 | Phase 1 first with `@react-pdf/renderer` | Zero cost, native integration, covers 80% of needs |
| 2026-12-11 | Stimulsoft as Phase 2 pick over Jasper/GrapesJS/Bold | Only option with JS-native designer + engine, no extra server |
| 2026-12-11 | Ruled out SAP Crystal Reports | License cost, Windows/.NET dependency, no web integration |
| 2026-12-11 | Ruled out JasperReports for designer | Web designer needs enterprise license ($10k+); desktop-only designer unsuitable for SaaS customers |
