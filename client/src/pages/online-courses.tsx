import { useRef, useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { Link, useSearch, useLocation as useWouterLocation } from "wouter";
import { IMAGES } from "@/content/images";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { useScrollReveal, useScrollRevealMany } from "@/hooks/use-scroll-reveal";
import { useLocationPreference } from "@/hooks/use-location-preference";
import { useSchool } from "@/hooks/use-school";
import { CoverImage } from "@/components/cover-image";
import { OnlineOptions } from "@/components/online-options";
import {
  Monitor, Mail, Clock, Users, Check, ArrowRight, Shield, BookOpen, CreditCard, MapPin, Globe,
} from "lucide-react";
import {
  formatPrice, getAgeLabel, getPackageAgeMin, getPackageAgeMax, getLanguageLabel, filterByLanguage, partitionByTier, getAudienceLabel, TIER_HEADINGS,
} from "@/lib/constants";
import type { PackageLanguage } from "@/lib/constants";
import type { Package, Location } from "@shared/schema";

const HOW_IT_WORKS = [
  {
    icon: CreditCard,
    title: "Enroll & Pay Online",
    description: "Choose your course, fill out your info, and pay securely. No office visit needed.",
  },
  {
    icon: Mail,
    title: "Receive Your Login",
    description: "Within 24 hours you'll receive email instructions to access your online course portal.",
  },
  {
    icon: Monitor,
    title: "Complete at Your Pace",
    description: "Study anytime, anywhere. Complete the required coursework on your own schedule.",
  },
  {
    icon: Shield,
    title: "Get Your Certificate",
    description: "Upon completion, receive your official TDLR-recognized certificate of completion.",
  },
];

export default function OnlineCoursesPage() {
  const { locationId, setLocationId } = useLocationPreference();
  const { data: locations } = useQuery<Location[]>({ queryKey: ["/api/locations"] });
  const { data: schoolData } = useSchool();
  const packageLocations = schoolData?.packageLocations ?? null;

  const search = useSearch();
  const [currentPath, navigate] = useWouterLocation();
  const langFilter = useMemo<PackageLanguage | null>(() => {
    const params = new URLSearchParams(search);
    const lang = params.get("lang");
    return (lang === "ENGLISH" || lang === "SPANISH") ? lang : null;
  }, [search]);
  const setLangFilter = (lang: PackageLanguage | null) => {
    const params = new URLSearchParams(search);
    if (lang) params.set("lang", lang);
    else params.delete("lang");
    const newSearch = params.toString();
    navigate(`${currentPath}${newSearch ? `?${newSearch}` : ""}`, { replace: true });
  };

  const queryKey = locationId ? ["/api/online-courses", { locationId }] : ["/api/online-courses"];
  const coursesUrl = locationId ? `/api/online-courses?locationId=${locationId}` : "/api/online-courses";

  const { data: onlineCourses, isLoading } = useQuery<Package[]>({
    queryKey,
    queryFn: async () => {
      const r = await fetch(coursesUrl);
      if (!r.ok) throw new Error(`Failed to fetch online courses (${r.status})`);
      return r.json();
    },
  });

  const heroRef = useScrollReveal();
  const howItWorksRef = useRef<HTMLDivElement>(null);
  const cardsRef = useRef<HTMLDivElement>(null);
  const trustRef = useScrollReveal();

  useScrollRevealMany(howItWorksRef, ".reveal");
  useScrollRevealMany(cardsRef, ".reveal", undefined, [onlineCourses]);

  const filteredCourses = filterByLanguage(onlineCourses ?? [], langFilter);

  // Nothing in the online catalog yet: show the courses the office sells by phone.
  if (!isLoading && (onlineCourses ?? []).length === 0) return <OnlineOptions />;

  return (
    <div data-testid="page-online-courses">
      <section className="relative py-20 md:py-28 overflow-hidden" data-testid="section-online-courses-hero">
        <div
          className="absolute inset-0 bg-cover bg-center"
          style={{ backgroundImage: `url('${IMAGES.onlineCourses}')` }}
        />
        <div className="absolute inset-0 bg-gradient-to-r from-primary/85 via-primary/70 to-primary/40" />
        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl animate-fade-in-up" ref={heroRef}>
            <Badge variant="secondary" className="mb-4 no-default-active-elevate" data-testid="badge-online-label">
              <Monitor className="h-3 w-3 mr-1" /> 100% Online
            </Badge>
            <h1 className="text-3xl md:text-5xl font-bold font-heading text-white mb-4" data-testid="text-online-heading">
              Online Driver Education Courses
            </h1>
            <p className="text-lg text-white/75 leading-relaxed">
              Complete your driver education entirely online — on your schedule, from any device. We purchase your course access and create your enrollment record so everything is official and TDLR-recognized.
            </p>
          </div>
        </div>
      </section>

      <section className="py-14 md:py-20 bg-card" data-testid="section-how-it-works">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-10">
            <h2 className="text-2xl md:text-3xl font-bold font-heading text-foreground mb-3" data-testid="text-how-it-works-heading">
              How It Works
            </h2>
            <p className="text-muted-foreground max-w-xl mx-auto text-sm">
              When you enroll in an online course through DFW Driving School, we purchase your course access from our partner academy on your behalf. You receive login credentials by email after payment is confirmed.
            </p>
          </div>
          <div ref={howItWorksRef} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {HOW_IT_WORKS.map((step, i) => (
              <Card
                key={step.title}
                className="reveal p-6 text-center hover-elevate"
                style={{ transitionDelay: `${i * 80}ms` }}
                data-testid={`card-how-${i}`}
              >
                <div className="inline-flex items-center justify-center w-12 h-12 rounded-md bg-gradient-to-br from-primary/20 to-accent/20 mb-3">
                  <step.icon className="h-6 w-6 text-primary" />
                </div>
                <div className="w-6 h-6 rounded-full bg-primary text-primary-foreground text-xs font-bold flex items-center justify-center mx-auto mb-3">
                  {i + 1}
                </div>
                <h3 className="font-semibold text-foreground mb-2 text-sm">{step.title}</h3>
                <p className="text-xs text-muted-foreground leading-relaxed">{step.description}</p>
              </Card>
            ))}
          </div>
        </div>
      </section>

      <section className="py-16 md:py-20" data-testid="section-course-listing">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-10">
            <Badge variant="outline" className="mb-3 no-default-active-elevate">
              <BookOpen className="h-3 w-3 mr-1" /> Available Courses
            </Badge>
            <h2 className="text-2xl md:text-3xl font-bold font-heading text-foreground mb-3" data-testid="text-courses-heading">
              Online Course Catalog
            </h2>
            <p className="text-muted-foreground max-w-xl mx-auto text-sm">
              All courses are delivered entirely online through our partner academy and are officially recognized by TDLR.
            </p>
          </div>

          {locations && locations.length > 1 && (
            <div className="flex flex-col items-center mb-6" data-testid="location-picker-courses">
              <div className="flex items-center gap-2 mb-3">
                <MapPin className="h-4 w-4 text-muted-foreground" />
                <span className="text-sm font-medium text-muted-foreground">Filter by location</span>
              </div>
              <div className="flex gap-2 flex-wrap justify-center">
                <button
                  onClick={() => setLocationId(null)}
                  className={`px-3.5 py-1.5 rounded-full text-sm font-medium border transition-colors ${
                    locationId === null
                      ? "bg-primary text-primary-foreground border-primary"
                      : "bg-background text-muted-foreground border-border hover:border-primary hover:text-foreground"
                  }`}
                  data-testid="oc-location-all"
                >
                  All Locations
                </button>
                {locations.map((loc) => (
                  <button
                    key={loc.id}
                    onClick={() => setLocationId(loc.id)}
                    className={`px-3.5 py-1.5 rounded-full text-sm font-medium border transition-colors ${
                      locationId === loc.id
                        ? "bg-primary text-primary-foreground border-primary"
                        : "bg-background text-muted-foreground border-border hover:border-primary hover:text-foreground"
                    }`}
                    data-testid={`oc-location-btn-${loc.id}`}
                  >
                    {loc.name}
                  </button>
                ))}
              </div>
            </div>
          )}

          <div className="flex flex-col items-center mb-8" data-testid="select-language-filter">
            <div className="flex items-center gap-2 mb-3">
              <Globe className="h-4 w-4 text-muted-foreground" />
              <span className="text-sm font-medium text-muted-foreground">Filter by language</span>
            </div>
            <div className="flex gap-2 flex-wrap justify-center">
              {([null, "ENGLISH", "SPANISH"] as (PackageLanguage | null)[]).map((lang) => (
                <button
                  key={lang ?? "all"}
                  onClick={() => setLangFilter(lang)}
                  className={`px-3.5 py-1.5 rounded-full text-sm font-medium border transition-colors ${
                    langFilter === lang
                      ? "bg-primary text-primary-foreground border-primary"
                      : "bg-background text-muted-foreground border-border hover:border-primary hover:text-foreground"
                  }`}
                  data-testid={`oc-lang-btn-${lang ?? "all"}`}
                >
                  {lang === null ? "All" : getLanguageLabel(lang)}
                </button>
              ))}
            </div>
          </div>

          {isLoading ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {[1, 2, 3].map(i => (
                <Skeleton key={i} className="h-72 rounded-md" />
              ))}
            </div>
          ) : (onlineCourses ?? []).length === 0 ? (
            <div className="text-center py-16" data-testid="empty-online-courses">
              <div className="inline-flex items-center justify-center w-16 h-16 rounded-md bg-muted mb-4">
                <Monitor className="h-8 w-8 text-muted-foreground" />
              </div>
              <h3 className="text-lg font-semibold text-foreground mb-2">No Online Courses Currently Available</h3>
              <p className="text-muted-foreground mb-6 max-w-md mx-auto text-sm">
                We're working on bringing online courses to this portal. In the meantime, check out our in-person programs.
              </p>
              <div className="flex flex-col sm:flex-row gap-3 justify-center">
                <Link href="/teen">
                  <Button variant="outline" data-testid="button-empty-teen">Teen Programs</Button>
                </Link>
                <Link href="/adult">
                  <Button data-testid="button-empty-adult">
                    Adult Programs <ArrowRight className="ml-2 h-4 w-4" />
                  </Button>
                </Link>
              </div>
            </div>
          ) : filteredCourses.length === 0 ? (
            <div className="text-center py-16" data-testid="empty-online-courses-filter">
              <div className="inline-flex items-center justify-center w-16 h-16 rounded-md bg-muted mb-4">
                <Globe className="h-8 w-8 text-muted-foreground" />
              </div>
              <h3 className="text-lg font-semibold text-foreground mb-2">No courses available in the selected language</h3>
              <p className="text-muted-foreground mb-6 max-w-md mx-auto text-sm">
                Try selecting "All" to see every available course.
              </p>
              <button
                onClick={() => setLangFilter(null)}
                className="px-4 py-2 rounded-full text-sm font-medium border bg-primary text-primary-foreground border-primary"
                data-testid="button-filter-reset"
              >
                View All Courses
              </button>
            </div>
          ) : (
            <div ref={cardsRef}>
            {(() => {
              const { primary: primaryCourses, auxiliary: auxiliaryCourses } = partitionByTier(filteredCourses);
              const renderCourseCard = (course: Package, i: number) => {
                const ageLabel = getAgeLabel(getPackageAgeMin(course), getPackageAgeMax(course));
                const features = course.features || [];
                const pkgLocationIds = packageLocations ? packageLocations[String(course.id)] : null;
                const isLocationRestricted = pkgLocationIds && pkgLocationIds.length > 0;
                const notAtLocation = locationId !== null && isLocationRestricted && !pkgLocationIds!.includes(locationId);
                const availableAtNames = isLocationRestricted && !notAtLocation
                  ? pkgLocationIds!.map(lid => (locations ?? []).find(l => l.id === lid)?.name).filter(Boolean).join(", ")
                  : null;
                return (
                  <Card
                    key={course.id}
                    className="reveal p-0 flex flex-col hover-elevate overflow-hidden"
                    style={{ transitionDelay: `${i * 100}ms` }}
                    data-testid={`card-course-${course.id}`}
                  >
                    <CoverImage
                      src={course.imageUrl}
                      alt={course.name}
                      data-testid={`img-course-cover-${course.id}`}
                    >
                      <div className="absolute top-2 left-2">
                        <Badge variant="secondary" className="bg-black/50 text-white border-0 backdrop-blur-sm text-[10px] no-default-active-elevate" data-testid={`badge-language-${course.id}`}>
                          <Globe className="h-2.5 w-2.5 mr-1" />
                          {getLanguageLabel(course.language)}
                        </Badge>
                      </div>
                    </CoverImage>
                    <div className="h-1.5 bg-gradient-to-r from-primary to-accent" />
                    <div className="p-6 flex-1 flex flex-col">
                      <div className="flex items-start justify-between gap-2 mb-3 flex-wrap">
                        <h3 className="text-lg font-semibold font-heading text-foreground leading-snug">{course.name}</h3>
                        <div className="flex flex-col gap-1 items-end shrink-0">
                          {getAudienceLabel(course.audience) && (
                            <Badge variant="outline" className="no-default-active-elevate text-[10px]" data-testid={`badge-audience-${course.id}`}>
                              {getAudienceLabel(course.audience)}
                            </Badge>
                          )}
                          <Badge className="no-default-active-elevate" data-testid={`badge-online-${course.id}`}>
                            <Monitor className="h-3 w-3 mr-1" /> 100% Online
                          </Badge>
                          {notAtLocation && (
                            <Badge variant="secondary" className="no-default-active-elevate text-[10px]" data-testid={`badge-oc-not-at-loc-${course.id}`}>
                              Not at this location
                            </Badge>
                          )}
                          {availableAtNames && !notAtLocation && (
                            <Badge variant="secondary" className="bg-primary/80 text-primary-foreground no-default-active-elevate text-[10px]" data-testid={`badge-oc-available-at-${course.id}`}>
                              <MapPin className="h-2.5 w-2.5 mr-1" /> Available at {availableAtNames}
                            </Badge>
                          )}
                        </div>
                      </div>

                      {course.description && (
                        <p className="text-sm text-muted-foreground mb-4 leading-relaxed">{course.description}</p>
                      )}

                      <p className="text-3xl font-bold text-primary mb-4" data-testid={`text-price-${course.id}`}>
                        {formatPrice(course.price)}
                      </p>

                      <div className="flex flex-wrap gap-3 mb-4 text-sm">
                        {course.classroomHoursRequired > 0 && (
                          <div className="flex items-center gap-1.5 text-muted-foreground" data-testid={`text-hours-${course.id}`}>
                            <Clock className="h-4 w-4 text-primary" />
                            <span>{course.classroomHoursRequired} hrs coursework</span>
                          </div>
                        )}
                        <div className="flex items-center gap-1.5 text-muted-foreground" data-testid={`text-age-${course.id}`}>
                          <Users className="h-4 w-4 text-primary" />
                          <span>{ageLabel}</span>
                        </div>
                      </div>

                      {features.length > 0 && (
                        <ul className="space-y-1.5 mb-5 flex-1" data-testid={`list-features-${course.id}`}>
                          {features.slice(0, 4).map((feat, fi) => (
                            <li key={fi} className="flex items-start gap-2 text-sm text-foreground">
                              <Check className="h-3.5 w-3.5 text-green-600 dark:text-green-400 shrink-0 mt-0.5" />
                              <span>{feat}</span>
                            </li>
                          ))}
                          {features.length > 4 && (
                            <li className="text-xs text-muted-foreground pl-5">+{features.length - 4} more included</li>
                          )}
                        </ul>
                      )}

                      {features.length === 0 && <div className="flex-1" />}

                      {locations && locations.length > 1 && (
                        <div className="mb-5 pt-4 border-t border-border" data-testid={`section-locations-${course.id}`}>
                          <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-2 flex items-center gap-1">
                            <MapPin className="h-3.5 w-3.5" />
                            Available At
                          </p>
                          {isLocationRestricted ? (
                            <div className="flex flex-wrap gap-1.5" data-testid={`list-locations-${course.id}`}>
                              {pkgLocationIds!.map((lid) => {
                                const loc = (locations ?? []).find((l) => l.id === lid);
                                return loc ? (
                                  <span
                                    key={lid}
                                    className="inline-flex items-center text-xs px-2 py-0.5 rounded-full bg-primary/10 text-primary font-medium"
                                    data-testid={`tag-location-${course.id}-${lid}`}
                                  >
                                    {loc.name}
                                  </span>
                                ) : null;
                              })}
                            </div>
                          ) : (
                            <span
                              className="inline-flex items-center text-xs px-2 py-0.5 rounded-full bg-primary/10 text-primary font-medium"
                              data-testid={`tag-location-all-${course.id}`}
                            >
                              All locations
                            </span>
                          )}
                        </div>
                      )}

                      <Link href={locationId ? `/online-courses/enroll?packageId=${course.id}&locationId=${locationId}` : `/online-courses/enroll?packageId=${course.id}`}>
                        <Button className="w-full mt-2" data-testid={`button-enroll-${course.id}`}>
                          Enroll Now <ArrowRight className="ml-2 h-4 w-4" />
                        </Button>
                      </Link>
                    </div>
                  </Card>
                );
              };
              return (
                <div className="space-y-12">
                  {primaryCourses.length > 0 && (
                    <section data-testid="tier-section-primary">
                      {auxiliaryCourses.length > 0 && (
                        <div className="mb-5">
                          <h2 className="text-xl font-bold font-heading text-foreground" data-testid="tier-heading-primary">{TIER_HEADINGS.primary.title}</h2>
                        </div>
                      )}
                      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                        {primaryCourses.map((course, i) => renderCourseCard(course, i))}
                      </div>
                    </section>
                  )}
                  {auxiliaryCourses.length > 0 && (
                    <section data-testid="tier-section-auxiliary">
                      <div className="mb-5">
                        <h2 className="text-xl font-bold font-heading text-foreground" data-testid="tier-heading-auxiliary">{TIER_HEADINGS.auxiliary.title}</h2>
                        {TIER_HEADINGS.auxiliary.subtitle && (
                          <p className="text-sm text-muted-foreground mt-1">{TIER_HEADINGS.auxiliary.subtitle}</p>
                        )}
                      </div>
                      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                        {auxiliaryCourses.map((course, i) => renderCourseCard(course, i))}
                      </div>
                    </section>
                  )}
                </div>
              );
            })()}
            </div>
          )}
        </div>
      </section>

      <section className="py-14 md:py-20 bg-card" data-testid="section-online-trust" ref={trustRef}>
        <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <div className="inline-flex items-center justify-center w-14 h-14 rounded-md bg-primary/10 mb-5">
            <Shield className="h-7 w-7 text-primary" />
          </div>
          <h2 className="text-xl md:text-2xl font-bold font-heading text-foreground mb-3">
            Official &amp; TDLR Recognized
          </h2>
          <p className="text-muted-foreground text-sm leading-relaxed max-w-xl mx-auto mb-6">
            All online courses offered through DFW Driving School are delivered by an approved provider and recognized by the Texas Department of Licensing and Regulation. Your completion certificate will be accepted at any Texas DPS office.
          </p>
          <Link href="/contact">
            <Button variant="outline" data-testid="button-online-contact">
              Have Questions? Contact Us
            </Button>
          </Link>
        </div>
      </section>
    </div>
  );
}
