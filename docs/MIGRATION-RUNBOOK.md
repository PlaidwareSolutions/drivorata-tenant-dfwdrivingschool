# Migration runbook: Replit → Railway (storefront)

Replatforming `allagesdrivingschool.com` from Replit to Railway + Cloudflare.
Unlike the backend migration this one has **no data to move** — the app is a
stateless proxy — so there is no write freeze and no rehearsal dump/restore.
The entire cutover is DNS.

## Provisioned state (2026-09-02)

| Thing | Value | Status |
| --- | --- | --- |
| Railway project / service | `allagesdrivingschool` / `storefront` (project `24b30edf-91e2-4629-ac8d-f41249517b20`) | applied via IaC, plan showed 0 destroys |
| Railway-generated host | `storefront-production-956c.up.railway.app` | **live**, health 200, edge `iah` (Houston) |
| apex CNAME target | `@ → 7tz7dhxg.up.railway.app`, dns-only (re-added 2026-10-19; was `f4rlfxut`) | **live since 2026-10-19 17:13 CDT** |
| apex verify TXT | `_railway-verify` = `railway-verify=ee62d1bb2ab13bdd6897edd486be44a3dab89f063af13a1219618218a573c69b` | to create in Cloudflare |
| www CNAME target | `www → u1tot9xa.up.railway.app`, dns-only (re-added 2026-10-19; was `4j5zwwq7`) | **live since 2026-10-19 17:09 CDT** |
| www verify TXT | `_railway-verify.www` = `railway-verify=430bd67e3579361bec9826fb168c9d014d4a6d027da96ea86743afef58bfe082` | to create in Cloudflare |
| `DRIVORATA_API_KEY` | real key set (slug refresh succeeds, re-verified 2026-10-19) | ✅ |
| Cloudflare zone | `allagesdrivingschool.com`, id `397eb1b7e3518f0d483e1806d05add6e` (re-created 2026-10-19; the 2026-09-02 zone `2b1142c9…` was purged) | **Active**, NS flipped at GoDaddy 2026-10-19 |
| Cloudflare nameservers | `hassan.ns.cloudflare.com` + `sureena.ns.cloudflare.com` (same pair as drivorata.com) | give to GoDaddy |
| Replit deployment | serving apex via `A 34.111.179.208` | **live — do not touch** |

Zone contents: all 23 records replicated from an authoritative sweep of
`ns01.domaincontrol.com` (apex A → Replit, www CNAME → replit.app as-is,
M365 mail: MX prio 0 → outlook protection, autodiscover/sip/lyncdiscover/
msoid CNAMEs, two SRVs; GoDaddy mail CNAMEs email/smtp/imap/pop/webmail;
ftp, _domainconnect; 5 apex TXTs incl. SPF) — everything dns-only, so the
NS switch is traffic-neutral, **including the school's live Microsoft 365
email**. The two `_railway-verify` TXTs were added up front (new names,
no traffic impact) so Railway can verify both hostnames as soon as the
zone activates.

Verified on the Railway host so far (2026-09-02): content-type table passes
(health 200 JSON with slug, unknown `/api/*` → JSON 404, `/` → HTML);
`/api/school` byte-identical to the live Replit site's response; cart
create/add/remove works; cart-checkout returns a live
`checkout.stripe.com` redirect with correct amounts (session left unpaid, so
no enrollment was created; abandoned test carts + one pending payment row
are upstream debris only). Contact-form POST deliberately NOT tested yet —
it forwards a real message to the school; test once with an obvious
"migration test" marker at cutover.

Note: the public tenant reads and cart/checkout flows answered even with the
placeholder key — only `GET /api/public/me` (slug resolution) is strictly
key-gated. The real key is still required before cutover so slug renames are
picked up and any key-enforced endpoint keeps working.

## Re-verified 2026-10-19 (pre-cutover, no DNS changed)

- **Upstream:** `DRIVORATA_URL=https://drivorata.com` (IaC). The backend moved
  to Railway behind Cloudflare on 2026-10-18. During its DNS change the
  storefront's slug refresh failed with `ERR_TLS_CERT_ALTNAME_INVALID`. The
  last failure was at 00:36 UTC on 10-19; since then it has been clean.
