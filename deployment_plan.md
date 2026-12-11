# Bizlyft — Deployment Plan

## Requirements
- Free hosting with **no credit card** required
- Next.js App Router support
- Database compatible with multi-tenant Prisma schema (relational, SQL)
- Per-tenant data isolation

---

## Recommended: Vercel + Turso

**Cost**: Free (no credit card)
**Migration effort**: ~1-2 days

### Vercel (Hosting)
- Built for Next.js — zero-config deploys from GitHub
- Free tier: 100GB bandwidth, serverless functions, edge network, custom domains
- No credit card required
- Automatic preview deployments on PRs

### Turso (Database)
- SQLite-compatible hosted database (libSQL)
- Free tier: 9GB storage, 500M row reads/month, 3 databases
- No credit card required
- Works with Prisma via `@prisma/adapter-libsql`
- Multi-tenancy: one Turso database per tenant (up to 3 on free, then $0.50/db on paid)

### Migration Steps
1. Install `@libsql/client` and `@prisma/adapter-libsql`
2. Update `prisma/schema.prisma` datasource to use `libsql` provider
3. Create Turso databases (control plane + per-tenant)
4. Update `tenant-prisma.ts` to use Turso connection URLs instead of local file paths
5. Set environment variables on Vercel (`TURSO_DATABASE_URL`, `TURSO_AUTH_TOKEN`)
6. Connect GitHub repo to Vercel, deploy

---

## Alternatives Evaluated

### Render (No Credit Card)
- **Hosting**: Free web service tier, auto-deploy from GitHub
- **Pros**: Simple setup, supports Node.js
- **Cons**:
  - Spins down after 15 min inactivity (30s cold starts — bad for ERP)
  - No free persistent disk — SQLite files won't survive redeploys
  - Would still need hosted DB (Turso/Neon)
- **Verdict**: Viable but Vercel is faster and more reliable for Next.js

### Cloudflare Pages + D1 (No Credit Card)
- **Hosting**: Unlimited bandwidth, global CDN
- **Database**: D1 (SQLite-based, 5GB free)
- **Pros**: Very generous free tier, edge-first
- **Cons**:
  - Requires Cloudflare Workers adapter for Next.js (not all features supported)
  - D1 is in beta, Prisma support is experimental
  - Next.js App Router compatibility is incomplete
- **Verdict**: Promising but too immature for a production ERP today

### Firebase (No Credit Card)
- **Hosting**: Free CDN hosting
- **Database**: Firestore (NoSQL, 1GB free, 50k reads/day)
- **Auth**: Free for 50k MAU
- **Pros**: No card, good for mobile/SPA
- **Cons**:
  - **Firestore is NoSQL** — entire relational Prisma schema, JOINs, GST calculations would need a complete rewrite
  - Next.js support via Cloud Functions is slow (3-5s cold starts)
  - Multi-tenant isolation via per-tenant SQLite DBs doesn't map to Firestore
  - Would essentially require rebuilding the backend
- **Verdict**: Wrong fit for a relational, GST-heavy ERP. Good for mobile apps, not this.

### Railway (Credit Card Required)
- 500 hours/month free, $5 credit, persistent disk
- SQLite works out of the box
- **Requires credit card** — disqualified for no-card requirement

### Fly.io (Credit Card Required)
- 3 shared VMs free, persistent volumes, great for SQLite + Litestream
- Needs Dockerfile
- **Requires credit card** — disqualified for no-card requirement

### AWS / GCP / Azure (Credit Card Required)
- All require credit card even for free tiers
- Overkill infrastructure for an SMB SaaS MVP
- **Disqualified**

---

## Alternative: Self-Hosted (Own Server with Static IP)

**Cost**: ~₹300/year (domain only)
**Migration effort**: ~1-2 weeks (includes SQL Server migration + Crystal Reports setup)

### Stack
- **OS**: Windows Server (existing server with static IP)
- **Web Server**: IIS as reverse proxy
- **App Server**: Next.js via PM2 or Windows Service
- **Database**: SQL Server Express (free — 10GB per database, sufficient for SMB ERP)
- **Report Engine**: Crystal Reports for Visual Studio (free runtime) + Visual Studio bundled designer (free)
- **.NET Microservice**: ASP.NET Web API for report rendering (receives parameters, renders `.rpt` templates, returns PDF)
- **DNS + SSL + CDN**: Cloudflare free tier
- **Domain**: `.in` domain (~₹150-500/year from GoDaddy/Namecheap/Hostinger)

### What This Enables
- **Crystal Reports** with the free Visual Studio designer — no SAP license needed
- **SQL Server Express** as a proper RDBMS — Crystal connects natively, multi-tenant via separate databases
- **Full control** over data, backups, security — important for Indian SMBs handling GST data
- **No monthly hosting bills** — server already exists

