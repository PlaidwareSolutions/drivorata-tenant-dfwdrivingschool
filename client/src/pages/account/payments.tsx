// DFW-7: fees on the family account (no-shows, late changes, office charges),
// paid by card through the backend's checkout. Coming back from the card page
// we only say "paid" once the backend's checkout status says so; the redirect
// alone proves nothing.
import { useEffect, useMemo, useState } from "react";
import { Link, useLocation, useSearch } from "wouter";
import { ArrowLeft, CheckCircle2, CreditCard, Loader2, Receipt, XCircle } from "lucide-react";
import { PaymentResult, REF_RE } from "@/components/payment-result";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import {
  SignedOutError, formatWhen, money, postAccount, useCharges, useFamily, useSchoolTimeZone, type Charge,
} from "@/hooks/use-account";

const TYPE_LABELS: Record<Charge["type"], string> = {
  NO_SHOW: "Missed lesson", LATE_CANCEL: "Late cancellation", LATE_RESCHEDULE: "Late move", MANUAL: "Fee",
};

export default function AccountPaymentsPage() {
  const [, navigate] = useLocation();
  const search = useSearch();
  const params = new URLSearchParams(search);
  const ref = params.get("ref");
  const cancelled = params.has("cancelled");
  const tz = useSchoolTimeZone();
  const charges = useCharges();
  const family = useFamily();
  // Program balances (tuition), one per child; paid against one of the child's enrollments.
  const tuition = (family.data?.children ?? []).filter((c) => (c.tuitionCents ?? 0) > 0 && c.enrollments.length > 0)
    .map((c) => ({ key: c.key, name: c.firstName, cents: c.tuitionCents!, enrollmentId: c.enrollments[0].id }));
  const [paying, setPaying] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (charges.error instanceof SignedOutError) navigate("/account/sign-in", { replace: true });
  }, [charges.error, navigate]);

  const list = charges.data?.charges ?? [];
  // Owed fees, one group per enrollment: one checkout pays a group.
  const owed = useMemo(() => {
    const out = new Map<number, { enrollmentId: number; name: string | null; cents: number; items: Charge[] }>();
    for (const c of list.filter((x) => x.status === "OWED")) {
      const g = out.get(c.enrollmentId) ?? { enrollmentId: c.enrollmentId, name: c.studentName, cents: 0, items: [] };
      g.cents += c.amountCents; g.items.push(c); out.set(c.enrollmentId, g);
    }
    return Array.from(out.values());
  }, [list]);
  const settled = list.filter((c) => c.status !== "OWED");
  const several = new Set(list.map((c) => c.enrollmentId)).size > 1;

  const pay = async (what: "fees" | "balance", enrollmentId: number) => {
    setPaying(`${what}-${enrollmentId}`); setError(null);
    const back = `${window.location.origin}/account/payments`;
    try {
      const r = await postAccount<{ redirectUrl: string }>(what === "fees" ? "/api/account/charges/checkout" : "/api/account/balance/checkout", {
        enrollmentId, successUrl: back, cancelUrl: `${back}?cancelled=1`,
      });
      window.location.assign(r.redirectUrl);
    } catch (err) {
      if (err instanceof SignedOutError) return navigate("/account/sign-in", { replace: true });
      setError((err as Error).message);
      setPaying(null);
    }
  };

  if (charges.isLoading || charges.error instanceof SignedOutError) {
    return <div className="max-w-3xl mx-auto px-4 py-10 space-y-4"><Skeleton className="h-10 w-64" /><Skeleton className="h-40 w-full" /></div>;
  }
  if (charges.error || !charges.data) {
    return <div className="max-w-3xl mx-auto px-4 py-16 text-center text-muted-foreground">We couldn't load your fees. Please try again in a minute.</div>;
  }

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-10 space-y-6" data-testid="page-account-payments">
      <div>
        <Link href="/account" className="text-sm text-muted-foreground hover:text-foreground inline-flex items-center gap-1 mb-3">
          <ArrowLeft className="h-3 w-3" /> My account
        </Link>
        <h1 className="text-3xl font-bold font-heading text-foreground">Payments</h1>
        <p className="text-sm text-muted-foreground mt-1">Your program balance and any fees for missed lessons or late changes. Pay them here by card.</p>
      </div>

      {ref && REF_RE.test(ref) && <PaymentResult reference={ref} paidText={(c) => `Payment received: ${c}. Thank you.`} />}
      {cancelled && !ref && (
        <Card className="p-4 flex items-start gap-2 text-sm" data-testid="text-payment-cancelled">
          <XCircle className="h-4 w-4 mt-0.5 text-muted-foreground shrink-0" />
          <span>The payment was cancelled. Nothing was charged.</span>
        </Card>
      )}

      {tuition.length > 0 && (
        <Card className="p-5 space-y-4" data-testid="card-tuition">
          <div className="flex items-baseline justify-between gap-2">
            <h2 className="text-lg font-semibold">Program balance</h2>
            <p className="text-2xl font-bold tabular-nums" data-testid="text-tuition">{money(tuition.reduce((n, t) => n + t.cents, 0))}</p>
          </div>
          {tuition.map((t) => (
            <div key={t.key} className="rounded-md border p-4 flex items-center justify-between gap-3 flex-wrap" data-testid={`tuition-${t.enrollmentId}`}>
              <span className="text-sm">{tuition.length > 1 || family.data?.isGuardian ? `${t.name}: ` : ""}what's left of the program price</span>
              <Button disabled={paying !== null} onClick={() => pay("balance", t.enrollmentId)} data-testid={`button-pay-tuition-${t.enrollmentId}`}>
                {paying === `balance-${t.enrollmentId}` ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <CreditCard className="h-4 w-4 mr-2" />}
                {paying === `balance-${t.enrollmentId}` ? "Opening the card page…" : `Pay ${money(t.cents)} by card`}
              </Button>
            </div>
          ))}
        </Card>
      )}

      <Card className="p-5 space-y-4" data-testid="card-owed">
        <div className="flex items-baseline justify-between gap-2">
          <h2 className="text-lg font-semibold">Fees</h2>
          <p className="text-2xl font-bold tabular-nums" data-testid="text-owed">{money(charges.data.owedCents)}</p>
        </div>
        {owed.length === 0 ? (
          <p className="text-sm text-muted-foreground flex items-center gap-2"><CheckCircle2 className="h-4 w-4 text-primary" />No fees to pay.</p>
        ) : owed.map((g) => (
          <div key={g.enrollmentId} className="rounded-md border p-4 space-y-3" data-testid={`owed-${g.enrollmentId}`}>
            {several && g.name && <p className="font-medium">{g.name}</p>}
            <ul className="space-y-1 text-sm">
              {g.items.map((c) => (
                <li key={c.id} className="flex items-start justify-between gap-3">
                  <span>
                    {TYPE_LABELS[c.type]}{c.description ? <span className="text-muted-foreground">: {c.description}</span> : null}
                    <span className="block text-xs text-muted-foreground">{formatWhen(c.createdAt, tz, { time: false })}</span>
                  </span>
                  <span className="tabular-nums">{money(c.amountCents)}</span>
                </li>
              ))}
            </ul>
            <Button className="w-full sm:w-auto" disabled={paying !== null} onClick={() => pay("fees", g.enrollmentId)} data-testid={`button-pay-${g.enrollmentId}`}>
              {paying === `fees-${g.enrollmentId}` ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <CreditCard className="h-4 w-4 mr-2" />}
              {paying === `fees-${g.enrollmentId}` ? "Opening the card page…" : `Pay ${money(g.cents)} by card`}
            </Button>
          </div>
        ))}
        {error && <p className="text-sm text-destructive" role="alert" data-testid="text-pay-error">{error}</p>}
        <p className="text-xs text-muted-foreground">Call the school if you have a question about a fee or your balance.</p>
      </Card>

      {settled.length > 0 && (
        <Card className="p-5 space-y-2" data-testid="card-history">
          <h2 className="text-lg font-semibold flex items-center gap-2"><Receipt className="h-4 w-4" />Earlier fees</h2>
          <ul className="divide-y text-sm">
            {settled.map((c) => (
              <li key={c.id} className="py-2 flex items-center justify-between gap-3">
                <span>
                  {TYPE_LABELS[c.type]}{several && c.studentName ? ` · ${c.studentName}` : ""}
                  <span className="block text-xs text-muted-foreground">{formatWhen(c.paidAt ?? c.waivedAt ?? c.createdAt, tz, { time: false })}</span>
                </span>
                <span className="flex items-center gap-2">
                  <span className="tabular-nums">{money(c.amountCents)}</span>
                  <Badge variant={c.status === "PAID" ? "default" : "secondary"}>{c.status === "PAID" ? "Paid" : "Waived"}</Badge>
                </span>
              </li>
            ))}
          </ul>
        </Card>
      )}
    </div>
  );
}
