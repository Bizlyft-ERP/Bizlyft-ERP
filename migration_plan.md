# Bizlyft — Migration Plan: SQL Server + Crystal Reports (.NET Framework 4.8)

## Overview

Migrate from SQLite + `@react-pdf/renderer` to SQL Server Express + SAP Crystal Reports on .NET Framework 4.8, hosted on a Windows Server with IIS.

**Target architecture:**
```
[DuckDNS / .in domain + SSL]
        |
   [Your Windows Server - Static IP]
        |
      [IIS]
       |-- Next.js (:3000 via PM2, reverse proxied)
       |     |-- /api/* --> Prisma --> SQL Server Express
       |     \-- /api/reports/print --> proxy to .NET API
       \-- .NET Framework 4.8 Web API (:5000)
             \-- Crystal Reports Runtime --> .rpt templates --> PDF/Excel
```

---

## Phase 1: Server Setup (Day 1)

### 1.1 Install SQL Server Express
- Download SQL Server Express 2022 from Microsoft
- Install with **Mixed Mode Authentication** (SA + Windows Auth)
- Set a strong `sa` password
- Enable TCP/IP protocol in SQL Server Configuration Manager
- Open port 1433 in Windows Firewall (local only — not to internet)
- Install SSMS (SQL Server Management Studio) for DB management

### 1.2 Install .NET Framework 4.8 Developer Pack
- Download from `dotnet.microsoft.com/download/dotnet-framework/net48`
- Installs the SDK, targeting pack, and command-line tools
- Size: ~500MB

### 1.3 Install Node.js 20 LTS
- Download from `nodejs.org`
- Install PM2 globally: `npm install -g pm2 pm2-windows-startup`

### 1.4 Install IIS
- Open **Server Manager** --> Add Roles --> Web Server (IIS)
- Install these modules:
  - URL Rewrite (`iis.net/downloads/microsoft/url-rewrite`)
  - Application Request Routing (ARR)
  - WebSocket Protocol

---

## Phase 2: Database Migration — SQLite to SQL Server (Days 2-4)

### 2.1 Create databases in SQL Server

```sql
-- Control Plane DB
CREATE DATABASE BizlyftControl;

-- Tenant databases (one per customer)
CREATE DATABASE Bizlyft_TENANT001;
CREATE DATABASE Bizlyft_TENANT002;
-- etc.
```

### 2.2 Update Prisma schema

**Before (SQLite):**
```prisma
datasource db {
  provider = "sqlite"
  url      = "file:./dev.db"
}
```

**After (SQL Server):**
```prisma
datasource db {
  provider = "sqlserver"
  url      = env("DATABASE_URL")
}
```

### 2.3 Handle SQLite-to-SQL Server differences

| SQLite | SQL Server | Action |
|--------|-----------|--------|
| `INTEGER` autoincrement | `INT IDENTITY(1,1)` | Prisma handles this |
| `TEXT` | `NVARCHAR(MAX)` or `NVARCHAR(n)` | Add `@db.NVarChar(255)` where needed |
| `REAL` | `FLOAT` or `DECIMAL(18,2)` | Use `@db.Decimal(18,2)` for currency |
| `BOOLEAN` (0/1) | `BIT` | Prisma handles this |
| `datetime('now')` | `GETDATE()` | Update `@default(now())` — Prisma handles |
| `LIKE` (case-sensitive) | `LIKE` (case-insensitive by default) | No change needed |
| No `LIMIT` with `OFFSET` syntax diff | `OFFSET x ROWS FETCH NEXT y ROWS ONLY` | Prisma handles this |
| File path per tenant | Connection string per tenant | Update `tenant-prisma.ts` |

### 2.4 Update tenant-prisma.ts

**Before:**
```typescript
// SQLite file-based isolation
const dbPath = `file:./prisma/tenants/tenant_${code}.db`;
const prisma = new PrismaClient({ datasources: { db: { url: dbPath } } });
```

**After:**
```typescript
// SQL Server connection string per tenant
const connectionString = `sqlserver://localhost:1433;database=Bizlyft_${code};user=sa;password=${process.env.SQL_PASSWORD};encrypt=false;trustServerCertificate=true`;
const prisma = new PrismaClient({ datasources: { db: { url: connectionString } } });
```

### 2.5 Migrate data

```bash
# For each SQLite database:
# 1. Export to CSV/JSON using a script
# 2. Import into SQL Server using SSMS Import Wizard or bulk insert

