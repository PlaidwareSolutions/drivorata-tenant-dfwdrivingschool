import { useEffect, useMemo } from "react";
import { Link, useLocation, useSearch } from "wouter";
import { CalendarDays, Clock, MapPin, Phone, Users } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table";
import { LocationPhonesInline, telHref } from "@/components/location-phones";
import { useSchool } from "@/hooks/use-school";
import { useLocationPreference } from "@/hooks/use-location-preference";
import { formatPrice } from "@/lib/constants";
import {
  useClassSchedule, matchesAudience, enrollHref, locationLabel, audienceLabel,
  type AudienceFilter,
} from "@/lib/schedule";
import { trackSelectClass, trackViewSchedule } from "@/lib/analytics";
import type { ClassScheduleRow } from "@shared/schema";

const AUDIENCES: Array<{ value: AudienceFilter; label: string }> = [
  { value: "all", label: "All classes" },
  { value: "teen", label: "Teen" },
  { value: "adult", label: "Adult" },
];

function FilterChip({ active, onClick, children, testId }: {
  active: boolean; onClick: () => void; children: React.ReactNode; testId: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      data-testid={testId}
      className={`rounded-full border px-4 py-1.5 text-sm font-medium transition-colors ${
        active
          ? "border-primary bg-primary text-primary-foreground"
          : "border-border bg-background text-foreground hover:bg-accent"
      }`}
    >
      {children}
    </button>
  );
}

function Seats({ row }: { row: ClassScheduleRow }) {
  if (row.availability === "FULL") return <Badge variant="secondary">Full</Badge>;
  if (row.availability === "FEW_LEFT") {
    return <Badge className="bg-amber-100 text-amber-900 hover:bg-amber-100 dark:bg-amber-900/40 dark:text-amber-200">Only {row.remainingSeats} left</Badge>;
  }
  return <span className="text-sm text-muted-foreground">{row.remainingSeats} seats open</span>;
}

function EnrollButton({ row, className }: { row: ClassScheduleRow; className?: string }) {
  if (row.availability === "FULL") {
    return (
      <Button variant="outline" disabled className={className} data-testid={`button-full-${row.offeringId}`}>
        Class full
      </Button>
    );
  }
  return (
    <Link href={enrollHref(row)} onClick={() => trackSelectClass(row, "schedule")}>
      <Button className={className} data-testid={`button-enroll-${row.offeringId}`}>Enroll Now</Button>
    </Link>
  );
}

function ClassName({ row }: { row: ClassScheduleRow }) {
  const aud = audienceLabel(row);
  return (
    <div>
      <p className="font-semibold text-foreground">{row.packageName}</p>
      {aud && <p className="text-xs text-muted-foreground">{aud}</p>}
    </div>
  );
}

function LocationCell({ row }: { row: ClassScheduleRow }) {
  return (
    <div className="text-sm">
      <p className="font-medium text-foreground">{locationLabel(row)}</p>
      {row.location.phone && (
        <a href={telHref(row.location.phone)} className="whitespace-nowrap text-muted-foreground hover:text-foreground">
          {row.location.phone}
        </a>
      )}
    </div>
  );
}

