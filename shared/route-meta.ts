// Per-route <title>/description, shared by the server (rendered into the HTML
// for crawlers, server/seo.ts) and the client (document.title on navigation).

export const DEFAULT_TITLE = "DFW Driving School | TDLR-Certified Driver Education";

export interface RouteMeta {
  title: string;
  description: string;
  /** Listed in sitemap.xml and indexable. */
  index: boolean;
  /** Emit the per-location DrivingSchool JSON-LD on this page. */
  jsonLd?: boolean;
}

const CITIES = "Plano and Frisco, TX";

export const ROUTES: Record<string, RouteMeta> = {
  "/": {
    title: "DFW Driving School | Driver Education in Plano & Frisco, TX",
    description: `TDLR-certified driver education for teens and adults in ${CITIES}. See upcoming classes, enroll and pay online.`,
    index: true,
    jsonLd: true,
  },
  "/schedule": {
    title: "Class Schedule | DFW Driving School",
    description: `Upcoming teen and adult driver education classes in ${CITIES}: dates, times, prices and seats left. Enroll online in minutes.`,
    index: true,
  },
  "/teen": {
    title: "Teen Driver Education | DFW Driving School",
    description: `TDLR-approved teen driver education in ${CITIES}: classroom, behind-the-wheel lessons and road test preparation.`,
    index: true,
  },
  "/adult": {
    title: "Adult Driver Education & Lessons | DFW Driving School",
    description: `Adult driver education and private driving lessons in ${CITIES}, for new drivers 18 and older.`,
    index: true,
  },
  "/online-courses": {
    title: "Online Driving Courses | DFW Driving School",
    description: "Texas-approved online driver education courses you can take at your own pace.",
    index: true,
  },
  "/locations": {
    title: "Locations | DFW Driving School",
    description: `Driving school locations in ${CITIES}, with addresses, phone numbers and upcoming classes.`,
    index: true,
    jsonLd: true,
  },
  "/packages": {
    title: "Packages & Prices | DFW Driving School",
    description: `Driver education packages and prices for teens and adults in ${CITIES}.`,
    index: true,
  },
  "/road-test": {
    title: "Texas Road Test | DFW Driving School",
    description: "Take your Texas driving road test with DFW Driving School: requirements, what to bring, and booking.",
    index: true,
  },
  "/resources": {
    title: "Driver Resources | DFW Driving School",
    description: "Guides for Texas learners: permits, the parent-taught log, the ITTD course and the road test.",
    index: true,
  },
  "/testimonials": {
    title: "Reviews | DFW Driving School",
    description: "What students and parents say about learning to drive with DFW Driving School.",
    index: true,
  },
  "/policies": {
    title: "Fees, Cancellations and Refunds | DFW Driving School",
    description: "DFW Driving School policies: lesson and road test cancellations, refunds, the teen 180-day contract and extensions, missed classes, payments and fees.",
    index: true,
  },
  "/about": {
    title: "About Us | DFW Driving School",
    description: "TDLR-certified driver education in Texas, with patient, experienced instructors.",
    index: true,
  },
  "/contact": {
    title: "Contact | DFW Driving School",
    description: `Call our Plano or Frisco location, or send us a message.`,
    index: true,
    jsonLd: true,
  },
  // Transactional and redirect routes: real pages, never indexed.
  "/teen/enroll": { title: "Teen Enrollment | DFW Driving School", description: "Enroll in teen driver education.", index: false },
  "/adult/enroll": { title: "Adult Enrollment | DFW Driving School", description: "Enroll in adult driver education.", index: false },
  "/online-courses/enroll": { title: "Online Course Enrollment | DFW Driving School", description: "Enroll in an online course.", index: false },
  "/thank-you": { title: "Thank You | DFW Driving School", description: "Your enrollment status.", index: false },
  "/enroll": { title: DEFAULT_TITLE, description: "Enroll online.", index: false },
  "/how-it-works": { title: DEFAULT_TITLE, description: "How enrollment works.", index: false },
  // DFW-3: the family account; private, never indexed.
  "/account": { title: "My Account | DFW Driving School", description: "Your lessons, progress and balance.", index: false },
  "/account/lessons": { title: "My Lessons | DFW Driving School", description: "Book, move or cancel driving lessons.", index: false },
  "/account/payments": { title: "Payments | DFW Driving School", description: "Pay your program balance and fees.", index: false },
  "/account/shop": { title: "Add Hours | DFW Driving School", description: "Add driving hours or a road test to your program.", index: false },
  "/account/sign-in": { title: "Sign In | DFW Driving School", description: "Sign in to your student or parent account.", index: false },
};

export const NOT_FOUND: RouteMeta = { title: "Page Not Found | DFW Driving School", description: "This page doesn't exist.", index: false };

export function routeMeta(path: string): { meta: RouteMeta; found: boolean } {
  const normalized = path.length > 1 ? path.replace(/\/+$/, "") : path;
  const meta = ROUTES[normalized];
  return meta ? { meta, found: true } : { meta: NOT_FOUND, found: false };
}