- **API key:** real, not a placeholder. Slug refresh against `/api/public/me`
  succeeds silently. A placeholder key would log a 401 every 30 s.
- **Railway host:** `/api/health` 200 JSON `{"slug":"all-ages-driving"}`;
  `/api/nope` JSON 404; `/` HTML; `/api/locations` returns all three phones.
- **Checkout:** one test checkout as "TEST — do not contact" (Cypress, SIMPLE
  package, $349 + $15 fee = $364) reached a live `checkout.stripe.com` session
  and was left unpaid. Expect one `NOT PAID —` owner email about an hour later.
- **DNS:**
  - The Cloudflare zone (queried at `hassan.ns.cloudflare.com`) still
    matches GoDaddy record for record: apex A, MX, the 5 apex TXTs, and the
    12 CNAMEs, including M365 and GoDaddy mail.
  - DNSSEC is unsigned, so the NS flip needs no DS removal.
  - ⚠️ The two `_railway-verify` TXTs are **NXDOMAIN** in the Cloudflare zone.
    Re-add them (W2-2) before pointing anything at Railway.

## Cutover done — 2026-10-19

| Step | Result |
| --- | --- |
| W2-1 | Both Railway domains deleted + re-added (the Sep-02 registrations had sat in `ISSUING` for 7 weeks). New targets: apex `7tz7dhxg`, www `u1tot9xa`; `_railway-verify` tokens unchanged. |
| W2-2 | Zone `397eb1b7…` (re-created): both `_railway-verify` TXTs added, SSL/TLS **Full**, all 31 records dns-only. Railway ownership verified 17:06 CDT. |
| W2-3/4 | NS → `hassan`/`sureena` at GoDaddy; registry, 1.1.1.1 and 8.8.8.8 agree; MX/autodiscover/SPF/TXT unchanged. |
| W2-5 | `www` → `u1tot9xa` at 17:09; certificate valid 17:11:30 (no plan B). |
| W2-6 | Apex A `34.111.179.208` changed in place to CNAME `7tz7dhxg` at 17:13:18 (flattened to `69.46.46.2`); certificate valid; no plan B. Backend sees API calls only from Railway. |

Rollback still available: apex back to `A 34.111.179.208`, `www` back to
`drivorata-tenant.replit.app`. Replit keeps running until explicitly retired.

### Lessons

- **Cloudflare purges zones that stay "pending" too long.** The zone created
  2026-09-02 never had its nameservers switched, so Cloudflare deleted it, and
  the records and the `_railway-verify` TXTs went with it. The zone had to be
  re-created and re-checked against GoDaddy before the flip. Do the NS switch
  within days of creating a zone, or re-check the zone with the API right
  before the flip.
- **Re-add Railway custom domains just before pointing DNS.** A registration
  left unpointed for weeks sits in `ISSUING`, and `certificate retry` refuses
  until an attempt has failed. Re-adding gave new CNAME targets but the same
  verify tokens, and the certificates issued in about 2 minutes.
- **Check a Cloudflare token's TTL window.** `/user/tokens/verify` reports
  `active` even before `not_before`; every zone call then fails with
  "Invalid access token" (9109). Look at `not_before` / `expires_on` in the
  verify result.
- **Expect the edge to roll out a new certificate over 1–2 minutes.** Just
  after Railway reported VALID, some handshakes still got the
  `*.up.railway.app` wildcard. Sample repeatedly before calling it done.

## Wave 2 — exact cutover steps

The order is safe-first. Each step has its own verification and rollback.
Replit keeps serving the apex until W2-6.

**W2-0 Gate.** PR #2 is merged and Railway has auto-deployed `main`. Confirm
the new build on the Railway host: the JS bundle contains `Call your
location`, and the header shows three labeled numbers.

**W2-1 Railway domains (dashboard → `allagesdrivingschool` → `storefront` →
Settings → Networking → Custom Domains).**
- Confirm both hostnames are still registered, with these targets:
  - `www.allagesdrivingschool.com` → `u1tot9xa.up.railway.app`
  - `allagesdrivingschool.com` → `7tz7dhxg.up.railway.app`
