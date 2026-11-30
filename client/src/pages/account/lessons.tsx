// DFW-4: book, move and cancel driving lessons from the family account. Open
// times come from the school's published slots (backend SCH-4), already
// limited to what this student can take. A 409 means someone else got there
// first, or a rule changed: say why and show fresh times.
import { useEffect, useMemo, useState } from "react";
import { Link, useLocation, useSearch } from "wouter";
import { ArrowLeft, CalendarCheck, CalendarX, Car, Info, MoveRight, Users } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription,
  AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { useToast } from "@/hooks/use-toast";
import {
  AccountError, LESSON_TYPES, SignedOutError, formatWhen, money, postAccount, refreshLessons,
  useFamily, useLessons, useSchoolTimeZone, useSlots, type Lesson, type OpenSlot,
} from "@/hooks/use-account";

const HOUR_LABELS: Record<string, string> = {
  BTW_PRACTICE: "Driving", BTW_OBSERVATION: "Observation", ROAD_TEST: "Road test", CLASSROOM: "Classroom",
};

type Confirm =
  | { kind: "book"; slot: OpenSlot }
  | { kind: "cancel"; lesson: Lesson };

interface Fee { amountCents?: number }

export default function AccountLessonsPage() {
  const [, navigate] = useLocation();
  const search = useSearch();
  const { toast } = useToast();
  const tz = useSchoolTimeZone();
  const family = useFamily();
  const lessons = useLessons(!!family.data);

  // Every enrollment on the account, labelled by child and program.
  const options = useMemo(() => (family.data?.children ?? []).flatMap((c) =>
    c.enrollments.map((e) => ({ id: e.id, label: `${c.firstName}${e.packageName ? `: ${e.packageName}` : ""}`, firstName: c.firstName }))), [family.data]);
  const wanted = Number(new URLSearchParams(search).get("enrollment")) || null;
  const enrollmentId = options.find((o) => o.id === wanted)?.id ?? options[0]?.id ?? null;
  const current = options.find((o) => o.id === enrollmentId);

  const [moving, setMoving] = useState<Lesson | null>(null);
  const slots = useSlots(enrollmentId, moving?.bookingId ?? null);
  const [confirm, setConfirm] = useState<Confirm | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (family.error instanceof SignedOutError || lessons.error instanceof SignedOutError || slots.error instanceof SignedOutError) {
      navigate("/account/sign-in", { replace: true });
    }
  }, [family.error, lessons.error, slots.error, navigate]);
  useEffect(() => { setMoving(null); }, [enrollmentId]);

  const now = Date.now();
  const mine = (lessons.data?.lessons ?? []).filter((l) => l.enrollmentId === enrollmentId);
  const upcoming = mine.filter((l) => l.status === "BOOKED" && Date.parse(l.startAt) > now)
    .sort((a, b) => a.startAt.localeCompare(b.startAt));
  const past = mine.filter((l) => !upcoming.includes(l)).slice(0, 10);

  // Open times grouped by day in the school's time zone.
  const days = useMemo(() => {
    // The API lists free pair seats first; show them in date order here.
    const sorted = [...(slots.data?.slots ?? [])].sort((a, b) => a.startAt.localeCompare(b.startAt));
    const out: Array<{ day: string; slots: OpenSlot[] }> = [];
    for (const s of sorted) {
      const day = formatWhen(s.startAt, tz, { time: false });
      const last = out[out.length - 1];
      if (last?.day === day) last.slots.push(s); else out.push({ day, slots: [s] });
    }
    return out;
  }, [slots.data, tz]);

  const feeNote = (fee: Fee | null | undefined) => fee?.amountCents ? ` A late-change fee of ${money(fee.amountCents)} was added to your balance.` : "";

  const run = async () => {
    if (!confirm || !enrollmentId) return;
    setBusy(true);
    try {
      if (confirm.kind === "book") {
        const r = await postAccount<{ startAt: string; rescheduled: { fee: Fee | null } | null }>(
          `/api/account/slots/${confirm.slot.id}/book`,
          { enrollmentId, ...(moving ? { rescheduleBookingId: moving.bookingId } : {}) },
        );
        toast({
          title: moving ? "Lesson moved" : "Lesson booked",
          description: `${formatWhen(r.startAt, tz)} with ${confirm.slot.instructorName.split(" ")[0]}.${feeNote(r.rescheduled?.fee)}`,
        });
        setMoving(null);
      } else {
        const r = await postAccount<{ creditRestored: boolean; fee: Fee | null }>(`/api/account/lessons/${confirm.lesson.bookingId}/cancel`, {});
        toast({
          title: "Lesson cancelled",
          description: `${r.creditRestored ? "The hours are back on your account." : "It was inside the cancellation window, so the hours stay used."}${feeNote(r.fee)}`,
        });
      }
    } catch (err) {
      if (err instanceof SignedOutError) return navigate("/account/sign-in", { replace: true });
      toast({ title: "That didn't go through", description: (err as Error).message, variant: "destructive" });
      // On 409 the open times changed under us; the refresh below shows the new list.
      if (err instanceof AccountError && err.status === 409 && moving && /earlier lesson was cancelled/.test(err.message)) setMoving(null);
    } finally {
      setBusy(false);
      setConfirm(null);
      refreshLessons();
    }
  };

  if (family.isLoading || family.error instanceof SignedOutError) {
    return <div className="max-w-4xl mx-auto px-4 py-10 space-y-4"><Skeleton className="h-10 w-64" /><Skeleton className="h-40 w-full" /><Skeleton className="h-64 w-full" /></div>;
  }
  if (family.error || !family.data) {
    return <div className="max-w-4xl mx-auto px-4 py-16 text-center text-muted-foreground">We couldn't load your lessons. Please try again in a minute.</div>;
  }

  const list = slots.data;
  const hours = Object.entries(list?.remainingHours ?? {}).filter(([t]) => HOUR_LABELS[t] && t !== "CLASSROOM");
  const outOfHours = hours.length > 0 && hours.every(([, h]) => h <= 0);

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-10 space-y-6" data-testid="page-account-lessons">
      <div>
        <Link href="/account" className="text-sm text-muted-foreground hover:text-foreground inline-flex items-center gap-1 mb-3">
          <ArrowLeft className="h-3 w-3" /> My account
        </Link>
        <h1 className="text-3xl font-bold font-heading text-foreground">Driving lessons</h1>
        {current && options.length === 1 && <p className="text-sm text-muted-foreground mt-1">{current.label}</p>}
      </div>

      {options.length === 0 ? (
        <Card className="p-6 text-center"><p className="text-muted-foreground">There are no programs on this account yet.</p></Card>
      ) : (
        <>
          {options.length > 1 && (
            <div className="flex gap-2 flex-wrap" role="tablist" data-testid="tabs-enrollments">
              {options.map((o) => (
                <Button key={o.id} size="sm" variant={o.id === enrollmentId ? "default" : "outline"}
                  onClick={() => navigate(`/account/lessons?enrollment=${o.id}`, { replace: true })} data-testid={`tab-enrollment-${o.id}`}>
                  {o.label}
                </Button>
              ))}
            </div>
          )}

          {/* Upcoming */}
          <Card className="p-5 space-y-3" data-testid="card-upcoming">
            <div className="flex items-baseline justify-between gap-2 flex-wrap">
              <h2 className="text-lg font-semibold">Coming up</h2>
              {list && (
                <p className="text-xs text-muted-foreground">
                  {list.limits.futureBookings} of {list.limits.maxFutureBookings} lessons booked ahead
                </p>
              )}
            </div>
            {lessons.isLoading ? <Skeleton className="h-16 w-full" /> : upcoming.length === 0 ? (
              <p className="text-sm text-muted-foreground">Nothing booked yet. Pick a time below.</p>
            ) : (
              <ul className="divide-y">
                {upcoming.map((l) => (
                  <li key={l.bookingId} className="py-3 flex items-center justify-between gap-3 flex-wrap" data-testid={`lesson-${l.bookingId}`}>
                    <div>
                      <p className="font-medium">{formatWhen(l.startAt, tz)}</p>
                      <p className="text-xs text-muted-foreground">
                        {LESSON_TYPES[l.type] ?? "Lesson"}{l.instructorName ? ` with ${l.instructorName}` : ""}
                      </p>
                    </div>
                    <div className="flex gap-2">
                      <Button size="sm" variant={moving?.bookingId === l.bookingId ? "default" : "outline"}
                        onClick={() => setMoving(moving?.bookingId === l.bookingId ? null : l)} data-testid={`button-move-${l.bookingId}`}>
                        <MoveRight className="h-4 w-4 mr-1" />{moving?.bookingId === l.bookingId ? "Moving…" : "Move"}
                      </Button>
                      <Button size="sm" variant="ghost" className="text-destructive hover:text-destructive"
                        onClick={() => setConfirm({ kind: "cancel", lesson: l })} data-testid={`button-cancel-${l.bookingId}`}>
                        <CalendarX className="h-4 w-4 mr-1" />Cancel
                      </Button>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </Card>

          {/* Open times */}
          <Card className="p-5 space-y-4" data-testid="card-open-times">
            <div className="flex items-baseline justify-between gap-2 flex-wrap">
              <h2 className="text-lg font-semibold">{moving ? "Pick a new time" : "Book a lesson"}</h2>
              {hours.length > 0 && (
                <p className="text-xs text-muted-foreground" data-testid="text-hours-left">
                  Hours left: {hours.map(([t, h]) => `${HOUR_LABELS[t]} ${h}`).join(" · ")}
                </p>
              )}
            </div>

            {moving && (
              <div className="rounded-md border border-primary/40 bg-primary/5 p-3 text-sm flex items-start justify-between gap-3" data-testid="banner-moving">
                <span>Moving the lesson on <span className="font-medium">{formatWhen(moving.startAt, tz)}</span>. It stays booked until you pick a new time.</span>
                <Button size="sm" variant="ghost" onClick={() => setMoving(null)}>Keep it</Button>
              </div>
            )}

            {slots.isLoading ? (
              <div className="space-y-2"><Skeleton className="h-10 w-full" /><Skeleton className="h-10 w-full" /></div>
            ) : slots.error ? (
              <p className="text-sm text-destructive">{(slots.error as Error).message}</p>
            ) : list?.blocked ? (
              <div className="rounded-md bg-muted/50 p-4 text-sm flex items-start gap-2" data-testid="text-blocked">
                <Info className="h-4 w-4 mt-0.5 shrink-0 text-muted-foreground" />
                <div>
                  <p className="text-foreground">{list.blocked.message}</p>
                  {list.blocked.code === "FEES_OWED" && (
                    <Link href="/account/payments"><Button size="sm" className="mt-3" data-testid="button-pay-fees">Pay fees</Button></Link>
                  )}
                </div>
              </div>
            ) : days.length === 0 ? (
              <div className="space-y-3">
                <p className="text-sm text-muted-foreground" data-testid="text-no-times">
                  {outOfHours
                    ? "There are no hours left to book on this program."
                    : `No open times in the next ${list?.limits.bookAheadDays ?? 14} days. New times are added every week, so check back soon or call the school.`}
                </p>
                {outOfHours && (
                  <Link href={`/account/shop?enrollment=${enrollmentId}`}><Button size="sm" data-testid="button-add-hours">Add hours</Button></Link>
                )}
              </div>
            ) : (
              <div className="space-y-4">
                {days.map((d) => (
                  <div key={d.day}>
                    <p className="text-sm font-semibold text-foreground mb-2">{d.day}</p>
                    <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                      {d.slots.map((s) => (
                        <button key={s.id} type="button" onClick={() => setConfirm({ kind: "book", slot: s })}
                          className="text-left rounded-md border p-3 hover:border-primary hover:bg-primary/5 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                          data-testid={`slot-${s.id}`}>
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-medium tabular-nums">{formatWhen(s.startAt, tz, { date: false })} to {formatWhen(s.endAt, tz, { date: false })}</span>
                            {s.kind === "PAIR_SEAT" && <Badge variant="secondary" className="gap-1"><Users className="h-3 w-3" />Shared</Badge>}
                          </div>
                          <p className="text-xs text-muted-foreground mt-1 flex items-center gap-1">
                            <Car className="h-3 w-3" />{LESSON_TYPES[s.componentType] ?? "Lesson"} with {s.instructorName.split(" ")[0]}
                          </p>
                        </button>
                      ))}
                    </div>
                  </div>
                ))}
                {list && <p className="text-xs text-muted-foreground">Times can be booked from {list.limits.minNoticeHours} hours ahead up to {list.limits.bookAheadDays} days out.</p>}
              </div>
            )}
          </Card>

          {past.length > 0 && (
            <Card className="p-5 space-y-2" data-testid="card-past">
              <h2 className="text-lg font-semibold">Earlier</h2>
              <ul className="divide-y text-sm">
                {past.map((l) => (
                  <li key={l.bookingId} className="py-2 flex items-center justify-between gap-2">
                    <span>{formatWhen(l.startAt, tz)} <span className="text-muted-foreground">· {LESSON_TYPES[l.type] ?? "Lesson"}</span></span>
                    <span className="text-xs text-muted-foreground">{statusLabel(l.status)}</span>
                  </li>
                ))}
              </ul>
            </Card>
          )}
        </>
      )}

      <AlertDialog open={!!confirm} onOpenChange={(o) => { if (!o && !busy) setConfirm(null); }}>
        <AlertDialogContent>
          {confirm?.kind === "book" ? (
            <AlertDialogHeader>
              <AlertDialogTitle>{moving ? "Move to this time?" : "Book this lesson?"}</AlertDialogTitle>
              <AlertDialogDescription>
                {current?.firstName}: {LESSON_TYPES[confirm.slot.componentType] ?? "Lesson"} with {confirm.slot.instructorName.split(" ")[0]},{" "}
                {formatWhen(confirm.slot.startAt, tz)}.
                {confirm.slot.componentType === "BTW_PAIR" && " A 2-hour session with another student: 1 hour driving, 1 hour observing."}
                {moving && ` Your lesson on ${formatWhen(moving.startAt, tz)} will be cancelled. Moving close to the lesson can add a late-change fee.`}
              </AlertDialogDescription>
            </AlertDialogHeader>
          ) : confirm?.kind === "cancel" ? (
            <AlertDialogHeader>
              <AlertDialogTitle>Cancel this lesson?</AlertDialogTitle>
              <AlertDialogDescription>
                {formatWhen(confirm.lesson.startAt, tz)}. Cancelling close to the lesson can keep the hours used and add a late-change fee.
              </AlertDialogDescription>
            </AlertDialogHeader>
          ) : null}
          <AlertDialogFooter>
            <AlertDialogCancel disabled={busy}>Go back</AlertDialogCancel>
            <AlertDialogAction disabled={busy} onClick={(e) => { e.preventDefault(); run(); }} data-testid="button-confirm"
              className={confirm?.kind === "cancel" ? "bg-destructive text-destructive-foreground hover:bg-destructive/90" : ""}>
              {confirm?.kind === "cancel" ? <CalendarX className="h-4 w-4 mr-2" /> : <CalendarCheck className="h-4 w-4 mr-2" />}
              {busy ? "One moment…" : confirm?.kind === "cancel" ? "Cancel lesson" : moving ? "Move lesson" : "Book lesson"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

function statusLabel(status: string): string {
  switch (status) {
    case "BOOKED": return "Booked";
    case "ATTENDED": case "COMPLETED": return "Done";
    case "CANCELLED": return "Cancelled";
    case "NO_SHOW": return "Missed";
    default: return status.charAt(0) + status.slice(1).toLowerCase().replace(/_/g, " ");
  }
}
