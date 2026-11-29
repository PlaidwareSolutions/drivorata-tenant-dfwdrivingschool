export type { PackageLanguage, PackageAudience, PackageTier } from "@shared/schema";
import type { PackageLanguage, PackageAudience, PackageTier } from "@shared/schema";

export const FALLBACK_SCHOOL_NAME = "All Ages Driving School";
// Last resort only, for when the locations API can't be reached. Normal display
// reads each location's phone from the API (see components/location-phones.tsx).
export const FALLBACK_LOCATION_PHONES = [
  { id: "cypress", label: "Cypress", phone: "281-859-3100" },
  { id: "pasadena", label: "Pasadena", phone: "713-947-7322" },
  { id: "sugar-land", label: "Sugar Land", phone: "281-948-3800" },
];

export const ABOUT_MISSION = `We are dedicated to providing the highest quality driver education in Texas. Our mission is to develop safe, confident, and responsible drivers through comprehensive instruction that meets and exceeds TDLR standards. Every student who completes our program leaves with the skills, knowledge, and confidence to navigate Texas roads safely.`;

export const ABOUT_STORY = `Founded with a passion for road safety and driver education, our school has been serving the Texas community with excellence. We believe that quality driver education is the foundation of safer roads and communities. Our state-of-the-art facilities, experienced instructors, and proven curriculum set us apart as a leader in Texas driving education.`;

export const TAGLINE = "Your Road to Confidence Starts Here";

export const TEEN_ROAD_TEST_REQUIREMENTS = [
  "Complete both Phase 1 (classroom) and Phase 2 (in-car) — receive your DE-964 certificate",
  "30-Hour Parent Log completed (includes 10 hours of nighttime driving)",
  "At least 16 years old but under 18, with a valid learner's permit held for 6+ months",
  "ITTD Impact Texas Drivers certificate less than 90 days old",
  "VOE form dated no more than 30 days before road test",
  "Proof of Texas vehicle registration and financial responsibility (insurance)",
  "After passing: parent brings results + documents to DPS for the Provisional Driver License",
];

export const ADULT_ROAD_TEST_REQUIREMENTS = [
  "Valid Texas learner's permit (not expired)",
  "ITTD Impact Texas Drivers certificate less than 90 days old",
  "Proof of Texas vehicle registration and financial responsibility (insurance)",
  "Must have held a learner's permit for at least 6 months if under 25",
  "Government-issued photo ID",
  "After passing: take results to DPS to receive your Texas Driver License",
];

export const HERO_SUBTITLE = "TDLR-certified driver education in Texas. Expert instructors, flexible scheduling, and a proven track record of success.";

export const FEATURES = [
  {
    title: "TDLR Certified",
    description: "Fully licensed and approved by the Texas Department of Licensing and Regulation for quality driver education.",
    icon: "Shield" as const,
  },
  {
    title: "Flexible Scheduling",
    description: "Choose from a variety of class times and session options that fit your busy schedule.",
    icon: "Calendar" as const,
  },
  {
    title: "Expert Instructors",
    description: "Learn from experienced, patient instructors dedicated to building safe, confident drivers.",
    icon: "GraduationCap" as const,
  },
];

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
  return "All ages";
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

export function normalizeTestimonials(data: unknown): ApiTestimonial[] {
  if (Array.isArray(data)) return data as ApiTestimonial[];
  if (data && Array.isArray((data as { testimonials?: ApiTestimonial[] }).testimonials)) {
    return (data as { testimonials: ApiTestimonial[] }).testimonials;
  }
  return [];
}

export function getInstructionMethodLabel(method: string): string {
  switch (method) {
    case "SEQUENTIAL": return "Texas TDLR Approved — Sequential";
    case "CONCURRENT": return "Texas TDLR Approved — Concurrent";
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