- Copy each hostname's `_railway-verify` value.
- If either hostname is gone, re-add it with `railway domain <host>`. That
  issues new targets and tokens; use the new ones in the steps below.

**W2-2 Cloudflare, before the NS flip** (zone `397eb1b7e3518f0d483e1806d05add6e`
is not yet authoritative, so these are invisible to the public).
- DNS → Records → Add, for each record:
  - TXT `_railway-verify` = `railway-verify=ee62d1bb…c69b` (full value in
    the table above, or from W2-1). TTL Auto.
  - TXT `_railway-verify.www` = `railway-verify=430bd67e…e082`. TTL Auto.
- Check that every record shows the **grey cloud (DNS only)**.
- Verify:
  `dig TXT _railway-verify.allagesdrivingschool.com @hassan.ns.cloudflare.com`
  and `dig TXT _railway-verify.www.allagesdrivingschool.com @hassan.ns.cloudflare.com`
  both return the token.

**W2-3 GoDaddy nameservers (owner/you: needs the GoDaddy login).**
1. GoDaddy → My Products → Domain Portfolio → `allagesdrivingschool.com` →
   **DNS** → **Nameservers** → **Change Nameservers**.
2. Choose **"I'll use my own nameservers"** and enter
   `hassan.ns.cloudflare.com` and `sureena.ns.cloudflare.com`.
3. Remove any other entries. Save and accept the warning ("DNS records at
   GoDaddy will no longer be used"). This is expected: every record already
   exists in Cloudflare.
4. Do **not** delete the GoDaddy DNS records. They are the rollback.

Traffic does not change at this step: Cloudflare serves the same A record,
pointing at Replit.

**W2-4 Wait for Cloudflare "Active".** Usually minutes; up to 24 h. Use
Overview → "Check nameservers now". Then verify:
- `dig NS allagesdrivingschool.com @1.1.1.1` and `@8.8.8.8` both return the
  Cloudflare pair.
- `dig +short A allagesdrivingschool.com @1.1.1.1` returns `34.111.179.208`.
- `dig +short MX allagesdrivingschool.com @8.8.8.8` returns the outlook
  protection host.
- **Mail test:** send an external email to a school M365 mailbox and get a
  reply out.

*Rollback:* put GoDaddy back on its default nameservers.

**W2-5 `www` rehearsal (www is broken today, so zero risk).**
1. Cloudflare → edit `www` CNAME: target `u1tot9xa.up.railway.app`, DNS
   only, TTL Auto.
2. Wait for Railway to show the certificate as issued.
3. Verify:
   - `curl -sI https://www.allagesdrivingschool.com/` returns HTML.
   - `/api/health` returns JSON with the slug.
   - `/api/nope` returns a JSON 404.
   - The TLS issuer is Let's Encrypt.
   - Browser pass: three phones, Call popover, packages, enroll to the
     Stripe page without paying.

*Rollback:* restore the CNAME to `drivorata-tenant.replit.app`.

**W2-6 Apex cutover (the real switch).**
1. Confirm the apex `_railway-verify` TXT resolves.
2. Cloudflare → delete `A @ 34.111.179.208`.
3. Add `CNAME @` → `7tz7dhxg.up.railway.app`, DNS only, TTL Auto.
   Cloudflare flattens it at the root.
4. Verify on `https://allagesdrivingschool.com`:
   - The same checks as W2-5.
   - `/api/nope` returns a **JSON** 404. This is the new-vs-old
     discriminator; Replit answers HTML.
   - Captures match.
   - `railway logs` shows real traffic.
5. Submit the contact form once with an obvious "migration test" message.

*Rollback (instant):* delete the CNAME and restore `A @ 34.111.179.208`.
Replit is untouched.

**W2-7 After.**
- Watch for 24–48 h.
- Keep Replit running, stopped only on explicit approval.
- Later cleanup: remove the `replit-verify` TXT, rotate the Cloudflare
  provisioning token, add both hosts to Search Console.

## Ground rules

- The Replit deployment serves a real school's live site. It stays up and
  untouched until the new deployment is verified, DNS is repointed, and its
  shutdown is **explicitly approved**.
- The backend (`drivorata.com`) migrated independently and kept its hostname;
  nothing here depends on its cutover state.
- Verify with **content types, not status codes** (SPA fallback answers 200
  everywhere). The new build's unmatched `/api/*` JSON 404 is the cheapest
  new-vs-old discriminator.

## Strategy

`www.allagesdrivingschool.com` is **already broken today** (CNAME to
`drivorata-tenant.replit.app`, which 404s). So `www` is a zero-risk rehearsal
host: wire it to Railway first, verify the full site on it, and the real
cutover reduces to repointing a single apex record — with the old A record as
an instant rollback.

## 0. Pre-flight

- [ ] CI green on `main`; image boots in CI
- [ ] Railway project applied from `.railway/railway.ts` (plan read, nothing destroyed)
- [ ] `DRIVORATA_API_KEY` + `STRIPE_PUBLISHABLE_KEY` set (copied from Replit
      Secrets) and **read back** (`railway variables --kv`)
- [ ] Baseline capture from the live Replit site, for comparison:
      `curl -s https://allagesdrivingschool.com/api/school | jq . > capture/school.json`
      (same for `/api/packages`, `/api/locations`, `/api/faqs`,
      `/api/payment-methods`, `/api/testimonials`)
- [ ] On the Railway-generated host: health 200 with correct slug; content-type
      table passes; `/api/*` responses match the captures; browser pass —
      packages, cart add/remove, checkout reaches the payment provider,
      contact form, images, `/how-it-works` copy

## 1. Cloudflare onboarding (site keeps serving from Replit throughout)

1. Add zone `allagesdrivingschool.com` to the Plaidware Cloudflare account.
2. Recreate the zone's existing records exactly (apex `A 34.111.179.208`
   dns-only, current MX/TXT/etc.) — the NS switch must be a no-op for traffic.
