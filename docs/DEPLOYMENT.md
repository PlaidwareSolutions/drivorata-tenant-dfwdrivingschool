# Deployment

```
browser ──▶ Cloudflare DNS (dns-only, grey cloud) ──▶ Railway edge (TLS) ──▶ storefront
                                                                               │
                                                     https://drivorata.com/api/public/*
                                                     (bearer key attached server-side)
```

The storefront is stateless: no database, no volumes, no cron. One service.

## 1. Railway

Project `dfwdrivingschool`, service `storefront`, deployed from
`PlaidwareSolutions/drivorata-tenant-dfwdrivingschool` `main` with the repo `Dockerfile`.

Everything except domains is declared in [.railway/railway.ts](../.railway/railway.ts):

```sh
railway link            # select the dfwdrivingschool project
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
| `DRIVORATA_API_KEY` | dashboard secret; DFW's own tenant bearer key from drivorata.com (never another school's). Boot fails without it. |
| `SCHOOL_SLUG` | `dfw-driving-school` — fallback only; live slug comes from `GET /api/public/me` |
| `NODE_ENV` | `production` |
| `PORT` | injected by Railway; server binds `0.0.0.0`, defaults to 5000 |
| `PUBLIC_SITE_URL` | `https://dfw.drivorata.com` until the cutover, then `https://dfwdrivingschool.com`; origin for canonical links, `sitemap.xml` and JSON-LD |
| `SITE_NOINDEX` | `1` while on the interim domain: every page gets `noindex` and `robots.txt` disallows everything. Remove at cutover. |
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

### Interim domain: `dfw.drivorata.com` (now)

Until we have the dfwdrivingschool.com registrar, the storefront is served
from a subdomain of `drivorata.com`, whose zone is already on Cloudflare.

1. On drivorata.com: Platform > Tenants > Add School (slug
   `dfw-driving-school`), set the theme to black `#111111` / yellow `#FFCC00`,
   then Tenant > API keys > generate. Paste the key into the Railway
   `DRIVORATA_API_KEY` secret.
2. `railway domain dfw.drivorata.com` — prints a CNAME target and a
   `_railway-verify` TXT record.
3. In the `drivorata.com` Cloudflare zone add both records, **dns-only (grey
   cloud)**. Don't touch the apex, `www` or any wildcard record (they serve the
   backend and school portals); a specific `dfw` record wins over a wildcard.
4. Keep `PUBLIC_SITE_URL=https://dfw.drivorata.com` and `SITE_NOINDEX=1`.

### Cutover to `dfwdrivingschool.com` (later)

The `dfwdrivingschool.com` zone must be on Cloudflare (onboard it from the
current registrar's DNS first — most registrars can't CNAME an apex and Railway has
no static IP, so Cloudflare's root-CNAME flattening is required).

1. `railway domain dfwdrivingschool.com` and
   `railway domain www.dfwdrivingschool.com` — each prints a CNAME target
   plus a `_railway-verify` TXT record. **Both records are required**: Railway
   routes strictly by Host, and an unregistered hostname 404s with
   `x-railway-fallback: true` no matter what DNS says.
2. In Cloudflare, create the CNAMEs (apex is flattened automatically) and the
   TXT records, **dns-only (grey cloud)** — Railway terminates TLS. Do not
   proxy (orange-cloud); if that's ever wanted, zone SSL/TLS must be **Full**
   (not Flexible: redirect loops; not Full-strict: fails).
3. Set `PUBLIC_SITE_URL=https://dfwdrivingschool.com`, delete `SITE_NOINDEX`,
   and make `dfw.drivorata.com` 301 to the new domain (Cloudflare redirect
   rule; switch that record to proxied for the rule to run).

## 3. Verification — content types, not status codes

The SPA fallback answers `200 index.html` for every unknown path, so status
codes prove nothing. Compare content types:

| Probe | Expect |
| --- | --- |
| `/api/health` | `200` + `application/json`, slug present |
| `/api/definitely-not-a-route` | `404` + `application/json` |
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

## 5. Practice storefront (`practice-dfw.drivorata.com`)

A second Railway service, `practice-storefront`, runs the same code against
the **practice school** (slug `dfw-driving-school-practice`) so owners can
run the family scenarios of the test guide without touching real students or
money. It is declared next to `storefront` in `.railway/railway.ts`.

- **Key**: `DRIVORATA_API_KEY` must be the practice school's key (Platform >
  Tenants > DFW Driving School (practice) > API keys). **Never DFW's real
  key** — the practice school only has sandbox card settings, and its
  made-up students (`@preview.drivorata.com`) are never emailed.
- **Variables**: `SCHOOL_SLUG=dfw-driving-school-practice`,
  `PUBLIC_SITE_URL=https://practice-dfw.drivorata.com`, `SITE_NOINDEX=1`
  (keep it; this site must never be indexed).
- **DNS** (Cloudflare, drivorata.com zone, dns-only): CNAME `practice-dfw` to
  the Railway target shown on the service's domain, plus the
  `_railway-verify.practice-dfw` TXT record.
- **Reset**: "Start over" in the practice school's office keeps its id, slug
  and API keys, so the storefront keeps working after a reset.
- Verify with the same probes as section 3.
