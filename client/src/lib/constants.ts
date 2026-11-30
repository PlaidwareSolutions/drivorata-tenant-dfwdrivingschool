export type { PackageLanguage, PackageAudience, PackageTier } from "@shared/schema";
import type { PackageLanguage, PackageAudience, PackageTier } from "@shared/schema";
import { STATE } from "@/content/state-tx";
export { SCHOOL_NAME as FALLBACK_SCHOOL_NAME } from "@shared/site";
export { FALLBACK_LOCATION_PHONES, ABOUT_MISSION, ABOUT_VISION, ABOUT_STORY, TAGLINE, HERO_SUBTITLE } from "@/content/school";
import { SCHOOL_REVIEWS } from "@/content/reviews";
export { TEEN_ROAD_TEST_REQUIREMENTS, ADULT_ROAD_TEST_REQUIREMENTS, FEATURES } from "@/content/state-tx";









export function formatPrice(cents: number): string {
  return `$${(cents / 100).toFixed(2)}`;
}

/** A package's price in cents: the location-resolved `priceCents` when sent, else `price` (also cents). */
export function packagePriceCents(pkg: { priceCents?: number | null; price?: number | null }): number {
  return pkg.priceCents ?? pkg.price ?? 0;
}

export function formatDate(dateStr: string, timezone?: string): string {
  const date = new Date(dateStr);
  return date.toLocaleDateString("en-US", {
    weekday: "short",
    month: "short",
    day: "numeric",
    year: "numeric",
    timeZone: timezone || "America/Chicago",
  });
}

export function formatTime(dateStr: string, timezone?: string): string {
  const date = new Date(dateStr);
  return date.toLocaleTimeString("en-US", {
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
    timeZone: timezone || "America/Chicago",
  });
}

export function calculateAge(dob: string): number {
  const today = new Date();
  const birth = new Date(dob);
  let age = today.getFullYear() - birth.getFullYear();
  const m = today.getMonth() - birth.getMonth();
  if (m < 0 || (m === 0 && today.getDate() < birth.getDate())) {
    age--;
  }
  return age;
}

export function getAgeLabel(min: number | null | undefined, max: number | null | undefined): string {
  if (min && max) return `Ages ${min}–${max}`;
  if (min) return `${min}+`;
  if (max) return `Up to ${max}`;
  return "Any age";
}

export function getPackageAgeMin(pkg: { ageRestrictionMin?: number | null; ageMin?: number | null }): number | null {
  return pkg.ageMin ?? pkg.ageRestrictionMin ?? null;
}

export function getPackageAgeMax(pkg: { ageRestrictionMax?: number | null; ageMax?: number | null }): number | null {
  return pkg.ageMax ?? pkg.ageRestrictionMax ?? null;
}

export interface ApiTestimonial {
  id: number;
  name: string;
  rating: number;
  quote: string;
  role?: string | null;
  location?: string | null;
}

/** Testimonials from the API; the reviews from the school's old site until the office adds its own. */
export function normalizeTestimonials(data: unknown): ApiTestimonial[] {
  let list: ApiTestimonial[] = [];
  if (Array.isArray(data)) list = data as ApiTestimonial[];
  else if (data && Array.isArray((data as { testimonials?: ApiTestimonial[] }).testimonials)) {
    list = (data as { testimonials: ApiTestimonial[] }).testimonials;
  }
  return list.length > 0 ? list : SCHOOL_REVIEWS;
}

export function getInstructionMethodLabel(method: string): string {
  switch (method) {
    case "SEQUENTIAL": return `${STATE.regulatorApproval} — Sequential`;
    case "CONCURRENT": return `${STATE.regulatorApproval} — Concurrent`;
    default: return "";
  }
}

export function getLanguageLabel(lang: PackageLanguage | null | undefined): string {
  return lang === "SPANISH" ? "Español" : "English";
}

export function filterByLanguage<T extends { language?: PackageLanguage | null }>(
  items: T[],
  lang: PackageLanguage | null,
): T[] {
  if (!lang) return items;
  return items.filter(item => {
    const itemLang = item.language ?? "ENGLISH";
    return itemLang === lang;
  });
}

export function getPackageTier(pkg: { tier?: PackageTier | string | null }): PackageTier {
  return pkg.tier === "AUXILIARY" ? "AUXILIARY" : "PRIMARY";
}

export function partitionByTier<T extends { tier?: PackageTier | string | null }>(
  items: T[],
): { primary: T[]; auxiliary: T[] } {
  const primary: T[] = [];
  const auxiliary: T[] = [];
  for (const item of items) {
    if (getPackageTier(item) === "AUXILIARY") auxiliary.push(item);
    else primary.push(item);
  }
  return { primary, auxiliary };
}

export function getAudienceLabel(audience: PackageAudience | null | undefined): string | null {
  if (audience === "TEENS") return "Teens";
  if (audience === "ADULTS") return "Adults";
  return null;
}

/** Card (either processor) and PayPal carry the service fee; cash never does. */
export function providerCarriesFee(provider: string): boolean {
  return provider === "STRIPE" || provider === "AUTHORIZE_NET" || provider === "PAYPAL";
}

export function previewServiceFee({
  subtotalCents,
  bps,
  flatCents,
  provider,
}: {
  subtotalCents: number;
  bps?: number | null;
  flatCents?: number | null;
  provider: string;
}): { percentCents: number; flatCents: number; totalFeeCents: number } {
  if (!providerCarriesFee(provider)) {
    return { percentCents: 0, flatCents: 0, totalFeeCents: 0 };
  }
  const bpsNum = bps ?? 0;
  const percentCents = bpsNum > 0 ? Math.round((subtotalCents * bpsNum) / 10000) : 0;
  const flat = Math.max(0, Math.min(10000, flatCents ?? 0));
  return { percentCents, flatCents: flat, totalFeeCents: percentCents + flat };
}

export function formatPercent(bps: number): string {
  return `${(bps / 100).toFixed(2)}%`;
}

export const TIER_HEADINGS = {
  primary: { title: "Programs", subtitle: null as string | null },
  auxiliary: {
    title: "Add-on services",
    subtitle: "Optional services you can add to any program.",
  },
};
