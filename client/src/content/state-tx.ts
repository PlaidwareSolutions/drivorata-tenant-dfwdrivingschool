// DFW-0: Texas wording and requirements, kept in one module so DFW-9 can
// swap it for content per location's state (backend STATE-1).
import { Award, BookOpen, Car, Check, CheckCircle, ClipboardList, Download, ExternalLink, FileText, MapPin, MessageSquare, Scale, Shield, UserCheck, Users, Youtube } from "lucide-react";

export const STATE = {
  code: "TX",
  name: "Texas",
  regulator: "TDLR",
  regulatorLong: "Texas Department of Licensing and Regulation",
  regulatorApproval: "Texas TDLR Approved",
  licenseAgency: "DPS",
  licenseAgencyLong: "Texas Department of Public Safety",
};

export const DL15_URL = "https://www.dps.texas.gov/internetforms/Forms/DL-15.pdf";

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

export const QUICK_LINKS = [
  {
    label: "DPS Online Scheduler",
    description: "Schedule your DPS appointment online",
    href: "https://public.txdpsscheduler.com/",
    icon: ExternalLink,
    color: "bg-blue-50 dark:bg-blue-950/30 border-blue-200 dark:border-blue-800",
    iconColor: "text-blue-600 dark:text-blue-400",
    iconBg: "bg-blue-100 dark:bg-blue-900/40",
  },
  {
    label: "TDLR FAQ",
    description: "Officially answered drivers ed questions",
    href: "https://www.tdlr.texas.gov/driver/driverfaq.htm",
    icon: BookOpen,
    color: "bg-green-50 dark:bg-green-950/30 border-green-200 dark:border-green-800",
    iconColor: "text-green-600 dark:text-green-400",
    iconBg: "bg-green-100 dark:bg-green-900/40",
  },
  {
    label: "Texas DPS Handbook",
    description: "Study the official Texas driving handbook",
    href: "http://www.dps.texas.gov/internetforms/forms/dl-7.pdf",
    icon: FileText,
    color: "bg-amber-50 dark:bg-amber-950/30 border-amber-200 dark:border-amber-800",
    iconColor: "text-amber-600 dark:text-amber-400",
    iconBg: "bg-amber-100 dark:bg-amber-900/40",
  },
  {
    label: "TDLR — Driver Education",
    description: "Regulatory agency overseeing all Texas driving schools",
    href: "https://www.tdlr.texas.gov/driver/driver.htm",
    icon: Shield,
    color: "bg-primary/5 border-primary/20",
    iconColor: "text-primary",
    iconBg: "bg-primary/10",
  },
];

export const TEEN_DOCS = [
  { label: "Proof of Identification (Birth Certificate)" },
  { label: "Proof of Social Security Number" },
  { label: "Proof of US Citizenship or Legal Residency" },
  { label: "Proof of Texas Residency" },
  {
    label: "Verification of Enrollment & Attendance (VOE)",
    href: "https://www.tdlr.texas.gov/driver/forms/VOE.pdf",
  },
  {
    label: "Completed 30-Hour Parent Log",
    href: "https://www.tdlr.texas.gov/driver/files/Texas%2030-Hour%20Behind-the-Wheel%20Log.pdf",
  },
  {
    label: "DPS DL-15 Checklist",
    href: "https://www.dps.texas.gov/internetforms/Forms/DL-15.pdf",
  },
];

export const ADULT_DOCS = [
  { label: "Government-issued ID (State ID or Birth Certificate)" },
  { label: "Social Security Number" },
  { label: "ADE-1317 form (received upon completing the permit class)" },
  { label: "Completed ITTD certificate (less than 90 days old)" },
];

