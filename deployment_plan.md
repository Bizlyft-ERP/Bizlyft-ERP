# 53 ERP — Deployment Plan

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

## Production Scaling Path

When the app outgrows free tiers:

| Stage | Hosting | Database | Est. Cost |
|-------|---------|----------|-----------|
| MVP / Demo | Vercel Free | Turso Free (3 tenants) | $0/month |
| Early customers (10-20) | Vercel Pro | Turso Scaler | ~$20-40/month |
| Growth (50+ tenants) | Vercel Pro | Supabase / PlanetScale | ~$50-100/month |
| Scale (200+ tenants) | Railway / Fly.io | Dedicated PostgreSQL | ~$100-300/month |

---

## Decision Log

| Date | Decision | Reason |
|------|----------|--------|
| 2026-12-11 | Vercel + Turso as primary deployment target | Both free with no credit card; Turso is SQLite-compatible minimizing migration; Vercel is the native Next.js platform |
| 2026-12-11 | Ruled out Firebase | NoSQL (Firestore) incompatible with relational ERP schema; would require full backend rewrite |
| 2026-12-11 | Ruled out Railway / Fly.io for MVP | Credit card required despite free tiers |
| 2026-12-11 | Turso over Neon for database | Turso is SQLite-compatible (closer to current stack); Neon is PostgreSQL (larger migration) |
