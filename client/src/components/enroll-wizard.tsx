import { useState, useEffect, useMemo, useRef } from "react";
import { useSearch, useLocation } from "wouter";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tooltip, TooltipTrigger, TooltipContent } from "@/components/ui/tooltip";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel,
  AlertDialogContent, AlertDialogDescription, AlertDialogFooter,
  AlertDialogHeader, AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Label } from "@/components/ui/label";
import {
  CheckCircle, ArrowLeft, ArrowRight, CreditCard, DollarSign,
  AlertCircle, Shield, Lock, Award, RefreshCw, Check, MapPin,
  Calendar, Clock, Users, Car, BookOpen, PlusCircle, MinusCircle, Info, Tag, X,
  ChevronDown, ChevronUp,
} from "lucide-react";
import { SiPaypal } from "react-icons/si";
import { z } from "zod";
import { apiRequest } from "@/lib/queryClient";
import {
  studentSchema, type StudentFormData, type Package,
  type Location, type Offering, type PaymentMethods, type EnrollmentPayload, type Session,
  type Promotion, type CartCheckoutErrorBody, type CartUpsell, type EnrollCheckoutResponse, type CheckoutProvider,
} from "@shared/schema";
import { useSchool } from "@/hooks/use-school";
import { LocationPhonesInline, telHref } from "@/components/location-phones";
import { useClassSchedule, useScheduleRowMap, classWhen, offeringDates } from "@/lib/schedule";
import { getAttribution } from "@/lib/attribution";
import { trackBeginCheckout } from "@/lib/analytics";
import {
  formatPrice, formatDate, packagePriceCents, calculateAge, getAgeLabel,
  getPackageAgeMin, getPackageAgeMax, getLanguageLabel,
  previewServiceFee, providerCarriesFee, formatPercent,
} from "@/lib/constants";
type Audience = "teen" | "adult";

const SHORT_MONTHS = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];

