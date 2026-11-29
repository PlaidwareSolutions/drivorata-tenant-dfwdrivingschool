import { useState, useEffect } from "react";
import { Link } from "wouter";
import { useQuery } from "@tanstack/react-query";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Check, ArrowRight, MapPin } from "lucide-react";
import { CoverImage } from "@/components/cover-image";
import {
  formatPrice, packagePriceCents, getAgeLabel, getPackageAgeMin, getPackageAgeMax,
  getLanguageLabel, filterByLanguage, partitionByTier, getAudienceLabel, TIER_HEADINGS,
} from "@/lib/constants";
import type { PackageLanguage } from "@/lib/constants";
import type { Package, Location } from "@shared/schema";

const LS_KEY = "aads_location_pref";

function readSavedLocationId(): number | null {
  try {
    const stored = localStorage.getItem(LS_KEY);
    return stored ? (Number(stored) || null) : null;
  } catch { return null; }
}

function saveLocationId(id: number): void {
  try { localStorage.setItem(LS_KEY, String(id)); } catch {}
}

function isTeenPackage(pkg: Package): boolean {
  if (pkg.audience === "TEENS" || pkg.audience === "BOTH") return true;
  if (pkg.audience === "ADULTS") return false;
  const min = getPackageAgeMin(pkg);
  const max = getPackageAgeMax(pkg);
  if (min === null && max === null) return true;
  return max !== null && max <= 17;
}

function isAdultPackage(pkg: Package): boolean {
  if (pkg.audience === "ADULTS" || pkg.audience === "BOTH") return true;
  if (pkg.audience === "TEENS") return false;
  const min = getPackageAgeMin(pkg);
  const max = getPackageAgeMax(pkg);
  return (min !== null && min >= 18) || (min === null && max === null);
}

interface LocationPackageTabsProps {
  audienceFilter?: "TEENS" | "ADULTS" | null;
  enrollPath?: string;
}

