// DFW-3: the signed-in family account. The token lives in an HttpOnly cookie
// set by our proxy, so the browser only asks "am I signed in?" and reads data.
import { useQuery } from "@tanstack/react-query";
import { queryClient } from "@/lib/queryClient";

export interface FamilyChild {
  key: string;
  firstName: string;
  lastName: string;
  isYou: boolean;
  owedCents: number;
  enrollments: Array<{
    id: number;
    packageName: string | null;
    step: { label: string; current: number; total: number; complete: boolean; action: string | null } | null;
    hoursLeft: { classroom: number; drive: number };
    nextLesson: { startAt: string; type: string; instructorName: string | null } | null;
    lastNote: { text: string; at: string } | null;
  }>;
}

export interface Family {
  email: string;
  isGuardian: boolean;
  children: FamilyChild[];
  balanceCents: number;
  needsYou: Array<{ childKey: string; enrollmentId: number | null; text: string; kind: "pay" | "step" }>;
}

export class SignedOutError extends Error {}

async function getJson<T>(url: string): Promise<T> {
  const res = await fetch(url, { credentials: "include", cache: "no-store" });
  if (res.status === 401) throw new SignedOutError("Please sign in again.");
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data?.error || data?.message || "Something went wrong.");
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
  if (!res.ok) throw new Error(data?.error || data?.message || "Something went wrong.");
  return data as T;
}

/** After sign-in or sign-out, forget anything cached for the old account. */
export function resetAccountCache() {
  queryClient.removeQueries({ queryKey: ["/api/account/family"] });
  queryClient.invalidateQueries({ queryKey: ["/api/account/status"] });
}

export const money = (cents: number) => `$${(cents / 100).toFixed(2)}`;