function fmtShortDate(iso: string) {
  const d = new Date(iso);
  return `${SHORT_MONTHS[d.getMonth()]} ${d.getDate()}, ${d.getFullYear()}`;
}
function fmtTime(iso: string) {
  return new Date(iso).toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" });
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

function filterPackages(packages: Package[], audience: Audience): Package[] {
  return packages.filter(p => p.active && p.sellableStandalone !== false && (audience === "teen" ? isTeenPackage(p) : isAdultPackage(p)));
}

function isSimplePackage(pkg: Package | null | undefined): boolean {
  return pkg?.requiresCohortSelection === false;
}

function buildWizardSteps(selectedPkg: Package | null): string[] {
  if (isSimplePackage(selectedPkg)) {
    return ["Choose Location", "Choose Package", "Sign Up & Pay"];
  }
  return ["Choose Location", "Choose Package", "Choose Class Date", "Sign Up & Pay"];
}


const WIZARD_STORAGE_KEY = "tx_ds_enroll_progress";

function clearWizardStorage() {
  try { sessionStorage.removeItem(WIZARD_STORAGE_KEY); } catch {}
}

function saveWizardProgress(data: object) {
  try { sessionStorage.setItem(WIZARD_STORAGE_KEY, JSON.stringify(data)); } catch {}
}

function loadWizardProgress(): Record<string, unknown> | null {
  try {
    const raw = sessionStorage.getItem(WIZARD_STORAGE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch { return null; }
}

function buildOrderParams(
  pkg: Package | null,
  loc: Location | null,
  offering: Offering | null,
  paymentMethod: string,
  addons?: Array<{ name: string; priceCents: number }>,
): string {
  const p = new URLSearchParams();
  if (pkg) {
    const baseCents = packagePriceCents(pkg);
    const addonCents = addons?.reduce((s, a) => s + a.priceCents, 0) ?? 0;
    p.set("pkg", pkg.name);
    p.set("total", String(baseCents + addonCents));
  }
  if (loc) p.set("loc", loc.name);
  if (offering) {
    p.set("dates", `${fmtShortDate(offering.startsAt)} – ${fmtShortDate(offering.endsAt)}`);
  }
  if (paymentMethod === "CASH") p.set("cash", "true");
  if (addons && addons.length > 0) p.set("addons", JSON.stringify(addons));
  return p.toString();
}

function StepBar({ current, steps }: { current: number; steps: string[] }) {
  return (
    <div className="mb-8" data-testid="wizard-step-bar">
      <div className="flex items-center justify-center gap-0">
        {steps.map((label, i) => (
          <div key={i} className="flex items-center">
            <div className="flex flex-col items-center">
              <div
                className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-semibold transition-all duration-400 ${
                  i < current
                    ? "bg-primary text-primary-foreground"
                    : i === current
                    ? "bg-primary text-primary-foreground scale-110 shadow-md"
                    : "bg-muted text-muted-foreground"
                }`}
                data-testid={`wizard-step-${i}`}
              >
                {i < current ? <CheckCircle className="h-4 w-4" /> : i + 1}
              </div>
              <span className="text-[10px] text-muted-foreground mt-1 hidden sm:block text-center max-w-[70px] leading-tight">{label}</span>
            </div>
            {i < steps.length - 1 && (
              <div className="w-8 sm:w-14 h-0.5 mx-1 bg-muted overflow-hidden rounded-full mb-3 sm:mb-0">
                <div
                  className="h-full bg-primary transition-all duration-500 ease-out rounded-full"
                  style={{ width: i < current ? "100%" : "0%" }}
                />
              </div>
            )}
          </div>
        ))}
      </div>
      <div className="mt-4 w-full bg-muted rounded-full h-1 overflow-hidden">
        <div
          className="h-full rounded-full transition-all duration-700 ease-out"
          style={{
            width: `${(current / (steps.length - 1)) * 100}%`,
            background: "linear-gradient(90deg, hsl(var(--primary)), hsl(var(--accent)))",
          }}
        />
      </div>
    </div>
  );
}

function Fade({ children, step }: { children: React.ReactNode; step: number }) {
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    setVisible(false);
    const t = requestAnimationFrame(() => requestAnimationFrame(() => setVisible(true)));
    return () => cancelAnimationFrame(t);
  }, [step]);
  return (
    <div style={{ opacity: visible ? 1 : 0, transform: visible ? "translateY(0)" : "translateY(10px)", transition: "opacity 0.35s ease, transform 0.35s ease" }}>
      {children}
    </div>
  );
}

function PromoBanner({ selectedLocationId, locations }: { selectedLocationId?: number | null; locations: Location[] }) {
  const { data: allPromos } = useQuery<Promotion[]>({ queryKey: ["/api/promotions"] });

  const bestPromo = useMemo(() => {
    const active = (allPromos ?? []).filter(p => p.active);
    if (active.length === 0) return null;
    const selectedLocName = selectedLocationId
      ? (locations.find(l => l.id === selectedLocationId)?.name?.trim() ?? null)
      : null;
    if (selectedLocName) {
      const locMatch = active.find(
        p => (p.locationName ?? "").trim().toLowerCase() === selectedLocName.toLowerCase()
      );
      if (locMatch) return locMatch;
    }
    return (
      active.find(p => !p.locationName || p.locationName.trim() === "" || p.locationName === "School-wide") ??
      active[0]
    );
  }, [allPromos, selectedLocationId, locations]);

  if (!bestPromo) return null;

  return (
    <div
      className="flex items-start gap-3 rounded-lg border border-accent/40 bg-accent/8 p-4 mb-5"
      style={{ background: "hsl(var(--accent) / 0.08)" }}
      data-testid="banner-promo-package-step"
    >
      <div className="flex items-center justify-center w-8 h-8 rounded-lg bg-accent/20 shrink-0 mt-0.5">
        <Tag className="h-4 w-4 text-accent" />
      </div>
      <div className="flex-1 min-w-0">
        <div className="flex flex-wrap items-center gap-2 mb-0.5">
          <p className="text-sm font-semibold text-foreground leading-snug" data-testid="text-promo-name">
            {bestPromo.name}
          </p>
          {bestPromo.badge && (
            <Badge className="bg-accent text-accent-foreground border-0 text-[10px] px-2 py-0.5 font-semibold" data-testid="badge-promo">
              {bestPromo.badge}
            </Badge>
          )}
        </div>
        {bestPromo.description && (
          <p className="text-xs text-muted-foreground leading-relaxed" data-testid="text-promo-description">
            {bestPromo.description}
          </p>
        )}
        <p className="text-[10px] text-accent/80 uppercase tracking-wider font-medium mt-1" data-testid="text-promo-scope">
          {(!bestPromo.locationName || bestPromo.locationName.trim() === "" || bestPromo.locationName === "School-wide")
            ? "Available school-wide"
            : `Available at ${bestPromo.locationName}`}
        </p>
      </div>
    </div>
  );
}

function PackageStep({
  packages, locations, audience, selectedId, onSelect, onBack, onNext,
  packageLocations, selectedLocationId, selectedLocationName,
  clearedAtLocationName, onGoToLocation,
}: {
  packages: Package[]; locations: Location[]; audience: Audience; selectedId: number | null;
  onSelect: (id: number) => void; onBack: () => void; onNext: () => void;
  packageLocations?: Record<string, number[]>;
  selectedLocationId?: number | null;
  selectedLocationName?: string | null;
  clearedAtLocationName?: string | null;
  onGoToLocation?: (locId: number) => void;
}) {
  const filtered = filterPackages(packages, audience);

  function isUnavailableAtLocation(pkg: Package): boolean {
    // SPECIFIC_LOCATIONS: check availableLocationIds first (canonical), fall back to packageLocations map
    if (pkg.locationScopeMode === "SPECIFIC_LOCATIONS" && (pkg.availableLocationIds ?? []).length > 0) {
      if (!selectedLocationId) return false;
      return !pkg.availableLocationIds!.includes(selectedLocationId);
    }
    if (!packageLocations || !selectedLocationId) return false;
    const allowed = packageLocations[String(pkg.id)];
    if (!allowed || allowed.length === 0) return false;
    return !allowed.includes(selectedLocationId);
  }

  function selectedPackageNeedsLocation(): boolean {
    if (!selectedId) return false;
    const pkg = filtered.find(p => p.id === selectedId);
    if (!pkg) return false;
    if (pkg.locationScopeMode !== "SPECIFIC_LOCATIONS") return false;
    const ids = pkg.availableLocationIds ?? [];
    if (ids.length === 0) return false;
    return !selectedLocationId || !ids.includes(selectedLocationId);
  }

  function getAvailableLocations(pkg: Package): { id: number; name: string }[] {
    if (!packageLocations || !locations) return [];
    const allowed = packageLocations[String(pkg.id)];
    if (!allowed || allowed.length === 0) return [];
    return locations.filter(l => allowed.includes(l.id)).map(l => ({ id: l.id, name: l.name }));
  }

  const selectedIsUnavailable = selectedId !== null && filtered.some(p => p.id === selectedId && isUnavailableAtLocation(p));

  if (filtered.length === 0) {
    return (
      <div className="py-10 text-center text-muted-foreground" data-testid="no-packages">
        <BookOpen className="h-10 w-10 mx-auto mb-3 text-muted-foreground/50" />
        <p className="font-medium">No {audience} packages available right now.</p>
        <p className="text-sm mt-1">Please call us: <LocationPhonesInline /></p>
      </div>
    );
  }
  return (
    <div data-testid="wizard-step-package">
      <h2 className="text-xl font-semibold text-foreground mb-1">Choose Your Package</h2>
      <p className="text-sm text-muted-foreground mb-5">Select the program that best fits your needs.</p>
      {clearedAtLocationName && (
        <div
          className="flex items-start gap-3 rounded-lg border border-amber-300 dark:border-amber-700 bg-amber-50 dark:bg-amber-950/30 p-4 mb-5"
          data-testid="package-cleared-location-warning"
        >
          <AlertCircle className="h-5 w-5 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
          <div>
            <p className="text-sm font-semibold text-amber-800 dark:text-amber-300">
              Your previously selected package isn't available at {clearedAtLocationName}
            </p>
            <p className="text-xs text-amber-700 dark:text-amber-400 mt-0.5">
              Please choose a package that's offered at your new location to continue.
            </p>
          </div>
        </div>
      )}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
        {filtered.filter(pkg => !isUnavailableAtLocation(pkg)).map(pkg => {
          const unavailable = isUnavailableAtLocation(pkg);
          const isSelected = selectedId === pkg.id;
          return (
            <Card
              key={pkg.id}
              className={`p-5 transition-all ${unavailable ? "opacity-60 cursor-pointer" : "cursor-pointer hover-elevate"} ${isSelected && !unavailable ? "ring-2 ring-primary bg-primary/5" : ""} ${isSelected && unavailable ? "ring-2 ring-amber-400 bg-amber-50 dark:bg-amber-950/20" : ""}`}
              onClick={() => onSelect(pkg.id)}
              data-testid={`card-pkg-${pkg.id}`}
            >
              <div className="flex items-start justify-between gap-2 mb-2">
                <h3 className="font-semibold text-foreground leading-snug">{pkg.name}</h3>
                <div className="flex items-center gap-1.5 shrink-0">
                  {unavailable && (
                    <>
                      <Badge variant="outline" className="text-[10px] border-amber-400 text-amber-700 dark:text-amber-400 bg-amber-50 dark:bg-amber-950/30 whitespace-nowrap no-default-active-elevate" data-testid={`badge-unavailable-${pkg.id}`}>
                        <MapPin className="h-2.5 w-2.5 mr-1" />
                        Not available at {selectedLocationName ?? "this location"}
                      </Badge>
                      <Tooltip>
                        <TooltipTrigger asChild>
                          <Info className="h-4 w-4 text-amber-500 dark:text-amber-400 shrink-0 cursor-help" data-testid={`icon-info-pkg-unavailable-${pkg.id}`} />
                        </TooltipTrigger>
                        <TooltipContent side="top" className="max-w-[240px] text-center text-xs">
                          {(() => {
                            const availableLocs = getAvailableLocations(pkg);
                            return (
                              <>
                                <p>Not offered at {selectedLocationName ?? "your chosen location"}.</p>
                                {availableLocs.length > 0 && (
                                  <p className="mt-1">
                                    <span className="font-semibold">Available at: </span>
                                    {availableLocs.map((l, idx) => (
                                      <span key={l.id}>
                                        {onGoToLocation ? (
                                          <button
                                            type="button"
                                            className="underline underline-offset-2 hover:opacity-70 transition-opacity font-medium cursor-pointer"
                                            onClick={(e) => { e.stopPropagation(); onGoToLocation(l.id); }}
                                            data-testid={`link-tooltip-goto-location-${pkg.id}-${l.id}`}
                                          >
                                            {l.name}
                                          </button>
                                        ) : (
                                          l.name
                                        )}
                                        {idx < availableLocs.length - 1 ? ", " : ""}
                                      </span>
                                    ))}
                                  </p>
                                )}
                              </>
                            );
                          })()}
                        </TooltipContent>
                      </Tooltip>
                    </>
                  )}
                  {isSelected && !unavailable && <CheckCircle className="h-5 w-5 text-primary" />}
                </div>
              </div>
              {unavailable && (() => {
                const availableLocs = getAvailableLocations(pkg);
                return availableLocs.length > 0 ? (
                  <p className="text-[11px] text-amber-700 dark:text-amber-400 mb-2 flex items-start gap-1 flex-wrap" data-testid={`text-available-at-${pkg.id}`}>
                    <MapPin className="h-3 w-3 shrink-0 mt-0.5" />
                    <span className="font-semibold">Available at:</span>
                    {availableLocs.map((loc, idx) => (
                      <span key={loc.id}>
                        {onGoToLocation ? (
                          <button
                            type="button"
                            className="underline underline-offset-2 hover:text-amber-900 dark:hover:text-amber-200 transition-colors font-medium cursor-pointer"
                            onClick={(e) => { e.stopPropagation(); onGoToLocation(loc.id); }}
                            data-testid={`link-goto-location-${pkg.id}-${loc.id}`}
                          >
                            {loc.name}
                          </button>
                        ) : (
                          loc.name
                        )}
                        {idx < availableLocs.length - 1 ? ", " : ""}
                      </span>
                    ))}
                  </p>
                ) : null;
              })()}
              {pkg.description && <p className="text-xs text-muted-foreground mb-3 line-clamp-2">{pkg.description}</p>}
              <p className="text-2xl font-bold text-primary mb-1" data-testid={`price-pkg-${pkg.id}`}>
                {formatPrice(packagePriceCents(pkg))}
              </p>
              <div className="flex flex-wrap gap-3 text-xs text-muted-foreground mb-3">
                {pkg.classroomHoursRequired > 0 && (
                  <span className="flex items-center gap-1"><BookOpen className="h-3 w-3" />{pkg.classroomHoursRequired}h classroom</span>
                )}
                {pkg.driveHoursRequired > 0 && (
                  <span className="flex items-center gap-1"><Car className="h-3 w-3" />{pkg.driveHoursRequired}h drive</span>
                )}
                {pkg.creditClassroom != null && (
                  <span className="flex items-center gap-1"><BookOpen className="h-3 w-3" />{pkg.creditClassroom} cls credits</span>
                )}
                {pkg.creditDrive != null && (
                  <span className="flex items-center gap-1"><Car className="h-3 w-3" />{pkg.creditDrive} drive credits</span>
                )}
                <span className="flex items-center gap-1"><Users className="h-3 w-3" />{getAgeLabel(getPackageAgeMin(pkg), getPackageAgeMax(pkg))}</span>
              </div>
              {pkg.features && pkg.features.length > 0 && (
                <div className="space-y-1">
                  {pkg.features.slice(0, 4).map((f, i) => (
                    <div key={i} className="flex items-center gap-1.5 text-xs text-muted-foreground">
                      <Check className="h-3 w-3 text-primary shrink-0" /><span className="line-clamp-1">{f}</span>
                    </div>
                  ))}
                </div>
              )}
            </Card>
          );
        })}
      </div>

      {selectedIsUnavailable && (
        <div
          className="flex items-start gap-3 rounded-lg border border-amber-300 dark:border-amber-700 bg-amber-50 dark:bg-amber-950/30 p-4 mb-5"
          data-testid="package-location-warning"
        >
          <AlertCircle className="h-5 w-5 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
          <div>
            <p className="text-sm font-semibold text-amber-800 dark:text-amber-300">
              This package isn't offered at {selectedLocationName ?? "your chosen location"}
            </p>
            <p className="text-xs text-amber-700 dark:text-amber-400 mt-0.5">
              Please choose a different package, or go back and select a location where this program is available.
            </p>
          </div>
        </div>
      )}

      <div className="flex justify-between gap-3">
        <Button variant="outline" onClick={onBack} data-testid="wizard-back-1">
          <ArrowLeft className="mr-2 h-4 w-4" /> Back
        </Button>
        <Button onClick={onNext} disabled={!selectedId || selectedIsUnavailable || selectedPackageNeedsLocation()} data-testid="wizard-next-1">
          Continue <ArrowRight className="ml-2 h-4 w-4" />
        </Button>
      </div>
    </div>
  );
}

function LocationStep({
  locations, selectedId, onSelect, onNext, selectedPackageId, packageLocations, selectedPackageName,
  preselectedFromPackageLinkLocName, preselectedFromPackageLinkLocId, onDismissPreselectionBanner,
  selectedPackage,
}: {
  locations: Location[]; selectedId: number | null;
  onSelect: (id: number) => void; onNext: () => void;
  selectedPackageId: number | null;
  packageLocations?: Record<string, number[]> | null;
  selectedPackageName?: string | null;
  preselectedFromPackageLinkLocName?: string | null;
  preselectedFromPackageLinkLocId?: number | null;
  onDismissPreselectionBanner?: () => void;
  selectedPackage?: Package | null;
}) {
  const [pendingLocId, setPendingLocId] = useState<number | null>(null);

  // For SPECIFIC_LOCATIONS packages, restrict displayed locations to only the allowed ones
  const displayedLocations = useMemo(() => {
    if (selectedPackage?.locationScopeMode === "SPECIFIC_LOCATIONS" && (selectedPackage.availableLocationIds ?? []).length > 0) {
      const allowed = new Set(selectedPackage.availableLocationIds!);
      return locations.filter(l => allowed.has(l.id));
    }
    return locations;
  }, [locations, selectedPackage]);

  const packageUnsupportedLocIds = useMemo(() => {
    if (!selectedPackageId || !packageLocations) return null;
    const allowed = packageLocations[String(selectedPackageId)];
    if (!allowed || allowed.length === 0) return null;
    return new Set(displayedLocations.filter(l => !allowed.includes(l.id)).map(l => l.id));
  }, [selectedPackageId, packageLocations, displayedLocations]);

  const hasPackageWarning = packageUnsupportedLocIds && packageUnsupportedLocIds.size > 0;

  const pendingLocName = pendingLocId ? (locations.find(l => l.id === pendingLocId)?.name ?? "this location") : null;

  function handleCardClick(locId: number, packageUnavailable: boolean) {
    if (packageUnavailable) {
      setPendingLocId(locId);
    } else {
      onSelect(locId);
      setTimeout(onNext, 200);
    }
  }

  return (
    <div data-testid="wizard-step-location">
      <AlertDialog open={pendingLocId !== null} onOpenChange={(open) => { if (!open) setPendingLocId(null); }}>
        <AlertDialogContent data-testid="dialog-package-unavailable">
          <AlertDialogHeader>
            <AlertDialogTitle>Package not available at this location</AlertDialogTitle>
            <AlertDialogDescription>
              {selectedPackageName
                ? <><strong>{selectedPackageName}</strong> isn't offered at <strong>{pendingLocName}</strong>.</>
                : <>Your selected package isn't offered at <strong>{pendingLocName}</strong>.</>
              }
              {" "}If you continue, your package selection will be cleared and you'll choose a new one for this location.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel data-testid="button-pkg-unavailable-cancel" onClick={() => setPendingLocId(null)}>
              Stay here
            </AlertDialogCancel>
            <AlertDialogAction
              data-testid="button-pkg-unavailable-confirm"
              onClick={() => {
                if (pendingLocId == null) return;
                const locId = pendingLocId;
                setPendingLocId(null);
                onSelect(locId);
                setTimeout(onNext, 200);
              }}
            >
              Continue anyway
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <h2 className="text-xl font-semibold text-foreground mb-1">Choose a Location</h2>
      <p className="text-sm text-muted-foreground mb-5">Select the campus you'll attend.</p>
      {preselectedFromPackageLinkLocName && (
        <div
          className="flex items-start gap-3 rounded-lg border border-blue-200 dark:border-blue-800 bg-blue-50 dark:bg-blue-950/30 p-4 mb-5"
          data-testid="location-preselected-banner"
        >
          <Info className="h-5 w-5 text-blue-600 dark:text-blue-400 shrink-0 mt-0.5" />
          <div className="flex-1">
            <p className="text-sm font-semibold text-blue-800 dark:text-blue-300">
              We've pre-selected {preselectedFromPackageLinkLocName} for you
            </p>
            <p className="text-xs text-blue-700 dark:text-blue-400 mt-0.5">
              It offers the package you wanted. You can confirm this location or pick a different one below.
            </p>
            {preselectedFromPackageLinkLocId != null && (
              <Button
                size="sm"
                className="mt-3"
                onClick={() => {
                  onSelect(preselectedFromPackageLinkLocId);
                  onNext();
                }}
                data-testid="button-confirm-preselected-location"
              >
                <CheckCircle className="mr-1.5 h-3.5 w-3.5" />
                Confirm & Continue
              </Button>
            )}
          </div>
          {onDismissPreselectionBanner && (
            <button
              type="button"
              aria-label="Dismiss"
              onClick={onDismissPreselectionBanner}
              className="text-blue-500 dark:text-blue-400 hover:text-blue-700 dark:hover:text-blue-200 transition-colors shrink-0 mt-0.5"
              data-testid="button-dismiss-preselection-banner"
            >
              ✕
            </button>
          )}
        </div>
      )}
      {hasPackageWarning && (
        <div
          className="flex items-start gap-3 rounded-lg border border-amber-300 dark:border-amber-700 bg-amber-50 dark:bg-amber-950/30 p-4 mb-5"
          data-testid="location-package-warning-banner"
        >
          <AlertCircle className="h-5 w-5 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
          <p className="text-sm text-amber-800 dark:text-amber-300">
            Your selected package isn't available at all locations. Locations marked below don't offer it — hover the info icon for a quick preview, or click to learn more before deciding.
          </p>
        </div>
      )}
      {displayedLocations.length === 0 ? (
        <p className="text-muted-foreground py-8 text-center text-sm">No locations available. Please call us: <LocationPhonesInline /></p>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-6">
          {displayedLocations.map(loc => {
            const packageUnavailable = packageUnsupportedLocIds ? packageUnsupportedLocIds.has(loc.id) : false;
            return (
              <Card
                key={loc.id}
                className={`p-5 cursor-pointer transition-all hover-elevate ${selectedId === loc.id ? "ring-2 ring-primary bg-primary/5" : ""} ${packageUnavailable ? "border-dashed border-amber-400 dark:border-amber-600 opacity-80" : ""}`}
                onClick={() => handleCardClick(loc.id, packageUnavailable)}
                data-testid={`card-loc-${loc.id}`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-start gap-3">
                    <div className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 mt-0.5 ${packageUnavailable ? "bg-muted" : "bg-primary/10"}`}>
                      <MapPin className={`h-4 w-4 ${packageUnavailable ? "text-muted-foreground" : "text-primary"}`} />
                    </div>
                    <div>
                      <h3 className="font-semibold text-foreground">{loc.name}</h3>
                      <p className="text-sm text-muted-foreground mt-0.5">{loc.address}</p>
                      <p className="text-sm text-muted-foreground">{loc.city}, {loc.state} {loc.zip}</p>
                      {loc.phone && <p className="text-xs text-muted-foreground mt-1">{loc.phone}</p>}
                      {packageUnavailable && (
                        <Badge
                          variant="outline"
                          className="mt-2 text-xs border-amber-400 text-amber-700 dark:text-amber-400 bg-amber-50 dark:bg-amber-950/30"
                          data-testid={`badge-pkg-unavailable-${loc.id}`}
                        >
                          Your package not available here
                        </Badge>
                      )}
                    </div>
                  </div>
                  {packageUnavailable
                    ? (
                      <Tooltip>
                        <TooltipTrigger asChild>
                          <Info className="h-4 w-4 text-amber-500 dark:text-amber-400 shrink-0 mt-0.5 cursor-help" data-testid={`icon-info-unavailable-${loc.id}`} />
                        </TooltipTrigger>
                        <TooltipContent side="top" className="max-w-[200px] text-center">
                          Your selected package isn't offered at this location
                        </TooltipContent>
                      </Tooltip>
                    )
                    : selectedId === loc.id && <CheckCircle className="h-5 w-5 text-primary shrink-0" />
                  }
                </div>
              </Card>
            );
          })}
        </div>
      )}
      <div className="flex justify-end gap-3">
        <Button onClick={onNext} disabled={!selectedId || displayedLocations.length === 0} data-testid="wizard-next-0">
          Continue <ArrowRight className="ml-2 h-4 w-4" />
        </Button>
      </div>
    </div>
  );
}

