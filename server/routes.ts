import { SCHOOL_NAME } from "@shared/site";
import type { Express } from "express";
import { createServer, type Server } from "http";
import rateLimit from "express-rate-limit";
import { contactSchema } from "@shared/schema";

const contactLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  max: 5,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: "Too many messages sent. Please wait an hour before trying again." },
});

interface RawPromotion {
  id: number;
  headline?: string | null;
  name?: string | null;
  description?: string | null;
  active?: boolean;
  badgeText?: string | null;
  badge?: string | null;
  locationId?: number | null;
  locationName?: string | null;
  validFrom?: string | null;
  validUntil?: string | null;
}

interface RawLocation {
  id: number;
  name: string;
}

const DRIVORATA_URL = process.env.DRIVORATA_URL || "https://drivorata.com";

function resolveImageUrl(url: string | null | undefined): string | null {
  if (!url) return null;
  if (url.startsWith("http://") || url.startsWith("https://")) return url;
  return `${DRIVORATA_URL}${url.startsWith("/") ? "" : "/"}${url}`;
}
const DRIVORATA_API_KEY = process.env.DRIVORATA_API_KEY || "";

// The tenant slug is resolved from the API key via GET /api/public/me, as the
// backend docs recommend: if an admin renames the school's slug, we pick up
// the new one on the next refresh instead of 403ing until a redeploy.
// SCHOOL_SLUG (env) is only the fallback while /api/public/me is unreachable.
let resolvedSlug = process.env.SCHOOL_SLUG || "";
const SLUG_REFRESH_MS = 10 * 60_000;

export function currentSlug(): string {
  return resolvedSlug;
}

async function resolveSlug(): Promise<void> {
  const response = await fetch(`${DRIVORATA_URL}/api/public/me`, {
    headers: authHeaders(),
  });
  if (!response.ok) {
    throw new Error(`/api/public/me responded ${response.status}`);
  }
  const me = (await response.json()) as { slug?: string };
  if (!me.slug) {
    throw new Error("/api/public/me returned no slug");
  }
  if (me.slug !== resolvedSlug) {
    console.log(
      `[tenant] slug resolved via /api/public/me: "${me.slug}"` +
        (resolvedSlug ? ` (was "${resolvedSlug}")` : ""),
    );
    resolvedSlug = me.slug;
  }
}

function startSlugResolution(): void {
  let attempt = 0;
  const run = async () => {
    try {
      await resolveSlug();
      attempt = 0;
      setTimeout(run, SLUG_REFRESH_MS).unref();
    } catch (err) {
      attempt++;
      const delay = Math.min(30_000, 1000 * 2 ** attempt);
      if (!resolvedSlug) {
        console.error(
          `[tenant] cannot resolve school slug (attempt ${attempt}) and SCHOOL_SLUG is unset — tenant API calls will fail until this succeeds:`,
          err,
        );
      } else {
        console.warn(
          `[tenant] slug refresh failed (attempt ${attempt}), continuing with "${resolvedSlug}":`,
          err,
        );
      }
      setTimeout(run, delay).unref();
    }
  };
  void run();
}

const OFFERINGS_CACHE_TTL_MS = 60_000;
const SIMPLE_CACHE_TTL_MS = 120_000;

interface GenericCacheEntry<T> {
  data: T;
  expiresAt: number;
}

function getCached<T>(cache: Map<string, GenericCacheEntry<T>>, key: string): T | null {
  const entry = cache.get(key);
  if (!entry) return null;
  if (Date.now() < entry.expiresAt) return entry.data;
  cache.delete(key);
  return null;
}

function setCached<T>(cache: Map<string, GenericCacheEntry<T>>, key: string, data: T, ttlMs: number): void {
  cache.set(key, { data, expiresAt: Date.now() + ttlMs });
}

type OfferingsCacheEntry = GenericCacheEntry<Array<{ package: unknown; offerings: unknown[] }>>;
const offeringsCache = new Map<number, OfferingsCacheEntry>();

