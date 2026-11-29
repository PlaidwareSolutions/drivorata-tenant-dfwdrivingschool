import { useQuery } from "@tanstack/react-query";
import type { ClassScheduleRow } from "@shared/schema";

export type AudienceFilter = "all" | "teen" | "adult";

export function useClassSchedule(params: { packageId?: number | null } = {}) {
  const qs = params.packageId ? `?packageId=${params.packageId}` : "";
  return useQuery<ClassScheduleRow[]>({
    queryKey: [`/api/schedule${qs}`],
    staleTime: 60_000,
  });
}

export function matchesAudience(row: ClassScheduleRow, audience: AudienceFilter): boolean {
  if (audience === "all") return true;
  if (row.audience === "BOTH" || row.audience == null) return true;
  return audience === "teen" ? row.audience === "TEENS" : row.audience === "ADULTS";
}

/** Deep link straight to the wizard's "Sign Up & Pay" step for this class. */
export function enrollHref(row: ClassScheduleRow): string {
  const path = row.audience === "ADULTS" ? "/adult/enroll" : "/teen/enroll";
  const qs = new URLSearchParams({
    packageId: String(row.enroll.packageId),
    locationId: String(row.enroll.locationId),
    offeringId: String(row.enroll.offeringId),
    step: "4",
  });
  return `${path}?${qs.toString()}`;
}

export function locationLabel(row: ClassScheduleRow): string {
  return row.location.city || row.location.name.replace(/,\s*TX$/i, "");
}

export function audienceLabel(row: ClassScheduleRow): string | null {
  if (row.audience === "TEENS") return "Teen";
  if (row.audience === "ADULTS") return "Adult";
  return null;
}

/** Rows keyed by offering id, for screens that start from an Offering. */
export function useScheduleRowMap(packageId: number | null | undefined): Map<number, ClassScheduleRow> {
  const { data } = useClassSchedule({ packageId: packageId ?? null });
  const map = new Map<number, ClassScheduleRow>();
  if (packageId) for (const row of data ?? []) map.set(row.offeringId, row);
  return map;
}

// Customer-facing words for a class. The offering's own name (className) is
// auto-generated and internal, so it is never shown.
export function classWhen(row: ClassScheduleRow): string {
  return row.scheduleSummary ? `${row.dateRange}, ${row.scheduleSummary}` : row.dateRange;
}

export function classLabel(row: ClassScheduleRow): string {
  return `${row.packageName} · ${locationLabel(row)} · ${classWhen(row)}`;
}

/** Fallback when no schedule row is available: the offering's date range. */
export function offeringDates(offering: { startsAt: string; endsAt: string }): string {
  const fmt = (iso: string, withYear: boolean) =>
    new Date(iso).toLocaleDateString("en-US", {
      month: "short", day: "numeric", ...(withYear ? { year: "numeric" } : {}), timeZone: "America/Chicago",
    });
  return `${fmt(offering.startsAt, false)} – ${fmt(offering.endsAt, true)}`;
}
