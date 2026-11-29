# All Ages Driving School — storefront

Public marketing + enrollment site for [allagesdrivingschool.com](https://allagesdrivingschool.com),
a tenant storefront on the Drivorata platform. Replatformed from Replit to
Railway; see [docs/MIGRATION-RUNBOOK.md](docs/MIGRATION-RUNBOOK.md).

## What this is

A **stateless backend-for-frontend**: a Vite/React SPA plus ~25 Express routes
that proxy to `https://drivorata.com/api/public/*`, attaching
`Authorization: Bearer $DRIVORATA_API_KEY` server-side so the key never
reaches the browser. There is no database and no session state — the only
server-local state is short-lived in-memory response caches (60–120 s TTL).

The tenant slug is resolved from the API key at startup via
`GET /api/public/me` (and refreshed every 10 minutes), so a slug rename on the
platform never breaks the site; `SCHOOL_SLUG` is only a fallback.

## Stack

React 18 + TypeScript + Vite + Tailwind + shadcn/ui + TanStack Query + wouter;
Express 5 on Node 22. `npm run build` emits `dist/public` (client) and a fully
self-contained `dist/index.cjs` (server); `node dist/index.cjs` serves both on
`$PORT` (default 5000).

## Local development

```sh
npm ci
cp .env.example .env    # fill in DRIVORATA_API_KEY
npm run dev             # Express + Vite middleware on :5000
```

| Script | What it does |
| --- | --- |
| `npm run dev` | dev server with Vite HMR |
| `npm run check` | `tsc` type-check (zero errors is the bar; CI enforces) |
| `npm run build` | client + server production build into `dist/` |
| `npm start` | run the production build |

## Hosting

Railway (project `allagesdrivingschool`, service `storefront`), deployed from
this repo's `main` via the multi-stage `Dockerfile`; Cloudflare DNS. Infra is
declared in [.railway/railway.ts](.railway/railway.ts) — always
`railway config plan` and read the plan before `railway config apply`. See
[docs/DEPLOYMENT.md](docs/DEPLOYMENT.md).