function UpsellThumbnail({ upsell, isAdded }: { upsell: CartUpsell; isAdded: boolean }) {
  const [imgError, setImgError] = useState(false);
  const initial = upsell.name[0]?.toUpperCase() ?? "?";
  if (upsell.imageUrl && !imgError) {
    return (
      <img
        src={upsell.imageUrl}
        alt={upsell.name}
        className="w-12 h-12 rounded-lg object-cover shrink-0"
        loading="lazy"
        decoding="async"
        onError={() => setImgError(true)}
        data-testid={`img-upsell-${upsell.id}`}
      />
    );
  }
  return (
    <div
      className={`w-12 h-12 rounded-lg flex items-center justify-center shrink-0 text-base font-bold ${isAdded ? "bg-accent/20 text-accent-foreground" : "bg-muted text-muted-foreground"}`}
      data-testid={`img-upsell-${upsell.id}`}
    >
      {initial}
    </div>
  );
}

function UpsellPanel({
  cartId, selectedPackageId, onUpsellsChange, onAddedTotalChange, removeRef, onCreateCart, onCartCreated,
}: {
  cartId: string | null;
  selectedPackageId: number;
  onUpsellsChange?: (upsells: CartUpsell[]) => void;
  onAddedTotalChange?: (totalCents: number, addedItems: CartUpsell[]) => void;
  removeRef?: React.MutableRefObject<((upsellId: number) => void) | null>;
  onCreateCart?: () => Promise<string | null>;
  onCartCreated?: (id: string) => void;
}) {
  const [open, setOpen] = useState(true);
  // Map from upsell id → cart item id (from POST response)
  const [cartItemIds, setCartItemIds] = useState<Map<number, number>>(new Map());
  // Separate map storing full upsell data for added items so totals survive a list refetch
  const [addedUpsellData, setAddedUpsellData] = useState<Map<number, CartUpsell>>(new Map());
  const [toggling, setToggling] = useState<Set<number>>(new Set());

  // Cart-aware query: used when we have an active cart
  const { data: cartUpsells, isLoading: cartLoading } = useQuery<CartUpsell[]>({
    queryKey: ["/api/cart", cartId, "upsells"],
    queryFn: async () => {
      const r = await fetch(`/api/cart/${cartId}/upsells`);
      if (!r.ok) return [];
      const data = await r.json();
      return Array.isArray(data) ? data : (data.upsells ?? []);
    },
    enabled: !!cartId,
    retry: false,
  });

  // Catalog fallback query: used before a cart exists, filtered by parent package
  const { data: catalogUpsells, isLoading: catalogLoading } = useQuery<CartUpsell[]>({
    queryKey: ["/api/add-ons", selectedPackageId],
    queryFn: async () => {
      const r = await fetch(`/api/add-ons?parentPackageId=${selectedPackageId}`);
      if (!r.ok) return [];
      const data = await r.json();
      const items: Record<string, unknown>[] = Array.isArray(data) ? data : (data.addOns ?? data.packages ?? data.data ?? []);
      return items.map(u => ({
        ...u,
        packageId: (u.packageId as number | undefined) ?? (u.id as number),
        priceCents: (u.priceCents as number | undefined) ?? (u.price as number | undefined) ?? 0,
      })) as CartUpsell[];
    },
    enabled: !cartId && !!selectedPackageId,
    retry: false,
  });

  const rawUpsells = cartId ? cartUpsells : catalogUpsells;
  const isLoading = cartId ? cartLoading : catalogLoading;

  const upsells = useMemo(() => {
    if (!rawUpsells) return [];
    return rawUpsells;
  }, [rawUpsells]);

  useEffect(() => {
    if (upsells && onUpsellsChange) onUpsellsChange(upsells);
  }, [upsells]);

  // Derive totals from addedUpsellData — independent of the live upsells list
  // Also wire up removeRef so the order summary can trigger removal
  useEffect(() => {
    if (removeRef) {
      removeRef.current = (upsellId: number) => {
        const upsell = addedUpsellData.get(upsellId);
        if (upsell) handleToggle(upsell);
      };
    }
    if (!onAddedTotalChange) return;
    const addedItems = Array.from(addedUpsellData.values());
    const totalCents = addedItems.reduce((sum, u) => sum + (u.priceCents ?? u.price ?? 0), 0);
    onAddedTotalChange(totalCents, addedItems);
  }, [addedUpsellData]);

  if (isLoading || !upsells || upsells.length === 0) return null;

  async function handleToggle(upsell: CartUpsell) {
    if (toggling.has(upsell.id)) return;
    setToggling(prev => new Set(prev).add(upsell.id));
    try {
      const existingItemId = cartItemIds.get(upsell.id);
      if (existingItemId !== undefined) {
        // Remove item from cart server-side
        const r = await fetch(`/api/cart/${cartId}/items/${existingItemId}`, { method: "DELETE" });
        if (r.ok || r.status === 204) {
          setCartItemIds(prev => { const next = new Map(prev); next.delete(upsell.id); return next; });
          setAddedUpsellData(prev => { const next = new Map(prev); next.delete(upsell.id); return next; });
        }
      } else if (cartId) {
        // Add item to existing cart
        const r = await fetch(`/api/cart/${cartId}/items`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ packageId: upsell.packageId }),
        });
        if (r.ok) {
          const data = await r.json();
          const cartItemId: number = data.id ?? data.cartItemId ?? upsell.id;
          setCartItemIds(prev => { const next = new Map(prev); next.set(upsell.id, cartItemId); return next; });
          setAddedUpsellData(prev => { const next = new Map(prev); next.set(upsell.id, upsell); return next; });
        }
      } else {
        // No cart yet — create one lazily, then add the item
        const newCartId = onCreateCart ? await onCreateCart() : null;
        if (!newCartId) {
          setToggling(prev => { const next = new Set(prev); next.delete(upsell.id); return next; });
          return;
        }
        if (onCartCreated) onCartCreated(newCartId);
        const r = await fetch(`/api/cart/${newCartId}/items`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ packageId: upsell.packageId }),
        });
        if (r.ok) {
          const data = await r.json();
          const cartItemId: number = data.id ?? data.cartItemId ?? upsell.id;
          setCartItemIds(prev => { const next = new Map(prev); next.set(upsell.id, cartItemId); return next; });
          setAddedUpsellData(prev => { const next = new Map(prev); next.set(upsell.id, upsell); return next; });
        }
      }
    } catch {}
    setToggling(prev => { const next = new Set(prev); next.delete(upsell.id); return next; });
  }

  return (
    <div className="mt-5 border rounded-lg overflow-hidden" data-testid="upsell-panel">
      <button
        type="button"
        onClick={() => setOpen(o => !o)}
        className="w-full flex items-center justify-between px-4 py-3 bg-muted/40 hover:bg-muted/60 transition-colors"
        data-testid="upsell-panel-toggle"
      >
        <span className="text-sm font-semibold text-foreground flex items-center gap-2">
          <PlusCircle className="h-4 w-4 text-primary" />
          Optional Add-Ons
        </span>
        {open ? <ChevronUp className="h-4 w-4 text-muted-foreground" /> : <ChevronDown className="h-4 w-4 text-muted-foreground" />}
      </button>
      {open && (
        <div className="p-3 space-y-2 bg-background">
          {upsells.map(upsell => {
            const isAdded = cartItemIds.has(upsell.id);
            const isTogglingThis = toggling.has(upsell.id);
            const priceCents = upsell.priceCents ?? (upsell.price ?? 0);
            return (
              <Card
                key={upsell.id}
                className={`p-4 cursor-pointer transition-all hover-elevate ${isAdded ? "ring-2 ring-accent bg-accent/5" : ""}`}
                onClick={() => handleToggle(upsell)}
                data-testid={`upsell-card-${upsell.id}`}
              >
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <UpsellThumbnail upsell={upsell} isAdded={isAdded} />
                    <div>
                      <div className="flex items-center gap-1.5 flex-wrap mb-0.5">
                        <p className="font-medium text-foreground text-sm">{upsell.name}</p>
                        <Badge variant="secondary" className="text-[10px] no-default-active-elevate" data-testid={`badge-language-${upsell.id}`}>
                          {getLanguageLabel(upsell.language)}
                        </Badge>
                      </div>
                      {upsell.description && (
                        <p className="text-xs text-muted-foreground">{upsell.description}</p>
                      )}
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <span className="text-sm font-semibold text-primary">+{formatPrice(priceCents)}</span>
                    {isTogglingThis ? (
                      <RefreshCw className="h-4 w-4 animate-spin text-muted-foreground" />
                    ) : isAdded ? (
                      <MinusCircle className="h-5 w-5 text-accent" data-testid={`upsell-remove-${upsell.id}`} />
                    ) : (
                      <PlusCircle className="h-5 w-5 text-muted-foreground" data-testid={`upsell-add-${upsell.id}`} />
                    )}
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}

function OfferingsStep({
  packageId, locationId, selectedOffering, onSelect, onBack, onNext, requiresCohortSelection,
}: {
  packageId: number | null; locationId: number | null;
  selectedOffering: Offering | null;
  onSelect: (o: Offering | null) => void; onBack: () => void; onNext: (offeringOverride?: Offering | null) => void;
  requiresCohortSelection?: boolean;
}) {
  const { data: allOfferings, isLoading, error } = useQuery<Offering[]>({
    queryKey: ["/api/packages", packageId, "offerings"],
    queryFn: async () => {
      const r = await fetch(`/api/packages/${packageId}/offerings`);
      if (!r.ok) throw new Error(`Failed to load offerings (${r.status})`);
      const data = await r.json();
      return Array.isArray(data) ? data : [];
    },
    enabled: packageId !== null,
    retry: false,
  });
  const scheduleRows = useScheduleRowMap(packageId);

  const offerings = useMemo(() => {
    if (!allOfferings) return [];
    return allOfferings
      .filter(o => {
        if (o.status === "DRAFT" || o.status === "CANCELLED") return false;
        if (locationId !== null && o.locationId !== locationId) return false;
        return true;
      })
      .sort((a, b) => new Date(a.startsAt).getTime() - new Date(b.startsAt).getTime());
  }, [allOfferings, locationId]);

  const hasOfferings = !isLoading && offerings.length > 0;
  const noOfferings = !isLoading && offerings.length === 0;

  return (
    <div data-testid="wizard-step-offerings">
      <h2 className="text-xl font-semibold text-foreground mb-1">Choose a Class Date</h2>
      <p className="text-sm text-muted-foreground mb-5">
        {hasOfferings
          ? "Select an available cohort at your chosen location to continue."
          : isLoading
          ? "Loading available cohorts…"
          : "No upcoming cohorts scheduled yet — continue and we'll reach out to get you scheduled."}
      </p>

      {isLoading && (
        <div className="space-y-3 mb-6">
          {[1, 2, 3].map(i => <Skeleton key={i} className="h-24 rounded-md" />)}
        </div>
      )}

      {noOfferings && (
        <Card className="p-6 mb-6 border-dashed text-center" data-testid="no-offerings">
          <Calendar className="h-8 w-8 mx-auto mb-2 text-muted-foreground/60" />
          <p className="text-sm font-medium text-foreground mb-1">No cohorts available at this location yet</p>
          <p className="text-xs text-muted-foreground">Pick another location or check back soon. You can still enroll — we'll contact you to schedule.</p>
        </Card>
      )}

      {!isLoading && offerings.length > 0 && (
        <div className="space-y-3 mb-6 max-h-[420px] overflow-y-auto px-1 py-0.5">
          {offerings.map(o => {
            const seatsRemaining = o.capacity - o.enrolledCount;
            const isFull = o.status === "FULL" || seatsRemaining <= 0;
            const isSelected = selectedOffering?.id === o.id;
            const row = scheduleRows.get(o.id);
            return (
              <Card
                key={o.id}
                className={`p-4 transition-all ${isFull ? "opacity-75 cursor-not-allowed" : "cursor-pointer hover-elevate"} ${isSelected ? "ring-2 ring-primary bg-primary/5" : ""}`}
                onClick={() => { if (!isFull) { onSelect(o); setTimeout(() => onNext(o), 200); } }}
                data-testid={`card-offering-${o.id}`}
              >
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 ${isFull ? "bg-muted" : "bg-primary/10"}`}>
                      <Calendar className={`h-4 w-4 ${isFull ? "text-muted-foreground" : "text-primary"}`} />
                    </div>
                    <div>
                      <div className="flex items-center gap-2 flex-wrap mb-0.5">
                        <span className="text-sm font-semibold text-foreground">{row?.dateRange ?? offeringDates(o)}</span>
                        {isFull && (
                          <Badge variant="secondary" className="text-[10px] no-default-active-elevate bg-muted text-muted-foreground" data-testid={`badge-full-${o.id}`}>
                            Class full
                          </Badge>
                        )}
                      </div>
                      <div className="flex items-center gap-3 text-xs text-muted-foreground flex-wrap">
                        <span className="flex items-center gap-1">
                          <Clock className="h-3 w-3" />
                          {row?.scheduleSummary || `${fmtShortDate(o.startsAt)} – ${fmtShortDate(o.endsAt)}`}
                        </span>
                        {o.instructorName && <span>{o.instructorName}</span>}
                        {!isFull && (
                          <span className="text-primary font-medium">{seatsRemaining} seat{seatsRemaining !== 1 ? "s" : ""} left</span>
                        )}
                      </div>
                    </div>
                  </div>
                  {isFull ? (
                    // TODO: implement actual waitlist API call when available
                    <Button size="sm" variant="outline" disabled className="shrink-0 text-xs h-7 px-2" data-testid={`button-waitlist-${o.id}`}>
                      Join waitlist
                    </Button>
                  ) : isSelected ? (
                    <Button size="sm" className="shrink-0 text-xs h-7 px-2" data-testid={`button-add-to-cart-${o.id}`}>
                      <CheckCircle className="h-3.5 w-3.5 mr-1" /> Added
                    </Button>
                  ) : (
                    <Button size="sm" variant="outline" className="shrink-0 text-xs h-7 px-2" data-testid={`button-add-to-cart-${o.id}`}>
                      Add to Cart
                    </Button>
                  )}
                </div>
              </Card>
            );
          })}
        </div>
      )}

      <div className="flex flex-col sm:flex-row justify-between gap-3">
        <Button variant="outline" onClick={onBack} data-testid="wizard-back-2">
          <ArrowLeft className="mr-2 h-4 w-4" /> Back
        </Button>
        <Button
          onClick={() => onNext()}
          disabled={isLoading || !selectedOffering}
          data-testid="wizard-next-2"
        >
          {selectedOffering
            ? "Continue with This Class"
            : noOfferings
            ? requiresCohortSelection !== false
              ? "No Schedules Available"
              : "Continue — Schedule Later"
            : "Select a Class Date to Continue"}
          <ArrowRight className="ml-2 h-4 w-4" />
        </Button>
      </div>
    </div>
  );
}

// "You're enrolling in": the class this checkout is for, in the same words as
// the schedule page (dates, days/times, location phone, price).
function EnrollingInCard({ selectedPackage, selectedLocation, selectedOffering }: {
  selectedPackage: Package;
  selectedLocation: Location | null;
  selectedOffering: Offering | null;
}) {
  const { data: rows } = useClassSchedule({ packageId: selectedOffering ? selectedPackage.id : null });
  const row = selectedOffering ? rows?.find((r) => r.offeringId === selectedOffering.id) : undefined;
  const locName = row ? row.location.city || row.location.name : selectedLocation?.city || selectedLocation?.name;
  const phone = row?.location.phone ?? selectedLocation?.phone ?? null;
  const dates = row?.dateRange
    ?? (selectedOffering ? `${formatDate(selectedOffering.startsAt)} – ${formatDate(selectedOffering.endsAt)}` : null);
  return (
    <div className="mb-5 rounded-lg border-2 border-primary/30 bg-primary/5 p-4" data-testid="card-enrolling-in">
      <p className="text-xs font-semibold uppercase tracking-wider text-primary">You're enrolling in</p>
      <p className="mt-1 text-lg font-semibold text-foreground">{row?.packageName ?? selectedPackage.name}</p>
      <div className="mt-2 grid gap-1 text-sm text-foreground sm:grid-cols-2">
        {dates && <p><span className="text-muted-foreground">Dates:</span> {dates}</p>}
        {row?.scheduleSummary && <p><span className="text-muted-foreground">Time:</span> {row.scheduleSummary}</p>}
        {locName && (
          <p>
            <span className="text-muted-foreground">Location:</span> {locName}
            {phone && <> · <a href={telHref(phone)} className="underline underline-offset-2">{phone}</a></>}
          </p>
        )}
        <p><span className="text-muted-foreground">Price:</span> {formatPrice(row?.priceCents ?? packagePriceCents(selectedPackage))}</p>
      </div>
    </div>
  );
}

function SignupPayStep({
  audience, packages, selectedPackage, selectedLocation, selectedOffering,
  highlightedSession, cohortSessions, loadingCohortSessions, cohortSessionsError,
  paymentMethods, paymentMethod,
  onSelectMethod, form, onBack, onSubmit, isSubmitting, error, cartId, hiddenProviders,
  addedUpsellCents, addedUpsellItems, onUpsellChange, feeUpdateNotice,
  onCreateCart, onCartCreated,
}: {
  audience: Audience;
  packages: Package[];
  selectedPackage: Package | null;
  selectedLocation: Location | null;
  selectedOffering: Offering | null;
  highlightedSession: Session | null;
  cohortSessions: Session[] | undefined;
  loadingCohortSessions: boolean;
  cohortSessionsError: boolean;
  paymentMethods: PaymentMethods | null;
  paymentMethod: string;
  onSelectMethod: (m: string) => void;
  form: ReturnType<typeof useForm<StudentFormData>>;
  onBack: () => void;
  onSubmit: (data: StudentFormData) => void;
  isSubmitting: boolean;
  error: string | null;
  cartId?: string | null;
  hiddenProviders?: Set<string>;
  addedUpsellCents?: number;
  addedUpsellItems?: CartUpsell[];
  onUpsellChange?: (cents: number, items: CartUpsell[]) => void;
  onCreateCart?: () => Promise<string | null>;
  onCartCreated?: (id: string) => void;
  feeUpdateNotice?: {
    subtotalCents: number;
    percentCents: number;
    flatCents: number;
    totalFeeCents: number;
    bps: number;
  } | null;
}) {
  const upsellRemoveRef = useRef<((upsellId: number) => void) | null>(null);
  const scheduleRows = useScheduleRowMap(selectedOffering ? selectedPackage?.id : null);
  const selectedRow = selectedOffering ? scheduleRows.get(selectedOffering.id) : undefined;
  const [policyAgreed, setPolicyAgreed] = useState(false);
  const dob = form.watch("dateOfBirth");
  const isMinorFromDob = dob ? calculateAge(dob) < 18 : false;
  const showParentFields = audience === "teen" || isMinorFromDob;

  const basePrice = selectedPackage ? packagePriceCents(selectedPackage) : 0;
  const subtotalPrice = basePrice + (addedUpsellCents ?? 0);
  const localFee = previewServiceFee({
    subtotalCents: subtotalPrice,
    bps: paymentMethods?.serviceFeeBps ?? 0,
    flatCents: paymentMethods?.serviceFeeFlatCents ?? 0,
    provider: paymentMethod,
  });
  const displayedFee = feeUpdateNotice ?? localFee;
  const displayedSubtotal = feeUpdateNotice?.subtotalCents ?? subtotalPrice;
  const displayedBps = feeUpdateNotice
    ? (feeUpdateNotice.bps ?? 0)
    : (providerCarriesFee(paymentMethod) ? (paymentMethods?.serviceFeeBps ?? 0) : 0);
  const totalPrice = displayedSubtotal + displayedFee.totalFeeCents;
  const showSubtotalRow = displayedFee.totalFeeCents > 0;
  const showPercentRow = displayedFee.percentCents > 0;
  const showAdminRow = displayedFee.flatCents > 0;

  return (
    <div data-testid="wizard-step-signup">
      <h2 className="text-xl font-semibold text-foreground mb-1">Sign Up & Pay</h2>
      <p className="text-sm text-muted-foreground mb-5">Complete your enrollment below.</p>
      {selectedPackage && (
        <EnrollingInCard selectedPackage={selectedPackage} selectedLocation={selectedLocation} selectedOffering={selectedOffering} />
      )}

      <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
        <div className="lg:col-span-3 space-y-5">
          <Form {...form}>
            <form id="signup-form" onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <FormField control={form.control} name="firstName" render={({ field }) => (
                  <FormItem>
                    <FormLabel>First Name *</FormLabel>
                    <FormControl><Input placeholder="First name" {...field} data-testid="input-first-name" /></FormControl>
                    <FormMessage />
                  </FormItem>
                )} />
                <FormField control={form.control} name="lastName" render={({ field }) => (
                  <FormItem>
                    <FormLabel>Last Name *</FormLabel>
                    <FormControl><Input placeholder="Last name" {...field} data-testid="input-last-name" /></FormControl>
                    <FormMessage />
                  </FormItem>
                )} />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <FormField control={form.control} name="email" render={({ field }) => (
                  <FormItem>
                    <FormLabel>Email *</FormLabel>
                    <FormControl><Input type="email" placeholder="student@email.com" {...field} data-testid="input-email" /></FormControl>
                    <FormMessage />
                  </FormItem>
                )} />
                <FormField control={form.control} name="phone" render={({ field }) => (
                  <FormItem>
                    <FormLabel>Phone *</FormLabel>
                    <FormControl><Input type="tel" placeholder="(555) 123-4567" {...field} data-testid="input-phone" /></FormControl>
                    <FormMessage />
                  </FormItem>
                )} />
              </div>
              <FormField control={form.control} name="dateOfBirth" render={({ field }) => (
                <FormItem>
                  <FormLabel>Date of Birth *</FormLabel>
                  <FormControl><Input type="date" {...field} data-testid="input-dob" /></FormControl>
                  <FormMessage />
                </FormItem>
              )} />

              {showParentFields && (
                <Card className="p-4 bg-amber-50 dark:bg-amber-950/30 border-amber-200 dark:border-amber-800" data-testid="parent-fields">
                  <p className="text-sm font-medium text-amber-800 dark:text-amber-200 mb-3 flex items-center gap-2">
                    <AlertCircle className="h-4 w-4" />
                    {audience === "teen" ? "Parent/Guardian information required for teen enrollment" : "Student is under 18 — parent info required"}
                  </p>
                  <div className="space-y-3">
                    <FormField control={form.control} name="parentName" render={({ field }) => (
                      <FormItem>
                        <FormLabel>Parent/Guardian Full Name *</FormLabel>
                        <FormControl><Input placeholder="Parent name" {...field} data-testid="input-parent-name" /></FormControl>
                        <FormMessage />
                      </FormItem>
                    )} />
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <FormField control={form.control} name="parentEmail" render={({ field }) => (
                        <FormItem>
                          <FormLabel>Parent Email *</FormLabel>
                          <FormControl><Input type="email" placeholder="parent@email.com" {...field} data-testid="input-parent-email" /></FormControl>
                          <FormMessage />
                        </FormItem>
                      )} />
                      <FormField control={form.control} name="parentPhone" render={({ field }) => (
                        <FormItem>
                          <FormLabel>Parent Phone *</FormLabel>
                          <FormControl><Input type="tel" placeholder="(555) 123-4567" {...field} data-testid="input-parent-phone" /></FormControl>
                          <FormMessage />
                        </FormItem>
                      )} />
                    </div>
                  </div>
                </Card>
              )}
            </form>
          </Form>

          {selectedPackage && (
            <UpsellPanel
              cartId={cartId ?? null}
              selectedPackageId={selectedPackage.id}
              onAddedTotalChange={(cents, items) => onUpsellChange?.(cents, items)}
              removeRef={upsellRemoveRef}
              onCreateCart={onCreateCart}
              onCartCreated={onCartCreated}
            />
          )}

          <div>
            <h3 className="text-sm font-semibold text-foreground mb-3">Payment Method</h3>
            <RadioGroup value={paymentMethod} onValueChange={onSelectMethod} className="space-y-2">
              {paymentMethods?.card && !hiddenProviders?.has(paymentMethods.card.provider) && (
                <div
                  className={`flex items-center gap-3 p-3.5 rounded-md border cursor-pointer transition-colors ${paymentMethod === paymentMethods.card.provider ? "border-primary bg-primary/5" : "border-border"}`}
                  onClick={() => onSelectMethod(paymentMethods.card!.provider)}
                  data-testid="radio-card"
                >
                  <RadioGroupItem value={paymentMethods.card.provider} id="card" />
                  <Label htmlFor="card" className="flex items-center gap-2 cursor-pointer flex-1">
                    <CreditCard className="h-4 w-4 text-primary" />
                    <div>
                      <p className="text-sm font-medium text-foreground">Credit/Debit Card</p>
                      <p className="text-xs text-muted-foreground">Secure card payment</p>
                    </div>
                  </Label>
                </div>
              )}
              {paymentMethods?.paypal && !hiddenProviders?.has("PAYPAL") && (
                <div
                  className={`flex items-center gap-3 p-3.5 rounded-md border cursor-pointer transition-colors ${paymentMethod === "PAYPAL" ? "border-primary bg-primary/5" : "border-border"}`}
                  onClick={() => onSelectMethod("PAYPAL")}
                  data-testid="radio-paypal"
                >
                  <RadioGroupItem value="PAYPAL" id="paypal" />
                  <Label htmlFor="paypal" className="flex items-center gap-2 cursor-pointer flex-1">
                    <SiPaypal className="h-4 w-4 text-[#003087]" />
                    <div>
                      <p className="text-sm font-medium text-foreground">PayPal</p>
                      <p className="text-xs text-muted-foreground">Fast & secure checkout</p>
                    </div>
                  </Label>
                </div>
              )}
              {paymentMethods?.cash && !hiddenProviders?.has("CASH") && (
                <div
                  className={`flex items-center gap-3 p-3.5 rounded-md border cursor-pointer transition-colors ${paymentMethod === "CASH" ? "border-primary bg-primary/5" : "border-border"}`}
                  onClick={() => onSelectMethod("CASH")}
                  data-testid="radio-cash"
                >
                  <RadioGroupItem value="CASH" id="cash" />
                  <Label htmlFor="cash" className="flex items-center gap-2 cursor-pointer flex-1">
                    <DollarSign className="h-4 w-4 text-green-600" />
                    <div>
                      <p className="text-sm font-medium text-foreground">Pay In Person (Cash)</p>
                      <p className="text-xs text-muted-foreground">Enrollment marked pending until payment received</p>
                    </div>
                  </Label>
                </div>
              )}
            </RadioGroup>
          </div>
        </div>

        <div className="lg:col-span-2">
          <Card className="p-5 sticky top-24" data-testid="order-summary">
            <h3 className="font-semibold text-foreground mb-4 text-sm uppercase tracking-wide">Order Summary</h3>
            <div className="space-y-3 text-sm">
              {selectedPackage && (
                <div className="flex justify-between gap-2">
                  <span className="text-muted-foreground">{selectedPackage.name}</span>
                  <span className="font-medium text-foreground shrink-0">{formatPrice(packagePriceCents(selectedPackage))}</span>
                </div>
              )}
              {(addedUpsellItems ?? []).map(u => (
                <div key={u.id} className="flex items-center gap-2 text-foreground" data-testid={`order-upsell-${u.id}`}>
                  <span className="text-muted-foreground flex-1 min-w-0 truncate text-xs leading-snug">{u.name}</span>
                  <span className="font-medium shrink-0 text-sm">+{formatPrice(u.priceCents ?? u.price ?? 0)}</span>
                  <button
                    type="button"
                    onClick={() => upsellRemoveRef.current?.(u.id)}
                    className="shrink-0 h-5 w-5 rounded-full flex items-center justify-center bg-muted text-muted-foreground hover:bg-destructive/15 hover:text-destructive transition-colors"
                    title={`Remove ${u.name}`}
                    data-testid={`button-remove-upsell-${u.id}`}
                  >
                    <X className="h-3 w-3" />
                  </button>
                </div>
              ))}
              {selectedLocation && (
                <div className="flex justify-between gap-2">
                  <span className="text-muted-foreground">Location</span>
                  <span className="font-medium text-foreground text-right shrink-0 max-w-[140px] truncate">{selectedLocation.name}</span>
                </div>
              )}
              {selectedOffering && (
                <div className="flex justify-between gap-2">
                  <span className="text-muted-foreground">Class</span>
                  <span className="font-medium text-foreground text-right shrink-0 max-w-[150px] leading-tight">{selectedRow ? classWhen(selectedRow) : offeringDates(selectedOffering)}</span>
                </div>
              )}
              {selectedOffering && (
                <div className="flex justify-between gap-2">
                  <span className="text-muted-foreground">Dates</span>
                  <span className="font-medium text-foreground text-right shrink-0">{fmtShortDate(selectedOffering.startsAt)} – {fmtShortDate(selectedOffering.endsAt)}</span>
                </div>
              )}
              {selectedOffering && (
                <div className="pt-1" data-testid="order-summary-sessions">
                  <p className="text-muted-foreground text-xs font-medium mb-1.5 flex items-center gap-1">
                    <Calendar className="h-3 w-3 shrink-0" />
                    Session Schedule
                  </p>
                  {loadingCohortSessions ? (
                    <div className="space-y-1" data-testid="order-summary-sessions-loading">
                      <Skeleton className="h-5 rounded w-full" />
                      <Skeleton className="h-5 rounded w-full" />
                      <Skeleton className="h-5 rounded w-5/6" />
                    </div>
                  ) : cohortSessionsError ? (
                    <p className="text-xs text-muted-foreground italic" data-testid="order-summary-sessions-error">
                      Unable to load sessions. Please continue or go back and reselect your cohort.
                    </p>
                  ) : cohortSessions && cohortSessions.length > 0 ? (
                    <div className="max-h-36 overflow-y-auto space-y-1 pr-0.5" data-testid="order-summary-sessions-list">
                      {[...cohortSessions]
                        .sort((a, b) => new Date(a.startAt).getTime() - new Date(b.startAt).getTime())
                        .map(s => (
                          <div
                            key={s.id}
                            className={`flex items-center gap-1.5 text-[11px] rounded px-1.5 py-1 ${highlightedSession?.id === s.id ? "bg-primary/10 ring-1 ring-primary/30" : "bg-muted/50"}`}
                            data-testid={`order-summary-session-${s.id}`}
                          >
                            <Badge
                              variant={s.type === "CLASSROOM" ? "secondary" : "outline"}
                              className="text-[9px] shrink-0 no-default-active-elevate px-1 py-0 leading-tight"
                            >
                              {s.type === "CLASSROOM"
                                ? <><BookOpen className="h-2 w-2 mr-0.5 inline" />Class</>
                                : <><Car className="h-2 w-2 mr-0.5 inline" />Drive</>
                              }
                            </Badge>
                            <span className="font-medium text-foreground shrink-0">
                              {new Date(s.startAt).toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric" })}
                            </span>
                            <span className="text-muted-foreground flex items-center gap-0.5 shrink-0">
                              <Clock className="h-2 w-2" />
                              {fmtTime(s.startAt)}–{fmtTime(s.endAt)}
                            </span>
                          </div>
                        ))
                      }
                    </div>
                  ) : cohortSessions && cohortSessions.length === 0 ? (
                    <p className="text-xs text-muted-foreground italic" data-testid="order-summary-sessions-empty">
                      No sessions scheduled yet.
                    </p>
                  ) : null}
                </div>
              )}
              {showSubtotalRow ? (
                <>
                  <div className="border-t border-border pt-3 flex justify-between gap-2" data-testid="row-subtotal">
                    <span className="text-muted-foreground text-sm">Subtotal</span>
                    <span className="font-medium text-foreground">{formatPrice(displayedSubtotal)}</span>
                  </div>
                  {showPercentRow && (
                    <div className="flex justify-between gap-2" data-testid="row-service-fee">
                      <span className="text-muted-foreground text-sm">
                        Service fee ({formatPercent(displayedBps)})
                      </span>
                      <span className="font-medium text-foreground">+{formatPrice(displayedFee.percentCents)}</span>
                    </div>
                  )}
                  {showAdminRow && (
                    <div className="flex justify-between gap-2" data-testid="row-admin-fee">
                      <span className="text-muted-foreground text-sm">Admin fee</span>
                      <span className="font-medium text-foreground">+{formatPrice(displayedFee.flatCents)}</span>
                    </div>
                  )}
                  <div className="flex justify-between gap-2" data-testid="row-total">
                    <span className="font-semibold text-foreground">Total</span>
                    <span className="font-bold text-xl text-primary" data-testid="total-price">{formatPrice(totalPrice)}</span>
                  </div>
                </>
              ) : (
                <div className="border-t border-border pt-3 flex justify-between gap-2" data-testid="row-total">
                  <span className="font-semibold text-foreground">Total</span>
                  <span className="font-bold text-xl text-primary" data-testid="total-price">{formatPrice(totalPrice)}</span>
                </div>
              )}
            </div>

            <div className="mt-4 pt-4 border-t border-border space-y-2">
              <div className="flex items-center gap-2 text-xs text-muted-foreground">
                <Lock className="h-3.5 w-3.5 text-green-600" /><span>Secure checkout</span>
              </div>
              <div className="flex items-center gap-2 text-xs text-muted-foreground">
                <Award className="h-3.5 w-3.5 text-blue-600" /><span>TDLR Approved</span>
              </div>
              <div className="flex items-center gap-2 text-xs text-muted-foreground">
                <RefreshCw className="h-3.5 w-3.5 text-amber-600" /><span>Money-Back Guarantee</span>
              </div>
            </div>
          </Card>
        </div>
      </div>

      {error && (
        <Card className="p-4 mt-4 bg-destructive/10 border-destructive/20" data-testid="enroll-error">
          <div className="flex items-start gap-2">
            <AlertCircle className="h-5 w-5 text-destructive shrink-0 mt-0.5" />
            <div>
              <p className="font-medium text-destructive text-sm">Enrollment Failed</p>
              <p className="text-sm text-destructive/80">{error}</p>
            </div>
          </div>
        </Card>
      )}

      {feeUpdateNotice && (
        <Card
          className="p-4 mt-4 bg-amber-50 dark:bg-amber-950/30 border-amber-200 dark:border-amber-800"
          data-testid="notice-fee-updated"
        >
          <div className="flex items-start gap-2">
            <AlertCircle className="h-5 w-5 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
            <div>
              <p className="font-medium text-amber-800 dark:text-amber-200 text-sm">
                Fee updated, please review the total.
              </p>
              <p className="text-xs text-amber-700/80 dark:text-amber-200/80 mt-0.5">
                New total: {formatPrice(totalPrice)}. Click Confirm new total to continue.
              </p>
            </div>
          </div>
        </Card>
      )}

      <div className="flex items-start gap-3 mt-6 p-4 rounded-lg border border-border bg-muted/40">
        <input
          type="checkbox"
          id="policy-agreement"
          checked={policyAgreed}
          onChange={e => setPolicyAgreed(e.target.checked)}
          className="mt-0.5 h-4 w-4 shrink-0 accent-primary cursor-pointer"
          data-testid="checkbox-policy-agreement"
        />
        <label htmlFor="policy-agreement" className="text-sm text-muted-foreground leading-snug cursor-pointer">
          By completing this enrollment, I confirm that I have read and agree to adhere to the enrollment, classroom, in-car, and conduct policies of the school.
        </label>
      </div>

      <div className="flex justify-between gap-3 mt-4">
        <Button variant="outline" onClick={onBack} data-testid="wizard-back-4">
          <ArrowLeft className="mr-2 h-4 w-4" /> Back
        </Button>
        <Button
          type="submit"
          form="signup-form"
          disabled={!paymentMethod || isSubmitting || !policyAgreed}
          data-testid="button-confirm-checkout"
          id="wizard-submit"
        >
          {isSubmitting
            ? "Processing..."
            : feeUpdateNotice
              ? <><Shield className="mr-2 h-4 w-4" />Confirm new total</>
              : <><Shield className="mr-2 h-4 w-4" />Complete Enrollment</>}
        </Button>
      </div>
    </div>
  );
}

export default function EnrollWizard({ audience }: { audience: Audience }) {
  const search = useSearch();
  const [, navigate] = useLocation();
  const params = new URLSearchParams(search);
  const preselectedPkgId = params.get("packageId") ?? params.get("package");
  const preselectedLocId = params.get("locationId");
  const preselectedOfferingId = params.get("offeringId");
  const preselectedSessionId = params.get("sessionId");
  const preselectedStepParam = params.get("step");

  const [step, setStep] = useState(0);
  useEffect(() => { window.scrollTo({ top: 0, behavior: "smooth" }); }, [step]);
  const [selectedPackageId, setSelectedPackageId] = useState<number | null>(null);
  const [selectedLocationId, setSelectedLocationId] = useState<number | null>(null);
  const [selectedOffering, setSelectedOffering] = useState<Offering | null>(null);
  const selectedOfferingRows = useScheduleRowMap(selectedOffering ? selectedPackageId : null);
  const selectedOfferingRow = selectedOffering ? selectedOfferingRows.get(selectedOffering.id) : undefined;
  const [paymentMethod, setPaymentMethod] = useState("");
  const [enrollError, setEnrollError] = useState<string | null>(null);
  const [initialized, setInitialized] = useState(false);
  const [hadPreselection, setHadPreselection] = useState(false);
  const [hadPreselectedOffering, setHadPreselectedOffering] = useState(false);
  const [showRestoreBanner, setShowRestoreBanner] = useState(false);
  const preselectedOfferingIdRef = useRef<number | null>(null);
  const skipNextOfferingClear = useRef(false);
  const packageClearedOnLocationChange = useRef(false);
  const enrollingRef = useRef(false);
  const [packageClearedByLocation, setPackageClearedByLocation] = useState<string | null>(null);
  const [preselectedFromPackageLinkLocName, setPreselectedFromPackageLinkLocName] = useState<string | null>(null);
  const [cartId, setCartId] = useState<string | null>(null);
  const [cartCreating, setCartCreating] = useState(false);
  const [cartError, setCartError] = useState<string | null>(null);
  const [hiddenProviders, setHiddenProviders] = useState<Set<string>>(new Set());
  const [addedUpsellCents, setAddedUpsellCents] = useState(0);
  const [addedUpsellItems, setAddedUpsellItems] = useState<CartUpsell[]>([]);
  const queryClient = useQueryClient();

  const pendingOrderRef = useRef<{
    selectedPackage: Package | null;
    selectedLocation: Location | null;
    selectedOffering: Offering | null;
    paymentMethod: string;
    addons: Array<{ name: string; priceCents: number }>;
  }>({ selectedPackage: null, selectedLocation: null, selectedOffering: null, paymentMethod: "", addons: [] });
  const expectedFeeCentsRef = useRef<number>(0);
  const [feeUpdateNotice, setFeeUpdateNotice] = useState<{
    subtotalCents: number;
    percentCents: number;
    flatCents: number;
    totalFeeCents: number;
    bps: number;
  } | null>(null);
  const [pendingRedirect, setPendingRedirect] = useState<EnrollCheckoutResponse | null>(null);
  const pendingRedirectRef = useRef<EnrollCheckoutResponse | null>(null);
  useEffect(() => { pendingRedirectRef.current = pendingRedirect; }, [pendingRedirect]);

  // Invalidate any pending fee-mismatch confirmation when cart-relevant
  // inputs change. We key off a deterministic cart signature so semantic
  // changes (e.g. upsell price changes, location/offering swap) clear stale
  // pendingRedirect even when array identity stays the same.
  const cartSignature = useMemo(() => {
    const upsells = (addedUpsellItems ?? [])
      .map(u => `${u.id}:${u.priceCents ?? u.price ?? 0}`)
      .sort()
      .join(",");
    return [
      paymentMethod,
      selectedPackageId ?? "",
      selectedLocationId ?? "",
      selectedOffering?.id ?? "",
      upsells,
    ].join("|");
  }, [paymentMethod, selectedPackageId, selectedLocationId, selectedOffering, addedUpsellItems]);
  useEffect(() => {
    if (pendingRedirectRef.current || feeUpdateNotice) {
      setPendingRedirect(null);
      setFeeUpdateNotice(null);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cartSignature]);

  const { data: packages, isLoading: loadingPackages } = useQuery<Package[]>({ queryKey: ["/api/packages"] });
  const { data: locations } = useQuery<Location[]>({ queryKey: ["/api/locations"] });
  const { data: paymentMethods } = useQuery<PaymentMethods>({ queryKey: ["/api/payment-methods"] });
  const { data: schoolData } = useSchool();

  const pkgIdForOfferings = preselectedPkgId && preselectedOfferingId ? Number(preselectedPkgId) : null;
  const { data: preselectedOfferings, isError: preselectedOfferingsError } = useQuery<Offering[]>({
    queryKey: ["/api/packages", pkgIdForOfferings, "offerings"],
    queryFn: async () => {
      const r = await fetch(`/api/packages/${pkgIdForOfferings}/offerings`);
      if (!r.ok) throw new Error(`Failed to load offerings (${r.status})`);
      const data = await r.json();
      return Array.isArray(data) ? data : [];
    },
    enabled: pkgIdForOfferings !== null,
    retry: false,
  });

  const sessionFrom = selectedOffering?.startsAt?.slice(0, 10) ?? null;
  const sessionTo = selectedOffering?.endsAt?.slice(0, 10) ?? null;
  const sessionLocId = selectedOffering?.locationId ?? null;
  const sessionOfferingId = selectedOffering?.id ?? null;
  const sessionPkgId = selectedOffering?.packageId ?? null;

  const { data: cohortSessions, isLoading: loadingCohortSessions, isError: cohortSessionsError } = useQuery<Session[]>({
    queryKey: ["/api/cohort-sessions", sessionPkgId, sessionOfferingId],
    queryFn: async () => {
      const toSessions = (d: unknown): Session[] =>
        Array.isArray(d) ? (d as Session[]) : ((d as Record<string, unknown>)?.sessions as Session[] ?? []);

      // --- Approach 1: dedicated per-offering sessions sub-resource ---
      if (sessionPkgId && sessionOfferingId) {
        try {
          const r1 = await fetch(`/api/packages/${sessionPkgId}/offerings/${sessionOfferingId}/sessions`);
          if (r1.ok) {
            const d1 = await r1.json();
            const s1 = toSessions(d1);
            if (s1.length > 0) return s1;
          }
        } catch { /* fall through */ }

        // --- Approach 2: offering detail with embedded sessions ---
        try {
          const r2 = await fetch(`/api/packages/${sessionPkgId}/offerings/${sessionOfferingId}`);
          if (r2.ok) {
            const d2 = await r2.json();
            const s2 = toSessions((d2 as Record<string, unknown>)?.sessions ?? d2);
            if (s2.length > 0) return s2;
          }
        } catch { /* fall through */ }
      }

      // --- Approach 3: generic sessions endpoint + time-of-day filter ---
      const p = new URLSearchParams();
      if (sessionLocId) p.set("locationId", String(sessionLocId));
      if (sessionFrom) p.set("from", sessionFrom);
      if (sessionTo) p.set("to", sessionTo);
      const r3 = await fetch(`/api/sessions?${p.toString()}`);
      if (!r3.ok) throw new Error("Failed to load sessions");
      const allSessions = toSessions(await r3.json());

      // Filter to only sessions whose time-of-day matches the cohort's slot.
      // Every Drivorata cohort has a fixed daily time (encoded in the offering
      // name, e.g. "Cypress,TX — 2026-06-22 18:00"), so sessions from other
      // cohorts at the same location will have different hours/minutes.
      if (selectedOffering?.startsAt) {
        const cohortDate = new Date(selectedOffering.startsAt);
        const cohortHH = cohortDate.getHours();
        const cohortMM = cohortDate.getMinutes();
        const filtered = allSessions.filter(s => {
          const d = new Date(s.startAt);
          return d.getHours() === cohortHH && d.getMinutes() === cohortMM;
        });
        if (filtered.length > 0) return filtered;
        // filter produced no match — return empty rather than unrelated sessions
        return [];
      }
      return allSessions;
    },
    enabled: !!selectedOffering && !!sessionLocId && !!sessionFrom && !!sessionTo,
    retry: false,
  });

  const highlightedSession = preselectedSessionId && cohortSessions
    ? cohortSessions.find(s => s.id === Number(preselectedSessionId)) ?? null
    : null;

  useEffect(() => {
    if (initialized) return;
    if (!locations || !packages) return;
    if (preselectedOfferingId && pkgIdForOfferings && !preselectedOfferings && !preselectedOfferingsError) return;

    const hasUrlParams = !!(preselectedLocId || preselectedPkgId || preselectedOfferingId);

    let targetStep = 0;
    let resolvedLocationId: number | null = null;

    if (hasUrlParams) {
      if (preselectedLocId) {
        const locId = Number(preselectedLocId);
        if (locations.find(l => l.id === locId)) {
          setSelectedLocationId(locId);
          resolvedLocationId = locId;
          targetStep = 1;
          setHadPreselection(true);
        }
      } else if (locations.length === 1) {
        setSelectedLocationId(locations[0].id);
        resolvedLocationId = locations[0].id;
        targetStep = 1;
      }

      if (preselectedPkgId && targetStep >= 1) {
        const pkgId = Number(preselectedPkgId);
        const pkg = packages.find(p => p.id === pkgId && p.active && p.sellableStandalone !== false);
        const matchesAudience = pkg && (audience === "teen" ? isTeenPackage(pkg) : isAdultPackage(pkg));
        if (matchesAudience) {
          setSelectedPackageId(pkgId);
          // SIMPLE packages skip the cohort step entirely
          targetStep = isSimplePackage(pkg) ? 3 : 2;
          setHadPreselection(true);
        }
      }

      if (preselectedOfferingId && preselectedOfferings && targetStep >= 2) {
        const offeringId = Number(preselectedOfferingId);
        const offering = preselectedOfferings.find(o => o.id === offeringId);
        const locationMatches = resolvedLocationId === null || offering?.locationId === resolvedLocationId;
        if (offering && offering.status !== "DRAFT" && offering.status !== "CANCELLED" && locationMatches) {
          setSelectedOffering(offering);
          setHadPreselectedOffering(true);
          preselectedOfferingIdRef.current = offering.id;
          skipNextOfferingClear.current = true;
          targetStep = 3;
        }
      }

      // Honor explicit `step` URL param (1-indexed: 1=Location, 2=Package, 3=Cohort, 4=Sign Up).
      // Only apply if a package was successfully preselected and the requested step ≤ computed target.
      if (preselectedStepParam && targetStep >= 1) {
        const requested = Number(preselectedStepParam) - 1; // convert 1-indexed → 0-indexed
        if (!isNaN(requested) && requested >= 0 && requested <= targetStep) {
          targetStep = requested;
        }
      }
    } else {
      const saved = loadWizardProgress();
      if (saved && saved.audience === audience) {
        let savedStep = 0;
        let savedLocId: number | null = null;

        if (typeof saved.locationId === "number") {
          const loc = locations.find(l => l.id === saved.locationId);
          if (loc) {
            setSelectedLocationId(saved.locationId as number);
            savedLocId = saved.locationId as number;
            savedStep = Math.max(savedStep, 1);
          }
        } else if (locations.length === 1) {
          setSelectedLocationId(locations[0].id);
          savedLocId = locations[0].id;
          savedStep = Math.max(savedStep, 1);
        }

        if (typeof saved.packageId === "number" && savedStep >= 1) {
          const pkg = packages.find(p => p.id === saved.packageId && p.active && p.sellableStandalone !== false);
          const matchesAudience = pkg && (audience === "teen" ? isTeenPackage(pkg) : isAdultPackage(pkg));
          if (matchesAudience) {
            setSelectedPackageId(saved.packageId as number);
            // SIMPLE packages skip the cohort step entirely
            savedStep = Math.max(savedStep, isSimplePackage(pkg) ? 3 : 2);
          }
        }

        if (saved.offering && typeof (saved.offering as Offering).id === "number" && savedStep >= 2) {
          const offering = saved.offering as Offering;
          const locMatches = savedLocId === null || offering.locationId === savedLocId;
          if (offering.status !== "DRAFT" && offering.status !== "CANCELLED" && locMatches) {
            setSelectedOffering(offering);
            skipNextOfferingClear.current = true;
            savedStep = Math.max(savedStep, 3);
          }
        }

        if (savedStep >= 2 && typeof saved.step === "number" && saved.step >= 3) {
          savedStep = 3;
        }

        if (savedStep > 0) {
          targetStep = savedStep;
          setHadPreselection(true);
          setShowRestoreBanner(true);
          if (saved.student && typeof saved.student === "object") {
            form.reset(saved.student as Parameters<typeof form.reset>[0]);
          }
        } else if (locations.length === 1) {
          setSelectedLocationId(locations[0].id);
          resolvedLocationId = locations[0].id;
          targetStep = 1;
        }
      } else {
        if (locations.length === 1) {
          setSelectedLocationId(locations[0].id);
          resolvedLocationId = locations[0].id;
          targetStep = 1;
        }
      }
    }

    if (targetStep > 0) setStep(targetStep);
    setInitialized(true);
  }, [locations, packages, preselectedOfferings, preselectedOfferingsError, initialized]);

  useEffect(() => {
    if (!initialized) return;
    if (skipNextOfferingClear.current) {
      skipNextOfferingClear.current = false;
      return;
    }
    setSelectedOffering(null);
  }, [selectedPackageId, selectedLocationId]);

  useEffect(() => {
    if (!initialized) return;
    if (selectedLocationId === null && selectedPackageId === null) return;
    const existing = loadWizardProgress();
    saveWizardProgress({
      ...(existing ?? {}),
      audience,
      step,
      locationId: selectedLocationId,
      packageId: selectedPackageId,
      offering: selectedOffering,
    });
  }, [initialized, step, selectedLocationId, selectedPackageId, selectedOffering]);

  function handleLocationSelect(locId: number) {
    if (locId !== selectedLocationId) {
      setSelectedOffering(null);
      clearCartState();
    }
    setSelectedLocationId(locId);
    setPreselectedFromPackageLinkLocName(null);
    packageClearedOnLocationChange.current = false;
    if (selectedPackageId !== null && schoolData?.packageLocations) {
      const allowed = schoolData.packageLocations[String(selectedPackageId)];
      if (allowed && allowed.length > 0 && !allowed.includes(locId)) {
        setSelectedPackageId(null);
        packageClearedOnLocationChange.current = true;
        const locName = locations?.find(l => l.id === locId)?.name ?? "the selected location";
        setPackageClearedByLocation(locName);
      } else {
        setPackageClearedByLocation(null);
      }
    } else {
      setPackageClearedByLocation(null);
    }
  }

  function handleGoToLocation(locId: number) {
    setSelectedLocationId(locId);
    setSelectedPackageId(null);
    packageClearedOnLocationChange.current = false;
    setPackageClearedByLocation(null);
    const locName = locations?.find(l => l.id === locId)?.name ?? null;
    setPreselectedFromPackageLinkLocName(locName);
    setStep(0);
  }
  const resolvedSchema = audience === "teen"
    ? studentSchema.extend({
        parentName: z.string().min(1, "Parent/guardian name is required for teen enrollment"),
        parentPhone: z.string().min(10, "Parent/guardian phone is required for teen enrollment"),
      })
    : studentSchema;

  const form = useForm<StudentFormData>({
    resolver: zodResolver(resolvedSchema),
    defaultValues: { firstName: "", lastName: "", email: "", phone: "", dateOfBirth: "", parentName: "", parentEmail: "", parentPhone: "" },
  });

  useEffect(() => {
    const subscription = form.watch((values) => {
      try {
        const existing = loadWizardProgress();
        if (existing) {
          saveWizardProgress({ ...existing, student: values });
        }
      } catch {}
    });
    return () => subscription.unsubscribe();
  }, [form]);

  type PendingNav =
    | { type: "push"; state: unknown; title: string; url?: string | URL | null }
    | { type: "pop" };
  const [pendingNav, setPendingNav] = useState<PendingNav | null>(null);
  // Ref holds the real pushState so the confirm handler can call it after the modal closes.
  const origPushStateRef = useRef<typeof history.pushState | null>(null);
  // One-shot bypass: set to true before calling history.go(-1) so the resulting popstate
  // event doesn't re-trigger the guard and cause a double-prompt.
  const allowNextPopstateRef = useRef(false);

  useEffect(() => {
    // Guard activates at step 3 (Sign Up & Pay) unconditionally, and at step 2 (Choose
    // Cohort) as soon as the student has selected a cohort — at that point Drivorata may
    // have reserved a slot and leaving without completing enrollment would orphan it.
    const slotReserved = step === 3 || (step === 2 && selectedOffering !== null);
    if (!slotReserved) {
      setPendingNav(null);
      return;
    }

    // Snapshot the enroll URL so we can restore it when blocking the back button.
    const enrollUrl = window.location.href;

    // 1. Hard navigations: refresh, close tab, external link.
    function handleBeforeUnload(e: BeforeUnloadEvent) {
      if (enrollingRef.current) return;
      e.preventDefault();
      e.returnValue = "";
    }
    window.addEventListener("beforeunload", handleBeforeUnload);

    // 2. SPA route changes via Wouter <Link> / programmatic navigation (history.pushState).
    const origPushState = history.pushState.bind(history);
    origPushStateRef.current = origPushState;
    history.pushState = function (state: unknown, title: string, url?: string | URL | null) {
      if (enrollingRef.current) {
        return origPushState(state, title, url);
      }
      setPendingNav({ type: "push", state, title, url });
    };

    // 3. Browser Back / Forward button (popstate).
    function handlePopState() {
      // Skip the guard once after a confirmed pop navigation to avoid double-prompting.
      if (allowNextPopstateRef.current) {
        allowNextPopstateRef.current = false;
        return;
      }
      if (enrollingRef.current) return;
      // The browser has already navigated; push the enroll URL back to restore position.
      origPushState(null, "", enrollUrl);
      setPendingNav({ type: "pop" });
    }
    window.addEventListener("popstate", handlePopState);

    return () => {
      window.removeEventListener("beforeunload", handleBeforeUnload);
      window.removeEventListener("popstate", handlePopState);
      history.pushState = origPushState;
      origPushStateRef.current = null;
    };
  }, [step, selectedOffering]);

  function clearCartState() {
    setCartId(null);
    setAddedUpsellCents(0);
    setAddedUpsellItems([]);
  }

  async function createCartForPackage(pkgId: number, offeringId: number | null, locId: number | null): Promise<string | null> {
    setCartCreating(true);
    setCartError(null);
    try {
      const cartRes = await fetch("/api/cart", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({}) });
      if (!cartRes.ok) { setCartError("Failed to reserve your spot. Please try again."); return null; }
      const cart = await cartRes.json();
      const newCartId: string = cart.id;

      const itemBody: Record<string, unknown> = { packageId: pkgId };
      if (offeringId != null) itemBody.offeringId = offeringId;
      if (locId != null) itemBody.locationId = locId;

      const itemRes = await fetch(`/api/cart/${newCartId}/items`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(itemBody),
      });
      if (!itemRes.ok) { setCartError("Failed to add package to cart. Please go back and try again."); return null; }

      setCartId(newCartId);
      return newCartId;
    } catch {
      setCartError("Failed to connect. Please try again.");
      return null;
    } finally {
      setCartCreating(false);
    }
  }

  const enrollMutation = useMutation({
    mutationFn: async (payload: EnrollmentPayload & { requiresCohortSelection?: boolean; cartId?: string | null }) => {
      const res = await fetch("/api/enroll", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        const err = new Error(`${res.status}: ${JSON.stringify(data)}`);
        (err as Error & { status: number; body: CartCheckoutErrorBody }).status = res.status;
        (err as Error & { body: CartCheckoutErrorBody }).body = data as CartCheckoutErrorBody;
        throw err;
      }
      return data as EnrollCheckoutResponse;
    },
    onSuccess: (data: EnrollCheckoutResponse) => {
      // Persist fee fields onto the pending order so the receipt is accurate.
      try {
        const raw = sessionStorage.getItem("aads_pending_order");
        if (raw) {
          const parsed = JSON.parse(raw);
          if (typeof data.serviceFeeCents === "number") parsed.serviceFeeCents = data.serviceFeeCents;
          if (typeof data.serviceFeeFlatCents === "number") parsed.serviceFeeFlatCents = data.serviceFeeFlatCents;
          if (typeof data.subtotalCents === "number") parsed.subtotalCents = data.subtotalCents;
          if (typeof data.totalCents === "number") parsed.totalCents = data.totalCents;
          sessionStorage.setItem("aads_pending_order", JSON.stringify(parsed));
        }
      } catch {}

      // Reconcile: normalize the server fee (treat null/undefined as 0) and
      // recompute the expected fee from the response's own bps/flat fields
      // (falling back to local config). Surface a notice and wait for explicit
      // second confirmation if either the displayed fee or the response's own
      // math disagrees with the server-reported total.
      const serverFee = Math.max(0, data.serviceFeeCents ?? 0);
      const respBps = data.serviceFeeBps ?? paymentMethods?.serviceFeeBps ?? 0;
      const respFlat = data.serviceFeeFlatCents ?? paymentMethods?.serviceFeeFlatCents ?? 0;
      const snapAddons = pendingOrderRef.current.addons;
      const snapPkg = pendingOrderRef.current.selectedPackage;
      const respSubtotal = data.subtotalCents
        ?? ((snapPkg?.priceCents ?? snapPkg?.price ?? 0)
            + snapAddons.reduce((s, a) => s + a.priceCents, 0));
      const fromResponse = previewServiceFee({
        subtotalCents: respSubtotal,
        bps: respBps,
        flatCents: respFlat,
        provider: paymentMethod,
      });
      const mismatch =
        serverFee !== expectedFeeCentsRef.current ||
        serverFee !== fromResponse.totalFeeCents;
      if (mismatch) {
        const flat = Math.max(0, data.serviceFeeFlatCents ?? fromResponse.flatCents);
        const percent = Math.max(0, serverFee - flat);
        setFeeUpdateNotice({
          subtotalCents: respSubtotal,
          percentCents: percent,
          flatCents: flat,
          totalFeeCents: serverFee,
          bps: respBps,
        });
        setPendingRedirect(data);
        enrollingRef.current = false;
        return;
      }

      finalizeCheckout(data);
    },
    onError: (err: Error & { body?: CartCheckoutErrorBody; status?: number }, variables) => {
      enrollingRef.current = false;
      const body = err.body;
      if (body?.code) {
        switch (body.code) {
          case "COHORT_SELECTION_REQUIRED":
            setEnrollError("A cohort selection is required. Please go back and choose a cohort.");
            setStep(2);
            return;
          case "LOCATION_REQUIRED":
          case "LOCATION_NOT_ALLOWED":
          case "CART_LOCATION_MISMATCH":
            setEnrollError(body.message ?? "Location issue — please reselect your location.");
            setStep(0);
            return;
          case "OFFERING_NOT_BOOKABLE":
          case "OFFERING_NOT_FOUND":
          case "OFFERING_PACKAGE_MISMATCH":
            queryClient.invalidateQueries({ queryKey: ["/api/packages", selectedPackageId, "offerings"] });
            setEnrollError("The selected cohort is no longer available. Please choose another.");
            setStep(2);
            return;
          case "PACKAGE_NOT_STANDALONE":
          case "PACKAGE_INACTIVE":
          case "PACKAGE_NOT_AVAILABLE":
          case "INVALID_PACKAGE":
            queryClient.invalidateQueries({ queryKey: ["/api/packages"] });
            setEnrollError("This package is no longer available. Please select a different one.");
            return;
          case "UPSELL_PARENT_MISSING":
            setEnrollError("An add-on in your cart requires the parent package. Please review your selections.");
            return;
          case "CART_NOT_FOUND":
          case "CART_NOT_EDITABLE":
          case "CART_ALREADY_PROCESSED": {
            // Create a fresh cart and replay the checkout
            clearCartState();
            const replayPkgId = variables?.packageId ?? selectedPackageId;
            const replayOfferingId = variables?.offeringId ?? null;
            const replayLocId = variables?.locationId ?? selectedLocationId;
            if (replayPkgId) {
              createCartForPackage(replayPkgId, replayOfferingId, replayLocId).then(newCartId => {
                if (newCartId) {
                  enrollingRef.current = true;
                  enrollMutation.mutate({ ...variables, cartId: newCartId } as typeof variables);
                } else {
                  setEnrollError("Your session expired and we could not restart it. Please go back and try again.");
                }
              });
            } else {
              setEnrollError("Your session expired. Please go back and try again.");
            }
            return;
          }
          case "PAYMENT_PROVIDER_NOT_CONFIGURED": {
            const failedProvider = (body.details?.provider as string | undefined) ?? paymentMethod;
            setHiddenProviders(prev => { const next = new Set(prev); next.add(failedProvider); return next; });
            setPaymentMethod("");
            setEnrollError("That payment method is not available. Please choose another.");
            return;
          }
          case "INVALID_DATA": {
            const zodErrors = body.details?.errors as Array<{ path: string[]; message: string }> | undefined;
            if (zodErrors && zodErrors.length > 0) {
              const FORM_FIELDS = new Set([
                "firstName","lastName","email","phone","dateOfBirth","dob",
                "address","city","state","zip",
                "parentName","parentEmail","parentPhone",
                "guardianFirstName","guardianLastName","guardianEmail","guardianPhone",
                "guardianRelationship","studentEmail","studentPhone",
              ]);
              const unmapped: string[] = [];
              zodErrors.forEach(e => {
                const field = e.path[0] as string | undefined;
                if (field && FORM_FIELDS.has(field)) {
                  form.setError(field as Parameters<typeof form.setError>[0], { message: e.message });
                } else {
                  unmapped.push(e.message);
                }
              });
              if (unmapped.length > 0) {
                setEnrollError(unmapped.join("; "));
              } else {
                setEnrollError("Please review the highlighted fields above.");
              }
              setStep(3);
            } else {
              setEnrollError(body.message ?? "Invalid data submitted. Please review your information.");
            }
            return;
          }
          default:
            break;
        }
      }
      const raw = err.message || "";
      const colonIdx = raw.indexOf(": ");
      if (colonIdx !== -1) {
        const bodyStr = raw.slice(colonIdx + 2).trim();
        try {
          const parsed = JSON.parse(bodyStr);
          if (typeof parsed?.message === "string") { setEnrollError(parsed.message); return; }
          if (typeof parsed?.error === "string") { setEnrollError(parsed.error); return; }
        } catch {}
      }
      setEnrollError("Something went wrong. Please try again.");
    },
  });

  const finalizeCheckout = (data: EnrollCheckoutResponse) => {
    const snap = pendingOrderRef.current;
    const orderQs = buildOrderParams(snap.selectedPackage, snap.selectedLocation, snap.selectedOffering, snap.paymentMethod, snap.addons);
    clearWizardStorage();
    if (data.redirectUrl) {
      window.location.href = data.redirectUrl;
    } else if (data.cashPayment && data.enrollmentId) {
      try { sessionStorage.removeItem("aads_pending_order"); } catch {}
      const qs = new URLSearchParams(orderQs);
      qs.set("cash", "true");
      if (data.reference) qs.set("ref", data.reference);
      navigate(`/thank-you?enrollment=${data.enrollmentId}&${qs.toString()}`);
    } else {
      try { sessionStorage.removeItem("aads_pending_order"); } catch {}
      navigate(`/thank-you${orderQs ? `?${orderQs}` : ""}`);
    }
  };

  const handleSubmit = (formData: StudentFormData) => {
    // Second click after a fee-mismatch notice: skip the check and proceed.
    if (pendingRedirect) {
      const data = pendingRedirect;
      setPendingRedirect(null);
      setFeeUpdateNotice(null);
      finalizeCheckout(data);
      return;
    }
    if (!selectedPackage) return;
    setEnrollError(null);

    const pkgLocationIds = schoolData?.packageLocations?.[String(selectedPackage.id)];
    const isLocationRestricted = pkgLocationIds && pkgLocationIds.length > 0;
    if (isLocationRestricted && !selectedLocationId) {
      setEnrollError("This package is only available at specific locations. Please go back and select a location before continuing.");
      return;
    }

    // For SPECIFIC_LOCATIONS packages, validate the selected location is in the allowed list
    if (selectedPackage.locationScopeMode === "SPECIFIC_LOCATIONS" && (selectedPackage.availableLocationIds ?? []).length > 0) {
      if (!selectedLocationId || !selectedPackage.availableLocationIds!.includes(selectedLocationId)) {
        setEnrollError("Please select a valid location for this package.");
        setStep(0);
        return;
      }
    }

    // COHORT_BASED packages require an offering — block express checkout
    if (!isSimplePackage(selectedPackage) && !selectedOffering) {
      setEnrollError("Please choose a class schedule before continuing.");
      setStep(2);
      return;
    }

    const addons: Array<{ name: string; priceCents: number }> = [];
    for (const u of addedUpsellItems) {
      addons.push({ name: u.name, priceCents: u.priceCents ?? u.price ?? 0 });
    }
    pendingOrderRef.current = { selectedPackage, selectedLocation, selectedOffering, paymentMethod, addons };
    try {
      const baseCents = packagePriceCents(selectedPackage);
      sessionStorage.setItem("aads_pending_order", JSON.stringify({
        pkg: selectedPackage.name,
        loc: selectedLocation?.name ?? null,
        cohort: null,
        startsAt: selectedOffering?.startsAt ?? null,
        endsAt: selectedOffering?.endsAt ?? null,
        total: baseCents + addons.reduce((s, a) => s + a.priceCents, 0),
        addons,
        cash: paymentMethod === "CASH",
      }));
      sessionStorage.setItem("aads_pending_student", JSON.stringify({
        firstName: formData.firstName,
        lastName: formData.lastName,
        email: formData.email,
        phone: formData.phone,
        dob: formData.dateOfBirth,
        parentName: formData.parentName || null,
        parentEmail: formData.parentEmail || null,
        parentPhone: formData.parentPhone || null,
      }));
    } catch {}

    const origin = window.location.origin;
    const simplePackage = isSimplePackage(selectedPackage);

    const payload = {
      provider: paymentMethod as CheckoutProvider,
      packageId: selectedPackage.id,
      locationId: selectedLocationId,
      offeringId: simplePackage ? null : (selectedOffering?.id ?? null),
      requiresCohortSelection: (simplePackage && !cartId) ? false : undefined,
      cartId: cartId ?? undefined,
      student: {
        firstName: formData.firstName,
        lastName: formData.lastName,
        email: formData.email,
        phone: formData.phone,
        dateOfBirth: formData.dateOfBirth,
        ...(formData.parentName ? { parentName: formData.parentName } : {}),
        ...(formData.parentEmail ? { parentEmail: formData.parentEmail } : {}),
        ...(formData.parentPhone ? { parentPhone: formData.parentPhone } : {}),
      },
      externalSuccessUrl: `${origin}/thank-you`,
      externalCancelUrl: `${origin}/${audience}/enroll`,
      ...getAttribution(),
    };

    const baseCents2 = packagePriceCents(selectedPackage);
    const subtotalForFee = baseCents2 + addons.reduce((s, a) => s + a.priceCents, 0);
    expectedFeeCentsRef.current = previewServiceFee({
      subtotalCents: subtotalForFee,
      bps: paymentMethods?.serviceFeeBps ?? 0,
      flatCents: paymentMethods?.serviceFeeFlatCents ?? 0,
      provider: paymentMethod,
    }).totalFeeCents;

    trackBeginCheckout(subtotalForFee + expectedFeeCentsRef.current, [
      {
        item_id: selectedOffering && !simplePackage ? `offering-${selectedOffering.id}` : `package-${selectedPackage.id}`,
        item_name: selectedPackage.name,
        item_category: selectedLocation?.city || selectedLocation?.name,
        price: baseCents2 / 100,
        quantity: 1,
      },
      ...addons.map((a) => ({ item_id: `addon-${a.name}`, item_name: a.name, price: a.priceCents / 100, quantity: 1 as const })),
    ]);

    enrollingRef.current = true;
    enrollMutation.mutate(payload as EnrollmentPayload & { requiresCohortSelection?: boolean; cartId?: string | null });
  };

  const selectedPackage = packages?.find(p => p.id === selectedPackageId) || null;
  const selectedLocation = locations?.find(l => l.id === selectedLocationId) || null;
  const wizardSteps = buildWizardSteps(selectedPackage);
  // For SIMPLE packages, step 3 maps to visual step 2 (no cohort step)
  const visualStep = isSimplePackage(selectedPackage) && step === 3 ? 2 : step;

  async function goToPayStep(offeringOverride?: Offering | null) {
    if (selectedPackageId && !cartId) {
      const pkg = packages?.find(p => p.id === selectedPackageId) || null;
      const effectiveOffering = offeringOverride !== undefined ? offeringOverride : selectedOffering;
      const offeringId = isSimplePackage(pkg) ? null : (effectiveOffering?.id ?? null);
      const newCartId = await createCartForPackage(selectedPackageId, offeringId, selectedLocationId);
      if (!newCartId) {
        if (!isSimplePackage(pkg)) return; // COHORT: block on cart failure
        setCartError(null); // SIMPLE: proceed without cart — upsells will load via catalog fallback
      }
    }
    setStep(3);
  }

  const title = audience === "teen" ? "Teen Program Enrollment" : "Adult Program Enrollment";

  if (loadingPackages) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-12">
        <Skeleton className="h-8 w-64 mb-8" />
        <Skeleton className="h-64 rounded-md" />
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-10" data-testid={`wizard-${audience}`}>
      <AlertDialog open={pendingNav !== null} onOpenChange={(open) => { if (!open) setPendingNav(null); }}>
        <AlertDialogContent data-testid="dialog-leave-checkout">
          <AlertDialogHeader>
            <AlertDialogTitle>Leave enrollment?</AlertDialogTitle>
            <AlertDialogDescription>
              You haven't finished signing up yet. If you leave now you may lose your spot in this cohort.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel data-testid="button-leave-checkout-cancel" onClick={() => setPendingNav(null)}>
              Stay here
            </AlertDialogCancel>
            <AlertDialogAction
              data-testid="button-leave-checkout-confirm"
              onClick={() => {
                const nav = pendingNav;
                setPendingNav(null);
                if (!nav) return;
                if (nav.type === "push" && origPushStateRef.current) {
                  origPushStateRef.current(nav.state, nav.title, nav.url);
                } else if (nav.type === "pop") {
                  // Bypass the popstate guard once so history.go(-1) doesn't re-trigger the prompt.
                  allowNextPopstateRef.current = true;
                  history.go(-1);
                }
              }}
            >
              Leave anyway
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <div className="text-center mb-6">
        <Badge variant="secondary" className="mb-3 no-default-active-elevate">
          <Shield className="h-3 w-3 mr-1" /> Secure Enrollment
        </Badge>
        <h1 className="text-3xl md:text-4xl font-bold text-foreground font-heading">{title}</h1>
        <p className="text-muted-foreground mt-2 text-sm">Complete the steps below to reserve your spot</p>
      </div>

      <StepBar current={visualStep} steps={wizardSteps} />

      {showRestoreBanner && (
        <div
          className="mb-5 flex items-start gap-3 rounded-lg border border-green-300 dark:border-green-700 bg-green-50 dark:bg-green-950/30 p-4"
          data-testid="banner-restore-progress"
        >
          <CheckCircle className="h-5 w-5 text-green-600 dark:text-green-400 shrink-0 mt-0.5" />
          <div className="flex-1 min-w-0">
            <p className="text-sm font-semibold text-green-800 dark:text-green-300">
              We saved your progress — continue where you left off
            </p>
            <p className="text-xs text-green-700 dark:text-green-400 mt-0.5">
              Your location, package, and cohort choices have been restored.
            </p>
            <button
              type="button"
              className="text-xs underline underline-offset-2 text-green-700 dark:text-green-400 hover:opacity-70 transition-opacity mt-1"
              onClick={() => {
                clearWizardStorage();
                setShowRestoreBanner(false);
                setSelectedLocationId(null);
                setSelectedPackageId(null);
                setSelectedOffering(null);
                setHadPreselection(false);
                setStep(0);
                form.reset();
              }}
              data-testid="button-start-fresh"
            >
              Start fresh instead
            </button>
          </div>
          <button
            type="button"
            aria-label="Dismiss"
            onClick={() => setShowRestoreBanner(false)}
            className="text-green-600 dark:text-green-400 hover:opacity-70 transition-opacity shrink-0"
            data-testid="button-dismiss-restore-banner"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {step > 0 && hadPreselection && (selectedPackage || (selectedLocation && (locations?.length ?? 0) > 1)) && (
        <div 
          className="mb-6 flex flex-wrap gap-3 bg-muted/40 p-3 rounded-lg border border-border/50 items-center" 
          data-testid="selections-strip"
        >
          <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mr-1">Selection:</span>
          {selectedLocation && (locations?.length ?? 0) > 1 && (
            <div 
              className="flex items-center gap-2 bg-background px-3 py-1.5 rounded-full border border-border shadow-sm"
              data-testid="chip-location"
            >
              <MapPin className="h-3.5 w-3.5 text-primary" />
              <span className="text-sm font-medium">{selectedLocation.name}</span>
              <button
                onClick={() => setStep(0)}
                className="text-xs text-primary underline underline-offset-2 hover:text-primary/80 transition-colors"
                data-testid="change-location"
              >
                Change
              </button>
            </div>
          )}
          {selectedPackage && (
            <div 
              className="flex items-center gap-2 bg-background px-3 py-1.5 rounded-full border border-border shadow-sm"
              data-testid="chip-package"
            >
              <BookOpen className="h-3.5 w-3.5 text-accent" />
              <span className="text-sm font-medium">{selectedPackage.name}</span>
              <button
                onClick={() => setStep(1)}
                className="text-xs text-primary underline underline-offset-2 hover:text-primary/80 transition-colors"
                data-testid="change-package"
              >
                Change
              </button>
            </div>
          )}
          {hadPreselectedOffering && selectedOffering && (
            <div
              className="flex items-center gap-2 bg-background px-3 py-1.5 rounded-full border border-border shadow-sm"
              data-testid="chip-cohort"
            >
              <Calendar className="h-3.5 w-3.5 text-primary" />
              <span className="text-sm font-medium">{selectedOfferingRow ? classWhen(selectedOfferingRow) : offeringDates(selectedOffering)}</span>
              <button
                onClick={() => setStep(2)}
                className="text-xs text-primary underline underline-offset-2 hover:text-primary/80 transition-colors"
                data-testid="change-cohort"
              >
                Change
              </button>
            </div>
          )}
        </div>
      )}

      {cartError && (
        <div className="mb-4 flex items-start gap-3 rounded-lg border border-destructive/30 bg-destructive/10 p-4" data-testid="cart-error">
          <AlertCircle className="h-5 w-5 text-destructive shrink-0 mt-0.5" />
          <p className="text-sm text-destructive">{cartError}</p>
        </div>
      )}

      <Card className="p-6 sm:p-8">
        <Fade step={step}>
          {step === 0 && (
            <LocationStep
              locations={locations || []}
              selectedId={selectedLocationId}
              onSelect={handleLocationSelect}
              onNext={() => {
                setPreselectedFromPackageLinkLocName(null);
                if (selectedPackageId && !packageClearedOnLocationChange.current) {
                  const pkg = packages?.find(p => p.id === selectedPackageId) || null;
                  setStep(isSimplePackage(pkg) ? 3 : 2);
                } else {
                  setStep(1);
                }
              }}
              selectedPackageId={selectedPackageId}
              packageLocations={schoolData?.packageLocations}
              selectedPackageName={packages?.find(p => p.id === selectedPackageId)?.name ?? null}
              preselectedFromPackageLinkLocName={preselectedFromPackageLinkLocName}
              preselectedFromPackageLinkLocId={preselectedFromPackageLinkLocName ? selectedLocationId : null}
              onDismissPreselectionBanner={() => setPreselectedFromPackageLinkLocName(null)}
              selectedPackage={selectedPackage}
            />
          )}
          {step === 1 && (
            <PackageStep
              packages={packages || []}
              locations={locations || []}
              audience={audience}
              selectedId={selectedPackageId}
              onSelect={(id) => { if (id !== selectedPackageId) { setSelectedOffering(null); clearCartState(); } setSelectedPackageId(id); setPackageClearedByLocation(null); }}
              onBack={() => setStep(0)}
              onNext={() => {
                const pkg = packages?.find(p => p.id === selectedPackageId) || null;
                setStep(isSimplePackage(pkg) ? 3 : 2);
              }}
              packageLocations={schoolData?.packageLocations}
              selectedLocationId={selectedLocationId}
              selectedLocationName={selectedLocation?.name ?? null}
              clearedAtLocationName={packageClearedByLocation}
              onGoToLocation={handleGoToLocation}
            />
          )}
          {step === 2 && (
            <OfferingsStep
              packageId={selectedPackageId}
              locationId={selectedLocationId}
              selectedOffering={selectedOffering}
              onSelect={(offering) => { setSelectedOffering(offering); clearCartState(); setHadPreselectedOffering(offering != null && preselectedOfferingIdRef.current === offering.id); }}
              onBack={() => setStep(1)}
              onNext={goToPayStep}
              requiresCohortSelection={selectedPackage?.requiresCohortSelection}
            />
          )}
          {step === 3 && (
            <SignupPayStep
              audience={audience}
              packages={packages || []}
              selectedPackage={selectedPackage}
              selectedLocation={selectedLocation}
              selectedOffering={isSimplePackage(selectedPackage) ? null : selectedOffering}
              highlightedSession={highlightedSession}
              cohortSessions={isSimplePackage(selectedPackage) ? undefined : cohortSessions}
              loadingCohortSessions={isSimplePackage(selectedPackage) ? false : loadingCohortSessions}
              cohortSessionsError={isSimplePackage(selectedPackage) ? false : cohortSessionsError}
              addedUpsellCents={addedUpsellCents}
              addedUpsellItems={addedUpsellItems}
              onUpsellChange={(cents, items) => { setAddedUpsellCents(cents); setAddedUpsellItems(items); }}
              paymentMethods={paymentMethods || null}
              paymentMethod={paymentMethod}
              onSelectMethod={setPaymentMethod}
              form={form}
              onBack={() => setStep(isSimplePackage(selectedPackage) ? 1 : 2)}
              onSubmit={handleSubmit}
              isSubmitting={enrollMutation.isPending || cartCreating}
              error={enrollError}
              cartId={cartId}
              hiddenProviders={hiddenProviders}
              feeUpdateNotice={feeUpdateNotice}
              onCreateCart={async () => {
                if (!selectedPackageId || cartId) return cartId ?? null;
                const pkg = packages?.find(p => p.id === selectedPackageId) || null;
                const offeringId = isSimplePackage(pkg) ? null : (selectedOffering?.id ?? null);
                return await createCartForPackage(selectedPackageId, offeringId, selectedLocationId);
              }}
              onCartCreated={(id) => setCartId(id)}
            />
          )}
        </Fade>
      </Card>
    </div>
  );
}
