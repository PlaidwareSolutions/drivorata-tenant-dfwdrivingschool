import { useQuery } from "@tanstack/react-query";
import { useRef, useState, useEffect } from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { MapPin, Phone, Mail, Navigation, Calendar, Users, BookOpen, Car, ChevronRight, ChevronDown, Clock } from "lucide-react";
import { Link } from "wouter";
import { formatPrice, packagePriceCents } from "@/lib/constants";
import { useScrollReveal, useScrollRevealMany } from "@/hooks/use-scroll-reveal";
import type { Location, LocationOffering, Package, Session } from "@shared/schema";
import { LOCATION_PHOTOS } from "@/content/images";
import { LOCATION_EMAILS, SERVICE_AREA } from "@/content/journeys";

/** DFW-0: photos are keyed by location ID, so renaming a location keeps its photo. */
function getLocationBrandImage(id: number): string | null {
  return LOCATION_PHOTOS[id] ?? null;
}

function getMapEmbedUrl(loc: Location): string {
  const q = encodeURIComponent(`${loc.address}${loc.addressLine2 ? " " + loc.addressLine2 : ""}, ${loc.city}, ${loc.state} ${loc.zip}`);
  return `https://maps.google.com/maps?q=${q}&output=embed`;
}

function getFullAddress(loc: Location): string {
  let addr = loc.address;
  if (loc.addressLine2) addr += `, ${loc.addressLine2}`;
  return `${addr}, ${loc.city}, ${loc.state} ${loc.zip}`;
}

function getDirectionsUrl(loc: Location): string {
  const q = encodeURIComponent(`${loc.address}${loc.addressLine2 ? " " + loc.addressLine2 : ""}, ${loc.city}, ${loc.state} ${loc.zip}`);
  return `https://www.google.com/maps/dir/?api=1&destination=${q}`;
}

const SHORT_MONTHS = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];

function fmtShortDate(iso: string) {
  const d = new Date(iso);
  return `${SHORT_MONTHS[d.getMonth()]} ${d.getDate()}, ${d.getFullYear()}`;
}

function isTeenPackage(pkg: Package): boolean {
  const max = pkg.ageRestrictionMax ?? pkg.ageMax ?? null;
  return max !== null && max <= 17;
}

function getEnrollRoute(pkg: Package): string {
  return isTeenPackage(pkg) ? "/teen/enroll" : "/adult/enroll";
}

function buildEnrollUrl(base: string, locationId: number, packageId: number, offeringId?: number, sessionId?: number): string {
  const p = new URLSearchParams();
  p.set("locationId", String(locationId));
  p.set("packageId", String(packageId));
  if (offeringId !== undefined) p.set("offeringId", String(offeringId));
  if (sessionId !== undefined) p.set("sessionId", String(sessionId));
  return `${base}?${p.toString()}`;
}

const DAY_NAMES = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

function fmtSessionDay(iso: string) {
  const d = new Date(iso);
  return `${DAY_NAMES[d.getDay()]}, ${SHORT_MONTHS[d.getMonth()]} ${d.getDate()}`;
}

function fmtSessionTime(iso: string) {
  const d = new Date(iso);
  const h = d.getHours();
  const m = d.getMinutes();
  const ampm = h >= 12 ? "PM" : "AM";
  const hour = h % 12 || 12;
  const min = m.toString().padStart(2, "0");
  return `${hour}:${min} ${ampm}`;
}

type SessionFilter = "ALL" | "CLASSROOM" | "DRIVE";

const SESSION_FILTERS: { value: SessionFilter; label: string }[] = [
  { value: "ALL", label: "All" },
  { value: "CLASSROOM", label: "Classroom" },
  { value: "DRIVE", label: "Drive" },
];

