# KejaLens — Cloudflare Architecture Recommendation

**Date:** 2025  
**Recommendation:** Option A — NestJS independently hosted, Cloudflare Pages for frontend

---

## Options Evaluated

### A. NestJS independently hosted (Railway/Render/Fly.io free tier)
NestJS runs on a standard Node.js host. The Next.js frontend is deployed to Cloudflare Pages via the existing Git integration. The API is accessed directly by the frontend over HTTPS. Database is PostgreSQL (Neon, Supabase, or Railway-managed). Meilisearch is self-hosted or cloud-managed (Meilisearch Cloud).

### B. Rewrite backend to Cloudflare Workers (Hono or itty-router)
Complete rewrite of all NestJS business logic to a Cloudflare Worker. Use Cloudflare D1 as the database (SQLite-based). Meilisearch replaced with Cloudflare Vectorize or dropped.

### C. Thin Cloudflare Worker proxy between frontend and NestJS
A lightweight Cloudflare Worker sits in front of the NestJS API and proxies requests. NestJS continues to run on a separate host unchanged. The Worker adds edge-level auth checks or rate limiting if needed.

---

## Comparison

| Dimension | A: NestJS on Railway/Render | B: Workers Rewrite | C: Worker Proxy |
|---|---|---|---|
| **Compatibility with existing code** | Full — zero changes to business logic | Complete rewrite — 20+ modules, 30+ services | Zero changes to NestJS; only a thin proxy layer added |
| **Security** | Standard HTTPS, session cookies work as-is, argon2id hashing runs on Node.js | Workers runtime lacks `crypto.subtle` for argon2id — needs WASM; session model must be redesigned; argon2 on Workers is an open problem | Same security posture as the existing NestJS; Worker can add IP-level rate limiting |
| **Performance** | API latency depends on host region (single region); typical p95 < 150 ms on Render/Railway | Worker runs at Cloudflare edge globally; but D1 is a single-region SQLite — write latency from non-primary regions is worse than a co-located Postgres | Adds ~5–10 ms proxy overhead at the edge; NestJS latency unchanged |
| **Maintenance** | One codebase to maintain; NestJS ecosystem, existing tests, no new framework | Two codebases if proxy layer added; Hono is small but the entire auth/listing/verification surface must be reproduced | Two deployables (Worker + NestJS) but NestJS carries all logic; proxy is trivially thin |
| **Cost (free tier)** | Railway: $5/month developer plan after 500 hrs free. Render: free tier sleeps after 15 min inactivity (bad for API). Fly.io: 3 shared-cpu-1x VMs free, 160 GB egress/month. **Fly.io free tier is fully viable** | Cloudflare Workers free: 100k req/day. D1 free: 5 million row reads/day, 100k writes/day. Meilisearch not available on Workers — alternative search adds cost | Same as option A for NestJS host; Worker free tier (100k req/day) is more than enough for a proxy |
| **Free-tier sustainability** | Fly.io free tier handles typical early-stage traffic (< 50k req/day) indefinitely. No sleep penalty. | D1 write quota (100k/day) is tight for a marketplace with active listings creation + audit events. Would hit limits quickly at modest scale | Same as A |
| **Future Android app** | REST API over HTTPS — identical experience from any client. Session cookies still work from mobile with `credentials: 'include'`. Bearer token path in `SessionGuard` works natively from an Android HTTP client | Same REST interface shape, different host | Same REST interface — Android connects directly to NestJS as today |
| **Migration effort** | Zero — deploy what exists | Months — full rewrite, new DB schema (SQLite ≠ PostgreSQL), lose PostGIS proximity search, lose argon2id without WASM bundling | Days — write a ~50-line Cloudflare Worker that proxies to the NestJS host |
| **PostGIS / spatial queries** | Fully supported on Postgres | D1 (SQLite) has no PostGIS; proximity search would need a workaround (Cloudflare Vectorize for coordinates, or drop the feature) | Unaffected — NestJS handles spatial queries |

---

## Recommendation: **Option A**

Deploy NestJS on **Fly.io** (free tier: 3 shared-cpu-1x machines, persistent volumes, no sleep). Keep Cloudflare Pages for the Next.js frontend via the existing Git push integration.

**Rationale:**

1. **Zero rewrite cost.** The codebase has 20+ modules, argon2id password hashing, PostGIS proximity search, AES-256-GCM document encryption, and a full session model. Rewriting it (B) would take months and introduce regression risk. A proxy layer (C) adds an extra network hop and an additional deployment artifact for no benefit over direct hosting.

2. **PostGIS is a first-class feature.** The listings search combines Meilisearch (relevance) with PostgreSQL PostGIS `ST_DWithin` proximity filtering. This architecture cannot be reproduced on D1/SQLite. Dropping it would degrade the product.

3. **argon2id requires Node.js.** `@node-rs/argon2` is a native Node.js binding. Cloudflare Workers run V8 isolates without Node.js APIs. Porting argon2 to Workers requires a WASM build that is not currently available as a maintained package, adding significant maintenance burden.

4. **Fly.io free tier is production-viable.** Unlike Render's free tier (which sleeps after 15 minutes of inactivity, catastrophic for an API), Fly.io free machines stay running. The 160 GB egress/month is sufficient for early-stage traffic.

5. **Android compatibility is identical.** The existing REST API + bearer token / HttpOnly cookie architecture works from Android native HTTP clients (OkHttp, Retrofit) without modification.

6. **Incremental path to Cloudflare.** If Cloudflare becomes a hard requirement later, Option C (a thin Worker proxy) can be added with one week of work, without touching any NestJS code.

---

## Deployment Steps (Option A)

1. Install Fly CLI: `curl -L https://fly.io/install.sh | sh`
2. `fly auth login`
3. From `apps/api/`: `fly launch` — select a region close to Kenya (e.g. `jnb` Johannesburg or `fra` Frankfurt)
4. Set secrets: `fly secrets set DATABASE_URL=... SESSION_SECRET=... DOCUMENT_ENCRYPTION_KEY=... MEILISEARCH_HOST=... MEILISEARCH_MASTER_KEY=... WEB_ORIGIN=https://kejalens.ellines.co.ke`
5. Set `fly secrets set RESEND_API_KEY=...` once an email provider is wired
6. For PostgreSQL: use Neon (serverless Postgres with PostGIS, generous free tier) or attach a Fly Postgres cluster with PostGIS extension enabled
7. For Meilisearch: Meilisearch Cloud free tier (100k documents) or a second Fly.io machine
8. Set `NEXT_PUBLIC_API_URL=https://<fly-app-name>.fly.dev/api/v1` in Cloudflare Pages environment variables and trigger a rebuild
9. Update `WEB_ORIGIN` CORS setting to `https://kejalens.ellines.co.ke` once the domain is verified

---

## Cost Estimate (steady-state, early stage)

| Service | Cost |
|---|---|
| Fly.io (NestJS API) | $0 on free tier (3 machines, < 160 GB/mo egress) |
| Neon PostgreSQL | $0 on free tier (0.5 GB storage, 10 GB egress/mo) |
| Meilisearch Cloud | $0 on free tier (< 100k documents) |
| Cloudflare Pages | $0 (unlimited sites, 500 builds/month) |
| **Total** | **$0/month** until traffic outgrows free tiers |

Free tiers become insufficient when: listings exceed 100k documents (Meilisearch), DB exceeds 500 MB (Neon), or egress exceeds 160 GB/month (Fly.io). At that scale, revenue from subscriptions should cover infrastructure costs.
