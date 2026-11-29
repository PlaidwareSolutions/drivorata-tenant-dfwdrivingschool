import { z } from "zod";

export interface SchoolTenant {
  id: number;
  name: string;
  slug: string;
  logoUrl: string | null;
  phone: string | null;
  email: string | null;
  customDomain: string | null;
  timezone: string;
}

export interface SchoolTheme {
  primaryColor: string | null;
  secondaryColor: string | null;
  fontFamily: string | null;
}

export interface SchoolData {
  tenant: SchoolTenant;
  theme: SchoolTheme;
  packages: Package[];
  locations: Location[];
  packageLocations?: Record<string, number[]>;
}

export interface AnnouncementData {
  id: number;
  title?: string | null;
  message: string;
  ctaLabel?: string | null;
  ctaHref?: string | null;
  phone?: string | null;
  bgColor: string;
  textColor: string;
  dismissable: boolean;
  priority?: number;
  validFrom?: string | null;
  validUntil?: string | null;
}

export type PackageKind = "COHORT_BASED" | "SIMPLE";
export type LocationScopeMode = "ALL_LOCATIONS" | "SPECIFIC_LOCATIONS";
export type PackageAudience = "TEENS" | "ADULTS" | "BOTH";
export type PackageLanguage = "ENGLISH" | "SPANISH";
export type PackageTier = "PRIMARY" | "AUXILIARY";

export interface Package {
  id: number;
  name: string;
  description: string | null;
  price: number;
  priceCents?: number | null;
  classroomHoursRequired: number;
  driveHoursRequired: number;
  creditClassroom?: number | null;
  creditDrive?: number | null;
  instructionMethod: "CONCURRENT" | "SEQUENTIAL" | "NONE";
  ageRestrictionMin?: number | null;
  ageRestrictionMax?: number | null;
  ageMin?: number | null;
  ageMax?: number | null;
  active: boolean;
  isAddOn?: boolean;
  features?: string[];
  kind?: PackageKind;
  requiresCohortSelection?: boolean;
  sellableStandalone?: boolean;
  availableAsUpsell?: boolean;
  upsellParentPackageIds?: number[];
  locationScopeMode?: LocationScopeMode;
  availableLocationIds?: number[];
  audience?: PackageAudience | null;
  imageUrl?: string | null;
  language?: PackageLanguage | null;
  tier?: PackageTier | string | null;
}

export type CartCheckoutErrorCode =
  | "INVALID_DATA"
  | "INVALID_PACKAGE"
  | "INVALID_LOCATION"
  | "PACKAGE_INACTIVE"
  | "COHORT_SELECTION_REQUIRED"
  | "OFFERING_NOT_FOUND"
  | "OFFERING_NOT_BOOKABLE"
  | "OFFERING_PACKAGE_MISMATCH"
  | "PACKAGE_NOT_STANDALONE"
  | "PACKAGE_NOT_AVAILABLE"
  | "UPSELL_PARENT_MISSING"
  | "LOCATION_REQUIRED"
  | "LOCATION_NOT_ALLOWED"
  | "CART_LOCATION_MISMATCH"
  | "CART_NOT_FOUND"
  | "CART_NOT_EDITABLE"
  | "CART_EMPTY"
  | "CART_ALREADY_PROCESSED"
  | "CART_ID_REQUIRED"
  | "PAYMENT_PROVIDER_NOT_CONFIGURED";

export interface CartCheckoutErrorBody {
  code: CartCheckoutErrorCode;
  message: string;
  details?: Record<string, unknown>;
}

export interface CartUpsell {
  id: number;
  packageId: number;
  name: string;
  description: string | null;
  priceCents: number;
  price?: number;
  features?: string[] | null;
  imageUrl?: string | null;
  language?: PackageLanguage | null;
  kind?: PackageKind;
  sortOrder?: number;
}

export interface Offering {
  id: number;
  packageId: number;
  locationId: number;
  name: string;
  startsAt: string;
  endsAt: string;
  status: "DRAFT" | "PUBLISHED" | "FULL" | "CANCELLED";
  capacity: number;
  enrolledCount: number;
  instructorName: string | null;
}

export interface Location {
  id: number;
  name: string;
  address: string;
  addressLine2: string | null;
  city: string;
  state: string;
  zip: string;
  phone: string | null;
  email: string | null;
}

export interface Session {
  id: number;
  type: "CLASSROOM" | "DRIVE";
  startAt: string;
  endAt: string;
  capacity: number;
  bookedCount: number;
  locationId: number;
  /** The class (offering) this session belongs to; absent on older backends. */
  offeringId?: number | null;
  instructorName: string | null;
  availableSpots: number;
}

export interface Instructor {
  id: number;
  firstName: string;
  lastName: string;
  profileImageUrl: string | null;
  instructorType: string | null;
}

// At most one card processor is enabled per school (backend §3.9): Stripe or
// Authorize.net (Chase). Both are shown as "Credit/Debit card".
export type CardProvider = "STRIPE" | "AUTHORIZE_NET";
export type CheckoutProvider = CardProvider | "PAYPAL" | "CASH";