function ScheduleTable({ rows }: { rows: ClassScheduleRow[] }) {
  return (
    <div className="hidden md:block rounded-lg border bg-card" data-testid="schedule-table">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Class</TableHead>
            <TableHead>Dates</TableHead>
            <TableHead>Time</TableHead>
            <TableHead>Location</TableHead>
            <TableHead>Details</TableHead>
            <TableHead className="text-right">Price</TableHead>
            <TableHead>Seats</TableHead>
            <TableHead className="sr-only">Enroll</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {rows.map((row) => (
            <TableRow key={row.offeringId} data-testid={`row-class-${row.offeringId}`}>
              <TableCell className="align-top"><ClassName row={row} /></TableCell>
              <TableCell className="align-top whitespace-nowrap font-medium">{row.dateRange}</TableCell>
              <TableCell className="align-top whitespace-nowrap">{row.scheduleSummary || "Times to be announced"}</TableCell>
              <TableCell className="align-top"><LocationCell row={row} /></TableCell>
              <TableCell className="align-top max-w-[16rem] text-sm text-muted-foreground">{row.details || "—"}</TableCell>
              <TableCell className="align-top text-right font-semibold whitespace-nowrap">{formatPrice(row.priceCents)}</TableCell>
              <TableCell className="align-top whitespace-nowrap"><Seats row={row} /></TableCell>
              <TableCell className="align-top text-right"><EnrollButton row={row} /></TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}

function ScheduleCards({ rows }: { rows: ClassScheduleRow[] }) {
  return (
    <div className="space-y-3 md:hidden" data-testid="schedule-cards">
      {rows.map((row) => (
        <Card key={row.offeringId} className="p-4" data-testid={`card-class-${row.offeringId}`}>
          <div className="flex items-start justify-between gap-3">
            <ClassName row={row} />
            <span className="font-bold text-primary whitespace-nowrap">{formatPrice(row.priceCents)}</span>
          </div>
          <dl className="mt-3 space-y-1.5 text-sm">
            <div className="flex items-center gap-2"><CalendarDays className="h-4 w-4 text-primary shrink-0" /><span className="font-medium">{row.dateRange}</span></div>
            <div className="flex items-center gap-2"><Clock className="h-4 w-4 text-primary shrink-0" /><span>{row.scheduleSummary || "Times to be announced"}</span></div>
            <div className="flex items-center gap-2">
              <MapPin className="h-4 w-4 text-primary shrink-0" />
              <span>{locationLabel(row)}</span>
              {row.location.phone && (
                <a href={telHref(row.location.phone)} className="inline-flex items-center gap-1 text-muted-foreground underline underline-offset-2">
                  <Phone className="h-3 w-3" />{row.location.phone}
                </a>
              )}
            </div>
            <div className="flex items-center gap-2"><Users className="h-4 w-4 text-primary shrink-0" /><Seats row={row} /></div>
          </dl>
          {row.details && <p className="mt-3 text-sm text-muted-foreground">{row.details}</p>}
          <EnrollButton row={row} className="mt-4 w-full" />
        </Card>
      ))}
    </div>
  );
}

export default function SchedulePage() {
  const search = useSearch();
  const [path, navigate] = useLocation();
  const { locationId, setLocationId } = useLocationPreference();
  const { data: school } = useSchool();
  const { data: rows, isLoading, error } = useClassSchedule();

  const audience = (new URLSearchParams(search).get("audience") as AudienceFilter) || "all";
  useEffect(() => {
    // Once per visit, with the filters it opened with. Deferred a tick so it
    // follows the Router's page_view (child effects run before the parent's).
    const t = setTimeout(() => trackViewSchedule({ location: locationId ? String(locationId) : null, audience }), 0);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const setAudience = (value: AudienceFilter) => {
    const params = new URLSearchParams(search);
    if (value === "all") params.delete("audience"); else params.set("audience", value);
    const qs = params.toString();
    navigate(`${path}${qs ? `?${qs}` : ""}`, { replace: true });
  };

  const locations = useMemo(
    () => [...(school?.locations ?? [])].sort((a, b) => (a.city || a.name).localeCompare(b.city || b.name)),
    [school?.locations],
  );

  const visible = useMemo(
    () => (rows ?? []).filter((r) => (locationId == null || r.location.id === locationId) && matchesAudience(r, audience)),
    [rows, locationId, audience],
  );

  return (
    <div data-testid="page-schedule">
      <section className="bg-primary text-primary-foreground">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 md:py-14">
          <h1 className="text-3xl md:text-4xl font-bold font-heading" data-testid="text-schedule-heading">Class Schedule</h1>
          <p className="mt-2 max-w-2xl text-primary-foreground/90">
            Pick a class and date, then enroll and pay online in a few minutes.
          </p>
        </div>
      </section>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="flex flex-col gap-3 mb-6">
          <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Location">
            <FilterChip active={locationId == null} onClick={() => setLocationId(null)} testId="filter-location-all">All locations</FilterChip>
            {locations.map((loc) => (
              <FilterChip key={loc.id} active={locationId === loc.id} onClick={() => setLocationId(loc.id)} testId={`filter-location-${loc.id}`}>
                {loc.city || loc.name}
              </FilterChip>
            ))}
          </div>
          <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Program">
            {AUDIENCES.map((a) => (
              <FilterChip key={a.value} active={audience === a.value} onClick={() => setAudience(a.value)} testId={`filter-audience-${a.value}`}>
                {a.label}
              </FilterChip>
            ))}
          </div>
        </div>

        {isLoading ? (
          <div className="space-y-3">{[0, 1, 2].map((i) => <Skeleton key={i} className="h-16 rounded-md" />)}</div>
        ) : error ? (
          <Card className="p-8 text-center" data-testid="schedule-error">
            <p className="font-semibold text-foreground">The schedule couldn't load right now.</p>
            <p className="mt-2 text-sm text-muted-foreground">Call us and we'll get you booked: <LocationPhonesInline /></p>
          </Card>
        ) : visible.length === 0 ? (
          <Card className="p-8 text-center" data-testid="schedule-empty">
            <p className="font-semibold text-foreground">No upcoming classes match these filters.</p>
            <p className="mt-2 text-sm text-muted-foreground">
              Try another location, or call us to hear about the next start date: <LocationPhonesInline />
            </p>
          </Card>
        ) : (
          <>
            <ScheduleTable rows={visible} />
            <ScheduleCards rows={visible} />
          </>
        )}

        <p className="mt-8 text-sm text-muted-foreground">
          Looking for driving lessons, a road test or an online course?{" "}
          <Link href="/packages" className="text-primary underline underline-offset-2">See all packages</Link>.
        </p>
      </div>
    </div>
  );
}
