// Building blocks of the journey-first path pages (/teen, /adult, /road-test):
// a black hero with the location switch, the numbered "road" of steps,
// selectable program cards, short question accordions and a sticky Enroll bar.
import { useEffect, useMemo, useState, type ReactNode } from "react";
import { Link } from "wouter";
import { useQuery } from "@tanstack/react-query";
import { Check, Minus, Plus } from "lucide-react";
import { packagePriceCents } from "@/lib/constants";
import { LOCATION_EXTRAS, type Faq, type JourneyStepCopy } from "@/content/journeys";
import { cn } from "@/lib/utils";
import type { Location, Package } from "@shared/schema";

const LS_KEY = "aads_location_pref";

export function locationLabel(loc: Pick<Location, "id" | "city" | "name">): string {
  return LOCATION_EXTRAS[loc.id]?.label ?? loc.city ?? loc.name;
}

/** The visitor's location: remembered across pages, defaulting to the first one. */
export function useChosenLocation() {
  const { data: locations } = useQuery<Location[]>({ queryKey: ["/api/locations"] });
  const [chosen, setChosen] = useState<number | null>(() => {
    try {
      return Number(localStorage.getItem(LS_KEY)) || null;
    } catch {
      return null;
    }
  });
  const location = useMemo(() => {
    if (!locations?.length) return null;
    return locations.find((l) => l.id === chosen) ?? locations[0];
  }, [locations, chosen]);
  const choose = (id: number) => {
    setChosen(id);
    try { localStorage.setItem(LS_KEY, String(id)); } catch {}
  };
  return { locations: locations ?? [], location, choose };
}

/** Packages with prices resolved for one location, by ID. */
export function usePackagesAt(locationId: number | null | undefined) {
  const { data, isLoading } = useQuery<Package[]>({
    queryKey: ["/api/packages", { locationId }],
    queryFn: async () => {
      const r = await fetch(`/api/packages?locationId=${locationId}`);
      if (!r.ok) throw new Error(`Failed to fetch packages (${r.status})`);
      return r.json();
    },
    enabled: !!locationId,
  });
  const byId = useMemo(() => {
    const m = new Map<number, Package>();
    for (const p of data ?? []) if (p.active && p.sellableStandalone !== false) m.set(p.id, p);
    return m;
  }, [data]);
  return { byId, isLoading };
}

export function dollars(pkg: Package | undefined | null): string {
  if (!pkg) return "";
  const cents = packagePriceCents(pkg);
  return cents % 100 === 0 ? `$${cents / 100}` : `$${(cents / 100).toFixed(2)}`;
}

export function enrollHref(audience: "teen" | "adult", pkg: Package | undefined, location: Location | null): string {
  const p = new URLSearchParams();
  if (location) p.set("locationId", String(location.id));
  if (pkg) p.set("packageId", String(pkg.id));
  const qs = p.toString();
  return `/${audience}/enroll${qs ? `?${qs}` : ""}`;
}

/** `aside` sits right-aligned on the same row as `children` (the location
 * switch) from tablet up, so it adds no height; on a phone it tucks under
 * the switch and eats into the bottom padding instead. */
export function PathHero({ kicker, title, children, aside }: { kicker: string; title: string; children?: ReactNode; aside?: ReactNode }) {
  return (
    <section className="bg-[#111111] text-white" data-testid="path-hero">
      <div className={cn("max-w-3xl mx-auto px-5 pt-8 md:pt-14 md:pb-12 flex flex-col gap-3", aside ? "pb-0 sm:pb-8" : "pb-8")}>
        <span className="text-[13px] font-bold tracking-[0.08em] text-[#FFCC00]">{kicker}</span>
        <h1 className="font-heading font-black text-[32px] leading-[1.05] md:text-[44px]">{title}</h1>
        {aside ? (
          <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between sm:gap-6">
            <div className="flex-1 min-w-0 [&>*]:max-w-md">{children}</div>
            <div className="shrink-0 -mt-1 sm:mt-0 sm:pb-0.5">{aside}</div>
          </div>
        ) : children}
      </div>
    </section>
  );
}

