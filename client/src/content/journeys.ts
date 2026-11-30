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
  {
    q: "Can my teen do the classroom online?",
    a: "Yes. The 32-hour online course works for teens who can't make a set class time. See online courses.",
  },
  {
    q: "We need to finish the drives sooner. Can you help?",
    a: "Ask for Fast Track. We schedule all 7 drives for you, so most students finish in 5 to 8 weeks.",
  },
];

// ---- Adult ----

export const ADULT_PERMIT_CLASS = 109;

/**
 * Lesson hours → package, with and without the road test. 4 hours without the
 * test (125) is sold at Frisco East only, so at Plano 4 hours comes with the test.
 */
export const ADULT_LESSONS: Record<number, { plain?: number; withTest?: number }> = {
  2: { plain: 113, withTest: 116 },
  4: { plain: 125, withTest: 117 },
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
    a: "Your learner permit, the printed Impact Texas Adult Drivers (ITAD) certificate, and at 18 to 24 the ADE-1317 from the permit class. Using your own car? Bring its insurance card and registration too.",
  },
  {
    q: "Can I take the permit class online?",
    a: "Yes, at your own pace from home. See online courses.",
  },
  {
    q: "Can you pick me up for lessons?",
    a: "Pick-up and drop-off are available for an extra fee. Call the office to set it up.",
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
  { title: "Take the test", detail: "Pass, and we send your results to DPS. If not, book a retake." },
];

/** Who can test and what to bring, by how the driver got the permit. */
export const ROAD_TEST_BRING: Record<"teen" | "adult", string[]> = {
  teen: [
    "Age 16 or older",
    "Texas learner permit, valid and held for at least 6 months (date is on the back)",
    "DE-964 certificate from the driving school where you finished driver's ed",
    "Impact Texas Teen Drivers (ITTD) certificate, printed, done within 90 days of the test",
    "30-hour parent driving log, with 10 hours at night",
    "Under 18: VOE form from the high school, dated within 30 days",
  ],
  adult: [
    "Age 18 or older",
    "Texas learner permit that has not expired",
    "Impact Texas Adult Drivers (ITAD) certificate, printed",
    "Ages 18 to 24: Form ADE-1317 from the 6-hour permit class",
  ],
};

/** Every car used for the test, yours or ours, must pass this check. */
export const ROAD_TEST_VEHICLE = [
  "Proof of current liability insurance that names this car",
  "Current registration sticker",
  "Front and back license plates (dated temporary plates are fine)",
  "Working turn signals, horn and brake lights, including the center brake light",
];

export const ROAD_TEST_CAR_RENTAL = "$35";
export const ROAD_TEST_ADMIN_FEE = "$35";

export const ROAD_TEST_AFTER: Array<{ title: string; detail: string; href?: string; linkText?: string }> = [
  { title: "US citizens", detail: "We send your road test results to DPS online. No further DPS appointment is needed." },
  {
    title: "Not a US citizen",
    detail: "Book a DPS appointment to change your permit into a license, and bring the sealed envelope we give you.",
    href: "https://public.txdpsscheduler.com/",
    linkText: "Book at DPS",
  },
];

export const ROAD_TEST_FAQS: Faq[] = [
  {
    q: "I learned somewhere else. Can I test with you?",
    a: "Yes. We are a DPS-authorized third-party test site. Online, parent-taught or another school: if you meet the requirements above, you can take the official road test with us.",
  },
  {
    q: "Can I use the school's car?",
    a: "Yes, for $35. Adult lesson packages that include the road test come with the car at no extra cost.",
  },
  {
    q: "How far ahead do I need to cancel?",
    a: "48 hours. A later cancellation or a missed test costs the $35 admin fee.",
  },
];

// ---- Teen details ----

export const TEEN_LICENSE_RULES: Array<{ age: string; title: string; detail: string }> = [
  {
    age: "15",
    title: "Learner permit",
    detail: "Your teen must be enrolled in a state-approved course and finish the first 6 hours of class. With a permit they drive only with us, or with a licensed driver 21 or older in the front seat.",
  },
  {
    age: "16",
    title: "Provisional license",
    detail: "Permit held for 6 months, classroom and driving lessons finished, the ITTD program done within 90 days of the test, then pass the road test.",
  },
];

/** What to take to the DPS appointment for a teen learner permit. */
export const TEEN_PERMIT_DOCS = [
  "Parent signs the Texas residency affidavit at DPS",
  "Proof of legal status: US birth certificate (original or certified copy), US passport, resident alien card, or foreign passport with a valid visa",
  "Original Social Security card (not needed for some non-immigrants)",
  "VOE form from the high school (under 18)",
  "DE-964 form, which we give you",
  "Two proofs of Texas residency no older than 60 days, in the parent's or student's name (utility, insurance, bank, phone or card statement)",
  "Parent's proof of relationship to the student",
  "The DPS fee (cash, check or card)",
];

export const TEEN_CLASS_INFO = [
  "Classes are 2 hours each: 3 weeks Monday to Thursday, or a 2-week Fast Track class",
  "Driving: 7 lessons of 2 hours, each with 1 hour driving and 1 hour observing",
  "180 days from the first class to finish everything",
  "Up to 5 missed class days, made up online for $5 each",
  "Bring a notebook and a pen, and arrive 20 minutes early on day one",
];

export const TEEN_LESSON_RULES = [
  "Lessons start and end at our school",
  "Up to 2 lessons a month in busy seasons",
  "Bring the physical, unexpired learner permit to every lesson",
  "Wear glasses or contacts if the permit has restriction A",
  "Cancel at least 24 hours ahead, or a $35 missed-lesson fee applies",
];

