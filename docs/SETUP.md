# KejaLens™ — First-Contributor Setup Guide

This guide walks through every step needed to get a fully working local development environment from a clean machine.

---

## 1. Install prerequisites

### Node.js

Install Node.js 20 LTS or 22 LTS via [nvm](https://github.com/nvm-sh/nvm) (recommended):

```bash
nvm install 22
nvm use 22
node --version   # v22.x.x
npm --version    # 10.x.x
```

### Docker

Install [Docker Desktop](https://www.docker.com/products/docker-desktop/) (macOS/Windows) or the Docker Engine + Compose plugin (Linux). Verify:

```bash
docker --version
docker compose version
```

---

## 2. Clone and enter the repo

```bash
git clone <repo-url>
cd KejaLens
git checkout milestone/0-foundation
```

---

## 3. Configure environment variables

```bash
cp .env.example .env.development
```

`.env.development` already contains safe defaults for local development. No secrets — do not change the placeholder values to real production credentials.

The variables used:

| Variable | Purpose | Default |
|----------|---------|---------|
| `NODE_ENV` | Runtime environment | `development` |
| `API_PORT` | NestJS listen port | `4000` |
| `DATABASE_URL` | Prisma connection string | points to Docker Postgres |
| `MEILISEARCH_HOST` | Meilisearch base URL | `http://localhost:7700` |
| `MEILISEARCH_MASTER_KEY` | Meilisearch auth key | `change_this_local_dev_key` |
| `WEB_ORIGIN` | Allowed CORS origin for the API | `http://localhost:3000` |
| `INTERNAL_API_TOKEN` | Shared token for the API's internal write guard (`x-internal-token` header) | `kejalens_local_dev_internal` |

Both apps validate these at startup using Zod and will fail fast with a clear error if a required variable is missing. The npm scripts below load `.env.development` through `dotenv-cli`, so nothing needs to be exported manually.

---

## 4. Install npm workspace dependencies

```bash
npm install
```

This installs all packages for the root, `apps/web`, and `apps/api` in a single step.

---

## 5. Start Docker infrastructure

```bash
docker compose up -d
```

This starts:
- **PostgreSQL 16 + PostGIS** on port 5432
- **Meilisearch v1.12** on port 7700
- **Adminer** (DB admin UI) on port 8080

Wait for Postgres to be healthy before proceeding:

```bash
docker compose ps   # check STATUS is "healthy" for postgres
```

---

## 6. Generate the Prisma client

```bash
npm run prisma:generate
```

This generates the TypeScript client into `node_modules/@prisma/client`. The script loads `.env.development` via `dotenv-cli`, so `DATABASE_URL` is available without any manual export.

---

## 7. Apply database migrations

```bash
npm run prisma:migrate           # prisma migrate dev — creates/applies migrations
npm run prisma:migrate:status    # prisma migrate status — shows applied migrations
```

These load `.env.development` via `dotenv-cli` as well. They create the `User` and `Listing` tables, their indexes, the `latitude`/`longitude` decimal columns, and the PostGIS `geography(Point,4326)` `location` column with its GiST index. Migration files are saved to `database/migrations/`.

Plain `npx prisma ...` commands still read env vars from the process environment; if you use them instead of the npm scripts, export the vars first (`export $(cat .env.development | xargs)`).

---

## 8. Run the apps

```bash
npm run dev
```

| App | URL |
|-----|-----|
| Web (Next.js) | http://localhost:3000 |
| API (NestJS) | http://localhost:4000/api/v1 |
| API health | http://localhost:4000/api/v1/health |
| API DB health | http://localhost:4000/api/v1/health/db |
| API search health | http://localhost:4000/api/v1/health/search |
| Adminer | http://localhost:8080 |

For Adminer, use:
- System: PostgreSQL
- Server: `postgres` (Docker service name) — or `localhost` from outside Docker
- Username: `kejalens`
- Password: `kejalens_dev_only`
- Database: `kejalens`

---

## 9. Run tests

```bash
npm test
```

---

## 10. Verify everything

```bash
npm run type-check   # TypeScript — zero errors expected
npm run lint         # ESLint — zero warnings expected
npm run build        # Production build — must succeed
npm test             # All tests — must pass
```

---

## Troubleshooting

**`DATABASE_URL` validation error at API startup**
- Make sure `.env.development` is present and `DATABASE_URL` is set.
- The API's `start:dev`/`start` scripts and all root prisma scripts load `.env.development` via `dotenv-cli` automatically. Only if you launch the process some other way (e.g. plain `npx prisma ...`) do you need to export the vars: `export $(cat .env.development | xargs)`.

**`prisma generate` fails**
- Ensure `prisma` and `@prisma/client` are installed: `npm install`.
- If engines fail to download, check your network or proxy settings.

**Docker Postgres not ready**
- Run `docker compose logs postgres` to inspect startup errors.
- The healthcheck retries 10 times at 5-second intervals; wait at least 50 seconds after `docker compose up`.

**Port already in use**
- Another process is using 3000, 4000, 5432, 7700, or 8080.
- Find and stop it, or change the port in `.env.development` and restart.