function CohortSessions({ locationId, cohortStartsAt, cohortEndsAt, enrollBase, packageId, offeringId, filter, onFilterChange }: {
  locationId: number;
  cohortStartsAt: string;
  cohortEndsAt: string;
  enrollBase: string;
  packageId: number;
  offeringId: number;
  filter: SessionFilter;
  onFilterChange: (f: SessionFilter) => void;
}) {
  const from = cohortStartsAt.slice(0, 10);
  const to = cohortEndsAt.slice(0, 10);

  const { data, isLoading, isError } = useQuery<Session[]>({
    queryKey: ["/api/sessions", locationId, from, to],
    queryFn: async () => {
      const params = new URLSearchParams({ locationId: String(locationId), from, to });
      const r = await fetch(`/api/sessions?${params}`);
      if (!r.ok) throw new Error("Failed to load sessions");
      const d = await r.json();
      return Array.isArray(d) ? d : (d.sessions ?? []);
    },
    retry: false,
  });

  if (isLoading) {
    return (
      <div className="mt-2 space-y-1.5 pl-1" data-testid="sessions-loading">
        <Skeleton className="h-6 rounded w-full" />
        <Skeleton className="h-6 rounded w-full" />
        <Skeleton className="h-6 rounded w-5/6" />
      </div>
    );
  }

  if (isError) {
    return (
      <p className="mt-2 text-xs text-muted-foreground pl-1" data-testid="sessions-error">
        Unable to load sessions. Please try again later.
      </p>
    );
  }

  const allSessions = [...(data ?? [])].sort(
    (a, b) => new Date(a.startAt).getTime() - new Date(b.startAt).getTime()
  );

  if (allSessions.length === 0) {
    return (
      <p className="mt-2 text-xs text-muted-foreground pl-1" data-testid="sessions-empty">
        No sessions scheduled for this cohort yet.
      </p>
    );
  }

  const sessions = filter === "ALL"
    ? allSessions
    : allSessions.filter((s) => s.type === filter);

  return (
    <div className="mt-2" data-testid="sessions-list">
      <div className="flex items-center gap-1 mb-2" data-testid="sessions-filter">
        {SESSION_FILTERS.map((f) => (
          <button
            key={f.value}
            onClick={() => onFilterChange(f.value)}
            aria-pressed={filter === f.value}
            data-testid={`filter-${f.value.toLowerCase()}`}
            className={[
              "flex items-center gap-1 text-[11px] px-2 py-0.5 rounded-full border transition-colors",
              filter === f.value
                ? "bg-primary text-primary-foreground border-primary font-medium"
                : "bg-transparent text-muted-foreground border-border hover:border-primary/50 hover:text-foreground",
            ].join(" ")}
          >
            {f.value === "CLASSROOM" && <BookOpen className="h-2.5 w-2.5" />}
            {f.value === "DRIVE" && <Car className="h-2.5 w-2.5" />}
            {f.label}
          </button>
        ))}
      </div>
      <div className="space-y-1">
        {sessions.length === 0 ? (
          <p className="text-xs text-muted-foreground pl-1" data-testid="sessions-filtered-empty">
            No {filter === "CLASSROOM" ? "classroom" : "drive"} sessions in this cohort.
          </p>
        ) : (
          sessions.map((s) => (
            <div
              key={s.id}
              className="flex items-center gap-2 text-xs text-foreground bg-muted/50 rounded px-2 py-1.5"
              data-testid={`session-row-${s.id}`}
            >
              <Badge
                variant={s.type === "CLASSROOM" ? "secondary" : "outline"}
                className="text-[10px] shrink-0 no-default-active-elevate px-1.5 py-0"
                data-testid={`badge-session-type-${s.id}`}
              >
                {s.type === "CLASSROOM" ? (
                  <><BookOpen className="h-2.5 w-2.5 mr-0.5 inline" />Class</>
                ) : (
                  <><Car className="h-2.5 w-2.5 mr-0.5 inline" />Drive</>
                )}
              </Badge>
              <span className="font-medium shrink-0">{fmtSessionDay(s.startAt)}</span>
              <span className="flex items-center gap-0.5 text-muted-foreground shrink-0">
                <Clock className="h-2.5 w-2.5" />
                {fmtSessionTime(s.startAt)}–{fmtSessionTime(s.endAt)}
              </span>
              {s.instructorName && (
                <span className="text-muted-foreground truncate">{s.instructorName}</span>
              )}
              <Link
                href={buildEnrollUrl(enrollBase, locationId, packageId, offeringId, s.id)}
                className="ml-auto shrink-0"
              >
                <Button
                  size="sm"
                  variant="ghost"
                  className="text-[10px] h-6 px-2 text-primary hover:text-primary hover:bg-primary/10"
                  data-testid={`button-enroll-session-${s.id}`}
                >
                  Enroll <ChevronRight className="h-2.5 w-2.5 ml-0.5" />
                </Button>
              </Link>
            </div>
          ))
        )}
      </div>
    </div>
  );
}