/** Extra ways through the teen course that the office sets up by phone. */
export const TEEN_EXTRAS: Array<{ title: string; price?: string; detail: string }> = [
  { title: "Register early, save $20", detail: "Pay in full before your class start date. Call the office to get the early price." },
  {
    title: "Fast Track driving",
    price: "$150",
    detail: "We schedule all 7 drives for you. Most students finish in 5 to 7 weeks at Plano or 6 to 8 at Frisco East. Missed drives cost $35. Not refundable.",
  },
  { title: "Classroom only", price: "from $265", detail: "Just the 24 hours of class: $265 at Plano, $325 at Frisco East. Call the office to enroll." },
];

/** Single private lessons a teen with a permit can book. */
export const TEEN_PRIVATE_LESSONS = [115, 114, 113, 112, 111];

// ---- Adult details ----

export const ADULT_PERMIT_CLASS_INFO = [
  "Texas-approved Adult Driver Education (A-DE), live with an instructor",
  "Saturdays 9 AM to 3 PM, alternating between Plano and Frisco East",
  "Weekday class? Call the office",
  "Retake the permit test until you pass",
  "You leave with the ADE-1317 certificate DPS asks for",
];

/** What to take to the DPS appointment for an adult learner permit. */
export const ADULT_PERMIT_DOCS = [
  "ADE-1317 certificate from the 6-hour permit class (required at 18 to 24)",
  "Proof of legal status: US birth certificate (original or certified copy), US passport, resident alien card, or foreign passport with a valid visa",
  "Original Social Security card (not needed for some non-immigrants)",
  "Two proofs of Texas residency no older than 60 days (utility, insurance, bank, phone or card statement)",
  "The DPS fee (cash, check or card)",
];

export const ADULT_LESSON_TOPICS = [
  "Vehicle inspection", "Mirror and seat setup", "Vehicle control", "Right and left turns", "U-turns",
  "Lane changes", "City driving", "Freeway driving", "Entering and exiting the freeway", "2-way and 4-way stops",
  "Uncontrolled intersections", "Flashing signals", "Turns under an overpass", "Railroad crossings", "Scanning",
  "Speed and space control", "Stopping distance", "Quick stops and backing", "Angle and perpendicular parking",
  "Parallel parking", "Emergency brake",
];

/** Single lessons for adults, shown with a Book button. */
export const ADULT_SINGLE_LESSONS: Array<{ id: number; note?: string }> = [
  { id: 113, note: "Parallel-parking confidence for drivers from another state or country. Ask for a Driver Readiness Assessment." },
  { id: 115 },
  { id: 112, note: "Quick parallel parking and a mock road test." },
  { id: 111, note: "Road test do's and don'ts, and a mock test." },
];

// ---- Home ----

export const HOME_POINTS = [
  "State-approved teen and adult courses",
  "Experienced, state-certified instructors",
  "Weekday and weekend schedules",
  "DPS road test, test prep and defensive driving",
];

/** Areas we serve, for the locations page and search engines. */
export const SERVICE_AREA = {
  cities: ["Plano", "Frisco", "Allen", "Richardson", "Murphy", "McKinney", "Prosper", "Celina", "Anna", "Melissa", "Carrollton", "Dallas"],
  zips: ["75023", "75024", "75025", "75035", "75070", "75071", "75080"],
};

/** Location emails from the school's site, keyed by Drivorata location ID. */
export const LOCATION_EMAILS: Record<number, string> = {
  29: "ddsc2508@gmail.com",
  30: "dfwfrisco2018@gmail.com",
};

/** "I want to..." choices on the contact form, from the school's support form. */
export const SUPPORT_REASONS = [
  "Request a call back",
  "Schedule a road test",
  "Schedule a driving lesson",
  "Book a permit test (finished 32 hours online)",
  "Make up a missed class day",
  "Ask about Fast Track driving",
  "Get the school license number",
  "Get help with my account",
  "Sort out a balance",
  "Something else",
];

// ---- Online courses (sold by the office until they are in the catalog) ----

export const ONLINE_OPTIONS: Array<{ title: string; price: string; detail: string }> = [
  { title: "Teen classroom online (32 hours)", price: "$150", detail: "Ages 15 to 17. The classroom part only, at your own pace." },
  { title: "Teen online classroom + 14 hours driving", price: "$495", detail: "32 hours online, then 7 + 7 hours in the car with us." },
  { title: "Teen online + driving + road test", price: "$565", detail: "Everything above, plus the DPS road test at our school." },
  { title: "Parent-taught driver education", price: "$99", detail: "The state course for a parent teaching their teen." },
  { title: "Adult 6-hour permit class online", price: "$95", detail: "18 and up. Finish it in a day, from home." },
  { title: "Defensive driving", price: "$50", detail: "For a ticket dismissal or an insurance discount." },
];

export const ONLINE_FAQS: Faq[] = [
  { q: "When do I get my login?", a: "Within 24 hours of registering, by email. Keep that email: you use its link every time you sign in." },
  { q: "How long does it take?", a: "Teens can do up to 2 hours a day, so the 32 hours take at least 16 days. Adults can finish the 6-hour class in one day." },
  { q: "How do I get my certificate?", a: "The DE-964 (teens) or ADE-1317 (adults) comes from us after you finish. Teens who finish the 32 hours can book the permit test with us." },
];