3. Change nameservers at the GoDaddy registrar to the pair Cloudflare assigns
   (user action). Wait for the zone to go Active; spot-check resolution from
   multiple resolvers.

## 2. Rehearsal on www (zero risk — www is broken today)

1. `railway domain www.allagesdrivingschool.com` → note CNAME target + TXT.
2. In Cloudflare: `www` CNAME → target (**dns-only**), plus the
   `_railway-verify` TXT. Both are required — Railway routes by Host and 404s
   unregistered hostnames with `x-railway-fallback: true`.
3. Verify the full site on `https://www.allagesdrivingschool.com` (content
   types + browser pass + TLS issuer). This alone fixes a long-broken URL.

## 3. Apex cutover (instantly revertible)

1. `railway domain allagesdrivingschool.com` → note CNAME target + TXT; add
   the TXT in Cloudflare **before** touching the A record.
2. Replace apex `A 34.111.179.208` with CNAME → target (Cloudflare flattens
   the root; keep **dns-only**). Low TTL (300 s or Auto).
3. Verify on the apex: content-type table, captures match, browser pass,
   valid TLS. Watch `railway logs` for traffic arriving.
4. Rollback if anything is wrong: restore apex `A 34.111.179.208` — Replit is
   untouched and still serving.

## 4. After cutover

- [ ] Re-run captures against the apex; compare against pre-cutover baselines
- [ ] Watch logs/uptime for 24–48 h
- [ ] Rotate the Cloudflare provisioning API token; delete `.env.provisioning`
- [ ] **Only on explicit approval**: stop the Replit deployment (keep the
      Replit project around as reference for a while)

## Known gotchas (inherited from the backend migration)

- `railway.json` / `railway.toml` are deprecated (unread after 2026-12-01) —
  IaC lives in `.railway/railway.ts`; domains never go in it.
- IaC resource names are case-sensitive against Railway; a mismatched plan
  proposes destroy+recreate. Read every plan; abort on any destroy.
- Quote CLI env values containing `<`/`>` and read them back — a bad value
  fails silently.
- If Cloudflare proxying (orange cloud) is ever enabled later: zone SSL/TLS
  must be **Full** (Flexible loops, Full-strict fails). Today: dns-only.
