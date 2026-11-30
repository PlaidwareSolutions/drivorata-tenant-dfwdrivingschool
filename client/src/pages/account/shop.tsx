// DFW-8: buy more for a program the family already has (extra driving hours,
// a road test). The backend decides what's on offer (SHOP-1); paying adds the
// hours to the same enrollment once the card payment is confirmed.
import { useEffect, useMemo, useState } from "react";
import { Link, useLocation, useSearch } from "wouter";
import { ArrowLeft, CreditCard, Loader2, PackagePlus, XCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { PaymentResult, REF_RE } from "@/components/payment-result";
import { AccountError, SignedOutError, money, postAccount, useAddOns, useFamily, type AddOn } from "@/hooks/use-account";

const HOUR_LABELS: Record<string, string> = {
  BTW_PRACTICE: "driving", BTW_OBSERVATION: "observation", ROAD_TEST: "road test", IN_CLASS: "classroom", CLASSROOM: "classroom",
};

function whatYouGet(a: { components: Array<{ type: string; hours: number }> }): string {
  return a.components.map((c) => c.type === "ROAD_TEST" ? "Road test" : `${c.hours} ${HOUR_LABELS[c.type] ?? ""} hour${c.hours === 1 ? "" : "s"}`.replace("  ", " "))
    .join(" + ");
}

export default function AccountShopPage() {
  const [, navigate] = useLocation();
  const search = useSearch();
  const params = new URLSearchParams(search);
  const ref = params.get("ref");
  const cancelled = params.has("cancelled");
  const family = useFamily();

  const options = useMemo(() => (family.data?.children ?? []).flatMap((c) =>
    c.enrollments.map((e) => ({ id: e.id, label: `${c.firstName}${e.packageName ? `: ${e.packageName}` : ""}` }))), [family.data]);
  const wanted = Number(params.get("enrollment")) || null;
  const enrollmentId = options.find((o) => o.id === wanted)?.id ?? options[0]?.id ?? null;
  const shop = useAddOns(enrollmentId);
  const [buying, setBuying] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (family.error instanceof SignedOutError || shop.error instanceof SignedOutError) navigate("/account/sign-in", { replace: true });
  }, [family.error, shop.error, navigate]);

  const buy = async (a: AddOn) => {
    if (!enrollmentId) return;
    setBuying(a.packageId); setError(null);
    const back = `${window.location.origin}/account/shop`;
    try {
      const r = await postAccount<{ redirectUrl: string }>("/api/account/add-ons/checkout", {
        enrollmentId, packageId: a.packageId, successUrl: `${back}?enrollment=${enrollmentId}`, cancelUrl: `${back}?enrollment=${enrollmentId}&cancelled=1`,
      });
      window.location.assign(r.redirectUrl);
    } catch (err) {
      if (err instanceof SignedOutError) return navigate("/account/sign-in", { replace: true });
      setError(err instanceof AccountError && err.code === "PAYMENT_PROVIDER_NOT_CONFIGURED"
        ? "Online payment isn't available right now. Call the school to add this."
        : (err as Error).message);
      setBuying(null);
    }
  };

  if (family.isLoading || family.error instanceof SignedOutError) {
    return <div className="max-w-3xl mx-auto px-4 py-10 space-y-4"><Skeleton className="h-10 w-64" /><Skeleton className="h-40 w-full" /></div>;
  }
  if (family.error || !family.data) {
    return <div className="max-w-3xl mx-auto px-4 py-16 text-center text-muted-foreground">We couldn't load your account. Please try again in a minute.</div>;
  }

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-10 space-y-6" data-testid="page-account-shop">
      <div>
        <Link href="/account" className="text-sm text-muted-foreground hover:text-foreground inline-flex items-center gap-1 mb-3">
          <ArrowLeft className="h-3 w-3" /> My account
        </Link>
        <h1 className="text-3xl font-bold font-heading text-foreground">Add hours</h1>
        <p className="text-sm text-muted-foreground mt-1">More driving hours or a road test, added to the program you already have.</p>
      </div>

      {ref && REF_RE.test(ref) && (
        <PaymentResult reference={ref} paidText={(c) => `Payment received: ${c}. The hours are on your account.`} />
      )}
      {cancelled && !ref && (
        <Card className="p-4 flex items-start gap-2 text-sm" data-testid="text-payment-cancelled">
          <XCircle className="h-4 w-4 mt-0.5 text-muted-foreground shrink-0" />
          <span>The payment was cancelled. Nothing was charged.</span>
        </Card>
      )}

      {options.length === 0 ? (
        <Card className="p-6 text-center"><p className="text-muted-foreground">There are no programs on this account yet.</p></Card>
      ) : (
        <>
          {options.length > 1 && (
            <div className="flex gap-2 flex-wrap" role="tablist" data-testid="tabs-enrollments">
              {options.map((o) => (
                <Button key={o.id} size="sm" variant={o.id === enrollmentId ? "default" : "outline"}
                  onClick={() => navigate(`/account/shop?enrollment=${o.id}`, { replace: true })}>
                  {o.label}
                </Button>
              ))}
            </div>
          )}

          <Card className="p-5 space-y-4" data-testid="card-add-ons">
            {options.length === 1 && <p className="text-sm text-muted-foreground">{options[0].label}</p>}
            {shop.isLoading ? (
              <div className="space-y-2"><Skeleton className="h-16 w-full" /><Skeleton className="h-16 w-full" /></div>
            ) : shop.error ? (
              <p className="text-sm text-muted-foreground">{(shop.error as Error).message}</p>
            ) : (shop.data?.addOns.length ?? 0) === 0 ? (
              <p className="text-sm text-muted-foreground" data-testid="text-no-add-ons">Nothing to add to this program right now. Call the school if you need more hours.</p>
            ) : (
              <ul className="space-y-3">
                {shop.data!.addOns.map((a) => (
                  <li key={a.packageId} className="rounded-md border p-4 flex items-start justify-between gap-4 flex-wrap" data-testid={`add-on-${a.packageId}`}>
                    <div className="min-w-0">
                      <p className="font-semibold flex items-center gap-2"><PackagePlus className="h-4 w-4 text-muted-foreground" />{a.name}</p>
                      <p className="text-sm text-muted-foreground mt-1">{whatYouGet(a)}</p>
                      {a.description && <p className="text-sm mt-1">{a.description}</p>}
                    </div>
                    <Button disabled={buying !== null} onClick={() => buy(a)} data-testid={`button-buy-${a.packageId}`}>
                      {buying === a.packageId ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <CreditCard className="h-4 w-4 mr-2" />}
                      {buying === a.packageId ? "Opening the card page…" : `Buy for ${money(a.priceCents)}`}
                    </Button>
                  </li>
                ))}
              </ul>
            )}
            {error && <p className="text-sm text-destructive" role="alert" data-testid="text-buy-error">{error}</p>}
          </Card>

          {(shop.data?.purchased.length ?? 0) > 0 && (
            <Card className="p-5 space-y-2" data-testid="card-purchased">
              <h2 className="text-lg font-semibold">Added before</h2>
              <ul className="divide-y text-sm">
                {shop.data!.purchased.map((p) => (
                  <li key={p.id} className="py-2 flex items-center justify-between gap-3">
                    <span>{p.packageName}<span className="block text-xs text-muted-foreground">{whatYouGet(p)}</span></span>
                    <span className="tabular-nums">{money(p.amountCents)}</span>
                  </li>
                ))}
              </ul>
            </Card>
          )}
        </>
      )}
    </div>
  );
}