export const DOWNLOADS = [
  {
    label: "DPS DL-15 Document Checklist",
    href: "https://www.dps.texas.gov/internetforms/Forms/DL-15.pdf",
    description: "Official document checklist for the DPS office visit",
  },
  {
    label: "Verification of Enrollment Form (VOE)",
    href: "https://www.tdlr.texas.gov/driver/forms/VOE.pdf",
    description: "Required for teen students — school enrollment proof",
  },
  {
    label: "30-Hour Parent Log",
    href: "https://www.tdlr.texas.gov/driver/files/Texas%2030-Hour%20Behind-the-Wheel%20Log.pdf",
    description: "TDLR-required supervised driving practice log",
  },
  {
    label: "Texas DPS Handbook (English)",
    href: "http://www.dps.texas.gov/internetforms/forms/dl-7.pdf",
    description: "The official Texas driver handbook — study before your exam",
  },
];

export const STUDY_MATERIALS = [
  {
    title: "Texas DPS Handbook (English)",
    description: "The official Texas Driver Handbook — required reading before your permit exam. Click to download.",
    href: "http://www.dps.texas.gov/internetforms/forms/dl-7.pdf",
    img: null as string | null,
    imgAlt: "Cover of the Texas Driver Handbook (English)",
    cta: "Download PDF",
    ctaIcon: Download,
  },
  {
    title: "Texas DPS Handbook (Spanish)",
    description: "El Manual del Conductor de Texas en español — descárgalo aquí para prepararte para el examen.",
    href: "https://www.dps.texas.gov/Internetforms/Forms/DL-7S.pdf",
    img: null as string | null,
    imgAlt: "Portada del Manual del Conductor de Texas en español",
    cta: "Download PDF",
    ctaIcon: Download,
  },
];

export const VIDEOS: Array<{ title: string; description: string; href: string; videoId: string }> = [];

export const CSEA_TOPICS = [
  {
    num: "01",
    icon: Shield,
    title: "The Role of Law Enforcement",
    desc: "Duties and responsibilities of Texas peace officers.",
    border: "border-blue-500",
    iconBg: "bg-blue-50 dark:bg-blue-950/30",
    iconColor: "text-blue-600 dark:text-blue-400",
    numColor: "text-blue-600 dark:text-blue-400",
  },
  {
    num: "02",
    icon: Scale,
    title: "Your Rights",
    desc: "Your legal rights during any interaction with a peace officer.",
    border: "border-purple-500",
    iconBg: "bg-purple-50 dark:bg-purple-950/30",
    iconColor: "text-purple-600 dark:text-purple-400",
    numColor: "text-purple-600 dark:text-purple-400",
  },
  {
    num: "03",
    icon: Users,
    title: "Proper Behavior",
    desc: "Expected conduct for both citizens and officers during traffic stops.",
    border: "border-green-500",
    iconBg: "bg-green-50 dark:bg-green-950/30",
    iconColor: "text-green-600 dark:text-green-400",
    numColor: "text-green-600 dark:text-green-400",
  },
  {
    num: "04",
    icon: FileText,
    title: "Questioning & Detention",
    desc: "When you must present ID and the consequences of non-compliance.",
    border: "border-amber-500",
    iconBg: "bg-amber-50 dark:bg-amber-950/30",
    iconColor: "text-amber-600 dark:text-amber-400",
    numColor: "text-amber-600 dark:text-amber-400",
  },
  {
    num: "05",
    icon: MessageSquare,
    title: "Complaints & Compliments",
    desc: "How to file a complaint—or compliment—about a peace officer after a stop.",
    border: "border-red-500",
    iconBg: "bg-red-50 dark:bg-red-950/30",
    iconColor: "text-red-600 dark:text-red-400",
    numColor: "text-red-600 dark:text-red-400",
  },
];

export const WHAT_TO_BRING = [
  { icon: FileText, label: "Valid Texas Learner's Permit", note: "Must not be expired" },
  { icon: Shield, label: "ITTD Certificate", note: "Impact Texas Drivers — must be less than 90 days old" },
  { icon: Car, label: "Vehicle Registration", note: "Current Texas registration for the test vehicle" },
  { icon: CheckCircle, label: "Proof of Insurance", note: "Financial responsibility for the test vehicle" },
  { icon: ClipboardList, label: "Photo ID", note: "Government-issued or school-issued ID" },
  { icon: Users, label: "VOE Form (teens only)", note: "Verification of Enrollment — dated within 30 days" },
];

