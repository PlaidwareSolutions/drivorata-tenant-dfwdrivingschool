import { Phone } from "lucide-react";
import { useSchool } from "@/hooks/use-school";
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { FALLBACK_LOCATION_PHONES } from "@/lib/constants";
import { cn } from "@/lib/utils";
import type { Location } from "@shared/schema";

export interface LocationPhone {
  id: number | string;
  label: string;
  phone: string;
}

// Each location has its own line; the school-wide tenant phone is Sugar Land's,
// so it is never shown on its own. The static list is only a last resort for
// when the locations API can't be reached.
export function toLocationPhones(locations: Location[] | undefined): LocationPhone[] {
  const phones = (locations ?? [])
    .filter((l) => l.phone)
    .map((l) => ({ id: l.id, label: l.city || l.name.replace(/,\s*TX$/i, ""), phone: l.phone! }))
    .sort((a, b) => a.label.localeCompare(b.label));
  return phones.length > 0 ? phones : FALLBACK_LOCATION_PHONES;
}

export function useLocationPhones(): LocationPhone[] {
  const { data: school } = useSchool();
  return toLocationPhones(school?.locations);
}

export function telHref(phone: string): string {
  return `tel:${phone.replace(/[^\d+]/g, "")}`;
}

/** Labeled tel: links for every location, e.g. "Cypress 281-859-3100". */
export function LocationPhoneLinks({
  className,
  itemClassName,
  showIcon = true,
  testIdPrefix = "link-phone",
}: {
  className?: string;
  itemClassName?: string;
  showIcon?: boolean;
  testIdPrefix?: string;
}) {
  const phones = useLocationPhones();
  return (
    <ul className={className}>
      {phones.map((p) => (
        <li key={p.id}>
          <a
            href={telHref(p.phone)}
            className={cn("inline-flex items-center gap-1.5", itemClassName)}
            data-testid={`${testIdPrefix}-${String(p.label).toLowerCase().replace(/\s+/g, "-")}`}
          >
            {showIcon && <Phone className="h-3.5 w-3.5 shrink-0" />}
            <span className="font-medium">{p.label}</span>
            <span>{p.phone}</span>
          </a>
        </li>
      ))}
    </ul>
  );
}

/** One "Call" button that opens the list of all location numbers. */
export function CallLocationsButton({ className, variant = "outline" }: { className?: string; variant?: "outline" | "ghost" | "default" }) {
  const phones = useLocationPhones();
  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button variant={variant} size="sm" className={cn("gap-1.5", className)} data-testid="button-call-locations">
          <Phone className="h-4 w-4" />
          Call
        </Button>
      </PopoverTrigger>
      <PopoverContent align="end" className="w-64 p-2" data-testid="popover-call-locations">
        <p className="px-2 pt-1 pb-2 text-xs text-muted-foreground">Call the location nearest you</p>
        {phones.map((p) => (
          <a
            key={p.id}
            href={telHref(p.phone)}
            className="flex items-center justify-between gap-3 rounded-md px-2 py-2.5 text-sm hover:bg-accent"
            data-testid={`link-call-${String(p.label).toLowerCase().replace(/\s+/g, "-")}`}
          >
            <span className="font-medium text-foreground">{p.label}</span>
            <span className="text-muted-foreground">{p.phone}</span>
          </a>
        ))}
      </PopoverContent>
    </Popover>
  );
}

/** Sentence-style fallback for empty/error states: "Cypress 281-… · Pasadena …". */
export function LocationPhonesInline({ className }: { className?: string }) {
  const phones = useLocationPhones();
  return (
    <span className={className}>
      {phones.map((p, i) => (
        <span key={p.id}>
          {i > 0 && " · "}
          {p.label}{" "}
          <a href={telHref(p.phone)} className="underline underline-offset-2">{p.phone}</a>
        </span>
      ))}
    </span>
  );
}
