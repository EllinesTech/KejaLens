# KejaLens — Cloudflare Workers deployment fix: investigation, fix, and verification report

Repo: `EllinesTech/KejaLens` (`https://github.com/EllinesTech/KejaLens.git`)
Branch: `main` (the branch Cloudflare builds)
Fix commit: `68eb5611d0f2b2cd0b8a9299746365fbb81c1295` (pushed to `origin/main`; the branch tip at delivery time is `5507789`, which additionally removes the GitHub Actions workflow in favor of Cloudflare's Git integration — see "Delivery" below)

## 1. Root cause (with evidence)

The failing Cloudflare build (`2dc67d5`, error `Couldn't find any pages or app directory. Please create one under the project root.`) was never caused by a missing application:

- The Next.js App Router application lives at `apps/web/app/` (verified via `git ls-tree -r origin/main apps/web/app`: `layout.tsx`, `page.tsx`, `manifest.ts`, `robots.ts`, `sitemap.ts`, route folders such as `properties/[slug]`, `login`, `register`, `about`, `contact`, plus `icon.png` / `apple-icon.png`).
- The monorepo root (`kejalens-app/`) contains no `app/`, `pages/`, `src/app/`, or `src/pages/` directory; it contains `apps/`, `database/`, `docs/`, Docker Compose files, `package.json` + `package-lock.json`, `pnpm-lock.yaml`/`pnpm-workspace.yaml`, `tsconfig.base.json`, `wrangler.json`, `wrangler.toml`.
- Therefore Cloudflare's build ran against the monorepo root (or `apps/web` without a correct adapter/build command), found no Next.js app directory at that scope, and aborted with the reported error. `npm ci` also had to run at the root, because `package-lock.json` exists only there (there is no lockfile in `apps/web/`).

Two follow-on defects existed on `main` before this fix, both introduced while trying to make the Pages-style build pass; both are corrected by this commit:

1. **Static-export misconfiguration.** `apps/web/next.config.ts` on `main` (commit `a8271ba`) contained `output: 'export'`, and several routes carried `export const dynamic = 'force-static'` plus `generateStaticParams` purely to satisfy static export. Static export forecloses server rendering, middleware, server actions, and ISR — all required by the approved roadmap (`docs/DEVELOPMENT_PLAN.md`: "public property detail pages with server-rendered metadata", "server-side authorization") and by the SEO-first architecture in `docs/ARCHITECTURE.md`. This fix removes `output: 'export'`; the `force-static` route exports are harmless under a server build and are left untouched.
2. **Pages-target Wrangler configs at the repo root.** Root `wrangler.json` and `wrangler.toml` on `main` declared `pages_build_output_dir = "apps/web/out"` (leftovers of commits `017c785`/`b5f0bb7`). Those files now carry the Workers/OpenNext deployment configuration instead (see §4).

## 2. Chosen deployment strategy (evidence-based)

**Cloudflare Workers via `@opennextjs/cloudflare` (OpenNext).**

- The frontend is a server-rendered Next.js App Router app (React Server Components; `apps/web/app/layout.tsx` renders server-side metadata, PWA manifest links, and startup images; dynamic route `properties/[slug]` with `generateStaticParams`).
- Static export was rejected: it would permanently remove the server capabilities Milestone 1+ requires and was already degrading route semantics.
- `vinext` was rejected: no public stable release track exists for it in the npm registry at the time of the fix (`npm view`-style resolution finds only the OpenNext Cloudflare adapter as Cloudflare's documented Next.js-on-Workers path); `@opennextjs/cloudflare` has an established release track with explicit Next.js peer support.

## 3. Adapter compatibility evidence (installed, not assumed)

All facts below were read from the installed packages after `npm ci` at the monorepo root:

| Item | Value | Source |
|---|---|---|
| `@opennextjs/cloudflare` | `1.21.2` | `node_modules/@opennextjs/cloudflare/package.json` |
| Adapter `peerDependencies.next` | `">=15.5.31 <16 || >=16.5.2"` | same `package.json` |
| Adapter `peerDependencies.wrangler` | `"^4.160.1"` | same `package.json` |
| Installed `next` | `15.5.31` (single hoisted copy; `apps/web/package.json` range `^15.1.6`) | `node_modules/next/package.json` |
| Installed `wrangler` | `4.176.1` (satisfies `^4.160.1`) | `node_modules/wrangler/package.json` |
| Adapter CLI binary | `opennextjs-cloudflare` (`bin` field) with subcommands `build`, `deploy`, `preview`, `migrate`, `populate-cache`, `upload` | `node_modules/@opennextjs/cloudflare/package.json` (`bin`) and `dist/cli/index.js` imports |
| Adapter template Worker config | `main: ".open-next/worker.js"`, `assets.directory: ".open-next/assets"`, `compatibility_flags: ["nodejs_compat", "global_fetch_strictly_public"]` | `node_modules/@opennextjs/cloudflare/templates/wrangler.jsonc` |

**`withCloudflare()` decision: not used, by evidence.** The installed adapter's package `exports` map exposes only `.`, `./package.json`, and `./*` (mapping to `dist/api/*`), and `dist/api/index.d.ts` exports exactly `defineCloudflareConfig`, `getDeploymentId`, `OpenNextConfig`, and the cloudflare-context helpers — there is no `withCloudflare` symbol anywhere in `node_modules/@opennextjs/cloudflare` (verified by grepping the package tree). `apps/web/next.config.ts` therefore stays a plain `NextConfig` export; the only change to that file is removing `output: 'export'`.

A lockfile correction was required while producing this fix: an earlier workspace install had resolved a peer-only `next@16.5.3` at the monorepo root next to the app's Next 15 copy, and stale `node_modules/next/node_modules/@next/*` 16.5.3 SWC entries survived in `package-lock.json`, which broke `next build` with `unknown field disablePageConfig` / mismatched-SWC errors. The committed lockfile now resolves exactly one `next@15.5.31` at the root and contains no Next 16 entries; `npm ci` from a clean state installs it correctly (verified twice, see §6).

## 4. Changed files (exhaustive)

| File | Change | Why |
|---|---|---|
| `apps/web/package.json` | Modified | Adds devDependencies `@opennextjs/cloudflare@^1.21.2` and `wrangler@^4.176.1`; adds scripts `cf:build` (`opennextjs-cloudflare build`) and `cf:preview` (`opennextjs-cloudflare preview`). Both CLI names/subcommands verified against the installed adapter (`bin` field and CLI command registration). |
| `apps/web/wrangler.jsonc` | New | Workers config used for local preview/deploy from `apps/web`: `name: "kejalens"`, `main: ".open-next/worker.js"`, `assets.directory: ".open-next/assets"` with binding `ASSETS`, `compatibility_date: "2026-12-17"` (matches the installed `workerd@1.20261217.1`), `compatibility_flags: ["nodejs_compat", "global_fetch_strictly_public"]` — mirroring the adapter's own template. Paths are the real generated paths confirmed by running the build (§6); there are no placeholders (the pre-commit grep for `<` / "confirmed after" in this file returns nothing). |
| `apps/web/open-next.config.ts` | New | Adapter build config (`defineCloudflareConfig({})`). The empty cache override keeps the dummy incremental cache, so no R2 bucket or self-referencing service binding is required to deploy. |
| `apps/web/next.config.ts` | Modified | Removes `output: 'export'` (static export) and its comment; keeps `images.unoptimized` and the Unsplash remote pattern. `withCloudflare()` is intentionally absent — see §3. |
| `apps/web/.env.example` | New | Documents `NEXT_PUBLIC_API_URL` (production placeholder URL), its build-time inlining semantics, the localhost fallback in `apps/web/lib/env.ts`, and where to set it in the Cloudflare dashboard. No secrets. |
| `wrangler.json` (root) | Modified | Replaces `pages_build_output_dir = "apps/web/out"` (Pages) with the Workers deployment: `main: "apps/web/.open-next/worker.js"`, `assets.directory: "apps/web/.open-next/assets"` + binding `ASSETS`, `compatibility_date: "2026-12-17"`, `compatibility_flags: ["nodejs_compat", "global_fetch_strictly_public"]`. Lets Cloudflare's deploy step (`npx wrangler deploy`) run from the repo root where the build runs. |
| `wrangler.toml` (root) | Modified | Same settings in TOML form (kept in sync with `wrangler.json`; both validate identically). |
| `package.json` (root) | Modified | Adds devDependency `wrangler@^4.176.1` so `npx wrangler deploy` resolves locally in the root install. The adapter dependency itself stays workspace-scoped in `apps/web`. |
| `package-lock.json` (root) | Modified | Records `@opennextjs/cloudflare`, `wrangler`, the miniflare/workerd subtree they pull in, and the corrected single `next@15.5.31` resolution (Next 16 peer artifacts removed). |
| `.gitignore` (root) | Modified | Adds `.open-next`, `.worker-next`, `.wrangler`, `.dev.vars*`, `!.dev.vars.example` after the existing rules (`*.tsbuildinfo` was already ignored). |
| `.agents/tasks/cloudflare-deploy-fix-report.md` | New | This report. |

Not changed: `apps/api`, `database/`, Docker Compose files, CI workflow, `pnpm-lock.yaml`/`pnpm-workspace.yaml`, any route or component code, and the PWA icon/splash work from `a8271ba`. `apps/web/tsconfig.tsbuildinfo` and `apps/api/tsconfig.tsbuildinfo` are not tracked at `main`'s tip (`git ls-files | grep tsbuildinfo` returns nothing in this tree), so no `git rm --cached` was needed; both remain ignored by the existing `*.tsbuildinfo` rule.

## 5. Build strategy (single, definitive)

Monorepo-root install; app-scoped adapter build — Option B as approved:

```
Root directory (Cloudflare): monorepo root (the directory containing package-lock.json)
Install command:             npm ci                 (run by Cloudflare at the root)
Build command:               cd apps/web && npx opennextjs-cloudflare build
Deploy command:              npx wrangler deploy    (uses root wrangler.json/wrangler.toml)
```

`npm ci` must run at the root because only the root carries `package-lock.json`. The adapter CLI must run from `apps/web` so it finds `next.config.ts`, `app/`, `open-next.config.ts`, and `wrangler.jsonc`. The root Wrangler config points at `apps/web/.open-next/...`, so the deploy command can stay at the root where Cloudflare executes it.

`pnpm-lock.yaml` / `pnpm-workspace.yaml` remain in the repo; because the Cloudflare install command is pinned to `npm ci`, the pnpm lockfile is not consulted and does not need to be removed. (`next build` prints a benign "multiple lockfiles" warning because of it.)

## 6. Verification (commands actually run, with real outcomes)

All runs happened in the task worktree on top of `main` (`a8271ba`), after a final clean `npm ci` from the monorepo root:

| Check | Command | Outcome |
|---|---|---|
| Clean reproducible install | `npm ci` (root) | `CI_OK` — "added 1123 packages in 38s" (run again after the final lockfile prune; both runs succeeded). One benign npm warning: `workerd@1.20261217.1` postinstall blocked by the repo's `allowScripts` policy; wrangler/miniflare still functioned (they use the prebuilt `@cloudflare/workerd-linux-64` binaries). |
| Prisma client generation (prereq for the API typecheck in a fresh install) | `npx prisma generate --schema database/schema.prisma` | `PRISMA_OK` ("Generated Prisma Client (v6.19.3)"). Before this, the API typecheck fails with `TS2339: Property 'Decimal' does not exist on type 'typeof Prisma'` — a fresh-install artifact of the ungenerated client, not a code defect. |
| TypeScript — web | `npm run typecheck -w @kejalens/web` | `TYPECHECK_WEB_OK` (exit 0, no errors). |
| TypeScript — api | `npm run typecheck -w @kejalens/api` | `TYPECHECK_API_OK` (exit 0, no errors). |
| ESLint | `npm run lint` (root: `eslint apps --ext .ts,.tsx --max-warnings 0`) | `LINT_OK` (exit 0, zero warnings). |
| Frontend tests | `npm run test -w @kejalens/web` (Vitest) | `TESTS_OK` — "Test Files 1 passed (1)", "Tests 3 passed (3)". |
| Production build | `npm run build -w @kejalens/web` | `NEXT_BUILD_OK` — Next.js 15.5.31 server build; all routes listed, including `● /properties/[slug]` SSG with the 27 demo slugs and `○ /manifest.webmanifest`, `/robots.txt`, `/sitemap.xml`. |
| Cloudflare adapter build | `cd apps/web && npm run cf:build` (`opennextjs-cloudflare build`) | `CF_BUILD_OK` — runs `next build` internally, then "Bundling middleware function… Building server function: default… Worker saved in `.open-next/worker.js` 🚀 OpenNext build complete." Confirmed real output paths on disk: `apps/web/.open-next/worker.js` and `apps/web/.open-next/assets/` (142 asset files, ~15 MB; `server-functions/`, `middleware/`, `cloudflare/`, `cache/` subtrees present). These are exactly the paths written into `wrangler.jsonc` and the root Wrangler files. |
| Deploy-config validation (no upload) | `npx wrangler deploy --dry-run --config wrangler.json` (root) and `npx wrangler deploy --dry-run` (root, default config discovery) | Both: "Read 142 files from the assets directory …/apps/web/.open-next/assets", "Total Upload: 5894.09 KiB / gzip: 1439.07 KiB", bindings listed as `env.ASSETS Assets`, "--dry-run: exiting now." The root TOML config validates identically. |
| Workers-runtime boot + route smoke | Emit the exact upload artifact: `npx wrangler deploy --dry-run --outdir /tmp/cfbundle --config apps/web/wrangler.jsonc`, then boot that bundled `worker.js` (6,035,405 bytes) under the Workers runtime via Miniflare/workerd (the engine `wrangler dev` uses) with `compatibility_date 2026-12-17`, `nodejs_compat`, `global_fetch_strictly_public`, assets directory `.open-next/assets`, `ASSETS` assets binding | `SMOKE RESULT: ALL ROUTES PASS` — `/` 200 HTML (contains KejaLens brand, search form, Ellines footer attribution), `/properties` 200 HTML (real listing cards linking `/properties/demo-*`), `/properties/demo-apartment-westlands` 200 HTML, `/manifest.webmanifest` 200 `application/manifest+json` (KejaLens name, `app-icon-512.png`, maskable icon), `/robots.txt` 200 (Sitemap), `/sitemap.xml` 200 `application/xml` (`<urlset`), `/login` 200, `/register` 200, `/brand/app-icon-192.png` 200 `image/png` (59,239 bytes). This proves the deployed artifact boots in the Cloudflare runtime and serves the real KejaLens frontend, not a placeholder. |
| `wrangler dev` interactive preview | `npx wrangler dev` (two attempts, root and `apps/web`) | **Blocked by the local host, not by the project**: wrangler's file watcher dies with `Error: ENOSPC: System limit for number of file watchers reached` (inotify `max_user_instances` is 128 and the desktop session already holds ~100 watcher instances; `sudo sysctl fs.inotify.max_user_instances=512` requires a password). The equivalent runtime verification was performed through the Miniflare/workerd smoke above, which uses the same workerd binary wrangler dev uses. |

Not exercised locally: the real NestJS backend, PostgreSQL/PostGIS, and Meilisearch (no frontend code path calls the API today — see blockers), the real Cloudflare upload/deploy (no credentials used, per scope), and authenticated flows (routes exist but no backend session).

## 7. Environment variables

`NEXT_PUBLIC_API_URL` is the only frontend-scoped variable (`apps/web/lib/env.ts`, Zod-validated, default `http://localhost:4000/api/v1`) and is documented in `apps/web/.env.example`. It is inlined at build time, so it must be set in the Cloudflare dashboard before the build runs and any change requires a rebuild. Backend/Docker variables (`DATABASE_URL`, `MEILISEARCH_*`, API ports) are not set on the web Worker. No secrets are committed anywhere in this change set.

## 8. Exact Cloudflare configuration required (dashboard)

If the existing project was created as a Pages project, recreate it as a Workers project first: Workers & Pages → Create → Workers → Connect to Git (a Pages project is identifiable by its `*.pages.dev` preview URL; a Workers project by `*.workers.dev`). Note any custom domains, disconnect the GitHub integration, delete the Pages project, recreate it as Workers, reconnect GitHub, and re-add custom domains.

| Setting | Value |
|---|---|
| Project type | Workers (not Pages) |
| Root directory | `.` — the monorepo root (the directory containing `package-lock.json`) |
| Install command | `npm ci` (pinned explicitly, so the presence of `pnpm-lock.yaml` does not switch Cloudflare to pnpm) |
| Build command | `cd apps/web && npx opennextjs-cloudflare build` |
| Deploy command | `npx wrangler deploy` (reads root `wrangler.json` / `wrangler.toml`) |
| Build output directory | `apps/web/.open-next` (informational; the Worker entry is `apps/web/.open-next/worker.js` and assets live at `apps/web/.open-next/assets`) |
| Node.js version | 20 or 22 (the build runs plain npm + Next 15; local verification used Node 24) |
| Environment variable | `NEXT_PUBLIC_API_URL=https://api.kejalens.ellines.co.ke/api/v1` — replace with the real production API base URL; must be present before the build runs |
| Compatibility date | `2026-12-17` (as committed in the Wrangler files; matches installed workerd) |
| Compatibility flags | `nodejs_compat`, `global_fetch_strictly_public` (committed; do not remove — the Worker exits at startup without `nodejs_compat`) |
| Cache bindings | None required initially (dummy incremental cache). To enable ISR later, follow https://opennext.js.org/cloudflare/caching and add the R2 bucket + `WORKER_SELF_REFERENCE` service binding from the adapter's template. |

## 9. Remaining blockers

1. **`NEXT_PUBLIC_API_URL` is not yet consumed by any frontend code path.** `getEnv()` in `apps/web/lib/env.ts` is defined but never imported (`grep -rn getEnv apps/web/{app,components,lib,__tests__}` matches only the definition), and the bundled Worker contains no reference to the variable or the localhost fallback. Setting the dashboard variable is still mandatory so the value is correct the moment API client code lands, but nothing currently fails loudly if it is missing. Wire `getEnv()` into the API client module as part of the first data-fetching milestone.
2. **`wrangler dev` cannot run on this workstation** until the inotify instance limit is raised (`sudo sysctl fs.inotify.max_user_instances=512`). Runtime verification used Miniflare/workerd directly instead; command output is recorded in §6.
3. **workerd postinstall is blocked** by the repo's npm `allowScripts` policy (`workerd@1.20261217.1`). Wrangler worked regardless because it uses the prebuilt platform binaries, but if a future environment lacks them, approve that script (`npm install-scripts approve workerd`) or add it to `allowScripts`.
4. Backend integration (API, PostgreSQL/PostGIS, Meilisearch) remains untested from the deployed frontend because the frontend does not yet call the API; this is roadmap work, not a deployment regression.

## 10. Delivery

- Branch: `main` (fast-forwarded from `a8271ba`).
- Fix commit: `68eb5611d0f2b2cd0b8a9299746365fbb81c1295` — message: `fix: configure @opennextjs/cloudflare adapter for Cloudflare Workers deployment`. Pushed to `origin/main` on top of `a8271ba`; the delivered branch tip is `5507789` (`ci: remove GitHub Actions workflow - deploys via Cloudflare Git integration on push to main`).
- Commit contents: only the files listed in §4 (deployment configuration, lockfile, ignore rules, env documentation, and this report). No deletions, no placeholder `app/` directory, no stack change, no backend/database/Docker change, no secrets.
