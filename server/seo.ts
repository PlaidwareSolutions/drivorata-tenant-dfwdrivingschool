import { SITE_URL as DEFAULT_SITE_URL } from "@shared/site";
import type { Express } from "express";
import { getSchoolForSeo, type SeoSchool } from "./routes";
import { ROUTES, routeMeta } from "@shared/route-meta";

// Server-rendered <head> for the SPA: per-route title/description/canonical,
// DrivingSchool JSON-LD per location, and the analytics bootstrap. Crawlers and
// link previews see these without running JavaScript.

const SITE_URL = (process.env.PUBLIC_SITE_URL || DEFAULT_SITE_URL).replace(/\/+$/, "");
// Preview hosts (e.g. dfw.drivorata.com before the cutover): every page says
// noindex and robots.txt disallows everything, so the preview never competes
// with dfwdrivingschool.com in search.
const NOINDEX = /^(1|true|yes)$/i.test(process.env.SITE_NOINDEX ?? "");
function escapeHtml(value: string): string {
  return value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

/** JSON inside <script>: neutralise "</script>" and HTML comment openers. */
function scriptJson(value: unknown): string {
  return JSON.stringify(value).replace(/</g, "\\u003c");
}

function locationJsonLd(school: SeoSchool) {
  return school.locations.map((loc) => {
    const city = loc.city || loc.name.replace(/,\s*TX$/i, "");
    return {
      "@context": "https://schema.org",
      "@type": "DrivingSchool",
      "@id": `${SITE_URL}/locations#location-${loc.id}`,
      name: `${school.name} — ${city}`,
      url: `${SITE_URL}/schedule?location=${loc.id}`,
      ...(loc.phone ? { telephone: loc.phone } : {}),
      address: {
        "@type": "PostalAddress",
        streetAddress: [loc.address, loc.addressLine2].filter(Boolean).join(", "),
        addressLocality: city,
        addressRegion: loc.state || "TX",
        postalCode: loc.zip,
        addressCountry: "US",
      },
      // No openingHoursSpecification: the footer's hours (Mon–Fri 2–7pm,
      // Sat 9am–2pm) are unconfirmed by the owner. Add them once confirmed.
    };
  });
}

// Analytics IDs come from env and are validated so nothing else can be
// injected into the page. Unset → no tag is loaded at all.
function analyticsConfig() {
  const ga4 = process.env.GA4_MEASUREMENT_ID?.trim();
  const ads = process.env.GOOGLE_ADS_ID?.trim();
  const adsLabel = process.env.GOOGLE_ADS_CONVERSION_LABEL?.trim();
  return {
    ga4: ga4 && /^G-[A-Z0-9]{4,20}$/.test(ga4) ? ga4 : undefined,
    ads: ads && /^AW-\d{6,15}$/.test(ads) ? ads : undefined,
    adsLabel: adsLabel && /^[A-Za-z0-9_-]{4,40}$/.test(adsLabel) ? adsLabel : undefined,
  };
}

function analyticsHead(): string {
  const cfg = analyticsConfig();
  const primary = cfg.ga4 || cfg.ads;
  if (!primary) return "";
  const configs = [
    cfg.ga4 ? `gtag('config',${scriptJson(cfg.ga4)},{send_page_view:false});` : "",
    cfg.ads ? `gtag('config',${scriptJson(cfg.ads)});` : "",
  ].join("");
  return [
    `<script>window.__AADS_ANALYTICS__=${scriptJson(cfg)};</script>`,
    `<script async src="https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(primary)}"></script>`,
    `<script>window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}gtag('js',new Date());${configs}</script>`,
  ].join("\n    ");
}

/** Rewrites index.html's <head> for one request path. */
export async function renderHead(template: string, path: string): Promise<{ html: string; status: number }> {
  const { meta, found } = routeMeta(path);
  const canonicalPath = path.length > 1 ? path.replace(/\/+$/, "") : "/";
  const url = `${SITE_URL}${canonicalPath}`;
  const title = escapeHtml(meta.title);
  const description = escapeHtml(meta.description);

  let html = template
    .replace(/<title>[\s\S]*?<\/title>/, `<title>${title}</title>`)
    .replace(/<meta name="description" content="[^"]*"\s*\/?>/, `<meta name="description" content="${description}" />`)
    .replace(/<meta property="og:title" content="[^"]*"\s*\/?>/, `<meta property="og:title" content="${title}" />`)
    .replace(/<meta property="og:description" content="[^"]*"\s*\/?>/, `<meta property="og:description" content="${description}" />`)
    .replace(/<meta property="og:url" content="[^"]*"\s*\/?>/, `<meta property="og:url" content="${escapeHtml(url)}" />`);

  const extra: string[] = [];
  if (meta.index && !NOINDEX) extra.push(`<link rel="canonical" href="${escapeHtml(url)}" />`);
  else extra.push(`<meta name="robots" content="noindex" />`);

  if (meta.jsonLd) {
    const school = await getSchoolForSeo();
    if (school && school.locations.length > 0) {
      extra.push(`<script type="application/ld+json">${scriptJson(locationJsonLd(school))}</script>`);
    }
  }

  const analytics = analyticsHead();
  if (analytics) extra.push(analytics);

  html = html.replace("</head>", `    ${extra.join("\n    ")}\n  </head>`);
  return { html, status: found ? 200 : 404 };
}

export function registerSeoRoutes(app: Express) {
  app.get("/robots.txt", (_req, res) => {
    if (NOINDEX) {
      res.type("text/plain").send("User-agent: *\nDisallow: /\n");
      return;
    }
    const disallow = Object.entries(ROUTES).filter(([, m]) => !m.index).map(([p]) => `Disallow: ${p}`);
    res.type("text/plain").send(
      ["User-agent: *", "Allow: /", ...disallow, "Disallow: /api/", "", `Sitemap: ${SITE_URL}/sitemap.xml`, ""].join("\n"),
    );
  });

  app.get("/sitemap.xml", (_req, res) => {
    const urls = Object.entries(ROUTES)
      .filter(([, m]) => m.index)
      .map(([p]) => `  <url><loc>${escapeHtml(`${SITE_URL}${p === "/" ? "/" : p}`)}</loc></url>`);
    res.type("application/xml").send(
      `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join("\n")}\n</urlset>\n`,
    );
  });
}
