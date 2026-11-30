// DFW-3: the signed-in family account. The token lives in an HttpOnly cookie
// set by our proxy, so the browser only asks "am I signed in?" and reads data.
import { useQuery } from "@tanstack/react-query";
import { queryClient } from "@/lib/queryClient";
import type { Location } from "@shared/schema";

export interface FamilyChild {
  key: string;
  firstName: string;
  lastName: string;
  isYou: boolean;
  owedCents: number;
  /** Program prices not yet paid (owedCents less fees). Missing from older backends. */
  tuitionCents?: number;
  enrollments: Array<{
    id: number;
    packageName: string | null;
    step: { label: string; current: number; total: number; complete: boolean; action: string | null } | null;
    hoursLeft: { classroom: number; drive: number };
    nextLesson: { startAt: string; type: string; instructorName: string | null } | null;
    lastNote: { text: string; at: string } | null;
    /** DFW-5: every step, in order. Missing from older backends. */
    steps?: JourneyStep[];
    /** DFW-6: set only for programs with a road test. */
    roadTest?: RoadTestEligibility | null;
    /** PERMIT-1: the newest permit photo sent for this child. Missing from older backends. */
    permit?: PermitStatus | null;
  }>;
}

export interface PermitStatus {
  status: "PENDING" | "CONFIRMED" | "REJECTED";
  issuedAt: string;
  sentAt: string;
  note: string | null;
}

/** Shrink a phone photo to a JPEG of at most `max` px on its long side. */
export async function shrinkPhoto(file: File, max = 1600): Promise<Blob> {
  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const i = new Image();
      i.onload = () => resolve(i);
      i.onerror = () => reject(new AccountError("We couldn't open that photo. Try a JPEG or PNG.", 400));
      i.src = url;
    });
    const scale = Math.min(1, max / Math.max(img.naturalWidth, img.naturalHeight));
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(img.naturalWidth * scale));
    canvas.height = Math.max(1, Math.round(img.naturalHeight * scale));
    canvas.getContext("2d")!.drawImage(img, 0, 0, canvas.width, canvas.height);
    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/jpeg", 0.85));
    if (!blob) throw new AccountError("We couldn't read that photo. Try another one.", 400);
    return blob;
  } finally {
    URL.revokeObjectURL(url);
  }
}

/** PERMIT-1: send the permit photo and issue date. */
export async function sendPermit(enrollmentId: number, issuedAt: string, photo: Blob): Promise<PermitStatus> {
  const qs = new URLSearchParams({ enrollmentId: String(enrollmentId), issuedAt });
  const res = await fetch(`/api/account/permit?${qs}`, {
    method: "POST", headers: { "Content-Type": "image/jpeg" }, body: photo, credentials: "include",
  });
  const data = await res.json().catch(() => ({}));
  if (res.status === 401) throw new SignedOutError("Please sign in again.");
  if (!res.ok) throw new AccountError(data?.error || data?.message || "Something went wrong.", res.status, data?.code);
  queryClient.invalidateQueries({ queryKey: ["/api/account/family"] });
  return data.permit as PermitStatus;
}

export interface JourneyStep {
  key: string;
  label: string;
  status: "done" | "now" | "next";
  detail: string | null;
  action: string | null;
}

export interface RoadTestEligibility {
  eligible: boolean;
  /** YYYY-MM-DD; null when a date the rules need (permit, birthday) is missing. */
  eligibleFrom: string | null;
  completed: Array<{ code: string; label: string; detail: string }>;
  outstanding: Array<{ code: string; label: string; detail: string }>;
  amountOwedCents: number;
}

export interface Family {
  email: string;
  isGuardian: boolean;
  children: FamilyChild[];
  balanceCents: number;
  needsYou: Array<{ childKey: string; enrollmentId: number | null; text: string; kind: "pay" | "step" }>;
}

export class SignedOutError extends Error {}

/** A failed account call, with the backend's code when it gave one. */
export class AccountError extends Error {
  constructor(message: string, public status: number, public code?: string) { super(message); }
}

async function getJson<T>(url: string): Promise<T> {
  const res = await fetch(url, { credentials: "include", cache: "no-store" });
  if (res.status === 401) throw new SignedOutError("Please sign in again.");
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new AccountError(data?.error || data?.message || "Something went wrong.", res.status, data?.code);
  return data as T;
}

export function useAccountStatus() {
  return useQuery<{ signedIn: boolean }>({
    queryKey: ["/api/account/status"],
    queryFn: () => getJson("/api/account/status"),
    staleTime: 60_000,
  });
}

export function useFamily(enabled = true) {
  return useQuery<Family>({
    queryKey: ["/api/account/family"],
    queryFn: () => getJson("/api/account/family"),
    enabled,
    staleTime: 30_000,
  });
}