const packagesCache = new Map<string, GenericCacheEntry<unknown>>();
const onlineCoursesCache = new Map<string, GenericCacheEntry<unknown>>();
const locationsCache = new Map<string, GenericCacheEntry<unknown>>();
const promotionsCache = new Map<string, GenericCacheEntry<unknown>>();
const addOnsCache = new Map<string, GenericCacheEntry<unknown>>();
const scheduleCache = new Map<string, GenericCacheEntry<unknown>>();

const SCHEDULE_PARAMS = ["locationId", "packageId", "audience", "from", "to"] as const;
const CHECKOUT_REFERENCE_RE = /^[A-Za-z0-9-]{3,40}$/;

function baseUrl() {
  return `${DRIVORATA_URL}/api/public/tenant/${resolvedSlug}`;
}

// Campaign attribution (backend contract C6) is forwarded on every checkout
// start; only these four string keys, length-capped.
const ATTRIBUTION_KEYS = ["utm_source", "utm_medium", "utm_campaign", "gclid"] as const;

function pickAttribution(body: Record<string, unknown>): Record<string, string> {
  const out: Record<string, string> = {};
  for (const key of ATTRIBUTION_KEYS) {
    const value = body?.[key];
    if (typeof value === "string" && value.trim()) out[key] = value.trim().slice(0, 200);
  }
  return out;
}

function authHeaders(): Record<string, string> {
  return {
    Authorization: `Bearer ${DRIVORATA_API_KEY}`,
    "Content-Type": "application/json",
  };
}

// School + locations for server-rendered SEO (JSON-LD). Cached; null when the
// upstream is unreachable so page rendering never waits on or fails with it.
export interface SeoSchool {
  name: string;
  locations: Array<{
    id: number; name: string; address: string; addressLine2: string | null;
    city: string; state: string; zip: string; phone: string | null;
  }>;
}
const SEO_SCHOOL_TTL_MS = 10 * 60_000;
let seoSchoolCache: { data: SeoSchool; expiresAt: number } | null = null;

export async function getSchoolForSeo(): Promise<SeoSchool | null> {
  if (seoSchoolCache && Date.now() < seoSchoolCache.expiresAt) return seoSchoolCache.data;
  try {
    const response = await fetch(baseUrl(), { headers: authHeaders(), signal: AbortSignal.timeout(3000) });
    if (!response.ok) return seoSchoolCache?.data ?? null;
    const raw = (await response.json()) as { tenant?: { name?: string }; locations?: SeoSchool["locations"] };
    const data: SeoSchool = { name: raw.tenant?.name || SCHOOL_NAME, locations: raw.locations ?? [] };
    seoSchoolCache = { data, expiresAt: Date.now() + SEO_SCHOOL_TTL_MS };
    return data;
  } catch {
    return seoSchoolCache?.data ?? null;
  }
}

