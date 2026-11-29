// Per-route <title>/description, shared by the server (rendered into the HTML
// for crawlers, server/seo.ts) and the client (document.title on navigation).

export const DEFAULT_TITLE = "All Ages Driving School | TDLR-Certified Driver Education";

export interface RouteMeta {
  title: string;
  description: string;
  /** Listed in sitemap.xml and indexable. */
  index: boolean;
  /** Emit the per-location DrivingSchool JSON-LD on this page. */
  jsonLd?: boolean;
}

const CITIES = "Cypress, Pasadena and Sugar Land, TX";

export const ROUTES: Record<string, RouteMeta> = {
  "/": {
    title: "All Ages Driving School | Driver Education in Cypress, Pasadena & Sugar Land, TX",
    description: `TDLR-certified driver education for teens and adults in ${CITIES}. See upcoming classes, enroll and pay online.`,
    index: true,
    jsonLd: true,
  },
  "/schedule": {
    title: "Class Schedule | All Ages Driving School",
    description: `Upcoming teen and adult driver education classes in ${CITIES}: dates, times, prices and seats left. Enroll online in minutes.`,
    index: true,
  },
  "/teen": {
    title: "Teen Driver Education | All Ages Driving School",
    description: `TDLR-approved teen driver education in ${CITIES}: classroom, behind-the-wheel lessons and road test preparation.`,
    index: true,
  },
  "/adult": {
    title: "Adult Driver Education & Lessons | All Ages Driving School",
    description: `Adult driver education and private driving lessons in ${CITIES}, for new drivers 18 and older.`,
    index: true,
  },
  "/online-courses": {
    title: "Online Driving Courses | All Ages Driving School",
    description: "Texas-approved online driver education courses you can take at your own pace.",
    index: true,
  },
  "/locations": {
    title: "Locations | All Ages Driving School",
    description: `Driving school locations in ${CITIES}, with addresses, phone numbers and upcoming classes.`,
    index: true,
    jsonLd: true,
  },
  "/packages": {
    title: "Packages & Prices | All Ages Driving School",
    description: `Driver education packages and prices for teens and adults in ${CITIES}.`,
    index: true,
  },
  "/road-test": {
    title: "Texas Road Test | All Ages Driving School",
    description: "Take your Texas driving road test with All Ages Driving School: requirements, what to bring, and booking.",
    index: true,
  },
  "/resources": {
    title: "Driver Resources | All Ages Driving School",
    description: "Guides for Texas learners: permits, the parent-taught log, the ITTD course and the road test.",
    index: true,
  },
  "/testimonials": {
    title: "Reviews | All Ages Driving School",
    description: "What students and parents say about learning to drive with All Ages Driving School.",
    index: true,
  },
  "/about": {
    title: "About Us | All Ages Driving School",
    description: "TDLR-certified driver education in Texas, with patient, experienced instructors.",
    index: true,
  },
  "/contact": {
    title: "Contact | All Ages Driving School",
    description: `Call the Cypress, Pasadena or Sugar Land location, or send us a message.`,
    index: true,
    jsonLd: true,
  },
  // Transactional and redirect routes: real pages, never indexed.
  "/teen/enroll": { title: "Teen Enrollment | All Ages Driving School", description: "Enroll in teen driver education.", index: false },
  "/adult/enroll": { title: "Adult Enrollment | All Ages Driving School", description: "Enroll in adult driver education.", index: false },
  "/online-courses/enroll": { title: "Online Course Enrollment | All Ages Driving School", description: "Enroll in an online course.", index: false },
  "/thank-you": { title: "Thank You | All Ages Driving School", description: "Your enrollment status.", index: false },
  "/enroll": { title: DEFAULT_TITLE, description: "Enroll online.", index: false },
  "/how-it-works": { title: DEFAULT_TITLE, description: "How enrollment works.", index: false },
};

export const NOT_FOUND: RouteMeta = { title: "Page Not Found | All Ages Driving School", description: "This page doesn't exist.", index: false };

export function routeMeta(path: string): { meta: RouteMeta; found: boolean } {
  const normalized = path.length > 1 ? path.replace(/\/+$/, "") : path;
  const meta = ROUTES[normalized];
  return meta ? { meta, found: true } : { meta: NOT_FOUND, found: false };
}
