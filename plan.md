# Bizlyft — Report & Print Engine Plan

## Goal
Provide customizable, per-tenant document printing (invoices, challans, purchase orders, GRN, credit/debit notes) with a browser-based drag-and-drop designer for multi-industry customers.

---

## Pre-requisites

### Phase 1 (Cloud / Any Hosting)
- Node.js 18+ runtime
- `@react-pdf/renderer` npm package (MIT, free)
- Tenant config table in control plane DB (logo URL, company details, footer text, terms)

### Phase 2a — Crystal Reports (Self-Hosted)
- **Server**: Windows Server with static IP (own hardware or VPS)
- **Database**: SQL Server Express (free — 10GB/db, 1GB RAM, 4 cores)
- **Runtime**: .NET 6+ SDK / ASP.NET Web API
- **Designer**: Visual Studio 2022 Community (free) with Crystal Reports extension
- **Web Server**: IIS with reverse proxy configured for Next.js + .NET
- **DNS/SSL**: Domain (`.in` ~₹300/year) + Cloudflare free tier
- **Migration**: Prisma schema migrated from SQLite to `sqlserver` provider
- **Report templates**: Base `.rpt` files designed for each document type (invoice, challan, PO, GRN)

### Phase 2b — Stimulsoft (Cloud / SaaS)
- Stimulsoft Reports.JS license (~$2,000/year)
- No additional server or runtime — runs entirely in the browser
- Template storage: JSON blobs per tenant in DB or S3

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

## Option E — SAP Crystal Reports (Self-Hosted, Free Runtime)

**Effort**: ~2-3 weeks (includes SQL Server migration)
**Cost**: Free (Crystal Reports for Visual Studio runtime + SQL Server Express)
**When**: Self-hosted deployment on own server with static IP

### What it delivers
- Professional-grade report engine with 20+ years of maturity
- Free runtime embedded in .NET apps via Crystal Reports for Visual Studio
- Free designer bundled with Visual Studio
- Native SQL Server connectivity — ideal for self-hosted deployment
- PDF, Excel, Word, RTF export

### Architecture
- .NET Web API microservice for report rendering
- Next.js proxy route `/api/reports/print` calls the .NET service
- `POST /api/render` → accepts template name + JSON data → returns PDF
- IIS hosts both Next.js and .NET services behind reverse proxy

### Multi-Tenant Template Management

```
/reports
  /templates
    /_default/           ← Base templates (invoice, challan, PO, GRN)
    /tenant-001/         ← Tenant A's customized versions
    /tenant-002/         ← Tenant B's customized versions
```

**Template resolution**: tenant-specific template → fallback to default

**Parameterized base templates**: use Crystal formula fields and conditional sections to handle most variations (logo, header layout, footer text) driven by a tenant config table, reducing the need for per-tenant `.rpt` files.

### Scaling considerations

| Tenants | Strategy | Effort |
|---------|----------|--------|
| 1-10 | Parameterized base templates, minor tweaks per tenant | Low |
| 10-50 | 3-4 layout presets + tenant config table | Medium |
| 50+ | Template sprawl becomes painful — consider Stimulsoft | High |

### Trade-offs vs Stimulsoft

| Aspect | Crystal Reports | Stimulsoft |
|--------|----------------|------------|
| Customization | Developer does it in Visual Studio | Client does it in browser |
| Template format | Binary `.rpt` (git-unfriendly) | JSON (git-friendly, DB-storable) |
| Scaling to 50+ tenants | Manual per-tenant, painful | Self-service, easy |
| Schema changes | Must update every affected `.rpt` | Templates auto-bind to data |
| Self-hosted cost | Free | ~$2k one-time |
| Cloud-hosted cost | Needs Windows server | Runs in Next.js, no extra server |

### Verdict
Best fit for self-hosted deployments with <50 tenants where you control report design. Not suitable when tenants need self-service customization or at scale (50+ tenants).

---

## Recommendation

**Start with Phase 1** — ship `@react-pdf/renderer` templates immediately. They cost nothing, integrate natively, and cover the majority of use cases.

**For self-hosted (own server)**: Consider **Phase 2a (Crystal Reports)** — free runtime + SQL Server Express, ideal for <50 tenants where you control report design.

**For cloud/SaaS or 50+ tenants**: Move to **Phase 2b (Stimulsoft)** when customers demand custom layouts. The $2k/year license pays for itself vs. 4-6 weeks of building a custom designer, and it embeds cleanly in the existing Next.js + React stack with no additional servers.

---

## Decision Log

| Date | Decision | Reason |
|------|----------|--------|
| 2026-12-11 | Phase 1 first with `@react-pdf/renderer` | Zero cost, native integration, covers 80% of needs |
| 2026-12-11 | Stimulsoft as Phase 2 pick over Jasper/GrapesJS/Bold | Only option with JS-native designer + engine, no extra server |
| 2026-12-11 | Crystal Reports viable for self-hosted | Free runtime via Visual Studio; free designer; works with SQL Server Express on own server |
| 2026-12-11 | Crystal Reports not ideal at scale | Binary templates, manual customization, template sprawl past 50 tenants |
| 2026-12-11 | Ruled out JasperReports for designer | Web designer needs enterprise license ($10k+); desktop-only designer unsuitable for SaaS customers |