export interface PaymentMethods {
  card: { provider: CardProvider } | null;
  paypal: { clientId: string; mode: "sandbox" | "production" } | null;
  cash: boolean;
  serviceFeeBps?: number | null;
  serviceFeeFlatCents?: number | null;
}

export interface Promotion {
  id: number;
  name: string;
  description: string | null;
  active: boolean;
  badge: string | null;
  locationName: string;
  validFrom: string | null;
  validUntil: string | null;
}

export interface EnrollmentStatus {
  id: number;
  status:
    | "pending" | "pending_payment" | "confirmed" | "active" | "in_progress"
    | "completed" | "cancelled" | "expired" | "refunded";
  firstName: string;
  lastName: string;
  packageSnapshot: { name: string; price: number };
  priceSnapshotCents: number;
  payment: { provider: string; status: string; amountCents: number };
}

export const studentSchema = z.object({
  firstName: z.string().min(1, "First name is required"),
  lastName: z.string().min(1, "Last name is required"),
  email: z.string().email("Valid email is required"),
  phone: z.string().min(10, "Valid phone number is required"),
  dateOfBirth: z.string().min(1, "Date of birth is required"),
  parentName: z.string().optional(),
  parentEmail: z.string().email().optional().or(z.literal("")),
  parentPhone: z.string().optional(),
});

export type StudentFormData = z.infer<typeof studentSchema>;

// Backend contract C1: GET /tenant/:slug/class-schedule
export type ClassAvailability = "OPEN" | "FEW_LEFT" | "FULL";

export interface ClassScheduleRow {
  offeringId: number;
  packageId: number;
  packageName: string;
  audience: PackageAudience | null;
  className: string;
  details: string | null;
  location: { id: number; name: string; city: string; phone: string | null };
  startsAt: string;
  endsAt: string;
  timezone: string;
  dateRange: string;
  scheduleSummary: string;
  sessions: Array<{ startAt: string; endAt: string }>;
  priceCents: number;
  remainingSeats: number;
  availability: ClassAvailability;
  enroll: { packageId: number; offeringId: number; locationId: number };
}

// Backend contract C2: GET /tenant/:slug/checkout/:reference/status
export type CheckoutState = "paid" | "pending" | "cash_due" | "not_completed" | "refunded";

export interface CheckoutStatus {
  reference: string;
  state: CheckoutState;
  provider: string;
  amountCents: number;
  currency: string;
  paidAt: string | null;
  items: Array<{
    name: string;
    className: string | null;
    startsAt: string | null;
    locationName: string | null;
    locationPhone: string | null;
  }>;
  enrollments: Array<{ id: number; status: string }>;
}

export interface EnrollCheckoutResponse {
  redirectUrl?: string | null;
  reference?: string | null;
  cashPayment?: boolean;
  enrollmentId?: string | number | null;
  serviceFeeCents?: number | null;
  serviceFeeBps?: number | null;
  serviceFeeFlatCents?: number | null;
  subtotalCents?: number | null;
  totalCents?: number | null;
}

export interface EnrollmentPayload {
  provider: CheckoutProvider;
  packageId: number;
  locationId: number | null;
  offeringId?: number | null;
  sessionId?: number | null;
  roadTestPackageId?: number | null;
  student: {
    firstName: string;
    lastName: string;
    email: string;
    phone: string;
    dateOfBirth: string;
    parentName?: string;
    parentEmail?: string;
    parentPhone?: string;
  };
  externalSuccessUrl: string;
  externalCancelUrl: string;
  // Campaign attribution (C6), captured from the landing URL
  utm_source?: string;
  utm_medium?: string;
  utm_campaign?: string;
  gclid?: string;
}

export interface OnlineCourseEnrollmentPayload {
  provider: CheckoutProvider;
  onlineCourseId: number;
  locationId?: number | null;
  student: {
    firstName: string;
    lastName: string;
    email: string;
    phone: string;
    dateOfBirth: string;
    parentName?: string;
    parentEmail?: string;
    parentPhone?: string;
  };
  externalSuccessUrl: string;
  externalCancelUrl: string;
  // Campaign attribution (C6), captured from the landing URL
  utm_source?: string;
  utm_medium?: string;
  utm_campaign?: string;
  gclid?: string;
}

export interface LocationOffering {
  package: Package;
  offerings: Offering[];
}

export type FaqCategory = "packages" | "resources" | "road-test" | "contact";

export interface Faq {
  id: number;
  question: string;
  answer: string;
  category: FaqCategory;
  sortOrder: number;
  isActive: boolean;
}

export interface ContactMessage {
  name: string;
  email: string;
  phone?: string;
  message: string;
}

export const contactSchema = z.object({
  name: z.string().min(1, "Name is required"),
  email: z.string().email("Valid email is required"),
  phone: z.string().min(10, "Phone number is required"),
  message: z.string().min(10, "Message must be at least 10 characters"),
});
