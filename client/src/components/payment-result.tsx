// Back from a card checkout (fees, add-ons): the backend's checkout status is
// the only proof of payment, never the redirect itself.
import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { CheckCircle2, Loader2, XCircle } from "lucide-react";
import { Card } from "@/components/ui/card";
import { money, refreshLessons } from "@/hooks/use-account";

const POLL_MS = 2500;
const POLL_WINDOW_MS = 90_000;
export const REF_RE = /^[A-Za-z0-9-]{4,40}$/;

interface CheckoutStatus { reference: string; state: string; amountCents: number }

/** Back from the card page: ask the backend until it says paid (or gives up). */
export function PaymentResult({ reference, paidText }: { reference: string; paidText: (amount: string) => string }) {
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
        <span>{paidText(money(data!.amountCents))} Your reference is <span className="font-mono">{reference}</span>.</span>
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