function LocationOfferingsSection({ locationId }: { locationId: number }) {
  const [expandedCohorts, setExpandedCohorts] = useState<Set<number>>(new Set());
  const [cohortFilters, setCohortFilters] = useState<Map<number, SessionFilter>>(new Map());

  function setCohortFilter(cohortId: number, filter: SessionFilter) {
    setCohortFilters(prev => new Map(prev).set(cohortId, filter));
  }

  function toggleCohort(cohortId: number) {
    setExpandedCohorts(prev => {
      const next = new Set(prev);
      if (next.has(cohortId)) next.delete(cohortId);
      else next.add(cohortId);
      return next;
    });
  }

  const { data, isLoading } = useQuery<LocationOffering[]>({
    queryKey: ["/api/locations", locationId, "offerings"],
    queryFn: async () => {
      const r = await fetch(`/api/locations/${locationId}/offerings`);
      if (!r.ok) throw new Error("Failed to load offerings");
      const d = await r.json();
      return Array.isArray(d) ? d : [];
    },
    retry: false,
  });

  if (isLoading) {
    return (
      <div className="mt-5 space-y-3" data-testid={`offerings-loading-${locationId}`}>
        <Skeleton className="h-4 w-32 mb-2" />
        <Skeleton className="h-20 rounded-md" />
        <Skeleton className="h-20 rounded-md" />
      </div>
    );
  }

  const offerings = data ?? [];

  if (offerings.length === 0) {
    return (
      <div className="mt-5 pt-4 border-t border-border" data-testid={`no-offerings-${locationId}`}>
        <h3 className="text-sm font-semibold text-foreground mb-2">Available Packages</h3>
        <div className="flex items-center gap-2 text-sm text-muted-foreground py-2">
          <Calendar className="h-4 w-4 shrink-0" />
          <span>No upcoming sessions at this location.</span>
        </div>
      </div>
    );
  }

  return (
    <div className="mt-5 pt-4 border-t border-border" data-testid={`offerings-${locationId}`}>
      <h3 className="text-sm font-semibold text-foreground mb-3">Available Packages</h3>
      <div className="space-y-4">
        {offerings.map(({ package: pkg, offerings: cohorts }) => {
          const enrollBase = getEnrollRoute(pkg);
          const price = formatPrice(packagePriceCents(pkg));
          const upcomingCohorts = cohorts
            .filter(o => o.status !== "DRAFT" && o.status !== "CANCELLED")
            .sort((a, b) => new Date(a.startsAt).getTime() - new Date(b.startsAt).getTime());

          return (
            <div
              key={pkg.id}
              className="rounded-lg border border-border bg-muted/30 p-4"
              data-testid={`package-card-${locationId}-${pkg.id}`}
            >
              <div className="flex items-start justify-between gap-3 mb-2">
                <div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-sm font-semibold text-foreground">{pkg.name}</span>
                    <Badge variant="secondary" className="text-xs no-default-active-elevate">
                      {price}
                    </Badge>
                  </div>
                  {pkg.description && (
                    <p className="text-xs text-muted-foreground mt-0.5 line-clamp-2">{pkg.description}</p>
                  )}
                  <div className="flex flex-wrap gap-3 text-xs text-muted-foreground mt-1">
                    {pkg.classroomHoursRequired > 0 && (
                      <span className="flex items-center gap-1"><BookOpen className="h-3 w-3" />{pkg.classroomHoursRequired}h classroom</span>
                    )}
                    {pkg.driveHoursRequired > 0 && (
                      <span className="flex items-center gap-1"><Car className="h-3 w-3" />{pkg.driveHoursRequired}h drive</span>
                    )}
                  </div>
                </div>
                <Link href={buildEnrollUrl(enrollBase, locationId, pkg.id)}>
                  <Button
                    variant="outline"
                    size="sm"
                    className="shrink-0 text-xs"
                    data-testid={`button-enroll-later-${locationId}-${pkg.id}`}
                  >
                    Choose schedule later
                  </Button>
                </Link>
              </div>

              {upcomingCohorts.length > 0 && (
                <div className="mt-3 space-y-2">
                  {upcomingCohorts.map(cohort => {
                    const seatsRemaining = cohort.capacity - cohort.enrolledCount;
                    const isFull = cohort.status === "FULL" || seatsRemaining <= 0;
                    return (
                      <div
                        key={cohort.id}
                        className="rounded-md bg-background border border-border overflow-hidden"
                        data-testid={`cohort-row-${locationId}-${cohort.id}`}
                      >
                        <div className="flex items-center justify-between gap-3 px-3 py-2">
                          <div className="flex items-center gap-3 min-w-0">
                            <Calendar className="h-3.5 w-3.5 text-primary shrink-0" />
                            <div className="min-w-0">
                              <p className="text-xs font-medium text-foreground">
                                {fmtShortDate(cohort.startsAt)} – {fmtShortDate(cohort.endsAt)}
                              </p>
                            </div>
                          </div>
                          <div className="flex items-center gap-2 shrink-0">
                            {isFull ? (
                              <Badge variant="secondary" className="text-[10px] no-default-active-elevate" data-testid={`badge-full-${cohort.id}`}>
                                Full
                              </Badge>
                            ) : (
                              <span className="text-xs text-primary font-medium flex items-center gap-1">
                                <Users className="h-3 w-3" />
                                {seatsRemaining} left
                              </span>
                            )}
                            <Button
                              variant="ghost"
                              size="sm"
                              className="text-xs h-7 px-2 text-muted-foreground hover:text-foreground"
                              onClick={() => toggleCohort(cohort.id)}
                              data-testid={`button-view-schedule-${locationId}-${cohort.id}`}
                            >
                              {expandedCohorts.has(cohort.id) ? (
                                <><ChevronDown className="h-3 w-3 mr-1" />Hide</>
                              ) : (
                                <>View schedule</>
                              )}
                            </Button>
                            {!isFull && (
                              <Link href={buildEnrollUrl(enrollBase, locationId, pkg.id, cohort.id)}>
                                <Button
                                  size="sm"
                                  className="text-xs h-7 px-3"
                                  data-testid={`button-enroll-${locationId}-${cohort.id}`}
                                >
                                  Enroll <ChevronRight className="ml-1 h-3 w-3" />
                                </Button>
                              </Link>
                            )}
                          </div>
                        </div>
                        {expandedCohorts.has(cohort.id) && (
                          <div className="border-t border-border px-3 pb-3" data-testid={`schedule-panel-${locationId}-${cohort.id}`}>
                            <CohortSessions
                              locationId={locationId}
                              cohortStartsAt={cohort.startsAt}
                              cohortEndsAt={cohort.endsAt}
                              enrollBase={enrollBase}
                              packageId={pkg.id}
                              offeringId={cohort.id}
                              filter={cohortFilters.get(cohort.id) ?? "ALL"}
                              onFilterChange={(f) => setCohortFilter(cohort.id, f)}
                            />
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

export default function LocationsPage() {
  const heroRef = useScrollReveal();
  const summaryRef = useRef<HTMLDivElement>(null);
  useScrollRevealMany(summaryRef, ".reveal");

  const { data: locations, isLoading, error } = useQuery<Location[]>({
    queryKey: ["/api/locations"],
  });

  const [selectedId, setSelectedId] = useState<number | null>(null);

  // Auto-select first location once data arrives; re-normalize if selected id disappears
  useEffect(() => {
    if (!locations || locations.length === 0) return;
    if (selectedId === null || !locations.find((l) => l.id === selectedId)) {
      setSelectedId(locations[0].id);
    }
  }, [locations, selectedId]);

  const selectedLocation = locations?.find((l) => l.id === selectedId) ?? null;

  if (isLoading) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <Skeleton className="h-8 w-64 mb-2" />
        <Skeleton className="h-5 w-96 mb-10" />
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {[1, 2, 3].map((i) => <Skeleton key={i} className="h-44 rounded-xl" />)}
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-[400px] flex items-center justify-center px-4" data-testid="error-state">
        <div className="text-center">
          <h2 className="text-xl font-semibold text-foreground mb-2">Unable to load locations</h2>
          <p className="text-muted-foreground">Please try again later.</p>
        </div>
      </div>
    );
  }

  return (
    <div data-testid="page-locations">
      {/* Hero */}
      <section ref={heroRef} className="relative py-10 md:py-14 overflow-hidden">
        <div className="absolute inset-0 z-0">
          <img
            src="https://images.unsplash.com/photo-1531297484001-80022131f5a1?w=1920&q=80&auto=format&fit=crop"
            alt="City night driving"
            className="w-full h-full object-cover transition-transform duration-[8000ms] scale-105"
            onLoad={(e) => (e.currentTarget.style.transform = "scale(1)")}
          />
          <div className="absolute inset-0 bg-gradient-to-r from-primary/85 via-primary/70 to-primary/40" />
        </div>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10 text-center">
          <div className="animate-fade-in-up">
            <h1
              className="text-3xl md:text-4xl lg:text-5xl font-bold font-heading text-white mb-3"
              data-testid="text-locations-heading"
            >
              Our Locations
            </h1>
            <p className="text-white/90 text-lg max-w-2xl mx-auto">
              Visit us at one of our convenient Texas locations
            </p>
            <p className="mt-3 text-white/70 text-sm font-medium tracking-wide uppercase" data-testid="text-serving-tagline">
              Serving All of Texas
            </p>
          </div>
        </div>
      </section>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-10">
        {!locations || locations.length === 0 ? (
          <div className="text-center py-16" data-testid="empty-locations">
            <MapPin className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
            <p className="text-muted-foreground">No locations available at this time.</p>
          </div>
        ) : (
          <>
            {/* Summary cards */}
            <div
              className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5"
              ref={summaryRef}
            >
              {locations.map((loc, idx) => (
                <Card
                  key={loc.id}
                  className="flex flex-col overflow-hidden animate-fade-in-up"
                  style={{ animationDelay: `${idx * 80}ms`, animationFillMode: "both" }}
                  data-testid={`card-location-summary-${loc.id}`}
                >
                  {/* Location image or map preview */}
                  {(() => {
                    const brandImg = getLocationBrandImage(loc.id);
                    return brandImg ? (
                      <div className="relative h-36 bg-muted shrink-0 overflow-hidden" data-testid={`img-location-brand-${loc.id}`}>
                        <img
                          src={brandImg}
                          alt={loc.name}
                          className="absolute inset-0 w-full h-full object-cover transition-transform duration-[6000ms] hover:scale-105"
                        />
                        <div className="absolute inset-0 bg-gradient-to-t from-black/30 to-transparent pointer-events-none" />
                      </div>
                    ) : (
                      <div className="relative h-36 bg-muted shrink-0">
                        <iframe
                          src={getMapEmbedUrl(loc)}
                          width="100%"
                          height="100%"
                          style={{ border: 0 }}
                          loading="lazy"
                          referrerPolicy="no-referrer-when-downgrade"
                          title={`Map of ${loc.name}`}
                          data-testid={`map-preview-${loc.id}`}
                          className="absolute inset-0 w-full h-full"
                        />
                        <a
                          href={getDirectionsUrl(loc)}
                          target="_blank"
                          rel="noopener noreferrer"
                          aria-label={`Open directions to ${loc.name} in Google Maps`}
                          data-testid={`link-map-overlay-${loc.id}`}
                          className="absolute inset-0"
                        />
                      </div>
                    );
                  })()}

                  <div className="p-4 flex flex-col gap-3 flex-1">
                    <div>
                      <h2 className="text-base font-semibold text-foreground" data-testid={`text-location-name-${loc.id}`}>
                        {loc.name}
                      </h2>
                      <p className="text-xs text-muted-foreground mt-0.5">{loc.city}, {loc.state}</p>
                    </div>
                    <div className="space-y-1.5 text-sm text-muted-foreground flex-1">
                      <div className="flex items-start gap-2">
                        <MapPin className="h-3.5 w-3.5 mt-0.5 text-primary shrink-0" />
                        <span className="text-xs leading-snug" data-testid={`text-address-${loc.id}`}>{getFullAddress(loc)}</span>
                      </div>
                      {loc.phone && (
                        <a href={`tel:${loc.phone}`} className="flex items-center gap-2 hover:text-foreground transition-colors" data-testid={`link-phone-${loc.id}`}>
                          <Phone className="h-3.5 w-3.5 text-primary shrink-0" />
                          <span className="text-xs">{loc.phone}</span>
                        </a>
                      )}
                      {(loc.email || LOCATION_EMAILS[loc.id]) && (
                        <a href={`mailto:${loc.email || LOCATION_EMAILS[loc.id]}`} className="flex items-center gap-2 hover:text-foreground transition-colors" data-testid={`link-email-${loc.id}`}>
                          <Mail className="h-3.5 w-3.5 text-primary shrink-0" />
                          <span className="text-xs truncate">{loc.email || LOCATION_EMAILS[loc.id]}</span>
                        </a>
                      )}
                    </div>
                    <a
                      href={getDirectionsUrl(loc)}
                      target="_blank"
                      rel="noopener noreferrer"
                      data-testid={`link-directions-${loc.id}`}
                    >
                      <Button variant="outline" size="sm" className="w-full text-xs">
                        <Navigation className="mr-1.5 h-3.5 w-3.5" />
                        Get Directions
                      </Button>
                    </a>
                  </div>
                </Card>
              ))}
            </div>

            {/* Location selector */}
            <div>
              <h2 className="text-lg font-semibold text-foreground mb-4">
                View packages &amp; schedules by location
              </h2>
              <div className="flex flex-wrap gap-2" data-testid="location-selector">
                {locations.map((loc) => (
                  <button
                    key={loc.id}
                    onClick={() => setSelectedId(loc.id)}
                    data-testid={`button-select-location-${loc.id}`}
                    aria-pressed={selectedId === loc.id}
                    className={[
                      "px-4 py-2 rounded-full border text-sm font-medium transition-colors",
                      selectedId === loc.id
                        ? "bg-primary text-primary-foreground border-primary"
                        : "bg-background text-foreground border-border hover:border-primary/60 hover:text-primary",
                    ].join(" ")}
                  >
                    {loc.name}
                  </button>
                ))}
              </div>
            </div>

            {/* Detail panel */}
            {selectedLocation && (
              <div
                key={selectedLocation.id}
                className="animate-fade-in-up"
                data-testid={`detail-panel-${selectedLocation.id}`}
              >
                <Card className="overflow-hidden">
                  <div className="aspect-video w-full bg-muted">
                    <iframe
                      src={getMapEmbedUrl(selectedLocation)}
                      width="100%"
                      height="100%"
                      style={{ border: 0 }}
                      loading="lazy"
                      referrerPolicy="no-referrer-when-downgrade"
                      title={`Map of ${selectedLocation.name}`}
                      data-testid={`map-${selectedLocation.id}`}
                    />
                  </div>
                  <div className="p-6">
                    <div className="flex items-start justify-between gap-4 flex-wrap mb-1">
                      <div>
                        <h3 className="text-lg font-semibold text-foreground">{selectedLocation.name}</h3>
                        <p className="text-sm text-muted-foreground mt-0.5">{getFullAddress(selectedLocation)}</p>
                      </div>
                      <a
                        href={getDirectionsUrl(selectedLocation)}
                        target="_blank"
                        rel="noopener noreferrer"
                        data-testid={`link-directions-detail-${selectedLocation.id}`}
                      >
                        <Button variant="outline" size="sm">
                          <Navigation className="mr-2 h-3.5 w-3.5" />
                          Get Directions
                        </Button>
                      </a>
                    </div>
                    <LocationOfferingsSection locationId={selectedLocation.id} />
                  </div>
                </Card>
              </div>
            )}
          </>
        )}
        <section aria-label="Areas we serve" className="mt-12 rounded-xl border bg-card p-5" data-testid="section-service-area">
          <h2 className="text-lg font-semibold font-heading text-foreground mb-2">Areas we serve</h2>
          <p className="text-sm text-muted-foreground leading-relaxed">
            Students come to our Plano and Frisco East schools from {SERVICE_AREA.cities.join(", ")}.
          </p>
          <p className="mt-2 text-sm text-muted-foreground">ZIP codes {SERVICE_AREA.zips.join(", ")}.</p>
        </section>
      </div>
    </div>
  );
}
