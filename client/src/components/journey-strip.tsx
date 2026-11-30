// DFW-5: the steps a student goes through, as the school words them on the
// backend. The same list drives each student's tracker on /account, so the
// program pages and the account tell the same story. Hidden if unavailable.
import { useQuery } from "@tanstack/react-query";
import { Link } from "wouter";
import { ArrowRight } from "lucide-react";

type Steps = Record<"TEEN" | "ADULT", Array<{ key: string; label: string }>>;

export function JourneyStrip({ audience }: { audience: "TEEN" | "ADULT" }) {
  const { data } = useQuery<Steps>({ queryKey: ["/api/journey-steps"], staleTime: 5 * 60_000, retry: false });
  const steps = (data?.[audience] ?? []).filter((s) => s.key !== "DONE");
  if (steps.length === 0) return null;
  return (
    <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-14 md:pb-20" data-testid={`journey-strip-${audience.toLowerCase()}`}>
      <div className="rounded-2xl border bg-card p-6 md:p-8">
        <div className="flex items-baseline justify-between gap-3 flex-wrap mb-5">
          <h3 className="text-xl font-bold font-heading text-foreground">Your steps, start to finish</h3>
          <p className="text-sm text-muted-foreground">You'll track each one in your account after you enroll.</p>
        </div>
        <ol className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {steps.map((s, i) => (
            <li key={s.key} className="flex items-center gap-3 rounded-lg bg-muted/40 p-3" data-testid={`journey-step-${s.key.toLowerCase()}`}>
              <span className="w-8 h-8 rounded-full bg-primary text-primary-foreground text-sm font-bold flex items-center justify-center shrink-0">{i + 1}</span>
              <span className="text-sm font-medium text-foreground">{s.label}</span>
            </li>
          ))}
        </ol>
        <Link href="/account/sign-in" className="inline-flex items-center gap-1 text-sm text-primary hover:underline mt-5">
          Already enrolled? See where you are <ArrowRight className="h-3 w-3" />
        </Link>
      </div>
    </section>
  );
}