export function LocationSwitch({ locations, value, onChange }: { locations: Location[]; value: number | null; onChange: (id: number) => void }) {
  if (locations.length < 2) return null;
  return (
    <div role="group" aria-label="Your location" className="mt-3 grid gap-1.5 rounded-xl bg-[#2A2A27] p-1 max-w-md" style={{ gridTemplateColumns: `repeat(${locations.length}, minmax(0, 1fr))` }} data-testid="location-switch">
      {locations.map((l) => {
        const on = l.id === value;
        return (
          <button
            key={l.id}
            type="button"
            aria-pressed={on}
            onClick={() => onChange(l.id)}
            className={cn("min-h-11 rounded-[9px] text-[15px] font-bold transition-colors", on ? "bg-[#FFCC00] text-[#111111]" : "text-white hover:bg-white/10")}
            data-testid={`location-switch-${l.id}`}
          >
            {locationLabel(l)}
          </button>
        );
      })}
    </div>
  );
}

/** Quiet way back in for families already enrolled: /account sends
 * signed-out visitors to sign-in, which returns them to the account home. */
export function AlreadyEnrolledLink() {
  return (
    <p className="text-[14px] text-white/70 sm:text-right">
      Already enrolled?{" "}
      <Link
        href="/account"
        className="inline-flex min-h-11 items-center font-semibold text-white underline decoration-[#FFCC00] decoration-2 underline-offset-4 hover:text-[#FFCC00]"
        data-testid="link-already-enrolled"
      >
        See where you are
      </Link>
    </p>
  );
}

export function SectionTitle({ children }: { children: ReactNode }) {
  return <h2 className="font-heading font-extrabold text-xl md:text-2xl text-[#111111] mb-3">{children}</h2>;
}

/** The numbered steps joined by a dashed line, like lane markings. */
export function JourneyRoad({ steps, dimmed = [], tags = {} }: { steps: JourneyStepCopy[]; dimmed?: number[]; tags?: Record<number, { text: string; strong?: boolean }> }) {
  return (
    <ol className="flex flex-col" data-testid="journey-road">
      {steps.map((s, i) => {
        const last = i === steps.length - 1;
        const tag = tags[i];
        return (
          <li key={s.title} className={cn("flex gap-3.5", dimmed.includes(i) && "opacity-50")} data-testid={`journey-step-${i + 1}`}>
            <div className="flex w-9 shrink-0 flex-col items-center">
              <span className={cn("flex h-9 w-9 items-center justify-center rounded-full font-heading text-base font-black", i === 0 ? "bg-[#FFCC00] text-[#111111]" : "bg-[#111111] text-white")}>{i + 1}</span>
              {!last && <span aria-hidden="true" className="min-h-[18px] w-0 flex-1 border-l-[3px] border-dashed border-[#C9C8BF]" />}
            </div>
            <div className="flex flex-1 flex-col gap-0.5 pt-1.5 pb-[18px]">
              <span className="text-base font-bold text-[#111111]">{s.title}</span>
              <span className="text-sm leading-snug text-[#3D3D39]">{s.detail}</span>
              {tag && (
                <span className={cn("mt-1 self-start rounded-md px-2 py-0.5 text-xs font-bold text-[#111111]", tag.strong ? "bg-[#FFCC00]" : "bg-[#E9E8E1]")}>{tag.text}</span>
              )}
            </div>
          </li>
        );
      })}
    </ol>
  );
}

/** A radio-style card for picking one program. */
export function ChoiceCard({ selected, onSelect, title, detail, price, testId }: { selected: boolean; onSelect: () => void; title: string; detail?: string; price?: string; testId?: string }) {
  return (
    <button
      type="button"
      role="radio"
      aria-checked={selected}
      onClick={onSelect}
      className={cn("flex w-full items-start gap-3 rounded-[14px] border-2 bg-white px-4 py-3.5 text-left transition-colors", selected ? "border-[#111111]" : "border-[#E2E1DA] hover:border-[#9A9990]")}
      data-testid={testId}
    >
      <span aria-hidden="true" className="mt-0.5 flex h-[22px] w-[22px] shrink-0 items-center justify-center rounded-full border-2 border-[#111111]">
        {selected && <span className="h-3 w-3 rounded-full bg-[#111111]" />}
      </span>
      <span className="flex flex-1 flex-col gap-0.5">
        <span className="text-base font-bold text-[#111111]">{title}</span>
        {detail && <span className="text-sm leading-snug text-[#3D3D39]">{detail}</span>}
      </span>
      {price && <span className="font-heading text-[22px] font-black text-[#111111]">{price}</span>}
    </button>
  );
}