# Or use a migration tool:
# - SQLite to SQL Server Migration Assistant (free from Microsoft)
# - DB Browser for SQLite (export) + SSMS (import)
```

### 2.6 Files to change

| File | Change |
|------|--------|
| `prisma/schema.prisma` | Provider `sqlite` --> `sqlserver`, add `@db.` decorators for types |
| `src/lib/tenant-prisma.ts` | File paths --> SQL Server connection strings |
| `src/app/api/auth/super-admin/route.ts` | Test tenant provisioning creates SQL Server DB instead of file |
| `.env` | Add `DATABASE_URL`, `SQL_PASSWORD` |
| All API routes with raw SQL | Check for SQLite-specific syntax |
| `package.json` | Remove `better-sqlite3` if present |

### 2.7 Test checklist
- [ ] Control plane DB connects and reads tenants
- [ ] Tenant provisioning creates new SQL Server database
- [ ] Login works for super-admin and customers
- [ ] All Masters CRUD (Company, Items, Ledgers)
- [ ] Sales flow end-to-end (Enquiry --> Invoice)
- [ ] Purchase flow end-to-end (PO --> GRN --> Invoice)
- [ ] Inventory stock movements update correctly
- [ ] Stock alerts API returns correct data
- [ ] GST reports calculate correctly

---

## Phase 3: Crystal Reports Backend (Days 5-8)

### 3.1 Create .NET Framework 4.8 Web API project

```powershell
# Create project folder
mkdir C:\BizlyftReports
cd C:\BizlyftReports

# Create the project (using dotnet CLI or VS Code)
dotnet new webapi --framework net48 --name BizlyftReports
```

### 3.2 Install Crystal Reports NuGet packages

```powershell
# In the project directory
dotnet add package CrystalDecisions.CrystalReports.Engine
dotnet add package CrystalDecisions.Shared
dotnet add package CrystalDecisions.Web
```

### 3.3 Install Crystal Reports Runtime

- Download **SAP Crystal Reports Runtime for .NET Framework (SP37+)**
- Install the 64-bit MSI on the server
- This is the free redistributable runtime — no license needed

### 3.4 Build the report render API

**Controller: `ReportController.cs`**

```csharp
[Route("api/render")]
public class ReportController : ApiController
{
    [HttpPost]
    public HttpResponseMessage Render([FromBody] ReportRequest request)
    {
        // 1. Load .rpt template
        // 2. Set SQL Server connection
        // 3. Pass parameters (tenant, date range, etc.)
        // 4. Export to PDF
        // 5. Return PDF bytes
    }
}

public class ReportRequest
{
    public string TemplateName { get; set; }  // "invoice", "challan", "po"
    public string TenantCode { get; set; }
    public Dictionary<string, object> Parameters { get; set; }
}
```

**Endpoints:**

| Method | URL | Description |
|--------|-----|-------------|
| `POST` | `/api/render` | Render a report template to PDF |
| `GET` | `/api/templates` | List available templates |
| `GET` | `/api/templates/{name}/preview` | Preview a template with sample data |

### 3.5 Design report templates (.rpt)

Templates to create:

| Template | File | Fields |
|----------|------|--------|
| **Tax Invoice** | `invoice.rpt` | Company header, GSTIN, HSN table, CGST/SGST/IGST, totals in words |
| **Delivery Challan** | `challan.rpt` | No tax columns, delivery address, transporter |
| **Purchase Order** | `po.rpt` | Supplier details, terms, item table |
| **GRN** | `grn.rpt` | Received items, QC notes, discrepancies |
| **Credit Note** | `credit_note.rpt` | Return reference, adjusted tax |
| **Debit Note** | `debit_note.rpt` | Return reference, adjusted tax |

**Designer options (no VS 2022 needed):**
- Use **SAP Crystal Reports Designer trial** (30 days free) to design initial templates
- After trial, templates are saved as `.rpt` files — they still run on the free runtime
- Minor edits: use the Crystal Reports SDK programmatically (change fields, formulas)

### 3.6 Template folder structure

```
C:\BizlyftReports\
  \templates\
    \_default\
      invoice.rpt
      challan.rpt
      po.rpt
      grn.rpt
      credit_note.rpt
      debit_note.rpt
    \TENANT001\
      invoice.rpt          <-- customized
    \TENANT002\
      (uses defaults)