export function LocationPackageTabs({ audienceFilter, enrollPath }: LocationPackageTabsProps) {
  const { data: locations, isLoading: locLoading } = useQuery<Location[]>({
    queryKey: ["/api/locations"],
  });

  const [activeLocId, setActiveLocId] = useState<number | null>(null);
  const [langFilter, setLangFilter] = useState<PackageLanguage | null>(null);

  useEffect(() => {
    if (!locations || locations.length === 0) return;
    if (activeLocId !== null) return;
    const saved = readSavedLocationId();
    const found = saved ? locations.find(l => l.id === saved) : null;
    setActiveLocId(found ? found.id : locations[0].id);
  }, [locations, activeLocId]);

  const { data: packages, isLoading: pkgLoading } = useQuery<Package[]>({
    queryKey: ["/api/packages", { locationId: activeLocId }],
    queryFn: async () => {
      const r = await fetch(`/api/packages?locationId=${activeLocId}`);
      if (!r.ok) throw new Error(`Failed to fetch packages (${r.status})`);
      return r.json();
    },
    enabled: activeLocId !== null,
  });

  if (locLoading) {
    return (
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {[1, 2, 3].map(i => <Skeleton key={i} className="h-64 rounded-md" />)}
      </div>
    );
  }

  if (!locations || locations.length === 0) return null;

  function filterByAudience(pkgs: Package[]): Package[] {
    const base = pkgs.filter(p => p.active && p.sellableStandalone !== false);
    if (audienceFilter === "TEENS") return base.filter(isTeenPackage);
    if (audienceFilter === "ADULTS") return base.filter(isAdultPackage);
    return base;
  }

  function getEnrollPath(pkg: Package): string {
    if (enrollPath) return enrollPath;
    if (pkg.audience === "ADULTS") return "/adult/enroll";
    return "/teen/enroll";
  }

  function handleTabChange(locIdStr: string) {
    const locId = Number(locIdStr);
    setActiveLocId(locId);
    saveLocationId(locId);
    setLangFilter(null);
  }

  function renderPackages(locId: number) {
    if (pkgLoading || activeLocId !== locId || !packages) {
      return (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mt-6">
          {[1, 2, 3].map(i => <Skeleton key={i} className="h-64 rounded-md" />)}
        </div>
      );
    }

    const audienceFiltered = filterByAudience(packages);

    if (audienceFiltered.length === 0) {
      return (
        <div className="text-center py-12 text-muted-foreground mt-6">
          <MapPin className="h-10 w-10 mx-auto mb-3 text-muted-foreground/40" />
          <p className="font-medium">No packages available at this location.</p>
          <p className="text-sm mt-1">Please check back soon or call us for availability.</p>
        </div>
      );
    }

    const langFiltered = filterByLanguage(audienceFiltered, langFilter);
    const { primary, auxiliary } = partitionByTier(langFiltered);

    const renderCard = (pkg: Package, i: number) => {
      const path = getEnrollPath(pkg);
      const step = pkg.requiresCohortSelection === false ? 4 : 3;
      const enrollUrl = `${path}?locationId=${locId}&package=${pkg.id}&step=${step}`;
      return (
        <Card
          key={pkg.id}
          className="p-0 flex flex-col hover-elevate overflow-hidden"
          style={{ transitionDelay: `${i * 70}ms` }}
          data-testid={`card-pkg-tab-${pkg.id}`}
        >
          <CoverImage src={pkg.imageUrl} alt={pkg.name} data-testid={`img-pkg-tab-${pkg.id}`} />
          <div className="h-1.5 bg-primary" />
          <div className="p-6 flex-1 flex flex-col">
            <div className="flex-1">
              <div className="flex items-start justify-between gap-2 mb-2">
                <h3 className="font-semibold font-heading text-foreground leading-snug">{pkg.name}</h3>
                <div className="flex items-center gap-1.5 shrink-0 flex-wrap">
                  {getAudienceLabel(pkg.audience) && (
                    <Badge variant="outline" className="text-[10px] no-default-active-elevate" data-testid={`badge-audience-tab-${pkg.id}`}>
                      {getAudienceLabel(pkg.audience)}
                    </Badge>
                  )}
                  {pkg.language && (
                    <Badge variant="secondary" className="text-[10px] no-default-active-elevate" data-testid={`badge-lang-tab-${pkg.id}`}>
                      {getLanguageLabel(pkg.language)}
                    </Badge>
                  )}
                  <Badge variant="secondary" className="text-[10px] no-default-active-elevate">
                    {getAgeLabel(getPackageAgeMin(pkg), getPackageAgeMax(pkg))}
                  </Badge>
                </div>
              </div>
              {pkg.description && (
                <p className="text-sm text-muted-foreground mb-3 leading-relaxed line-clamp-2">{pkg.description}</p>
              )}
              <p className="text-3xl font-bold text-primary mb-4" data-testid={`price-tab-${pkg.id}`}>
                {formatPrice(packagePriceCents(pkg))}
              </p>
              {pkg.features && pkg.features.length > 0 && (
                <div className="mb-4">
                  <ul className="space-y-1.5">
                    {pkg.features.map((f, fi) => (
                      <li key={fi} className="flex items-start gap-1.5 text-sm text-foreground">
                        <Check className="h-3.5 w-3.5 text-primary shrink-0 mt-0.5" />{f}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
            <div className="grid grid-cols-2 gap-2 mb-4 p-3 rounded-lg bg-muted/50 text-center">
              <div>
                <p className="text-sm font-bold text-foreground">
                  {pkg.classroomHoursRequired > 0 ? `${pkg.classroomHoursRequired} hrs` : "—"}
                </p>
                <p className="text-[11px] text-muted-foreground">Classroom</p>
              </div>
              <div>
                <p className="text-sm font-bold text-foreground">
                  {pkg.driveHoursRequired > 0 ? `${pkg.driveHoursRequired} hrs` : "—"}
                </p>
                <p className="text-[11px] text-muted-foreground">Driving</p>
              </div>
            </div>
            <Link href={enrollUrl}>
              <Button className="w-full" data-testid={`button-enroll-tab-${pkg.id}`}>
                Enroll in This Package <ArrowRight className="ml-2 h-4 w-4" />
              </Button>
            </Link>
          </div>
        </Card>
      );
    };

    return (
      <div className="mt-6">
        {audienceFiltered.length > 1 && (
          <div className="flex gap-2 flex-wrap mb-6" data-testid="lang-filter-tabs">
            {([null, "ENGLISH", "SPANISH"] as (PackageLanguage | null)[]).map(lang => (
              <button
                key={lang ?? "all"}
                onClick={() => setLangFilter(lang)}
                className={`px-3.5 py-1.5 rounded-full text-sm font-medium border transition-colors ${
                  langFilter === lang
                    ? "bg-primary text-primary-foreground border-primary"
                    : "bg-background text-muted-foreground border-border hover:border-primary hover:text-foreground"
                }`}
                data-testid={`button-lang-tab-${lang ?? "all"}`}
              >
                {lang === null ? "All" : lang === "ENGLISH" ? "English" : "Español"}
              </button>
            ))}
          </div>
        )}

        {langFiltered.length === 0 ? (
          <div className="text-center py-8 text-muted-foreground">
            <p className="font-medium">No packages match this language filter.</p>
          </div>
        ) : (
          <div className="space-y-12">
            {primary.length > 0 && (
              <section data-testid="tier-primary-tabs">
                {auxiliary.length > 0 && (
                  <h3 className="text-xl font-bold font-heading text-foreground mb-5" data-testid="tier-heading-primary-tabs">
                    {TIER_HEADINGS.primary.title}
                  </h3>
                )}
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {primary.map((pkg, i) => renderCard(pkg, i))}
                </div>
              </section>
            )}
            {auxiliary.length > 0 && (
              <section data-testid="tier-auxiliary-tabs">
                <h3 className="text-xl font-bold font-heading text-foreground mb-1" data-testid="tier-heading-auxiliary-tabs">
                  {TIER_HEADINGS.auxiliary.title}
                </h3>
                {TIER_HEADINGS.auxiliary.subtitle && (
                  <p className="text-sm text-muted-foreground mb-5">{TIER_HEADINGS.auxiliary.subtitle}</p>
                )}
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {auxiliary.map((pkg, i) => renderCard(pkg, i))}
                </div>
              </section>
            )}
          </div>
        )}
      </div>
    );
  }

  if (locations.length === 1) {
    return (
      <div data-testid="location-package-tabs-single">
        {renderPackages(locations[0].id)}
      </div>
    );
  }

  const tabValue = String(activeLocId ?? locations[0].id);

  return (
    <Tabs value={tabValue} onValueChange={handleTabChange} data-testid="location-package-tabs">
      <TabsList className="flex h-auto bg-muted/60 p-1.5 mb-2 rounded-xl w-full border border-border/40">
        {locations.map(loc => (
          <TabsTrigger
            key={loc.id}
            value={String(loc.id)}
            className="group flex-1 flex flex-col items-start gap-0.5 px-4 py-2.5 rounded-lg text-left h-auto data-[state=active]:bg-primary data-[state=active]:text-primary-foreground data-[state=active]:shadow-sm min-w-0"
            data-testid={`tab-location-${loc.id}`}
          >
            <span className="font-semibold text-sm leading-snug">{loc.name}</span>
            <span className="text-xs leading-none font-normal text-muted-foreground group-data-[state=active]:text-primary-foreground/70">
              {loc.city}, {loc.state}
              {loc.address ? ` · ${loc.address}` : ""}
            </span>
          </TabsTrigger>
        ))}
      </TabsList>
      {locations.map(loc => (
        <TabsContent key={loc.id} value={String(loc.id)} className="mt-0 focus-visible:outline-none">
          {renderPackages(loc.id)}
        </TabsContent>
      ))}
    </Tabs>
  );
}
