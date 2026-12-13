# Open Decisions — Do Not Guess

## Decisions made in Milestone 0

| Decision | Choice | Rationale |
|----------|--------|-----------|
| Package manager | npm workspaces | Already in starter; no Turbo added (not in starter) |
| Monorepo orchestration | `concurrently` | Lightweight, no build cache needed at this stage |
| ORM | Prisma 6 | Type-safe, good PostGIS compatibility via raw SQL escape hatch |
| API transport | NestJS + Fastify | Faster than Express; already in starter |
| Env validation | Zod | Schema-first, fail-fast, clear error messages |
| API tests | Jest + ts-jest | Standard NestJS ecosystem choice |
| Web tests | Vitest + Testing Library | Faster than Jest for Vite-based toolchains; native ESM |
| Linter | ESLint 8 + @typescript-eslint | Established; ESLint 9 flat-config migration deferred |
| Formatter | Prettier | Uncontroversial; consistent with most TS projects |
| DB admin UI | Adminer (docker-compose.override.yml) | Lightweight, zero config, dev-only |
| PostGIS spatial columns | Explicit SQL migrations | Prisma DSL cannot express geography/GIST index types |

## Still unselected

- **Media/object storage**: provider and image transformation service not chosen.
- **Maps/geocoding**: provider and licensing model not chosen.
- **Email, SMS, push notifications**: providers not chosen; interfaces defined as neutral adapters.
- **Payment provider**: not chosen; payment features excluded from Stage 1.
- **Hosting target**: Docker workload destination and production database host not decided.
- **Authentication strategy**: secure cookie sessions recommended for evaluation; final choice deferred.
- **Analytics and error monitoring**: vendors not chosen.
- **Search index strategy**: Meilisearch sync mechanism (webhook vs. queue vs. cron) not designed yet.

## Legal and compliance (before production)

- Confirm legal contracting entity and jurisdiction.
- Complete ODPC registration obligations (Kenya Data Protection Act).
- Define privacy roles, retention schedule, and consent flows.
- Review terms of service and listing rules with Kenyan counsel.
- Confirm scope of any regulated estate-agency activity with Kenyan counsel.
- Complete security review before any public traffic.