export async function registerRoutes(
  httpServer: Server,
  app: Express
): Promise<Server> {
  startSlugResolution();

  app.get("/api/school", async (req, res) => {
    try {
      const locationId = req.query.locationId as string | undefined;
      const qs = locationId ? `?locationId=${encodeURIComponent(locationId)}` : "";
      const response = await fetch(`${baseUrl()}${qs}`, { headers: authHeaders() });
      const data = await response.json();
      res.status(response.status).json(data);
    } catch (error) {
      console.error("Error fetching school:", error);
      res.status(500).json({ error: "Failed to fetch school data" });
    }
  });

  app.get("/api/faqs", async (_req, res) => {
    try {
      const response = await fetch(`${baseUrl()}/faqs`, { headers: authHeaders() });
      if (!response.ok) {
        const text = await response.text();
        console.error("Drivorata FAQs error:", response.status, text);
        return res.status(response.status).json({ error: "Failed to fetch FAQs", details: text });
      }
      const data = await response.json();
      res.json(data);
    } catch (error) {
      console.error("Error fetching FAQs:", error);
      res.status(500).json({ error: "Failed to fetch FAQs" });
    }
  });

  app.get("/api/announcement", async (_req, res) => {
    try {
      const response = await fetch(`${baseUrl()}/announcement`);
      if (!response.ok) {
        return res.status(200).json({ announcement: null });
      }
      const data = await response.json();
      res.status(200).json(data);
    } catch (error) {
      console.error("Error fetching announcement:", error);
      res.status(200).json({ announcement: null });
    }
  });

  app.get("/api/packages", async (req, res) => {
    try {
      const locationId = req.query.locationId as string | undefined;
      const cacheKey = locationId ? `packages-${locationId}` : "packages";
      const cached = getCached(packagesCache, cacheKey);
      if (cached !== null) return res.json(cached);

      const qs = locationId ? `?locationId=${encodeURIComponent(locationId)}` : "";
      const response = await fetch(`${baseUrl()}/packages${qs}`, { headers: authHeaders() });
      const raw = await response.json();
      if (!response.ok) return res.status(response.status).json(raw);

      // Normalize package fields with safe defaults for back-compat
      const normalized = (Array.isArray(raw) ? raw : []).map((pkg: Record<string, unknown>) => ({
        ...pkg,
        kind: pkg.kind ?? "COHORT_BASED",
        requiresCohortSelection: pkg.requiresCohortSelection !== undefined
          ? pkg.requiresCohortSelection
          : pkg.kind !== "SIMPLE",
        sellableStandalone: pkg.sellableStandalone !== undefined
          ? pkg.sellableStandalone
          : !(pkg.isAddOn),
        availableAsUpsell: pkg.availableAsUpsell ?? !!(pkg.isAddOn),
        upsellParentPackageIds: pkg.upsellParentPackageIds ?? [],
        locationScopeMode: pkg.locationScopeMode ?? "ALL_LOCATIONS",
        availableLocationIds: pkg.availableLocationIds ?? [],
        audience: pkg.audience ?? null,
        imageUrl: resolveImageUrl(pkg.imageUrl as string | null | undefined),
      }));

      setCached(packagesCache, cacheKey, normalized, SIMPLE_CACHE_TTL_MS);
      res.json(normalized);
    } catch (error) {
      console.error("Error fetching packages:", error);
      res.status(500).json({ error: "Failed to fetch packages" });
    }
  });

  app.get("/api/online-courses", async (req, res) => {
    try {
      const locationId = req.query.locationId as string | undefined;
      const cacheKey = locationId ? `online-courses-${locationId}` : "online-courses";
      const cached = getCached(onlineCoursesCache, cacheKey);
      if (cached !== null) return res.json(cached);

      const qs = locationId ? `?locationId=${encodeURIComponent(locationId)}` : "";
      const response = await fetch(`${baseUrl()}/online-courses${qs}`, { headers: authHeaders() });
      const raw = await response.json();
      if (!response.ok) return res.status(response.status).json(raw);
      const data = (Array.isArray(raw) ? raw : []).map((c: Record<string, unknown>) => ({
        ...c,
        imageUrl: resolveImageUrl(c.imageUrl as string | null | undefined),
      }));
      setCached(onlineCoursesCache, cacheKey, data, SIMPLE_CACHE_TTL_MS);
      res.status(response.status).json(data);
    } catch (error) {
      console.error("Error fetching online courses:", error);
      res.status(500).json({ error: "Failed to fetch online courses" });
    }
  });

  app.get("/api/promotions", async (_req, res) => {
    try {
      const cached = getCached(promotionsCache, "promotions");
      if (cached !== null) return res.json(cached);

      const promoRes = await fetch(`${baseUrl()}/promotions`, { headers: authHeaders() });
      if (!promoRes.ok) {
        return res.status(promoRes.status).json({ error: "Failed to fetch promotions from upstream" });
      }
      const promoData: unknown = await promoRes.json();
      const rawPromos: RawPromotion[] = Array.isArray(promoData)
        ? (promoData as RawPromotion[])
        : Array.isArray((promoData as Record<string, unknown>)?.promotions)
          ? ((promoData as Record<string, unknown>).promotions as RawPromotion[])
          : [];

      let locationMap: Record<number, string> = {};
      try {
        const cachedLoc = getCached(locationsCache, "locations");
        let locData: unknown = cachedLoc;
        if (locData === null) {
          const locRes = await fetch(`${baseUrl()}/locations`, { headers: authHeaders() });
          locData = await locRes.json();
          if (locRes.ok) setCached(locationsCache, "locations", locData, SIMPLE_CACHE_TTL_MS);
        }
        const locations: RawLocation[] = Array.isArray(locData)
          ? (locData as RawLocation[])
          : Array.isArray((locData as Record<string, unknown>)?.locations)
            ? ((locData as Record<string, unknown>).locations as RawLocation[])
            : [];
        for (const loc of locations) {
          if (loc.id != null && loc.name) locationMap[loc.id] = loc.name;
        }
      } catch {
        locationMap = {};
      }

      const normalized = rawPromos.map((p: RawPromotion) => ({
        id: p.id,
        name: p.headline ?? p.name ?? "",
        description: p.description ?? null,
        active: p.active ?? false,
        badge: p.badgeText ?? p.badge ?? null,
        locationName: p.locationId != null
          ? (locationMap[p.locationId] ?? p.locationName ?? "School-wide")
          : (p.locationName ?? "School-wide"),
        validFrom: p.validFrom ?? null,
        validUntil: p.validUntil ?? null,
      }));

      const now = new Date();
      const filtered = normalized.filter(p => {
        if (p.validUntil && new Date(p.validUntil) < now) return false;
        if (p.validFrom && new Date(p.validFrom) > now) return false;
        return true;
      });

      setCached(promotionsCache, "promotions", filtered, SIMPLE_CACHE_TTL_MS);
      res.status(promoRes.status).json(filtered);
    } catch (error) {
      console.error("Error fetching promotions:", error);
      res.status(500).json({ error: "Failed to fetch promotions" });
    }
  });

  app.get("/api/locations", async (_req, res) => {
    try {
      const cached = getCached(locationsCache, "locations");
      if (cached !== null) return res.json(cached);

      const response = await fetch(`${baseUrl()}/locations`, { headers: authHeaders() });
      const data = await response.json();
      if (response.ok) setCached(locationsCache, "locations", data, SIMPLE_CACHE_TTL_MS);
      res.status(response.status).json(data);
    } catch (error) {
      console.error("Error fetching locations:", error);
      res.status(500).json({ error: "Failed to fetch locations" });
    }
  });

  app.get("/api/locations/:locationId/offerings", async (req, res) => {
    try {
      const locationId = Number(req.params.locationId);
      if (isNaN(locationId)) return res.status(400).json({ error: "Invalid locationId" });

      const cached = offeringsCache.get(locationId);
      if (cached) {
        if (Date.now() < cached.expiresAt) {
          return res.json(cached.data);
        }
        offeringsCache.delete(locationId);
      }

      const pkgRes = await fetch(`${baseUrl()}/packages`, { headers: authHeaders() });
      if (!pkgRes.ok) return res.status(pkgRes.status).json({ error: "Failed to fetch packages" });
      const packagesData = await pkgRes.json();
      const allPackages: Array<{ id: number; active?: boolean; isAddOn?: boolean; sellableStandalone?: boolean; requiresCohortSelection?: boolean }> = Array.isArray(packagesData) ? packagesData : [];
      const activePackages = allPackages.filter(p => p.active && p.sellableStandalone !== false);

      const results: Array<{ package: unknown; offerings: unknown[] }> = [];
      await Promise.all(
        activePackages.map(async (pkg) => {
          // SIMPLE packages (requiresCohortSelection === false) don't have cohorts
          if (pkg.requiresCohortSelection === false) return;
          try {
            const offeringsRes = await fetch(`${baseUrl()}/packages/${pkg.id}/offerings`, { headers: authHeaders() });
            if (!offeringsRes.ok) return;
            const offeringsData = await offeringsRes.json();
            const offerings: Array<{ locationId: number; status: string }> = Array.isArray(offeringsData) ? offeringsData : [];
            const locationOfferings = offerings.filter(
              o => o.locationId === locationId && o.status !== "DRAFT" && o.status !== "CANCELLED"
            );
            if (locationOfferings.length > 0) {
              results.push({ package: pkg, offerings: locationOfferings });
            }
          } catch {
            // skip packages that fail
          }
        })
      );

      offeringsCache.set(locationId, { data: results, expiresAt: Date.now() + OFFERINGS_CACHE_TTL_MS });

      res.json(results);
    } catch (error) {
      console.error("Error fetching location offerings:", error);
      res.status(500).json({ error: "Failed to fetch location offerings" });
    }
  });

  app.get("/api/packages/:pkgId/offerings", async (req, res) => {
    try {
      const { pkgId } = req.params;
      const response = await fetch(`${baseUrl()}/packages/${pkgId}/offerings`, { headers: authHeaders() });
      if (!response.ok) {
        const text = await response.text();
        console.error("Drivorata offerings error:", response.status, text);
        return res.status(response.status).json({ error: "Failed to fetch offerings", details: text });
      }
      const data = await response.json();
      res.json(data);
    } catch (error) {
      console.error("Error fetching offerings:", error);
      res.status(500).json({ error: "Failed to fetch offerings" });
    }
  });

  // Single offering detail — may contain an embedded sessions array
  app.get("/api/packages/:pkgId/offerings/:offeringId", async (req, res) => {
    try {
      const { pkgId, offeringId } = req.params;
      const url = `${baseUrl()}/packages/${pkgId}/offerings/${offeringId}`;
      const response = await fetch(url, { headers: authHeaders() });
      if (!response.ok) {
        const text = await response.text();
        console.error("Drivorata offering detail error:", response.status, text);
        return res.status(response.status).json({ error: "Failed to fetch offering", details: text });
      }
      const data = await response.json();
      const sessionCount = Array.isArray((data as Record<string, unknown>)?.sessions)
        ? ((data as Record<string, unknown>).sessions as unknown[]).length
        : "none";
      console.log(`Offering detail pkg=${pkgId} offering=${offeringId}: embedded sessions=${sessionCount}`);
      res.json(data);
    } catch (error) {
      console.error("Error fetching offering detail:", error);
      res.status(500).json({ error: "Failed to fetch offering detail" });
    }
  });

  // Sessions scoped to a specific offering/cohort
  app.get("/api/packages/:pkgId/offerings/:offeringId/sessions", async (req, res) => {
    try {
      const { pkgId, offeringId } = req.params;
      const url = `${baseUrl()}/packages/${pkgId}/offerings/${offeringId}/sessions`;
      const response = await fetch(url, { headers: authHeaders() });
      if (!response.ok) {
        const text = await response.text();
        console.error("Drivorata offering sessions error:", response.status, text);
        return res.status(response.status).json({ error: "Failed to fetch offering sessions", details: text });
      }
      const data = await response.json();
      const sessionCount = Array.isArray(data) ? data.length
        : Array.isArray((data as Record<string, unknown>)?.sessions)
          ? ((data as Record<string, unknown>).sessions as unknown[]).length
          : "unknown shape";
      console.log(`Offering sessions pkg=${pkgId} offering=${offeringId}: count=${sessionCount}`);
      res.json(data);
    } catch (error) {
      console.error("Error fetching offering sessions:", error);
      res.status(500).json({ error: "Failed to fetch offering sessions" });
    }
  });

  app.get("/api/sessions", async (req, res) => {
    try {
      const params = new URLSearchParams();
      if (req.query.type) params.set("type", req.query.type as string);
      if (req.query.locationId) params.set("locationId", req.query.locationId as string);
      if (req.query.from) params.set("from", req.query.from as string);
      if (req.query.to) params.set("to", req.query.to as string);
      if (req.query.offeringId) params.set("offeringId", req.query.offeringId as string);
      const qs = params.toString() ? `?${params.toString()}` : "";
      const url = `${baseUrl()}/sessions${qs}`;
      const response = await fetch(url, { headers: authHeaders() });
      if (!response.ok) {
        const text = await response.text();
        console.error("Drivorata sessions error:", response.status, text);
        return res.status(response.status).json({ error: "Failed to fetch sessions", details: text });
      }
      const data = await response.json();
      res.json(data);
    } catch (error) {
      console.error("Error fetching sessions:", error);
      res.status(500).json({ error: "Failed to fetch sessions" });
    }
  });

  app.get("/api/instructors", async (_req, res) => {
    try {
      const response = await fetch(`${baseUrl()}/instructors`, { headers: authHeaders() });
      const data = await response.json();
      res.status(response.status).json(data);
    } catch (error) {
      console.error("Error fetching instructors:", error);
      res.status(500).json({ error: "Failed to fetch instructors" });
    }
  });

  app.get("/api/payment-methods", async (_req, res) => {
    try {
      const response = await fetch(`${baseUrl()}/payment-methods`, { headers: authHeaders() });
      const data = await response.json();
      const methods: string[] = Array.isArray(data.methods) ? data.methods : [];
      // One card processor at most, whichever the school chose (backend §3.9).
      const cardProvider = methods.find((m) => m === "STRIPE" || m === "AUTHORIZE_NET");
      const transformed = {
        card: cardProvider ? { provider: cardProvider } : null,
        paypal: methods.includes("PAYPAL") && data.paypalClientId ? { clientId: data.paypalClientId, mode: "production" as const } : null,
        cash: methods.includes("CASH"),
        serviceFeeBps: (typeof data.serviceFeeBps === "number" && data.serviceFeeBps > 0) ? data.serviceFeeBps : null,
        serviceFeeFlatCents: (typeof data.serviceFeeFlatCents === "number" && data.serviceFeeFlatCents > 0) ? data.serviceFeeFlatCents : null,
      };
      res.status(response.status).json(transformed);
    } catch (error) {
      console.error("Error fetching payment methods:", error);
      res.status(500).json({ error: "Failed to fetch payment methods" });
    }
  });

  // Cart management routes
  app.post("/api/cart", async (_req, res) => {
    try {
      const cartRes = await fetch(`${baseUrl()}/cart`, {
        method: "POST",
        headers: authHeaders(),
        body: JSON.stringify({}),
      });
      const data = await cartRes.json();
      res.status(cartRes.status).json(data);
    } catch (error) {
      console.error("Error creating cart:", error);
      res.status(500).json({ error: "Failed to create cart" });
    }
  });

  app.post("/api/cart/:cartId/items", async (req, res) => {
    try {
      const { cartId } = req.params;
      const itemRes = await fetch(`${DRIVORATA_URL}/api/public/cart/${cartId}/items`, {
        method: "POST",
        headers: authHeaders(),
        body: JSON.stringify(req.body),
      });
      const data = await itemRes.json();
      res.status(itemRes.status).json(data);
    } catch (error) {
      console.error("Error adding cart item:", error);
      res.status(500).json({ error: "Failed to add item to cart" });
    }
  });

  app.get("/api/cart/:cartId/upsells", async (req, res) => {
    try {
      const { cartId } = req.params;
      const upsellRes = await fetch(`${DRIVORATA_URL}/api/public/cart/${cartId}/upsells`, {
        headers: authHeaders(),
      });
      const data = await upsellRes.json();
      if (!upsellRes.ok) return res.status(upsellRes.status).json(data);
      // Normalize: upsells API returns package-shaped objects where `id` is the package id.
      // Ensure `packageId` is always present so the client can POST items correctly.
      const items: Record<string, unknown>[] = Array.isArray(data) ? data : (data.upsells ?? []);
      const normalized = items.map(u => ({
        ...u,
        packageId: u.packageId ?? u.id,
        priceCents: (u.priceCents as number | null | undefined) ?? (u.price as number | null | undefined) ?? 0,
      }));
      res.json(normalized);
    } catch (error) {
      console.error("Error fetching cart upsells:", error);
      res.status(500).json({ error: "Failed to fetch upsells" });
    }
  });

  app.get("/api/add-ons", async (req, res) => {
    try {
      const params = new URLSearchParams();
      if (req.query.locationId) params.set("locationId", req.query.locationId as string);
      if (req.query.parentPackageId) params.set("parentPackageId", req.query.parentPackageId as string);
      const qs = params.toString() ? `?${params.toString()}` : "";
      const cacheKey = `add-ons${qs}`;
      const cached = getCached(addOnsCache, cacheKey);
      if (cached !== null) return res.json(cached);
      const response = await fetch(`${baseUrl()}/add-ons${qs}`, { headers: authHeaders() });
      const data = await response.json();
      if (response.ok) setCached(addOnsCache, cacheKey, data, SIMPLE_CACHE_TTL_MS);
      res.status(response.status).json(data);
    } catch (error) {
      console.error("Error fetching add-ons:", error);
      res.status(500).json({ error: "Failed to fetch add-ons" });
    }
  });

  app.delete("/api/cart/:cartId/items/:itemId", async (req, res) => {
    try {
      const { cartId, itemId } = req.params;
      const delRes = await fetch(`${DRIVORATA_URL}/api/public/cart/${cartId}/items/${itemId}`, {
        method: "DELETE",
        headers: authHeaders(),
      });
      if (delRes.status === 204) return res.status(204).end();
      const data = await delRes.json();
      res.status(delRes.status).json(data);
    } catch (error) {
      console.error("Error removing cart item:", error);
      res.status(500).json({ error: "Failed to remove cart item" });
    }
  });

  app.post("/api/enroll", async (req, res) => {
    try {
      const { offeringId, packageId, provider, student, externalSuccessUrl, externalCancelUrl, locationId, roadTestPackageId, cartId: preCreatedCartId, requiresCohortSelection } = req.body;

      // SIMPLE packages: use express checkout/start path directly
      if (requiresCohortSelection === false) {
        const response = await fetch(`${baseUrl()}/checkout/start`, {
          method: "POST",
          headers: authHeaders(),
          body: JSON.stringify({ packageId, provider, student, externalSuccessUrl, externalCancelUrl, locationId: locationId ?? undefined, roadTestPackageId: roadTestPackageId ?? undefined, ...pickAttribution(req.body) }),
        });
        const data = await response.json();
        return res.status(response.status).json(data);
      }

      if (typeof offeringId === "number" || preCreatedCartId) {
        // Cart-checkout flow: required by Drivorata whenever a specific offering/cohort
        // is selected — the API rejects checkout/start for such packages.
        // For card/PayPal, the webhook fires after payment and creates the enrollment.
        // For cash, cart-checkout/start returns { cashPayment: true } with no redirect,
        // and the admin confirms payment receipt in Drivorata to finalize the enrollment.

        let cartId: string = preCreatedCartId;

        if (!cartId) {
          // Step 1: create an empty cart
          const cartRes = await fetch(`${baseUrl()}/cart`, {
            method: "POST",
            headers: authHeaders(),
            body: JSON.stringify({}),
          });
          if (!cartRes.ok) {
            const err = await cartRes.text();
            console.error("Error creating cart:", cartRes.status, err);
            return res.status(cartRes.status).json({ message: "Failed to create cart" });
          }
          const cart = await cartRes.json();
          cartId = cart.id;

          // Step 2: add the offering to the cart (endpoint has no tenant slug)
          const itemRes = await fetch(`${DRIVORATA_URL}/api/public/cart/${cartId}/items`, {
            method: "POST",
            headers: authHeaders(),
            body: JSON.stringify({ packageId, offeringId, ...(locationId != null ? { locationId } : {}) }),
          });
          if (!itemRes.ok) {
            const err = await itemRes.text();
            console.error("Error adding cart item:", itemRes.status, err);
            return res.status(itemRes.status).json({ message: "Failed to add item to cart" });
          }
        }

        // Step 3: start checkout with the cart
        const checkoutRes = await fetch(`${baseUrl()}/cart-checkout/start`, {
          method: "POST",
          headers: authHeaders(),
          body: JSON.stringify({ cartId, provider, student, externalSuccessUrl, externalCancelUrl, locationId: locationId ?? undefined, ...pickAttribution(req.body) }),
        });
        const data = await checkoutRes.json();
        return res.status(checkoutRes.status).json(data);
      }

      // Direct checkout: used when no offering is selected (any payment method).
      // Creates the enrollment immediately without a cart. checkout/start will
      // reject packages that require a cohort — those always go through cart-checkout above.
      const response = await fetch(`${baseUrl()}/checkout/start`, {
        method: "POST",
        headers: authHeaders(),
        body: JSON.stringify(req.body),
      });
      const data = await response.json();
      res.status(response.status).json(data);
    } catch (error) {
      console.error("Error starting enrollment:", error);
      res.status(500).json({ error: "Failed to start enrollment" });
    }
  });

  app.post("/api/online-course-enroll", async (req, res) => {
    try {
      const response = await fetch(
        `${baseUrl()}/online-course-checkout/start`,
        {
          method: "POST",
          headers: authHeaders(),
          body: JSON.stringify(req.body),
        }
      );
      const data = await response.json();
      res.status(response.status).json(data);
    } catch (error) {
      console.error("Error starting online course enrollment:", error);
      res.status(500).json({ error: "Failed to start online course enrollment" });
    }
  });

  // Class schedule (backend contract C1): one row per upcoming class, already
  // shaped for the schedule table. Only the documented filters are forwarded.
  app.get("/api/schedule", async (req, res) => {
    try {
      const qs = new URLSearchParams();
      for (const key of SCHEDULE_PARAMS) {
        const value = req.query[key];
        if (typeof value === "string" && value) qs.set(key, value);
      }
      const query = qs.toString();
      const cached = getCached(scheduleCache, query);
      if (cached !== null) return res.json(cached);

      const response = await fetch(`${baseUrl()}/class-schedule${query ? `?${query}` : ""}`, { headers: authHeaders() });
      const data = await response.json();
      if (!response.ok) return res.status(response.status).json(data);
      setCached(scheduleCache, query, data, OFFERINGS_CACHE_TTL_MS);
      res.json(data);
    } catch (error) {
      console.error("Error fetching class schedule:", error);
      res.status(500).json({ error: "Failed to fetch class schedule" });
    }
  });

  // Checkout status by reference (backend contract C2), polled by the
  // thank-you page. Never cached: the backend asks the card processor while pending.
  app.get("/api/checkout/:reference/status", async (req, res) => {
    const { reference } = req.params;
    if (!CHECKOUT_REFERENCE_RE.test(reference)) {
      return res.status(400).json({ error: "Invalid reference" });
    }
    try {
      const response = await fetch(
        `${baseUrl()}/checkout/${encodeURIComponent(reference)}/status`,
        { headers: authHeaders() },
      );
      const data = await response.json();
      res.setHeader("Cache-Control", "no-store");
      res.status(response.status).json(data);
    } catch (error) {
      console.error("Error fetching checkout status:", error);
      res.status(500).json({ error: "Failed to fetch checkout status" });
    }
  });

  app.get("/api/enrollment/:id", async (req, res) => {
    try {
      const response = await fetch(
        `${DRIVORATA_URL}/api/public/enrollments/${req.params.id}/status`,
        { headers: authHeaders() }
      );
      const data = await response.json();
      res.status(response.status).json(data);
    } catch (error) {
      console.error("Error fetching enrollment:", error);
      res.status(500).json({ error: "Failed to fetch enrollment status" });
    }
  });

  app.get("/api/testimonials", async (_req, res) => {
    try {
      const response = await fetch(`${baseUrl()}/testimonials`, { headers: authHeaders() });
      const data = await response.json();
      res.status(response.status).json(data);
    } catch (error) {
      console.error("Error fetching testimonials:", error);
      res.status(500).json({ error: "Failed to fetch testimonials" });
    }
  });

  app.post("/api/testimonials", async (req, res) => {
    try {
      const response = await fetch(`${baseUrl()}/testimonials`, {
        method: "POST",
        headers: authHeaders(),
        body: JSON.stringify(req.body),
      });
      const data = await response.json();
      res.status(response.status).json(data);
    } catch (error) {
      console.error("Error submitting testimonial:", error);
      res.status(500).json({ error: "Failed to submit testimonial" });
    }
  });

  app.post("/api/contact", contactLimiter, async (req, res) => {
    try {
      if (typeof req.body.website === "string" && req.body.website.trim() !== "") {
        return res.status(400).json({ error: "Invalid form data" });
      }
      const parsed = contactSchema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({ error: "Invalid form data", details: parsed.error.issues });
      }
      const { phone, ...rest } = parsed.data;
      const payload = { ...rest, ...(phone ? { phone } : {}) };
      const response = await fetch(`${baseUrl()}/contact`, {
        method: "POST",
        headers: authHeaders(),
        body: JSON.stringify(payload),
      });
      const data = await response.json();
      return res.status(response.status).json(response.ok ? { success: true, ...data } : data);
    } catch (error) {
      console.error("Error sending contact message:", error);
      res.status(500).json({ error: "Failed to send message" });
    }
  });

  return httpServer;
}