### Architecture on the Server

```
[Cloudflare CDN + SSL]
        │
   [Static IP]
        │
      [IIS]
       ├── Next.js (:3000 via reverse proxy)
       │     ├── /api/* → Prisma → SQL Server Express
       │     └── /api/reports/print → proxy to .NET service
       └── .NET Web API (:5000)
             └── Crystal Reports Runtime → .rpt templates → PDF/Excel
```

### Migration Steps
1. Install SQL Server Express on the server
2. Migrate Prisma schema from SQLite to `sqlserver` provider
3. Create control plane DB + per-tenant databases in SQL Server Express
4. Update `tenant-prisma.ts` to use SQL Server connection strings
5. Create .NET Web API project with Crystal Reports NuGet package
6. Design `.rpt` templates in Visual Studio (invoice, challan, PO, GRN)
7. Build REST endpoint: `POST /api/render` → accepts template name + JSON data → returns PDF
8. Add Next.js proxy route `/api/reports/print` to call the .NET service
9. Install Node.js + PM2, deploy Next.js app
10. Configure IIS reverse proxy for both Next.js and .NET services
11. Buy `.in` domain, point DNS to static IP via Cloudflare
12. Enable Cloudflare SSL (Full Strict) + caching rules

### Free Domain Options (if ₹300/year is too much)
| Service | URL Format | Notes |
|---------|-----------|-------|
| **DuckDNS** | `yourapp.duckdns.org` | Free, reliable, auto-updates IP |
| **No-IP** | `yourapp.ddns.net` | Free, must confirm every 30 days |
| **Afraid.org (FreeDNS)** | Subdomains on many domains | Community-run, large selection |
| **Cloudflare Tunnel** | `yourapp.trycloudflare.com` | Free, secure tunnel, no port forwarding needed |

**Cloudflare Pages** (`yourapp.pages.dev`) is free hosting + free subdomain, but it's serverless-only — it cannot run your Next.js API routes with SQL Server connections or the .NET Crystal Reports service. Use Cloudflare as the **proxy layer** (DNS + SSL + CDN + Tunnel) in front of your own server, not as the host.

**Recommendation**: Spend ₹300/year on a `.in` domain. Free subdomains look unprofessional for a business ERP product.

### Limitations
- **SQL Server Express caps**: 10GB per database, 1GB RAM, 4 cores — fine for SMB, not for 100+ tenants
- **Crystal Reports designer is Windows-only**: customers cannot design their own templates in the browser (you design for them, or build a web wrapper later)
- **Server maintenance**: you handle updates, backups, SSL renewals (Cloudflare automates SSL)
- **Single point of failure**: one server goes down, everyone is offline (mitigate with daily SQL backups to cloud storage)

---

## Production Scaling Path

When the app outgrows free tiers:

| Stage | Hosting | Database | Reports | Est. Cost |
|-------|---------|----------|---------|-----------|
| MVP / Demo | Vercel Free | Turso Free | `@react-pdf/renderer` | $0/month |
| Self-hosted MVP | Own server (IIS) | SQL Server Express | Crystal Reports (free) | ~₹300/year (domain) |
| Early customers (10-20) | Own server or Vercel Pro | SQL Server Express or Turso Scaler | Crystal or Stimulsoft | ~$0-40/month |
| Growth (50+ tenants) | Own server cluster or cloud | SQL Server / PostgreSQL | Crystal / Stimulsoft | ~$50-100/month |
| Scale (200+ tenants) | Cloud (Azure/AWS) | Dedicated SQL Server | Crystal Reports Server | ~$100-500/month |

---

## Decision Log

| Date | Decision | Reason |
|------|----------|--------|
| 2026-12-11 | Vercel + Turso as primary deployment target | Both free with no credit card; Turso is SQLite-compatible minimizing migration; Vercel is the native Next.js platform |
| 2026-12-11 | Ruled out Firebase | NoSQL (Firestore) incompatible with relational ERP schema; would require full backend rewrite |
| 2026-12-11 | Ruled out Railway / Fly.io for MVP | Credit card required despite free tiers |
| 2026-12-11 | Turso over Neon for database | Turso is SQLite-compatible (closer to current stack); Neon is PostgreSQL (larger migration) |
| 2026-12-11 | Self-hosted option viable | Own server with static IP eliminates hosting cost; SQL Server Express + Crystal Reports runtime are both free; domain ~₹300/year |
| 2026-12-11 | Crystal Reports viable for self-hosted | Free runtime via Visual Studio; free designer bundled with VS; no SAP license needed for embedding in .NET apps |