```

---

## Phase 4: Integration — Next.js + .NET API (Days 9-10)

### 4.1 Add report proxy route in Next.js

**File: `src/app/api/reports/print/route.ts`**

```typescript
export async function POST(request: Request) {
  const body = await request.json();
  const res = await fetch('http://localhost:5000/api/render', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  const pdf = await res.arrayBuffer();
  return new Response(pdf, {
    headers: { 'Content-Type': 'application/pdf' },
  });
}
```

### 4.2 Add print button to voucher pages

Each sales/purchase document page gets a **Print** button that:
1. Calls `/api/reports/print` with template name + document ID
2. Opens PDF in new tab or triggers download

### 4.3 Add report settings page

**File: `/settings/reports`**
- Tenant admin can select which template preset to use
- Upload company logo for report header
- Set default footer text, terms & conditions

---

## Phase 5: IIS + Domain Setup (Day 11)

### 5.1 Configure PM2 for Next.js

```powershell
cd "C:\Bizlyft"
npm run build
pm2 start npm --name "bizlyft" -- start
pm2 save
pm2-startup install
```

### 5.2 Host .NET API in IIS

1. Publish the .NET project: `dotnet publish -c Release -o C:\BizlyftReports\publish`
2. In IIS Manager:
   - Create Application Pool: `BizlyftReportsPool` (.NET CLR v4.0, Integrated)
   - Create Site: `BizlyftReports` --> physical path `C:\BizlyftReports\publish` --> port 5000

### 5.3 Configure IIS reverse proxy

**Main site on port 80/443:**

```xml
<!-- web.config for the main IIS site -->
<configuration>
  <system.webServer>
    <rewrite>
      <rules>
        <!-- Crystal Reports API -->
        <rule name="ReportsAPI" stopProcessing="true">
          <match url="^api/reports/(.*)" />
          <action type="Rewrite" url="http://localhost:5000/api/{R:1}" />
        </rule>
        <!-- Next.js -->
        <rule name="NextJS" stopProcessing="true">
          <match url="(.*)" />
          <action type="Rewrite" url="http://localhost:3000/{R:0}" />
        </rule>
      </rules>
    </rewrite>
  </system.webServer>
</configuration>
```

### 5.4 DuckDNS + SSL

```powershell
# 1. Register at duckdns.org, create "bizlyft" subdomain
# 2. Point to your static IP

# 3. Install win-acme for SSL
Invoke-WebRequest -Uri "https://github.com/win-acme/win-acme/releases/latest" -OutFile wacs.zip
Expand-Archive wacs.zip -DestinationPath C:\win-acme

# 4. Run win-acme
C:\win-acme\wacs.exe
# Select your IIS site --> auto-generates Let's Encrypt cert
# Auto-renews every 60 days
```

---

## Phase 6: Testing & Go-Live (Days 12-14)

### 6.1 End-to-end test checklist

- [ ] `bizlyft.duckdns.org` loads login page with HTTPS
- [ ] Super-admin login works
- [ ] Tenant provisioning creates SQL Server database
- [ ] Customer login works
- [ ] All Masters CRUD
- [ ] Sales: Enquiry --> Quotation --> Proforma --> Challan --> Invoice --> Return
- [ ] Purchase: PO --> GRN --> Invoice --> Return
- [ ] Inventory: Stock overview, movements, alerts all working
- [ ] GST Reports: GSTR-1, GSTR-3B, Aging
- [ ] Print Invoice: PDF renders with company logo, GST details, correct totals
- [ ] Print Challan, PO, GRN: All templates render correctly
- [ ] Tenant-specific template overrides work
- [ ] Dark mode doesn't break reports
- [ ] Multiple concurrent users

### 6.2 Backup strategy

```powershell
# Daily SQL Server backup script (schedule in Task Scheduler)
sqlcmd -S localhost -U sa -P "password" -Q "BACKUP DATABASE BizlyftControl TO DISK='C:\Backups\control_$(Get-Date -Format yyyyMMdd).bak'"
```

### 6.3 Go-live checklist

- [ ] Change `AUTH_SECRET` to a strong production value
- [ ] Remove default `admin123` password
- [ ] Enable Windows Firewall — only ports 80, 443 open to internet
- [ ] SQL Server port 1433 NOT exposed to internet
- [ ] Set up daily backup schedule
- [ ] Test backup restore procedure
- [ ] DuckDNS subdomain resolves correctly
- [ ] SSL certificate active and auto-renewing

---

## Timeline Summary

| Phase | Task | Days | Depends on |
|-------|------|------|------------|
| 1 | Server setup (SQL Server, .NET, Node, IIS) | 1 | — |
| 2 | Database migration (SQLite --> SQL Server) | 3 | Phase 1 |
| 3 | Crystal Reports backend (.NET API + templates) | 4 | Phase 1 |
| 4 | Integration (proxy routes, print buttons) | 2 | Phase 2 + 3 |
| 5 | IIS + domain + SSL | 1 | Phase 4 |
| 6 | Testing & go-live | 3 | Phase 5 |
| **Total** | | **~14 days** | |

Phases 2 and 3 can run in parallel (saves ~3 days → **~11 days total**).

---

## Cost Summary

| Item | Cost |
|------|------|
| SQL Server Express 2022 | Free |
| .NET Framework 4.8 Developer Pack | Free |
| Crystal Reports Runtime (SP37+) | Free |
| Crystal Reports Designer (30-day trial) | Free (then templates already saved) |
| Node.js + PM2 | Free |
| IIS + URL Rewrite + ARR | Free (built into Windows Server) |
| DuckDNS domain | Free |
| win-acme SSL | Free |
| **Total** | **₹0** |
| Optional: `.in` domain | ~₹300/year |

---

## Risk Register

| Risk | Impact | Mitigation |
|------|--------|------------|
| Crystal Reports NuGet package issues on .NET 4.8 | Report rendering fails | Test early in Phase 3; fallback to `@react-pdf/renderer` |
| SQL Server Express 10GB limit per DB | Runs out of space | Monitor size; split archive data to separate DB |
| Server hardware failure | Total downtime | Daily backups to external drive or cloud (OneDrive/Google Drive) |
| Crystal Reports designer trial expires | Can't edit templates | Design all 6 templates within 30 days; minor changes via SDK |
| DuckDNS goes down | Domain unreachable | Switch to `sslip.io` (no signup, instant) or buy `.in` domain |
| Let's Encrypt rate limits | SSL cert renewal fails | win-acme handles retries; Cloudflare as fallback |