/** A two-or-more option toggle on a light background (age, driver type, hours). */
export function Segmented<T extends string | number>({ label, options, value, onChange, testIdPrefix }: { label: string; options: Array<{ value: T; label: string }>; value: T; onChange: (v: T) => void; testIdPrefix?: string }) {
  return (
    <div role="group" aria-label={label} className="grid gap-2" style={{ gridTemplateColumns: `repeat(${options.length}, minmax(0, 1fr))` }}>
      {options.map((o) => {
        const on = o.value === value;
        return (
          <button
            key={String(o.value)}
            type="button"
            aria-pressed={on}
            onClick={() => onChange(o.value)}
            className={cn("min-h-12 rounded-xl border-2 text-[15px] font-bold text-[#111111] transition-colors", on ? "border-[#111111] bg-[#FFCC00]" : "border-[#E2E1DA] bg-white hover:border-[#9A9990]")}
            data-testid={testIdPrefix ? `${testIdPrefix}-${o.value}` : undefined}
          >
            {o.label}
          </button>
        );
      })}
    </div>
  );
}

export function FaqList({ faqs }: { faqs: Faq[] }) {
  const [open, setOpen] = useState<number>(-1);
  return (
    <div className="flex flex-col gap-2" data-testid="faq-list">
      {faqs.map((f, i) => {
        const isOpen = open === i;
        const id = `faq-${i}`;
        return (
          <div key={f.q} className="rounded-xl border border-[#E2E1DA] bg-white">
            <button
              type="button"
              aria-expanded={isOpen}
              aria-controls={id}
              onClick={() => setOpen(isOpen ? -1 : i)}
              className="flex min-h-12 w-full items-center gap-2.5 px-4 py-3.5 text-left text-[15px] font-semibold text-[#111111]"
            >
              <span className="flex-1">{f.q}</span>
              {isOpen ? <Minus className="h-5 w-5 shrink-0" aria-hidden="true" /> : <Plus className="h-5 w-5 shrink-0" aria-hidden="true" />}
            </button>
            {isOpen && <p id={id} className="px-4 pb-3.5 text-sm leading-relaxed text-[#3D3D39]">{f.a}</p>}
          </div>
        );
      })}
    </div>
  );
}

export function CheckList({ items }: { items: string[] }) {
  return (
    <ul className="flex flex-col gap-2.5 rounded-[14px] border border-[#E2E1DA] bg-white px-4 py-3.5">
      {items.map((t) => (
        <li key={t} className="flex gap-2.5 text-sm leading-snug text-[#111111]">
          <Check className="mt-0.5 h-[18px] w-[18px] shrink-0" strokeWidth={2.5} aria-hidden="true" />
          <span>{t}</span>
        </li>
      ))}
    </ul>
  );
}

/** The one Enroll button, pinned to the bottom of the screen on phones. */
export function EnrollBar({ href, label, note, summary, disabled }: { href: string; label: string; note?: string; summary?: ReactNode; disabled?: boolean }) {
  // Leave room under the page so the pinned bar never covers the footer.
  useEffect(() => {
    document.body.classList.add("has-enroll-bar");
    return () => document.body.classList.remove("has-enroll-bar");
  }, []);
  return (
    <div className="fixed inset-x-0 bottom-0 z-40 border-t border-[#E2E1DA] bg-white/95 backdrop-blur-sm" data-testid="enroll-bar">
      <div className="mx-auto flex max-w-3xl flex-col gap-1.5 px-4 pt-2.5 pb-[max(12px,env(safe-area-inset-bottom))]">
        {summary && <div className="flex justify-between text-[13px] text-[#3D3D39]">{summary}</div>}
        {disabled ? (
          <span className="flex min-h-[54px] items-center justify-center rounded-xl bg-[#E2E1DA] font-heading text-lg font-black text-[#55554F]">{label}</span>
        ) : (
          <Link href={href} className="flex min-h-[54px] items-center justify-center rounded-xl bg-[#FFCC00] font-heading text-lg font-black text-[#111111] hover:bg-[#F5C400]" data-testid="button-enroll">
            {label}
          </Link>
        )}
        {note && <span className="text-center text-xs text-[#55554F]">{note}</span>}
      </div>
    </div>
  );
}