export const TEST_DAY_STEPS = [
  {
    title: "Check In at Our Location",
    detail: "Arrive 10 minutes early. Bring all required documents. Our staff will verify your paperwork and get you set up with an examiner.",
  },
  {
    title: "Vehicle Inspection",
    detail: "The examiner does a quick check of the test vehicle: lights, signals, horn, mirrors, tires, and wipers must all be operational.",
  },
  {
    title: "Pre-Drive Controls Check",
    detail: "Seated in the driver's seat, you'll be asked to identify vehicle controls — dashboard indicators, emergency brake, defroster, etc.",
  },
  {
    title: "Behind-the-Wheel Test",
    detail: "Approximately 15–20 minutes of driving. Examiners evaluate: turns, lane changes, intersections, parking, speed, and observation habits.",
  },
  {
    title: "Results & Next Steps",
    detail: "Your examiner reviews your score sheet immediately. Pass: we submit results to DPS and you can get your license. Fail: we explain what to work on and you can retest.",
  },
];

export const TEEN_PERMIT_DOCUMENTS = [
  {
    label: "Proof of Identification",
    detail: "Birth Certificate",
    link: DL15_URL,
  },
  {
    label: "Proof of Social Security Number",
    detail: "SSN card or document",
    link: DL15_URL,
  },
  {
    label: "Proof of US Citizenship or Legal Residency",
    detail: "Passport, visa, or citizenship docs",
    link: DL15_URL,
  },
  {
    label: "Proof of Texas Residency",
    detail: "Utility bill, bank statement, etc.",
    link: DL15_URL,
  },
  {
    label: "Verification of Enrollment & Attendance (VOE)",
    detail: "Required to verify school enrollment",
    link: "https://www.tdlr.texas.gov/driver/forms/VOE.pdf",
  },
  {
    label: "DPS DL-15 Document Checklist",
    detail: "Download and check off before your visit",
    link: DL15_URL,
  },
  {
    label: "Schedule DPS appointment - Location",
    detail: "Book your DPS appointment online",
    link: "https://www.dps.texas.gov/section/driver-license/driver-license-services-appointments",
  },
];

export const ADULT_LICENSE_STEPS = [
  {
    icon: BookOpen,
    title: "Complete the 6-Hour Permit Class",
    detail: "Attend one Saturday class at any of our locations. Pass the written exam at the end and receive your ADE-1317 completion form. Available in English and Spanish.",
  },
  {
    icon: MapPin,
    title: "Visit Your Local DPS Office",
    detail: "Bring your ADE-1317 form plus a government-issued ID (or Birth Certificate) and your Social Security Number. DPS will take your fingerprints and photo for your learner's license.",
  },
  {
    icon: Car,
    title: "Complete In-Car Driving Lessons (If Required)",
    detail: "Book your behind-the-wheel sessions with one of our certified instructors. We prepare you for both city and highway driving, not just the road test.",
  },
  {
    icon: Award,
    title: "Take Your Road Test — Skip the DPS Wait",
    detail: "We are DPS-authorized to administer road tests on-site. Most DPS offices have waiting lists that stretch months. We'll get you tested and licensed faster.",
  },
];

export const STATE_REQUIREMENTS = [
  {
    title: "Teen Drivers (14-17)",
    icon: BookOpen,
    items: [
      "32 hours of classroom instruction",
      "7 hours behind-the-wheel training",
      "7 hours observation time",
      "Parent-taught option available",
    ],
    link: "/packages",
    linkText: "Teen Packages",
  },
  {
    title: "Adult Drivers (18-24)",
    icon: UserCheck,
    items: [
      "6 hours of adult driver education",
      "No behind-the-wheel requirement",
      "Impact Texas Drivers (ITD) course",
      "Can complete online or in-person",
    ],
    link: "/packages",
    linkText: "Adult Packages",
  },
  {
    title: "Parents & Guardians",
    icon: Users,
    items: [
      "Supervise 30+ practice hours",
      "10 hours must be at night",
      "Log all practice in driving log",
      "Guide your teen to safe habits",
    ],
    link: "/packages",
    linkText: "Learn More",
  },
];
