// DFW-5 / DFW-6: one program's step tracker ("Step 4 of 8") with the one next
// thing to do, and the road test card. Steps and eligibility come from the
// backend; this only decides where each step's button goes on this site.
import { useState } from "react";
import { Link } from "wouter";
import { CalendarCheck, CheckCircle2, ChevronDown, Circle, CircleDot, Flag, Phone } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { money, type FamilyChild, type JourneyStep, type RoadTestEligibility } from "@/hooks/use-account";

type Enrollment = FamilyChild["enrollments"][number];

/** Where a step's action happens on the storefront; null means "ask the school". */
function stepLink(step: JourneyStep, enrollmentId: number): { href: string; label: string } | null {
  switch (step.key) {
    case "DRIVING":
    case "ROAD_TEST":
      return { href: `/account/lessons?enrollment=${enrollmentId}`, label: step.key === "ROAD_TEST" ? "Book road test" : "Book a lesson" };
    case "CLASSROOM":
    case "ADULT_COURSE":
      return { href: "/schedule", label: "See class times" };
    default:
      return null;
  }
}

const ymd = (d: string) => new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" }).format(new Date(`${d}T00:00:00Z`));

export function JourneyTracker({ e }: { e: Enrollment }) {
  const [open, setOpen] = useState(false);
  if (!e.step) return null;
  const steps = e.steps ?? [];
  const now = steps.find((s) => s.status === "now");
  // Out of driving hours: the way forward is buying more (DFW-8).
  const outOfHours = now?.key === "DRIVING" && e.hoursLeft.drive <= 0;
  const link = now && !e.step.complete
    ? outOfHours ? { href: `/account/shop?enrollment=${e.id}`, label: "Add hours" } : stepLink(now, e.id)
    : null;
  return (
    <div className="rounded-md border p-4 space-y-3" data-testid={`step-${e.id}`}>
      <p className="font-semibold">
        {e.step.complete ? "All steps done" : `Step ${e.step.current} of ${e.step.total}: ${e.step.label}`}
      </p>
      <Progress value={e.step.total ? (Math.min(e.step.current, e.step.total) / e.step.total) * 100 : 0} className="h-2" />
      {e.step.action && !e.step.complete && (
        <div className="flex items-center justify-between gap-3 flex-wrap">
          <p className="text-sm text-foreground">Next: {e.step.action}{now?.detail ? <span className="text-muted-foreground"> ({now.detail})</span> : null}</p>
          {link ? (
            <Link href={link.href}><Button size="sm" data-testid={`button-step-${e.id}`}>{link.label}</Button></Link>
          ) : now?.key === "PERMIT" ? (
            <span className="text-xs text-muted-foreground">Send it below</span>
          ) : (
            <span className="text-xs text-muted-foreground inline-flex items-center gap-1"><Phone className="h-3 w-3" />The school can help with this step</span>
          )}
        </div>
      )}
      {steps.length > 0 && (
        <>
          <button type="button" onClick={() => setOpen(!open)} aria-expanded={open}
            className="text-sm text-primary hover:underline inline-flex items-center gap-1" data-testid={`button-all-steps-${e.id}`}>
            {open ? "Hide steps" : "See all steps"}
            <ChevronDown className={`h-3 w-3 transition-transform ${open ? "rotate-180" : ""}`} />
          </button>
          {open && (
            <ol className="space-y-2" data-testid={`steps-${e.id}`}>
              {steps.map((s, i) => (
                <li key={s.key} className="flex items-start gap-2 text-sm">
                  {s.status === "done" ? <CheckCircle2 className="h-4 w-4 mt-0.5 text-primary shrink-0" />
                    : s.status === "now" ? <CircleDot className="h-4 w-4 mt-0.5 text-foreground shrink-0" />
                    : <Circle className="h-4 w-4 mt-0.5 text-muted-foreground shrink-0" />}
                  <span className={s.status === "next" ? "text-muted-foreground" : s.status === "now" ? "font-medium" : ""}>
                    {i + 1}. {s.label}
                    {s.detail && <span className="block text-xs text-muted-foreground font-normal">{s.detail}</span>}
                  </span>
                </li>
              ))}
            </ol>
          )}
        </>
      )}
    </div>
  );
}

export function RoadTestCard({ e, rt }: { e: Enrollment; rt: RoadTestEligibility }) {
  const today = new Date().toISOString().slice(0, 10);
  const waitingOnDate = !rt.eligible && rt.eligibleFrom && rt.eligibleFrom > today;
  return (
    <div className="rounded-md border p-4 space-y-3" data-testid={`road-test-${e.id}`}>
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <p className="font-semibold flex items-center gap-2"><Flag className="h-4 w-4" />Road test</p>
        <span className={`text-sm font-medium ${rt.eligible ? "text-primary" : "text-muted-foreground"}`} data-testid={`road-test-status-${e.id}`}>
          {rt.eligible ? "Eligible" : waitingOnDate ? `Eligible from ${ymd(rt.eligibleFrom!)}` : "Not eligible yet"}
        </span>
      </div>
      {rt.outstanding.length > 0 && (
        <div>
          <p className="text-xs text-muted-foreground mb-1">Still needed</p>
          <ul className="space-y-1 text-sm">
            {rt.outstanding.map((r) => (
              <li key={r.code} className="flex items-start gap-2">
                <Circle className="h-3 w-3 mt-1 text-muted-foreground shrink-0" />
                <span>{r.label}{r.detail ? <span className="text-muted-foreground">: {r.detail}</span> : null}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
      <div className="flex gap-2 flex-wrap">
        {rt.eligible && (
          <Link href={`/account/lessons?enrollment=${e.id}`}><Button size="sm" data-testid={`button-book-road-test-${e.id}`}><CalendarCheck className="h-4 w-4 mr-2" />Book road test</Button></Link>
        )}
        {rt.amountOwedCents > 0 && (
          <Link href="/account/payments"><Button size="sm" variant="outline" data-testid={`button-road-test-pay-${e.id}`}>{money(rt.amountOwedCents)} to pay</Button></Link>
        )}
      </div>
    </div>
  );
}