export async function postAccount<T>(url: string, body: unknown): Promise<T> {
  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body ?? {}),
    credentials: "include",
  });
  const data = await res.json().catch(() => ({}));
  if (res.status === 401 && url !== "/api/account/session") throw new SignedOutError("Please sign in again.");
  if (!res.ok) throw new AccountError(data?.error || data?.message || "Something went wrong.", res.status, data?.code);
  return data as T;
}

/** After sign-in or sign-out, forget anything cached for the old account. */
export function resetAccountCache() {
  for (const key of ["/api/account/family", "/api/account/slots", "/api/account/lessons", "/api/account/charges", "/api/account/add-ons"]) queryClient.removeQueries({ queryKey: [key] });
  queryClient.invalidateQueries({ queryKey: ["/api/account/status"] });
}

export interface OpenSlot {
  id: number;
  kind: "SLOT" | "PAIR_SEAT";
  componentType: string;
  startAt: string;
  endAt: string;
  hours: number;
  instructorName: string;
  locationId: number;
}

export interface SlotList {
  enrollmentId: number;
  blocked: { code: string; message: string } | null;
  limits: { bookAheadDays: number; minNoticeHours: number; maxFutureBookings: number; futureBookings: number };
  remainingHours: Record<string, number>;
  slots: OpenSlot[];
}

export interface Lesson {
  bookingId: number;
  enrollmentId: number;
  status: string;
  type: string;
  startAt: string;
  endAt: string;
  localTime: string;
  instructorName?: string | null;
}

export function useSlots(enrollmentId: number | null, rescheduleBookingId: number | null) {
  const qs = `enrollmentId=${enrollmentId}${rescheduleBookingId ? `&rescheduleBookingId=${rescheduleBookingId}` : ""}`;
  return useQuery<SlotList>({
    queryKey: ["/api/account/slots", enrollmentId, rescheduleBookingId],
    queryFn: () => getJson(`/api/account/slots?${qs}`),
    enabled: !!enrollmentId,
    staleTime: 15_000,
  });
}

export function useLessons(enabled = true) {
  return useQuery<{ lessons: Lesson[] }>({
    queryKey: ["/api/account/lessons"],
    queryFn: () => getJson("/api/account/lessons"),
    enabled,
    staleTime: 15_000,
  });
}

export interface Charge {
  id: number;
  enrollmentId: number;
  studentName: string | null;
  type: "NO_SHOW" | "LATE_CANCEL" | "LATE_RESCHEDULE" | "MANUAL";
  description: string | null;
  amountCents: number;
  status: "OWED" | "PAID" | "WAIVED";
  createdAt: string;
  paidAt: string | null;
  waivedAt: string | null;
}

export function useCharges(enabled = true) {
  return useQuery<{ charges: Charge[]; owedCents: number }>({
    queryKey: ["/api/account/charges"],
    queryFn: () => getJson("/api/account/charges"),
    enabled,
    staleTime: 15_000,
  });
}

export interface AddOn {
  packageId: number;
  name: string;
  description: string | null;
  priceCents: number;
  components: Array<{ type: string; hours: number }>;
}

export interface AddOnList {
  enrollmentId: number;
  addOns: AddOn[];
  purchased: Array<{ id: number; packageName: string; components: Array<{ type: string; hours: number }>; amountCents: number; appliedAt: string | null }>;
}

export function useAddOns(enrollmentId: number | null) {
  return useQuery<AddOnList>({
    queryKey: ["/api/account/add-ons", enrollmentId],
    queryFn: () => getJson(`/api/account/add-ons?enrollmentId=${enrollmentId}`),
    enabled: !!enrollmentId,
    staleTime: 30_000,
  });
}

/** After a booking change, refetch everything that shows lessons or hours. */
export function refreshLessons() {
  for (const key of ["/api/account/slots", "/api/account/lessons", "/api/account/family", "/api/account/charges", "/api/account/add-ons"]) {
    queryClient.invalidateQueries({ queryKey: [key] });
  }
}

/** The school's time zone, from its first location that names one. */
export function useSchoolTimeZone(): string {
  const { data } = useQuery<Array<Location & { timezone?: string | null }>>({ queryKey: ["/api/locations"] });
  return data?.find((l) => l.timezone)?.timezone || "America/Chicago";
}

export function formatWhen(iso: string, tz: string, opts: { date?: boolean; time?: boolean } = {}): string {
  const { date = true, time = true } = opts;
  return new Intl.DateTimeFormat("en-US", {
    timeZone: tz,
    ...(date ? { weekday: "short", month: "short", day: "numeric" } : {}),
    ...(time ? { hour: "numeric", minute: "2-digit" } : {}),
  }).format(new Date(iso));
}

export const LESSON_TYPES: Record<string, string> = {
  BTW_PRACTICE: "Driving lesson", BTW_OBSERVATION: "Observation", BTW_PAIR: "Driving lesson (2 hours, shared)",
  ROAD_TEST: "Road test", CLASSROOM: "Class", DRIVE: "Driving lesson",
};

export const money = (cents: number) => `$${(cents / 100).toFixed(2)}`;