/** A plain white card with a bold title, optional price and a short paragraph. */
export function InfoCard({ title, price, children, testId }: { title: string; price?: string; children?: ReactNode; testId?: string }) {
  return (
    <div className="flex flex-col gap-1 rounded-[14px] border border-[#E2E1DA] bg-white px-4 py-3.5" data-testid={testId}>
      <div className="flex items-start gap-3">
        <span className="flex-1 text-base font-bold text-[#111111]">{title}</span>
        {price && <span className="text-right font-heading text-lg font-black leading-tight text-[#111111]">{price}</span>}
      </div>
      {children && <div className="text-sm leading-snug text-[#3D3D39]">{children}</div>}
    </div>
  );
}

/** Label and value rows, for fees. */
export function InfoRows({ rows, head }: { rows: Array<{ label: string; values: string[] }>; head?: string[] }) {
  return (
    <div className="overflow-hidden rounded-[14px] border border-[#E2E1DA] bg-white">
      <table className="w-full text-sm">
        {head && (
          <thead>
            <tr className="bg-[#111111] text-left text-[13px] text-white">
              {head.map((h, i) => <th key={h} scope="col" className={cn("px-4 py-2.5 font-semibold", i > 0 && "text-right")}>{h}</th>)}
            </tr>
          </thead>
        )}
        <tbody>
          {rows.map((r) => (
            <tr key={r.label} className="border-t border-[#EEEDE6] first:border-t-0">
              <th scope="row" className="px-4 py-3 text-left font-medium text-[#111111]">{r.label}</th>
              {r.values.map((v, i) => <td key={i} className="whitespace-nowrap px-4 py-3 text-right font-bold text-[#111111]">{v}</td>)}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/** One bookable package with its price and a Book button. */
export function BookRow({ pkg, href, note }: { pkg: Package; href: string; note?: string }) {
  return (
    <div className="flex flex-col gap-1 rounded-[14px] border border-[#E2E1DA] bg-white px-4 py-3">
      <div className="flex min-h-11 items-center gap-3">
        <span className="flex-1 text-[15px] font-semibold text-[#111111]">{pkg.name}</span>
        <span className="font-heading text-lg font-black text-[#111111]">{dollars(pkg)}</span>
        <Link
          href={href}
          className="flex min-h-11 items-center rounded-lg border-2 border-[#111111] px-3 text-sm font-bold text-[#111111] hover:bg-[#F6F5F0]"
          data-testid={`button-book-${pkg.id}`}
        >
          Book
        </Link>
      </div>
      {note && <span className="text-[13px] leading-snug text-[#55554F]">{note}</span>}
    </div>
  );
}

/** Short words in pills, for lesson topics. */
export function TagCloud({ items }: { items: string[] }) {
  return (
    <ul className="flex flex-wrap gap-2">
      {items.map((t) => (
        <li key={t} className="rounded-full border border-[#E2E1DA] bg-white px-3 py-1.5 text-[13px] font-medium text-[#111111]">{t}</li>
      ))}
    </ul>
  );
}

/** "Fees, cancellations and refunds" link that sits under a path's questions. */
export function PoliciesLink({ section }: { section?: string }) {
  return (
    <Link href={`/policies${section ? `#${section}` : ""}`} className="inline-block text-[15px] font-semibold text-[#111111] underline underline-offset-4" data-testid="link-policies">
      Fees, cancellations and refunds
    </Link>
  );
}
