import type { CheckoutStatus, ClassScheduleRow } from "@shared/schema";

// GA4 + Google Ads. The server injects the tag and window.__AADS_ANALYTICS__
// only when the IDs are set in env (server/seo.ts); otherwise every function
// here is a no-op.

interface AnalyticsConfig {
  ga4?: string;
  ads?: string;
  adsLabel?: string;
}

type Gtag = (...args: unknown[]) => void;

function config(): AnalyticsConfig | null {
  const w = window as unknown as { __AADS_ANALYTICS__?: AnalyticsConfig };
  return w.__AADS_ANALYTICS__ ?? null;
}

function gtag(...args: unknown[]): void {
  const fn = (window as unknown as { gtag?: Gtag }).gtag;
  if (config() && typeof fn === "function") fn(...args);
}

const CURRENCY = "USD";
const dollars = (cents: number) => Math.round(cents) / 100;

export interface AnalyticsItem {
  item_id: string;
  item_name: string;
  item_category?: string;
  item_variant?: string;
  price: number;
  quantity: 1;
}

export function classItem(row: ClassScheduleRow): AnalyticsItem {
  return {
    item_id: `offering-${row.offeringId}`,
    item_name: row.packageName,
    item_category: row.location.city || row.location.name,
    item_variant: row.dateRange,
    price: dollars(row.priceCents),
    quantity: 1,
  };
}

export function trackPageView(path: string): void {
  gtag("event", "page_view", { page_path: path, page_location: window.location.href, page_title: document.title });
}

export function trackViewSchedule(filters: { location: string | null; audience: string }): void {
  gtag("event", "view_schedule", { location_filter: filters.location ?? "all", audience_filter: filters.audience });
}

export function trackSelectClass(row: ClassScheduleRow, listName: "schedule" | "home"): void {
  gtag("event", "select_class", { item_list_name: listName, value: dollars(row.priceCents), currency: CURRENCY, items: [classItem(row)] });
}

export function trackBeginCheckout(valueCents: number, items: AnalyticsItem[]): void {
  gtag("event", "begin_checkout", { value: dollars(valueCents), currency: CURRENCY, items });
}

const PURCHASE_KEY = "aads_purchase_sent";

function alreadySent(reference: string): boolean {
  try {
    const sent = JSON.parse(localStorage.getItem(PURCHASE_KEY) || "[]") as string[];
    return sent.includes(reference);
  } catch {
    return false;
  }
}

function markSent(reference: string): void {
  try {
    const sent = JSON.parse(localStorage.getItem(PURCHASE_KEY) || "[]") as string[];
    localStorage.setItem(PURCHASE_KEY, JSON.stringify([...sent, reference].slice(-50)));
  } catch {
    // storage unavailable — GA4 also dedupes on transaction_id
  }
}

/** Fires purchase (GA4) and the Ads conversion once per reference, only for `paid`. */
export function trackPurchase(status: CheckoutStatus): void {
  const cfg = config();
  if (!cfg || status.state !== "paid" || alreadySent(status.reference)) return;
  const value = dollars(status.amountCents);
  const currency = status.currency || CURRENCY;
  gtag("event", "purchase", {
    transaction_id: status.reference,
    value,
    currency,
    items: status.items.map((item, i) => ({
      item_id: `${status.reference}-${i}`,
      item_name: item.name,
      item_category: item.locationName ?? undefined,
      quantity: 1,
    })),
  });
  if (cfg.ads && cfg.adsLabel) {
    gtag("event", "conversion", { send_to: `${cfg.ads}/${cfg.adsLabel}`, value, currency, transaction_id: status.reference });
  }
  markSent(status.reference);
}
