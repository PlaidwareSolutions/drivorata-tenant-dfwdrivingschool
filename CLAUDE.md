# CLAUDE.md

Tenant storefront for DFW Driving School (Plano, Frisco East) on the Drivorata
platform. School copy lives in `shared/site.ts` and `client/src/content/`;
Texas wording only in `client/src/content/state-tx.ts`.
**Stateless proxy** — no database, no sessions. Every `/api/*` route forwards
to `https://drivorata.com/api/public/*` with the bearer key added server-side.

## Commands

- `npm run dev` — dev server (Express + Vite middleware, port 5000)
- `npm run check` — `tsc`; must be zero errors (CI enforces)
- `npm run build` — `dist/public` + self-contained `dist/index.cjs`
- `npm start` — run the production build

## Layout

- `client/src/` — React SPA (pages, shadcn `components/ui`, hooks)
- `server/index.ts` — express app, `/api/health`, logging, static/vite switch
- `server/routes.ts` — the 25 proxy routes, slug resolution, TTL caches
- `server/static.ts` — serves `dist/public` via `__dirname` (bundle must stay CJS)
- `shared/schema.ts` — TS interfaces mirroring the Drivorata API + zod schemas
- `script/build.ts` — vite build + esbuild bundle (allowlist inlines server deps)
- `.railway/railway.ts` — Railway IaC (own project; never share one with the backend repo)

## Conventions and invariants

- `@shared/*` resolution needs tsconfig `baseUrl` + `paths` (esbuild honors them)
- `@assets` → `attached_assets/`; only referenced files are kept in the repo
- server bundle ships with NO node_modules — new server-side deps must go in
  the `script/build.ts` allowlist, and CI's docker boot will catch violations
- never log response bodies (enrollment payloads carry student PII)
- `/api/health` stays always-200 (no upstream checks — restart-loop hazard)
- upstream API contract: https://drivorata.com/api/headless-guide.md

## Docs

`docs/DEPLOYMENT.md` (Railway + Cloudflare), `docs/DFW-STOREFRONT-REQUIREMENTS.md`
(DFW-0 to DFW-9).
