# KejaLens™ — Development Monorepo

**Find. Rent. Buy. Invest. See Property Clearly.**
Designed by Ellines Tech · Domain: kejalens.ellines.co.ke

---

## Prerequisites

| Tool | Minimum version |
|------|----------------|
| Node.js | 20 LTS (22 LTS recommended) |
| npm | 10+ |
| Docker Engine + Compose plugin | latest stable |

---

## Repository layout

```
./                       # repo root — npm workspace root
├── apps/
│   ├── web/          # Next.js 15 + React 19 public marketplace
│   └── api/          # NestJS 10 + Fastify REST API
├── database/
│   ├── schema.prisma # Prisma schema (source of truth for DB shape)
│   └── migrations/   # Prisma migration files (generated)
├── docs/             # Architecture, setup and decision records
├── pnpm-workspace.yaml # pnpm workspace + dependency build approvals
├── wrangler.json / wrangler.toml # Cloudflare Pages deploy configs (repo root)
├── docker-compose.yml          # PostgreSQL + Meilisearch
├── docker-compose.override.yml # Adminer DB UI (dev only)
├── .env.example                # Variable reference — commit this
└── tsconfig.base.json          # Shared strict TypeScript settings
```

---

## First-time setup

```bash
# 1. Clone and enter the repo
git clone <repo-url>
cd KejaLens

# 2. Copy environment template
cp .env.example .env.development

# 3. Install all workspace dependencies
npm install

# 4. Start local infrastructure (Postgres + Meilisearch + Adminer)
docker compose up -d

# 5. Generate Prisma client (loads .env.development automatically)
npm run prisma:generate

# 6. Apply database migrations (loads .env.development automatically)
npm run prisma:migrate

# Check migration state at any time
npm run prisma:migrate:status
```

Notes:
- The npm scripts above load `.env.development` via `dotenv-cli`, so no manual `export` is needed.
- Plain `npx prisma ...` invocations still read env vars from the process environment; export them first (`export $(cat .env.development | xargs)`) if you use them.
- `.env.development` also carries `INTERNAL_API_TOKEN` (local dev value `kejalens_local_dev_internal`), used by the API's internal write guard; it is a dev convenience, not a production credential.

See [docs/SETUP.md](docs/SETUP.md) for a detailed first-contributor guide.

---

## Running the apps

```bash
# Both apps in parallel (web on :3000, API on :4000)
npm run dev

# Web app only
npm run dev -w @kejalens/web

# API only
npm run start:dev -w @kejalens/api
```

Endpoints:
- Web: http://localhost:3000
- API health: http://localhost:4000/api/v1/health
- API DB health: http://localhost:4000/api/v1/health/db
- API search health: http://localhost:4000/api/v1/health/search
- Adminer (DB UI): http://localhost:8080

---

## Running tests

```bash
# All tests (API Jest + Web Vitest)
npm test

# API tests only
npm test -w @kejalens/api

# Web tests only
npm test -w @kejalens/web
```

---

## Code quality

```bash
# Lint (zero warnings enforced)
npm run lint

# Auto-fix lint issues
npm run lint:fix

# Type-check both apps
npm run type-check

# Format all source files
npm run format
```

---

## Building for production

```bash
npm run build
```

Output: `apps/web/out/` (static export for Cloudflare Pages) and `apps/api/dist/`.

The web workspace build — `npm run build -w @kejalens/web` — produces the
static export in `apps/web/out`, which is the directory Cloudflare Pages
publishes. Deployment happens on push to `main` through Cloudflare's Git
integration (build command `npm run build -w @kejalens/web`, output directory
`apps/web/out`). The root `wrangler.json` / `wrangler.toml` are Pages configs
declaring `pages_build_output_dir = "apps/web/out"`, matching the dashboard
output directory; there are no GitHub Actions workflows.

---

## Docker infrastructure

```bash
# Start all services
docker compose up -d

# Stop all services
docker compose down

# Destroy volumes (wipes DB and search data)
docker compose down -v
```

Services:
| Service | Port | Description |
|---------|------|-------------|
| PostgreSQL 16 + PostGIS | 5432 | Primary database |
| Meilisearch v1.12 | 7700 | Search index |
| Adminer 4.8.1 | 8080 | DB admin UI (dev only) |

---

## Important restrictions

- Do not add real customer data or production secrets to this repository.
- Do not enable rent/deposit collection, property negotiation, estate agency, property management, or conveyancing in Stage 1.
- Verification labels must describe exactly what was checked; they do not prove ownership or title.
- Integrations such as M-Pesa, maps, email/SMS and object storage are not yet selected.
- Before production: complete security review, Kenyan legal review, ODPC privacy assessment, operational readiness, and deployment hardening.
# KejaLens
