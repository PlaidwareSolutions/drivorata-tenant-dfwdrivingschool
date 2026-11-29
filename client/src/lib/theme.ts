import { useEffect } from "react";
import { useSchool } from "@/hooks/use-school";

// DFW-0: brand colors come from the school's `theme` in /api/school. The CSS
// in index.css holds DFW's black and yellow as the built-in fallback, so the
// site looks right before (or without) the API.

/** "#ffcc00" or "#fc0" → "48 100% 50%" (the HSL triplet our CSS variables use). */
export function hexToHslTriplet(hex: string): string | null {
  const m = /^#?([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(hex.trim());
  if (!m) return null;
  let h = m[1];
  if (h.length === 3) h = h.split("").map((c) => c + c).join("");
  const r = parseInt(h.slice(0, 2), 16) / 255;
  const g = parseInt(h.slice(2, 4), 16) / 255;
  const b = parseInt(h.slice(4, 6), 16) / 255;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const l = (max + min) / 2;
  let hue = 0;
  let sat = 0;
  if (max !== min) {
    const d = max - min;
    sat = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    if (max === r) hue = (g - b) / d + (g < b ? 6 : 0);
    else if (max === g) hue = (b - r) / d + 2;
    else hue = (r - g) / d + 4;
    hue *= 60;
  }
  return `${Math.round(hue)} ${Math.round(sat * 100)}% ${Math.round(l * 100)}%`;
}

/** Relative luminance (WCAG) of a hex color. */
function luminance(hex: string): number {
  let h = hex.replace("#", "");
  if (h.length === 3) h = h.split("").map((c) => c + c).join("");
  const [r, g, b] = [0, 2, 4].map((i) => {
    const c = parseInt(h.slice(i, i + 2), 16) / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/** WCAG contrast ratio between two hex colors. */
export function contrast(a: string, b: string): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

/**
 * Text color for a background: near-black on light colors (yellow), white on
 * dark ones, whichever has more contrast.
 */
export function readableForeground(hex: string): string {
  const L = luminance(hex);
  const onBlack = (L + 0.05) / 0.05;
  const onWhite = 1.05 / (L + 0.05);
  return onBlack >= onWhite ? "0 0% 8%" : "0 0% 100%";
}

const isHex = (v: string | null | undefined): v is string => !!v && /^#?([0-9a-f]{3}|[0-9a-f]{6})$/i.test(v.trim());

/** Drivorata's own default colors mean the school hasn't set its theme: keep DFW's. */
const PLATFORM_DEFAULTS = new Set(["#2563eb", "#64748b"]);
const brandColor = (v: string | null | undefined): string | null =>
  isHex(v) && !PLATFORM_DEFAULTS.has(v.trim().toLowerCase()) ? v.trim() : null;

/** Apply the API theme over the built-in palette. */
export function useSchoolTheme() {
  const { data } = useSchool();
  const theme = data?.theme;
  useEffect(() => {
    const root = document.documentElement;
    const set = (name: string, value: string | null) => (value ? root.style.setProperty(name, value) : root.style.removeProperty(name));
    const primary = brandColor(theme?.primaryColor);
    const secondary = brandColor(theme?.secondaryColor);
    set("--primary", primary ? hexToHslTriplet(primary) : null);
    // Black buttons read best with the school's yellow text when it has the contrast.
    const onPrimary = primary && secondary && contrast(primary, secondary) >= 4.5 ? hexToHslTriplet(secondary) : primary ? readableForeground(primary) : null;
    set("--primary-foreground", onPrimary);
    set("--accent", secondary ? hexToHslTriplet(secondary) : null);
    set("--accent-foreground", secondary ? readableForeground(secondary) : null);
    if (theme?.fontFamily && theme.fontFamily !== "Inter" && /^[\w\s,'"-]{1,80}$/.test(theme.fontFamily)) set("--font-sans", `${theme.fontFamily}, Inter, sans-serif`);
  }, [theme?.primaryColor, theme?.secondaryColor, theme?.fontFamily]);
}

export function SchoolTheme() {
  useSchoolTheme();
  return null;
}
