// Campaign attribution (backend contract C6): keep the ad/campaign parameters
// from the URL the visitor first landed on, then send them with checkout so the
// school sees which campaign produced each payment.

export const ATTRIBUTION_KEYS = ["utm_source", "utm_medium", "utm_campaign", "gclid"] as const;
export type Attribution = Partial<Record<(typeof ATTRIBUTION_KEYS)[number], string>>;

const STORAGE_KEY = "aads_attribution";
const MAX_LEN = 200;

/** Call once on page load. First touch wins for the browser session. */
export function captureAttribution(search: string = window.location.search): void {
  try {
    if (sessionStorage.getItem(STORAGE_KEY)) return;
    const params = new URLSearchParams(search);
    const found: Attribution = {};
    for (const key of ATTRIBUTION_KEYS) {
      const value = params.get(key)?.trim();
      if (value) found[key] = value.slice(0, MAX_LEN);
    }
    if (Object.keys(found).length > 0) {
      sessionStorage.setItem(STORAGE_KEY, JSON.stringify(found));
    }
  } catch {
    // storage unavailable (private mode etc.) — attribution is best-effort
  }
}

/** The captured parameters, ready to spread into a checkout request body. */
export function getAttribution(): Attribution {
  try {
    const raw = sessionStorage.getItem(STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as Record<string, unknown>;
    const out: Attribution = {};
    for (const key of ATTRIBUTION_KEYS) {
      if (typeof parsed[key] === "string" && parsed[key]) out[key] = parsed[key] as string;
    }
    return out;
  } catch {
    return {};
  }
}
