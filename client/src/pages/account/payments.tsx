// DFW-7: fees on the family account (no-shows, late changes, office charges),
// paid by card through the backend's checkout. Coming back from the card page
// we only say "paid" once the backend's checkout status says so; the redirect
// alone proves nothing.
import { useEffect, useMemo, useState } from "react";
import { Link, useLocation, useSearch } from "wouter";
import { useQuery } from "@tanstack/react-query";
import { ArrowLeft, CheckCircle2, CreditCard, Loader2, Receipt, XCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import {
  SignedOutError, formatWhen, money, postAccount, refreshLessons, useCharges, useSchoolTimeZone, type Charge,
} from "@/hooks/use-account";

const TYPE_LABELS: Record<Charge["type"], string> = {
  NO_SHOW: "Missed lesson", LATE_CANCEL: "Late cancellation", LATE_RESCHEDULE: "Late move", MANUAL: "Fee",
};
const POLL_MS = 2500;
const POLL_WINDOW_MS = 90_000;
const REF_RE = /^[A-Za-z0-9-]{4,40}$/;

export default function AccountPaymentsPage() {
  const [, navigate] = useLocation();
  const search = useSearch();
  const params = new URLSearchParams(search);
  const ref = params.get("ref");
  const cancelled = params.has("cancelled");
  const tz = useSchoolTimeZone();
  const charges = useCharges();
  const [paying, setPaying] = useState<number | null>(null);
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

  const pay = async (enrollmentId: number) => {
    setPaying(enrollmentId); setError(null);
    const back = `${window.location.origin}/account/payments`;
    try {
      const r = await postAccount<{ redirectUrl: string }>("/api/account/charges/checkout", {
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
        <h1 className="text-3xl font-bold font-heading text-foreground">Fees and payments</h1>
        <p className="text-sm text-muted-foreground mt-1">Fees for missed lessons and late changes. Pay them here by card.</p>
      </div>

      {ref && REF_RE.test(ref) && <PaymentResult reference={ref} />}
      {cancelled && !ref && (
        <Card className="p-4 flex items-start gap-2 text-sm" data-testid="text-payment-cancelled">
          <XCircle className="h-4 w-4 mt-0.5 text-muted-foreground shrink-0" />
          <span>The payment was cancelled. Nothing was charged.</span>
        </Card>
      )}

      <Card className="p-5 space-y-4" data-testid="card-owed">
        <div className="flex items-baseline justify-between gap-2">
          <h2 className="text-lg font-semibold">To pay</h2>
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
            <Button className="w-full sm:w-auto" disabled={paying !== null} onClick={() => pay(g.enrollmentId)} data-testid={`button-pay-${g.enrollmentId}`}>
              {paying === g.enrollmentId ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <CreditCard className="h-4 w-4 mr-2" />}
              {paying === g.enrollmentId ? "Opening the card page…" : `Pay ${money(g.cents)} by card`}
            </Button>
          </div>
        ))}
        {error && <p className="text-sm text-destructive" role="alert" data-testid="text-pay-error">{error}</p>}
        <p className="text-xs text-muted-foreground">Program balances are paid at the school. Call us if you have a question about a fee.</p>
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

interface CheckoutStatus { reference: string; state: string; amountCents: number }

/** Back from the card page: ask the backend until it says paid (or gives up). */
function PaymentResult({ reference }: { reference: string }) {
  const [startedAt] = useState(() => Date.now());
  const { data, error } = useQuery<CheckoutStatus>({
    queryKey: [`/api/checkout/${encodeURIComponent(reference)}/status`],
    staleTime: 0,
    refetchInterval: (q) => {
      const state = q.state.data?.state;
      if (q.state.error || (state && state !== "pending")) return false;
      return Date.now() - startedAt < POLL_WINDOW_MS ? POLL_MS : false;
    },
  });
  const [timedOut, setTimedOut] = useState(false);
  useEffect(() => { const t = setTimeout(() => setTimedOut(true), POLL_WINDOW_MS); return () => clearTimeout(t); }, []);
  const state = data?.state;
  useEffect(() => { if (state === "paid") refreshLessons(); }, [state]);

  if (state === "paid") {
    return (
      <Card className="p-4 flex items-start gap-2 text-sm border-primary/40 bg-primary/5" data-testid="text-payment-paid">
        <CheckCircle2 className="h-4 w-4 mt-0.5 text-primary shrink-0" />
        <span>Payment received: {money(data!.amountCents)}. Thank you. Your reference is <span className="font-mono">{reference}</span>.</span>
      </Card>
    );
  }
  if (error || (state && state !== "pending") || timedOut) {
    return (
      <Card className="p-4 flex items-start gap-2 text-sm" data-testid="text-payment-unconfirmed">
        <XCircle className="h-4 w-4 mt-0.5 text-muted-foreground shrink-0" />
        <span>We couldn't confirm this payment yet. If your card was charged, call the school and mention reference <span className="font-mono">{reference}</span>.</span>
      </Card>
    );
  }
  return (
    <Card className="p-4 flex items-center gap-2 text-sm" data-testid="text-payment-pending">
      <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" />
      <span>Confirming your payment…</span>
    </Card>
  );
}
