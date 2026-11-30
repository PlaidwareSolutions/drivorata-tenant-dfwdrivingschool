# DFW Driving School storefront requirements

Status: draft for build, written 2026-11-28. This is the storefront
requirements doc for **DFW Driving School** (https://dfwdrivingschool.com/,
Plano, Frisco East and a third location coming). It is the companion to
`docs/DALLAS-REQUIREMENTS.md` in **drivorata-claude** (the backend engine),
which has the client's locations and programs and the open questions.

This repo is DFW's own storefront, separate from **drivorata-tenant-claude**,
which serves All Ages Driving School (Houston) only. DFW-0 builds this repo
from a copy of that one; file references below point at the copy (as of
All Ages `729f0d1`).

The backend doc owns the business logic: data, rules, scheduling and payments.
This doc covers what the storefront must do so that what the backend builds
reaches DFW's students. Items DFW-1 onward **can't start until their backend
item ships** and its `/api/public/*` addition is documented in
`docs/headless-api.md` (in drivorata-claude).

## How to use this doc

- One PR per item, with the ID in the title (for example `DFW-1`). Build an
  item after its backend dependency is live on drivorata.com.
- Repo rules (from the copied `CLAUDE.md`) apply to every item:
  - **Stateless proxy.** No database and no server sessions. Every new
    `/api/*` route forwards to `/api/public/*` with the bearer key added
    server-side.
  - `npm run check` stays at 0 errors. New server-side deps go in the
    `script/build.ts` allowlist (CI's docker boot catches misses).
  - **Never log response bodies.** Enrollment, student and booking payloads
    carry student PII.
  - `/api/health` stays always-200.
  - Add types for every new upstream shape to `shared/schema.ts`.

## What needs no storefront work

- **Backend Phase 0 (SEC-1 to SEC-4):** the storefront calls only
  `/api/public/*`. No change, but SEC items must ship before DFW gets logins.
- **FIX-1 to FIX-4 and TEST-1:** backend only.
- **Backend Phase 2 (SCH-1, SCH-2, SCH-3 calendar, STU-1):** admin app only.
  SCH-3 reaches the storefront through DFW-4.
- **DOC-1 (PDF forms):** printed in the office from the admin app.
- **SCH-5:** backend only.

## Summary

| ID | Item | Backend dependency | Phase |
|---|---|---|---|
| DFW-0 | Create the storefront from the All Ages one; DFW content, branding, 3 locations, deploy | DFW tenant + API key | 0 |
| DFW-1 | Promotion discounts and promo codes at checkout | FIX-5 | 1 |
| DFW-2 | "Awaiting office approval" after payment | FIX-6 | 1 |
| DFW-3 | Student and parent sign-in (stateless) | SCH-4 student auth | 3 |
| DFW-4 | Self-booking: published slots, book, reschedule, cancel | SCH-4, SCH-3, FEE-1 | 3 |
| DFW-5 | "My journey": step N of M, with the next action | STU-2 | 3 |
| DFW-6 | Road test eligibility in the account | STU-3 | 3 |
| DFW-7 | Pay owed fees | FEE-1 | 3 |
| DFW-8 | Buy more from the account | SHOP-1 | 4 |
| DFW-9 | State-specific wording and requirements | STATE-1 | 5 |

---

## Phase 0: stand up the repo

### DFW-0: Create the DFW storefront from the All Ages storefront

**Backend:** a DFW Driving School tenant on drivorata.com, with its 3
locations, packages and an API key (`/api/public/me` resolves the slug).

**Today:** this repo (`drivorata-tenant-dfwdrivingschool`) has only a README. The closest working storefront is
**drivorata-tenant-claude** (All Ages Driving School, Houston) at `729f0d1`:
a stateless Express + Vite proxy with 25 routes, enroll wizard, location
picker, checkout (Stripe, PayPal, Authorize.net, cash) and thank-you page.
Its All Ages content is hard-coded:

- `client/src/lib/constants.ts`: school name, the 3 Houston-area phones,
  mission, story, tagline, hero text and Texas road-test lists.
- `client/src/pages/locations.tsx:12-20`: location photos matched by name.
- `client/src/pages/home.tsx:588`: a "Houston, TX" testimonial location.
- Brand colors are fixed CSS variables in `client/src/index.css`. The
  `theme` the API returns (`shared/schema.ts:14-18`) is typed but unused.
- TDLR and Texas wording in 15 files under `client/src`.
- `attached_assets/`: All Ages images and logo.

**Required:**

- Copy the All Ages storefront's code into this repo as the first commit
  (plain copy, not a fork, so the two can drift). Keep its `CLAUDE.md`
  rules and CI (`.github/workflows/ci.yml`), and update `CLAUDE.md` to name
  DFW Driving School.
- Replace every piece of All Ages content with DFW's: name, logo, phones,
  copy, location photos keyed by location ID (not name), testimonials. No
  All Ages text, image or phone number may remain (`grep -ri "all ages"`
  must return nothing).
- Keep DFW's Texas wording (DPS road test, TDLR, permit rules) in one
  module, `content/state-tx.ts`, so DFW-9 can swap it later.
- Black and yellow branding: read `theme` from `/api/school` and apply it to
  the CSS variables, with DFW's black and yellow as the built-in fallback.
  Check contrast (yellow on white fails; use black text on yellow).
- Location first: the home page asks for (or remembers, via
  `use-location-preference.ts` and `location-picker-gate.tsx`) Plano, Frisco
  East or the new third location, and shows that location's packages,
  prices, hours and phone.
- Program pages matching what DFW sells today: Teen Drivers Ed (full
  course), Teen behind-the-wheel only, Adult 6-hour permit class, Adult
  driving lessons, DPS road test, online classes.
- **Its own Railway project** (never shared with All Ages or the backend),
  its own `DRIVORATA_API_KEY`, its own Cloudflare DNS for
  dfwdrivingschool.com. Follow `docs/DEPLOYMENT.md` copied from the All Ages
  repo.
- When the domain moves over, redirect DFW's current URLs that people link
  to (enroll, pay online, drive time account, customer support) to the
  matching new pages.

**Acceptance:** a student can pick any of the 3 locations, see that
location's packages and prices, and enroll and pay. The site shows black and
yellow branding and no All Ages content. CI passes (`npm run check`, build,
docker boot). `/api/health` returns 200.

**Depends on:** the DFW tenant set up in the backend; brand files and photos
from the client; client answer to Q11 in the backend doc (new storefront vs
their current site).

**If they keep their current site (Path B):** this repo isn't needed. Their
developer uses `/api/public/*` with the guide at
`https://drivorata.com/api/headless-guide.md`, and the All Ages repo's
`server/routes.ts` is their reference proxy.

---

## Phase 1

### DFW-1: Promotion discounts and promo codes

**Backend:** FIX-5 adds `discountType`, `discountValue`, `code`, `appliesTo`
to promotions, and an optional `promoCode` on cart and checkout, with
`discountCents` on the results.

**Today:**

- `GET /api/promotions` (`server/routes.ts:293-356`) rebuilds each promotion
  into `{id, name, description, active, badge, locationName, validFrom, validUntil}`.
  It drops `packageId`, `ctaLabel` and `icon`, and it will drop any new
  discount fields.
- The enroll wizard shows the best promotion as a banner only
  (`client/src/components/enroll-wizard.tsx`, about line 210).
- `POST /api/enroll` (`server/routes.ts:633-709`) builds the upstream body
  field by field on the SIMPLE and cart paths, so a `promoCode` from the
  client would be silently dropped.

**Required:**

- Pass `packageId`, `ctaLabel`, `discountType`, `discountValue` and
  `hasCode` through the promotions proxy. **Never pass the code itself**
  for code-only promotions; the backend should not return it either.
- In the wizard, an automatic promotion that applies to the selected
  package and location shows its price struck through next to the
  discounted price. A "Have a promo code?" field validates the code against
  the backend (new proxy route, if the backend adds one) and shows the new
  total.
- Forward `promoCode` on all three `/api/enroll` paths and on
  `/api/online-course-enroll`.
- The thank-you page and receipt show the discount line from
  `discountCents`.
- Clear the promotions cache when the code is invalid.

**Acceptance:** a 10% automatic promotion at one location shows the
discounted price only at that location and charges it. A valid code lowers
the total; an invalid one shows an error and charges full price. A request
without a code behaves exactly as today.

### DFW-2: "Awaiting office approval" after payment

**Backend:** FIX-6 adds the optional `awaiting_approval` enrollment status.

**Today:** the thank-you page (`client/src/pages/thank-you.tsx`) maps statuses
to "confirmed" or "pending" (`CONFIRMED_STATUSES`, about line 735), and the
"what happens next" card (about line 141) says to look for a confirmation
email.

**Required:** when the status is `awaiting_approval`, show "Payment received.
Our office will review your enrollment within <N> business days. You'll get
an email when you're approved", with the badge reading "Awaiting approval",
not "pending". Take the wording from the site config (DFW-0), with this as
the default.

**Acceptance:** with approval on, a paid enrollment shows the approval
message. With it off, the page is unchanged.

---

## Phase 3

### DFW-3: Student and parent sign-in, stateless

**Backend:** SCH-4 defines a student-authenticated public flow (magic link
or login token), as an addition to `docs/headless-api.md`.

**Today:** the storefront has no student accounts. A student's only signed-in
experience is the admin SPA at drivorata.com (`/admin/my-bookings`).

**Required:**

- `/account/sign-in`: enter email → "check your email" → the magic link
  lands on `/account/callback?token=…`, which exchanges it upstream for a
  short-lived student token.
- **Keep the server stateless.** The token lives in the browser (memory plus
  `sessionStorage`, or an `HttpOnly` cookie the proxy only reads and
  forwards). The proxy adds it as a second header next to the school's
  bearer key. It never stores it. The token must never reach logs.
- Every `/api/account/*` proxy route needs the student token; return 401
  without it, and redirect to sign-in on a 401 from upstream.
- Parents see each linked student and can switch between them.
- Add "My account" to the header in `client/src/components/layout.tsx`
  once signed in.

**Acceptance:** a student signs in by magic link, reloads the page and stays
signed in until the token expires, then signs out. Server logs show no token
or account payload. `/api/health` is unaffected.

**Depends on:** backend SCH-4 auth design.

**Built (2026-11-30):** sign-in uses the backend's 6-digit email code
(`/student/login-code`, `/student/session`) rather than a magic link. The
proxy keeps the token in an `HttpOnly`, `SameSite=Lax` cookie scoped to
`/api/account` (Secure in production) and forwards it as `X-Student-Token`;
see `server/account-routes.ts`. `/account` shows the family view
(`/student/family`): one balance, "what needs you", and per child the step
N of M with its next action (DFW-5, summary form), next lesson, instructor's
last note and hours left.

### DFW-4: Self-booking

**Backend:** SCH-4 (published slots, booking limits), SCH-3 (pair seats for
teens), FEE-1 (reschedule fees).

**Today:** `/schedule` (`client/src/pages/schedule.tsx`) shows the public
classroom schedule. There's no booking of driving lessons.

**Required:**

- `/account/lessons`: remaining hours per type (practice, observation, road
  test), then upcoming and past lessons.
- "Book a lesson": pick type → see only the published slots the student is
  entitled to (the backend filters; the storefront doesn't re-implement the
  rules) → pick a slot → confirm. Teens booking a pair seat see "2-hour
  session: 1h driving, 1h observing, with another student".
- Reschedule and cancel from the lesson card. Before confirming, show the
  backend's fee quote ("rescheduling now costs $X and needs payment first")
  and hand off to DFW-7 if payment is needed.
- Show the backend's refusal reasons as plain text (for example "Finish
  classroom first", "You can book up to 14 days ahead").
- All times in the location's time zone (from `/api/locations`), never the
  browser's guess.
- Short TTL cache (or none) for slot lists, so a taken slot disappears
  quickly. Handle a 409 "slot just taken" by refreshing the list.

**Acceptance:** a student with 5h practice left sees only published practice
slots at their location, books one, and sees 4h left. A slot taken by
someone else after the list loaded gives a friendly retry, not an error page.

**Depends on:** DFW-3.

**Built (2026-11-30):** `/account/lessons` (`client/src/pages/account/lessons.tsx`),
reached from each program on `/account`. One tab per program on the account;
hours left, upcoming lessons with Move and Cancel, open times grouped by day in
the school's time zone, and earlier lessons. The proxy forwards
`GET /api/account/slots`, `POST /api/account/slots/:id/book`,
`GET /api/account/lessons` and `POST /api/account/lessons/:id/cancel`
(ids digits only). Moving asks the backend for the times the move could pick
(`rescheduleBookingId`). The backend has no fee quote yet, so the confirm
dialog warns that a late change can add a fee and the result names the fee
charged. A 409 shows the backend's message and refreshes the list. Blocked
reasons are shown as the backend words them; `FEES_OWED` links to
`/account/payments` (DFW-7).

### DFW-5: "My journey"

**Backend:** STU-2 computes the steps per student and returns them with the
next action.

**Today:** `/teen`, `/adult` and `/road-test` (`client/src/pages/teen.tsx`,
`adult.tsx`, `road-test.tsx`) are fixed marketing pages. The road-test
requirements are hard-coded lists (`client/src/lib/constants.ts:20-37`).

**Required:**

- `/account` home: a step tracker ("Step 4 of 8"), with done, now and next
  steps, and one button for the next action (book a lesson, upload a permit,
  pay a fee, buy more hours).
- The public `/teen` and `/adult` pages show the same steps (wording from
  the backend's step definitions for that audience), so the marketing story
  and the student's tracker match.
- Each student sees their own journey; a parent with two kids sees one per
  child.

**Acceptance:** a teen with classroom done but no permit sees "Step 4 of 8:
upload your learner permit" with an upload or instructions button. An adult
with only a road test package sees a 2-step tracker.

**Depends on:** DFW-3.

**Built (2026-11-30), account part:** each program on `/account` shows "Step N
of M", the next action with a button where this site can do it (driving or
road test → `/account/lessons`, classes → `/schedule`; otherwise "the school
can help with this step"), and "See all steps" with done, now and next
(`client/src/components/account-journey.tsx`, from `steps` on the family
view). The public `/teen` and `/adult` pages list the same steps (DFW #11).

**Built (2026-11-30), permit upload:** while a child's permit step is open,
`/account` shows "Send <name>'s learner permit": a photo (shrunk to 1600 px
JPEG in the browser) and the issue date, sent through `POST /api/account/permit`
to the backend (PERMIT-1). It then shows "The office is checking it"; the date
counts toward the road test only after the office confirms the photo. If the
office can't use it, the family sees the office's note and can send a new one
(`client/src/components/permit-card.tsx`).

### DFW-6: Road test eligibility

**Backend:** STU-3 returns `{eligible, eligibleFrom, completed[], outstanding[], amountOwedCents}`.

**Required:** on `/account`, a road test card shows "Eligible" or "Eligible
from <date>", with the outstanding items listed, and a link to pay anything
owed (DFW-7). The "Book road test" button shows only when the student is
eligible.

**Acceptance:** matches the STU-3 example: not eligible, eligible from
<date>, owes $50.

**Depends on:** DFW-3, DFW-5.

**Built (2026-11-30):** programs with a road test show a road test card on
`/account` ("Eligible", "Eligible from <date>" or "Not eligible yet"), the
outstanding items, a link to pay what's owed, and "Book road test" only when
eligible (from `roadTest` on the family view).

**Built (2026-11-30):** `/teen` and `/adult` list the same numbered steps
(from `GET /api/journey-steps`, worded by the school's journey settings),
with "Already enrolled? See where you are" linking to sign-in.

### DFW-7: Pay owed fees

**Backend:** FEE-1 adds `student_charges` and a way to pay them through
checkout.

**Required:** `/account/payments` lists owed, paid and waived charges, and
pays owed ones through the existing card or PayPal flow (reuse the
`externalSuccessUrl` / thank-you pattern). Payment status comes only from
the backend's checkout status, never from the redirect alone (same rule as
`thank-you.tsx` today).

**Acceptance:** a $40 no-show fee shows as owed, is paid by card, then shows
as paid, and booking unblocks.

**Depends on:** DFW-3.

**Built (2026-11-30):** `/account/payments` (`client/src/pages/account/payments.tsx`)
lists owed fees per program with "Pay $X by card", and earlier paid or waived
fees. The proxy forwards `GET /api/account/charges` and
`POST /api/account/charges/checkout` (backend FEE-2, `/student/charges`); the
return address must be this site's `/account/payments`. The backend adds
`ref=<reference>` to it, and the page says "paid" only once
`/api/checkout/:reference/status` does. The account balance card links here
when fees are owed, and so does the `FEES_OWED` block on `/account/lessons`.
Program (tuition) balances are paid on the same page too (backend
`POST /student/balance/checkout`, proxied as `/api/account/balance/checkout`),
one "Pay $X by card" per child with `tuitionCents` owed; `/account`'s balance
card links there with "Pay online".

---

## Phase 4

### DFW-8: Buy more from the account

**Backend:** SHOP-1 adds eligible add-ons for a signed-in student, plus a
purchase linked to their existing enrollment.

**Today:** add-ons and upsells appear only during the first checkout
(`GET /api/add-ons` and `/api/cart/:cartId/upsells`, `server/routes.ts:575-631`).

**Required:** `/account/shop` lists eligible add-ons (extra hours, road
test). Buying one runs through checkout and returns to `/account` with the
new hours shown. The journey's "out of hours" step links here.

**Acceptance:** a student with 0 practice hours buys a 2-hour add-on, and
after payment `/account/lessons` shows 2 hours.

**Depends on:** DFW-3.

**Built (2026-11-30):** `/account/shop` (`client/src/pages/account/shop.tsx`)
lists the backend's add-ons per program and earlier purchases; "Buy" runs the
card checkout and comes back to `/account/shop?ref=…`, shown as paid only
once `/api/checkout/:reference/status` says so (shared
`components/payment-result.tsx`). Reached from "Add hours" on each program,
from the tracker's driving step when no driving hours are left, and from
`/account/lessons` when every hour type is used up. The proxy forwards
`GET /api/account/add-ons` and `POST /api/account/add-ons/checkout`
(return address must be this site's `/account/shop`).

---

## Phase 5

### DFW-9: State-specific wording and requirements

**Backend:** STATE-1 state profiles.

**Required:** replace the Texas wording module from DFW-0 (`content/state-tx.ts`) with
content returned by the backend for each location's state (road-test
requirements, regulator name, permit rules), keeping Texas as the fallback.

**Acceptance:** a location in another state shows that state's road-test
list and regulator name.

**Depends on:** DFW-0, backend STATE-1.

---

## New proxy routes this adds

The 25 proxy routes copied from All Ages grow by roughly these (final paths follow the backend's
`docs/headless-api.md` additions):

| Route | Item |
|---|---|
| `POST /api/promo-codes/validate` (if the backend adds validation) | DFW-1 |
| `POST /api/account/magic-link`, `POST /api/account/session` | DFW-3 |
| `GET /api/account/me` (student, linked students for parents) | DFW-3 |
| `GET /api/account/lessons`, `GET /api/account/slots`, `POST /api/account/slots/:id/book` (with `rescheduleBookingId` to move), `POST /api/account/lessons/:id/cancel` | DFW-4 |
| `GET /api/account/journey` | DFW-5 |
| `GET /api/account/road-test-eligibility` | DFW-6 |
| `GET /api/account/charges`, `POST /api/account/charges/:id/pay` | DFW-7 |
| `GET /api/account/add-ons`, `POST /api/account/purchases` | DFW-8 |

None of the `/api/account/*` routes should be cached across students. Any
cache must be keyed by student token, or skipped.

---

## Journey-first public site (built 2026-11-30)

Nawaz approved the clickable design on 2026-11-30. The home page asks "Who
is driving?" with three tiles (Teen, Adult, Road test only) and a call card
per location. Each path page (`/teen`, `/adult`, `/road-test`) shows its
numbered steps, a location switch, the programs priced for that location,
the top questions, and one Enroll button pinned to the bottom on phones.

- Copy, package IDs and location hours: `client/src/content/journeys.ts`.
- Shared pieces: `client/src/components/journey.tsx`.
- Enroll buttons open the existing wizard with `locationId` and `packageId`
  preselected. The adult permit class, lesson package and road-test
  warm-ups are separate checkouts; to sell them in one checkout, mark them
  as upsells of the parent package in Drivorata and the wizard offers them.
- Still to come from the owner: logo file, photos, third location, the top
  questions per path, and which Plano weekday hours are right.

## Content from the old site (built 2026-11-30)

Everything dfwdrivingschool.com said that the new site didn't, now has a home
(audit: Claude Doc "DFW content gap audit"):

- `/policies` (new): cancellations, road-test changes and refunds, class
  refunds, the teen 180-day contract and extensions, missed classes, payments,
  other fees. Copy in `client/src/content/policies.ts`. Every path links to it.
- `/road-test`: who can test (teen vs adult permit), the car check, fees, after
  you pass (US citizen vs not), FAQ.
- `/teen`: permit at 15 and license at 16, DPS permit documents, how the course
  runs, early registration, Fast Track, classroom only, private lessons, lesson
  rules.
- `/adult`: permit class schedule pattern and online option, DPS permit
  documents, lesson topics, single lessons, pick-up note.
- Home: selling points, 3 reviews, service-area cities, location emails.
  `/locations`: areas and ZIP codes. `/about`: mission and vision.
  `/contact`: "I want to..." reason and location (prefixed to the message).
  `/testimonials` and `/about` fall back to the old site's 8 reviews
  (`content/reviews.ts`) while the API has none. `/online-courses` shows the
  office's online courses (`OnlineOptions`) while the online catalog is empty.

Conflicts in the old site were settled as: card fee 4%, road-test admin fee
$35, Form 1317 at 18 to 24, extensions $35 / $75 / $90, late payment $25.
