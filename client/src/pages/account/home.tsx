// DFW-3 / DFW-5: the family account home. One balance and a short "needs
// you" list on top, then one card per child (a parent with two kids sees
// both): each program's step N of M with the next thing to do, the next
// lesson, the instructor's last note and hours left.
import { useEffect, useState } from "react";
import { Link, useLocation } from "wouter";
import { AlertCircle, CalendarClock, Car, CheckCircle2, Clock, LogOut, MessageSquareQuote, School } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Skeleton } from "@/components/ui/skeleton";
import { LESSON_TYPES, SignedOutError, formatWhen, money, postAccount, resetAccountCache, useCharges, useFamily, useSchoolTimeZone, type FamilyChild } from "@/hooks/use-account";

function when(iso: string, tz: string, withTime = true): string {
  return formatWhen(iso, tz, { time: withTime });
}

export default function AccountHomePage() {
  const [, navigate] = useLocation();
  const { data, isLoading, error } = useFamily();
  const charges = useCharges(!!data);
  const feesCents = charges.data?.owedCents ?? 0;
  const tz = useSchoolTimeZone();
  const [active, setActive] = useState<string | null>(null);

  useEffect(() => {
    if (error instanceof SignedOutError) navigate("/account/sign-in", { replace: true });
  }, [error, navigate]);

  const signOut = async () => {
    await postAccount("/api/account/logout", {}).catch(() => null);
    resetAccountCache();
    navigate("/", { replace: true });
  };

  if (isLoading || error instanceof SignedOutError) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-10 space-y-4">
        <Skeleton className="h-10 w-64" /><Skeleton className="h-24 w-full" /><Skeleton className="h-64 w-full" />
      </div>
    );
  }
  if (error || !data) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-16 text-center">
        <p className="text-muted-foreground">We couldn't load your account. Please try again in a minute.</p>
      </div>
    );
  }

  const children = data.children;
  const shown = children.length > 1 ? children.filter((c) => !active || c.key === active) : children;
  const title = data.isGuardian ? "Your family" : "Your account";

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-10 space-y-6" data-testid="page-account">
      <div className="flex items-start justify-between gap-4 flex-wrap">
        <div>
          <h1 className="text-3xl font-bold font-heading text-foreground" data-testid="text-account-heading">{title}</h1>
          <p className="text-sm text-muted-foreground mt-1">Signed in as {data.email}</p>
        </div>
        <Button variant="outline" size="sm" onClick={signOut} data-testid="button-sign-out"><LogOut className="h-4 w-4 mr-2" />Sign out</Button>
      </div>

      {children.length === 0 ? (
        <Card className="p-6 text-center" data-testid="card-no-enrollments">
          <p className="text-foreground font-medium">There's nothing on this account yet.</p>
          <p className="text-sm text-muted-foreground mt-1">If you enrolled with a different email, sign in with that one.</p>
          <Link href="/packages"><Button className="mt-4">See programs</Button></Link>
        </Card>
      ) : (
        <>
          <div className="grid gap-4 md:grid-cols-[1fr_2fr]">
            <Card className="p-5" data-testid="card-balance">
              <p className="text-sm text-muted-foreground">{data.isGuardian ? "Family balance" : "Balance"}</p>
              <p className="text-3xl font-bold tabular-nums mt-1" data-testid="text-balance">{money(data.balanceCents)}</p>
              {feesCents > 0 ? (
                <>
                  <p className="text-xs text-muted-foreground mt-2">
                    {money(feesCents)} in fees{data.balanceCents > feesCents ? `; call the school to pay the other ${money(data.balanceCents - feesCents)}` : ""}.
                  </p>
                  <Link href="/account/payments"><Button size="sm" className="mt-3" data-testid="button-pay-fees">Pay fees</Button></Link>
                </>
              ) : (
                <p className="text-xs text-muted-foreground mt-2">{data.balanceCents > 0 ? "Call the school to pay." : "Nothing to pay."}</p>
              )}
              {feesCents === 0 && (charges.data?.charges.length ?? 0) > 0 && (
                <Link href="/account/payments" className="block text-xs text-primary hover:underline mt-2">Fees and payments</Link>
              )}
            </Card>
            <Card className="p-5" data-testid="card-needs-you">
              <p className="text-sm font-semibold text-foreground mb-3">What needs you</p>
              {data.needsYou.length === 0 ? (
                <p className="text-sm text-muted-foreground flex items-center gap-2"><CheckCircle2 className="h-4 w-4 text-primary" />You're all caught up.</p>
              ) : (
                <ul className="space-y-2">
                  {data.needsYou.map((n, i) => (
                    <li key={i} className="flex items-start gap-2 text-sm" data-testid={`needs-you-${i}`}>
                      <AlertCircle className={`h-4 w-4 mt-0.5 shrink-0 ${n.kind === "pay" ? "text-destructive" : "text-primary"}`} />
                      <span>{n.text}</span>
                    </li>
                  ))}
                </ul>
              )}
            </Card>
          </div>

          {children.length > 1 && (
            <div className="flex gap-2 flex-wrap" role="tablist" data-testid="tabs-children">
              <Button size="sm" variant={!active ? "default" : "outline"} onClick={() => setActive(null)}>Everyone</Button>
              {children.map((c) => (
                <Button key={c.key} size="sm" variant={active === c.key ? "default" : "outline"} onClick={() => setActive(c.key)}
                  data-testid={`tab-child-${c.firstName.toLowerCase()}`}>
                  {c.firstName}{c.isYou ? " (you)" : ""}
                </Button>
              ))}
            </div>
          )}

          <div className="space-y-4">
            {shown.map((c) => <ChildCard key={c.key} child={c} tz={tz} showName={children.length > 1 || data.isGuardian} />)}
          </div>
        </>
      )}
    </div>
  );
}

