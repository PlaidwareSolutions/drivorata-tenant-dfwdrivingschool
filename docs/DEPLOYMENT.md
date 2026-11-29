# Deployment

```
browser ──▶ Cloudflare DNS (dns-only, grey cloud) ──▶ Railway edge (TLS) ──▶ storefront
                                                                               │
                                                     https://drivorata.com/api/public/*
                                                     (bearer key attached server-side)
```

The storefront is stateless: no database, no volumes, no cron. One service.

## 1. Railway

Project `allagesdrivingschool`, service `storefront`, deployed from
`PlaidwareSolutions/drivorata-tenant-claude` `main` with the repo `Dockerfile`.

Everything except domains is declared in [.railway/railway.ts](../.railway/railway.ts):

```sh
railway link            # select the allagesdrivingschool project
railway config plan     # ALWAYS first — read the whole plan
railway config apply
```

> **Two constraints learned the hard way** (from the backend migration):
> custom domains cannot be declared in the config file — use
> `railway domain <name>`; and resource names must match Railway exactly,
> **including case**, or the plan proposes destroying and recreating the
> resource. If a plan says anything is to be destroyed, stop.

> **One repo = one project.** The config file declares the project's full
> resource list, so a second repo applying into the same project would plan
> the first repo's resources for destruction. The storefront therefore lives
> in its own project, apart from the backend's `drivorata` project.

### Environment variables

| Variable | Value / notes |
| --- | --- |
| `DRIVORATA_URL` | `https://drivorata.com` (unchanged by either replatform) |
| `DRIVORATA_API_KEY` | dashboard secret; the tenant's bearer key (from Replit Secrets). Boot fails without it. |
| `SCHOOL_SLUG` | `all-ages-driving` — fallback only; live slug comes from `GET /api/public/me` |
| `NODE_ENV` | `production` |
| `PORT` | injected by Railway; server binds `0.0.0.0`, defaults to 5000 |
| `PUBLIC_SITE_URL` | `https://allagesdrivingschool.com`; origin for canonical links, `sitemap.xml` and JSON-LD |
| `GA4_MEASUREMENT_ID` | optional, `G-…`. Unset means no Google tag is loaded at all. |
| `GOOGLE_ADS_ID` | optional, `AW-…` (Google Ads tag) |
| `GOOGLE_ADS_CONVERSION_LABEL` | optional; with `GOOGLE_ADS_ID`, the purchase conversion is sent on paid checkouts |

Analytics IDs are read at request time and injected into the page head
(`server/seo.ts`), so changing them needs a restart, not a rebuild. Malformed
values are ignored. Events:
- `page_view` on every route change
- `view_schedule`
- `select_class` (Enroll Now on the schedule or home)
- `begin_checkout` (payment submitted)
- `purchase` and the Ads conversion: only when checkout status (C2) is
  `paid`, once per checkout reference, with value

When setting values by CLI, **quote anything containing `<` or `>`** and read
the variable back afterwards (`railway variables --kv | grep NAME`) — a bad
value fails silently as shell redirection.

### Health

`GET /api/health` → always `200 {"status":"ok","slug":"<in use>"}`. Upstream
availability is deliberately excluded so a backend outage can't restart-loop
the storefront. Railway healthcheck path `/api/health`, timeout 120 s.

## 2. Cloudflare + domains

The `allagesdrivingschool.com` zone lives on Cloudflare (onboarded from
GoDaddy DNS during the migration — GoDaddy can't CNAME an apex and Railway has
no static IP, so Cloudflare's root-CNAME flattening is required).

1. `railway domain allagesdrivingschool.com` and
   `railway domain www.allagesdrivingschool.com` — each prints a CNAME target
   plus a `_railway-verify` TXT record. **Both records are required**: Railway
   routes strictly by Host, and an unregistered hostname 404s with
   `x-railway-fallback: true` no matter what DNS says.
2. In Cloudflare, create the CNAMEs (apex is flattened automatically) and the
   TXT records, **dns-only (grey cloud)** — Railway terminates TLS. Do not
   proxy (orange-cloud); if that's ever wanted, zone SSL/TLS must be **Full**
   (not Flexible: redirect loops; not Full-strict: fails).

## 3. Verification — content types, not status codes

The SPA fallback answers `200 index.html` for every unknown path, so status
codes prove nothing. Compare content types:

| Probe | Expect |
| --- | --- |
| `/api/health` | `200` + `application/json`, slug present |
| `/api/definitely-not-a-route` | `404` + `application/json` (old Replit build: `200` + `text/html`) |
| `/` | `200` + `text/html` |
| `/api/packages` | `application/json`, non-empty array |

Then in a browser: packages render, cart add/remove, checkout reaches
card/PayPal, contact form posts (rate-limited: 5/hour/IP), images on
`/resources` render, `/how-it-works` shows the Railway copy.

## 4. Day 2

- **Deploys**: push to `main`; CI must be green first (typecheck/build +
  docker boot probe).
- **Logs**: `railway logs` — request lines are method/path/status/duration
  only, no bodies (PII). `[tenant]` lines track slug resolution.
- **Rollback**: redeploy the previous Railway deployment; there is no schema
  or state to coordinate.
- **Slug renames**: picked up automatically within 10 minutes via
  `/api/public/me`; no action needed.
