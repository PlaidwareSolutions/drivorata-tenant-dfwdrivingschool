// The journey-first public site (approved design, 2026-11-30): the home page
// asks "Who is driving?" and each path shows its steps, the program choices at
// the visitor's location, and one Enroll button. Wording lives here; names,
// phones, addresses and prices come from the Drivorata API.
//
// Package IDs are DFW's catalog in Drivorata (tenant dfw-driving-school). A
// package the API doesn't return (inactive, or not sold at that location) is
// simply left out of the page.

export type PathKey = "teen" | "adult" | "road-test";

export interface JourneyStepCopy {
  title: string;
  detail: string;
}

export interface Faq {
  q: string;
  a: string;
}

/** Shown next to each location: a short label and the opening hours from the school's site. */
export const LOCATION_EXTRAS: Record<number, { label: string; suite?: string; hours?: string }> = {
  29: { label: "Plano", suite: "Suite 204", hours: "Mon to Fri 3 to 8 PM · Sat 10 AM to 4 PM" },
  30: { label: "Frisco East", suite: "Suite 125", hours: "Mon to Fri 1 to 7 PM · Sat 10 AM to 3 PM" },
};

export const HOME_TILES: Array<{ key: PathKey; href: string; title: string; detail: string; steps?: string }> = [
  { key: "teen", href: "/teen", title: "Teen", detail: "Ages 14 to 17 · Driver's ed, permit, lessons", steps: "6 steps to a license" },
  { key: "adult", href: "/adult", title: "Adult", detail: "18 and up · Permit class, lessons", steps: "4 steps to a license" },
  { key: "road-test", href: "/road-test", title: "Road test only", detail: "Ready to test? Take the DPS road test at our school" },
];

// ---- Teen ----

export const TEEN_PACKAGES = { full: 108, behindTheWheel: 110 } as const;

export const TEEN_STEPS: JourneyStepCopy[] = [
  { title: "Enroll and pay", detail: "Pick a class start date and pay online. The office approves your spot." },
  { title: "Classroom", detail: "24 hours with an instructor, in person. Your teen can start at 14." },
  { title: "Learner permit", detail: "At 15, after the first 6 hours of class. Upload the permit in your account." },
  { title: "Driving lessons", detail: "7 hours driving and 7 hours riding along. Book times from your account." },
  { title: "Ready for the road test", detail: "Age 16, permit held 6 months, and the 30-hour parent log done." },
  { title: "Road test", detail: "Take the DPS road test at our school, then pick up the license at DPS." },
];

/** Steps (0-based) a behind-the-wheel-only student has already done elsewhere. */
export const TEEN_BTW_DONE_STEPS = [1, 2];

export const TEEN_PROGRAMS = [
  {
    id: TEEN_PACKAGES.full,
    name: "Full course",
    detail: "All 6 steps: 24 hours classroom plus 7 + 7 hours in the car. Permit test and DE-964 certificate included.",
  },
  {
    id: TEEN_PACKAGES.behindTheWheel,
    name: "Behind the wheel only",
    detail: "Finished classroom somewhere else? Steps 4 to 6. A learner permit is required.",
  },
];

export const TEEN_FAQS: Faq[] = [
  {
    q: "What does my teen need for the permit?",
    a: "A birth certificate, Social Security number, proof of Texas residency, and the VOE form from your high school. Your teen can apply at DPS after the first 6 hours of class.",
  },
  {
    q: "How do we book driving lessons?",
    a: "Once the office approves the enrollment, you or your teen book open times at your location from the account. You both get reminders.",
  },
  {
    q: "What if my teen does not pass the road test?",
    a: "Book a retake from the account at any time.",
  },
];

// ---- Adult ----

export const ADULT_PERMIT_CLASS = 109;

/** Lesson hours → package, with and without the road test. 4 hours is only sold with the test. */
export const ADULT_LESSONS: Record<number, { plain?: number; withTest?: number }> = {
  2: { plain: 113, withTest: 116 },
  4: { withTest: 117 },
  6: { plain: 118, withTest: 119 },
  10: { plain: 120, withTest: 121 },
};

export const ADULT_STEPS: JourneyStepCopy[] = [
  { title: "Enroll and pay", detail: "Choose what you need below and pay online. The office approves your spot." },
  { title: "6-hour permit class", detail: "Live class with an instructor. Retake the permit test until you pass." },
  { title: "Driving lessons", detail: "Practice with an instructor in our car. Book times from your account." },
  { title: "Road test", detail: "Take the DPS road test at our school, then get your license at DPS." },
];

export const ADULT_FAQS: Faq[] = [
  {
    q: "Do I need the 6-hour class?",
    a: "Texas requires it if you are 18 to 24 and getting your first permit. At 25 or older it is optional, but it lets you take the permit test with us.",
  },
  {
    q: "What do I bring to the road test?",
    a: "Your learner permit, a photo ID, proof of insurance and registration, and your Impact Texas Drivers (ITTD) certificate from the last 90 days.",
  },
  {
    q: "How soon can I start?",
    a: "Pick a permit class date when you enroll. You can book driving lessons as soon as the office approves your enrollment.",
  },
];

// ---- Road test ----

export const ROAD_TEST_PACKAGES = { test: 122, retake: 124, warmUps: [111, 112] } as const;

export const ROAD_TEST_STEPS: JourneyStepCopy[] = [
  { title: "Book a test time", detail: "Pay online, then pick an open time at your location." },
  { title: "Check your documents", detail: "Bring everything on the list below, or the test can't go ahead." },
  { title: "Warm up (optional)", detail: "A short lesson with an instructor right before the test." },
  { title: "Take the test", detail: "Pass, and take your results to DPS for the license. If not, book a retake." },
];

export const ROAD_TEST_BRING: Record<"teen" | "adult", string[]> = {
  teen: [
    "Learner permit, held for at least 6 months",
    "DE-964 certificate (classroom and in-car finished)",
    "30-hour parent driving log, with 10 hours at night",
    "Impact Texas Drivers (ITTD) certificate from the last 90 days",
    "VOE form dated within 30 days",
    "Proof of insurance and registration",
  ],
  adult: [
    "Learner permit that has not expired",
    "Photo ID",
    "Impact Texas Drivers (ITTD) certificate from the last 90 days",
    "Proof of insurance and registration",
    "Under 25: permit held for at least 6 months",
  ],
};
