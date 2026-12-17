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
11. Set up DuckDNS domain (see below) or buy `.in` domain
12. Configure SSL via Cloudflare or win-acme (Let's Encrypt)

### DuckDNS Setup (Recommended Free Domain)

**Why DuckDNS**: Free forever, no credit card, no confirmation emails, reliable, works with static IP.

**Setup steps:**
1. Go to `duckdns.org` → Sign in with GitHub/Google
2. Create a subdomain: `bizlyft` → you get `bizlyft.duckdns.org`
3. Enter your server's static IP and click **Update**
4. Done — `bizlyft.duckdns.org` now points to your server

**Add SSL with Cloudflare (free):**
1. Create a free Cloudflare account at `cloudflare.com`
2. Add `duckdns.org` is not possible (you don't own it) — instead use **Cloudflare Tunnel**:
   - Install `cloudflared` on your server: `winget install cloudflare.cloudflared`
   - Run `cloudflared tunnel login`
   - Run `cloudflared tunnel create bizlyft`
   - Configure tunnel to route `bizlyft.duckdns.org` → `localhost:80` (IIS)
   - This gives you free SSL automatically

**OR add SSL with win-acme (simpler):**
1. Download `win-acme` from `github.com/win-acme/win-acme`
2. Run `wacs.exe` → select your IIS site → it auto-generates Let's Encrypt certificates
3. Auto-renews every 60 days

### DuckDNS vs Vercel (Split Architecture)

| | **DuckDNS (All on server)** | **Vercel + Server** |
|-|----------------------------|---------------------|
| **URL** | `bizlyft.duckdns.org` | `bizlyft-erp.vercel.app` |
| **Professional look** | Decent | Better |
| **Setup time** | 30 min | 2-3 hours |
| **DB latency** | ~1ms (local) | ~50-200ms (remote) |
| **Report printing** | Fast (local .NET) | Slower (Vercel → server → back) |
| **Server goes down** | Everything down | Everything down (DB is there) |
| **Internet drops** | Everything down | Everything down |
| **Auto-deploy on push** | No (manual) | Yes |
| **Global CDN** | No | Yes (static assets) |
| **Code changes** | Zero | Prisma remote URL, expose port 1433, CORS |
| **Security** | Server behind Cloudflare | SQL Server exposed to internet |
| **Maintenance** | One machine | Two environments |
| **Cost** | ₹0 | ₹0 |

**Verdict**: DuckDNS wins for simplicity and performance. Vercel adds complexity and latency with no real gain when the server is the single point of failure either way. When ready to look professional, buy `bizlyft.in` (~₹300/year) — works with either setup.

### Other Free Domain Options
| Service | URL Format | Notes |
|---------|-----------|-------|
| **sslip.io** | `bizlyft.YOUR_IP.sslip.io` | Instant, no signup — IP is in the URL |
| **nip.io** | `bizlyft.YOUR_IP.nip.io` | Same concept, no signup |
| **No-IP** | `bizlyft.ddns.net` | Free, must confirm every 30 days |
| **FreeDNS** | `bizlyft.mooo.com` | Community-run, large domain selection |

**Cloudflare Pages** (`yourapp.pages.dev`) is free hosting + free subdomain, but serverless-only — cannot run SQL Server or .NET. Use Cloudflare as the **proxy layer** (DNS + SSL + CDN) in front of your server, not as the host.

**Coolify** gives a free `*.sslip.io` domain but only for Docker containers managed by Coolify — not usable as a standalone domain for IIS.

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
| 2026-12-17 | DuckDNS over Vercel split for self-hosted | All-on-server is simpler, faster (local DB), more secure (no exposed SQL port); Vercel split adds latency and complexity for no gain when server is single point of failure |
| 2026-12-17 | Ruled out Coolify domain for IIS | Coolify domains only work for Docker containers inside Coolify, not as standalone DNS for IIS |
| 2026-12-17 | Ruled out Netlify/Render for SQL Server + Crystal Reports | Serverless-only platforms cannot run .NET or SQL Server; can only host frontend |