function ChildCard({ child, tz, showName }: { child: FamilyChild; tz: string; showName: boolean }) {
  return (
    <Card className="overflow-hidden" data-testid={`card-child-${child.firstName.toLowerCase()}`}>
      <div className="h-1 bg-gradient-to-r from-primary via-accent to-primary" />
      <div className="p-5 space-y-5">
        {showName && (
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-xl font-semibold font-heading">{child.firstName} {child.lastName}</h2>
            {child.owedCents > 0 && <span className="text-sm font-medium text-destructive">{money(child.owedCents)} to pay</span>}
          </div>
        )}
        {child.enrollments.map((e) => (
          <div key={e.id} className="space-y-3" data-testid={`enrollment-${e.id}`}>
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-sm text-muted-foreground"><School className="h-4 w-4" />{e.packageName ?? "Program"}</div>
              <Link href={`/account/lessons?enrollment=${e.id}`}>
                <Button size="sm" variant="outline" data-testid={`button-lessons-${e.id}`}><CalendarClock className="h-4 w-4 mr-2" />Lessons</Button>
              </Link>
            </div>
            {e.step && (
              <div className="rounded-md border p-4 space-y-2" data-testid={`step-${e.id}`}>
                <div className="flex items-baseline justify-between gap-2">
                  <p className="font-semibold">
                    {e.step.complete ? "All steps done" : `Step ${e.step.current} of ${e.step.total}: ${e.step.label}`}
                  </p>
                </div>
                <Progress value={e.step.total ? (Math.min(e.step.current, e.step.total) / e.step.total) * 100 : 0} className="h-2" />
                {e.step.action && !e.step.complete && <p className="text-sm text-foreground">Next: {e.step.action}</p>}
              </div>
            )}
            <div className="grid gap-3 sm:grid-cols-3 text-sm">
              <div className="flex items-start gap-2">
                <CalendarClock className="h-4 w-4 mt-0.5 text-muted-foreground" />
                <div>
                  <p className="text-muted-foreground">Next lesson</p>
                  <p className="font-medium" data-testid={`next-lesson-${e.id}`}>
                    {e.nextLesson ? `${when(e.nextLesson.startAt, tz)}` : "Nothing booked"}
                  </p>
                  {e.nextLesson && (
                    <p className="text-xs text-muted-foreground">
                      {LESSON_TYPES[e.nextLesson.type] ?? "Lesson"}{e.nextLesson.instructorName ? ` with ${e.nextLesson.instructorName}` : ""}
                    </p>
                  )}
                </div>
              </div>
              <div className="flex items-start gap-2">
                <Car className="h-4 w-4 mt-0.5 text-muted-foreground" />
                <div>
                  <p className="text-muted-foreground">Driving hours left</p>
                  <p className="font-medium tabular-nums">{e.hoursLeft.drive}</p>
                </div>
              </div>
              <div className="flex items-start gap-2">
                <Clock className="h-4 w-4 mt-0.5 text-muted-foreground" />
                <div>
                  <p className="text-muted-foreground">Classroom hours left</p>
                  <p className="font-medium tabular-nums">{e.hoursLeft.classroom}</p>
                </div>
              </div>
            </div>
            {e.lastNote && (
              <div className="flex items-start gap-2 rounded-md bg-muted/50 p-3 text-sm" data-testid={`last-note-${e.id}`}>
                <MessageSquareQuote className="h-4 w-4 mt-0.5 text-muted-foreground shrink-0" />
                <div>
                  <p className="text-xs text-muted-foreground">From the instructor, {when(e.lastNote.at, tz, false)}</p>
                  <p className="text-foreground">{e.lastNote.text}</p>
                </div>
              </div>
            )}
          </div>
        ))}
      </div>
    </Card>
  );
}
