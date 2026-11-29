import { useRef, useState, useEffect } from "react";
import { Link } from "wouter";
import { useQuery } from "@tanstack/react-query";
import { useSchool } from "@/hooks/use-school";
import { useScrollRevealMany } from "@/hooks/use-scroll-reveal";
import { useActiveLocationId, withLocation } from "@/hooks/use-location-preference";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Shield, Calendar, GraduationCap, MapPin, ArrowRight, CheckCircle, ClipboardList, UserPlus, Car, Award, Star, Tag, Users, BookOpen, UserCheck, ArrowUpRight, ChevronDown } from "lucide-react";
import { FALLBACK_SCHOOL_NAME, TAGLINE, FEATURES, formatPrice } from "@/lib/constants";
import { useClassSchedule, enrollHref, locationLabel } from "@/lib/schedule";
import { trackSelectClass } from "@/lib/analytics";
import type { Location, Promotion } from "@shared/schema";
import { LocationPackageTabs } from "@/components/location-package-tabs";
import { LocationPhonesInline } from "@/components/location-phones";
import CarAllAgesImg from "@assets/CarAllAges_1778969605854.webp";
import DrivingLessonsImg from "@assets/DrivingLessons_1778969605854.webp";

const ICON_MAP = {
  Shield,
  Calendar,
  GraduationCap,
} as const;


const HERO_IMAGES = [
  { url: "1568605117036-5fe5e7bab0b7", alt: "Car on open road" },
  { url: "1544636331-e26879cd4d9b", alt: "Student driving lesson" },
  { url: "1558618666-fcd25c85cd64", alt: "Texas sunset highway" },
  { url: "1503376780353-7e6692767b70", alt: "Car interior view" },
];

interface ApiTestimonial {
  id: number;
  name: string;
  rating: number;
  quote: string;
  role?: string | null;
  location?: string | null;
}

interface DisplayTestimonial {
  name: string;
  role: string;
  location: string;
  rating: number;
  quote: string;
}

interface PromotionCard {
  id: number;
  headline: string;
  detail: string | null;
  badge: string | null;
  locationName: string;
}

function mapPromotion(p: Promotion): PromotionCard {
  return {
    id: p.id,
    headline: p.name,
    detail: p.description ?? null,
    badge: p.badge ?? null,
    locationName: p.locationName || "School-wide",
  };
}

function HeroSection({ schoolName, locations }: { schoolName: string; locations: Location[] }) {
  const [activeSlide, setActiveSlide] = useState(0);
  const [activeSpecial, setActiveSpecial] = useState(0);
  const [activeTestimonial, setActiveTestimonial] = useState(0);

  const { data: allPromotions, isLoading: loadingPromos, isError: promoError } = useQuery<Promotion[]>({
    queryKey: ["/api/promotions"],
  });

  const { data: apiTestimonials } = useQuery<ApiTestimonial[]>({
    queryKey: ["/api/testimonials"],
  });

  const displayTestimonials: DisplayTestimonial[] = (apiTestimonials && apiTestimonials.length > 0)
    ? apiTestimonials.map((t) => ({
        name: t.name,
        role: t.role ?? "Student",
        location: t.location ?? "",
        rating: Math.min(5, Math.max(1, t.rating)),
        quote: t.quote,
      }))
    : TESTIMONIALS;

  const now = new Date();
  const promotions: PromotionCard[] = promoError
    ? []
    : (allPromotions ?? []).filter(p => {
        if (!p.active) return false;
        if (p.validUntil && new Date(p.validUntil) < now) return false;
        if (p.validFrom && new Date(p.validFrom) > now) return false;
        return true;
      }).map(p => mapPromotion(p));

  useEffect(() => {
    const timer = setInterval(() => {
      setActiveSlide((prev) => (prev + 1) % HERO_IMAGES.length);
    }, 11000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    if (promotions.length === 0) return;
    const timer = setInterval(() => {
      setActiveSpecial((prev) => (prev + 1) % promotions.length);
    }, 4500);
    return () => clearInterval(timer);
  }, [promotions.length]);

  useEffect(() => {
    const len = displayTestimonials.length;
    if (len === 0) return;
    const timer = setInterval(() => {
      setActiveTestimonial((prev) => (prev + 1) % len);
    }, 4000);
    return () => clearInterval(timer);
  }, [displayTestimonials.length]);

  const safeIndex = promotions.length > 0 ? activeSpecial % promotions.length : 0;
  const currentSpecial = promotions[safeIndex] ?? null;
  const showSpecialsCard = !promoError && (loadingPromos || promotions.length > 0);

  return (
    <section className="relative min-h-[544px] md:min-h-[629px] flex flex-col overflow-hidden" data-testid="section-hero">
      {HERO_IMAGES.map((img, i) => (
        <div
          key={img.url}
          className="absolute inset-0 bg-cover bg-center bg-no-repeat"
          style={{
            backgroundImage: `url('https://images.unsplash.com/photo-${img.url}?w=1920&q=80&auto=format&fit=crop')`,
            opacity: i === activeSlide ? 1 : 0,
            transform: i === activeSlide ? "scale(1.04)" : "scale(1)",
            transition: "opacity 1.2s ease-in-out, transform 6s ease-out",
          }}
          aria-hidden={i !== activeSlide}
        />
      ))}
      <div className="absolute inset-0 bg-gradient-to-br from-black/75 via-black/50 to-black/70" />

      <div className="relative z-10 flex-1 flex flex-col justify-center max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 md:py-8 w-full">
        <div className="grid gap-4 items-stretch w-full grid-cols-1 lg:grid-cols-5">

          {/* LEFT COLUMN: school info at top, spacer, buttons + location tiles pinned to bottom */}
          <div className="lg:col-span-3 flex flex-col items-center text-center">
            <h1
              className="text-3xl md:text-4xl lg:text-5xl font-heading font-bold text-white mb-2 leading-tight opacity-0 animate-fade-in-up"
              data-testid="text-hero-title"
            >
              {schoolName}
            </h1>
            <Badge
              variant="secondary"
              className="mb-2 bg-white/15 text-white border-white/25 opacity-0 animate-fade-in-up"
              style={{ animationDelay: "0.15s" }}
              data-testid="badge-tdlr"
            >
              <Shield className="h-3 w-3 mr-1" /> TDLR Certified
            </Badge>
            {/* Spacer above tagline — equal to spacer below — centers it */}
            <div className="flex-1" />

            <p
              className="text-xl md:text-2xl text-white font-heading font-bold leading-tight mb-1 opacity-0 animate-fade-in-up"
              style={{ animationDelay: "0.3s" }}
              data-testid="text-tagline"
            >
              {TAGLINE}
            </p>

            {/* Spacer pushes buttons + tiles to the bottom */}
            <div className="flex-1" />

            {/* CTA buttons */}
            <div
              className="flex flex-wrap gap-3 justify-center opacity-0 animate-fade-in-up mt-4"
              style={{ animationDelay: "0.45s" }}
            >
              <Link href="/teen">
                <Button size="lg" className="bg-primary text-primary-foreground font-bold text-lg px-8 tracking-widest uppercase" data-testid="button-hero-teens">
                  Teens
                </Button>
              </Link>
              <Link href="/adult">
                <Button size="lg" className="bg-primary text-primary-foreground font-bold text-lg px-8 tracking-widest uppercase" data-testid="button-hero-adults">
                  Adults
                </Button>
              </Link>
              <Link href="/road-test">
                <Button size="lg" className="bg-primary text-primary-foreground font-bold text-lg px-8 tracking-widest uppercase" data-testid="button-hero-road-test">
                  Road Test
                </Button>
              </Link>
              <Link href="/contact">
                <Button size="lg" variant="outline" className="border-white text-white hover:bg-white hover:text-gray-900 font-bold text-lg px-8 tracking-widest uppercase bg-transparent" data-testid="button-hero-contact">
                  Contact Us
                </Button>
              </Link>
            </div>

            {/* Location tiles — below buttons */}
            {locations.length > 0 && (
              <div
                className="flex flex-wrap justify-center gap-2 mt-4 opacity-0 animate-fade-in-up"
                style={{ animationDelay: "0.6s" }}
              >
                {locations.map((loc) => (
                  <Link key={loc.id} href="/locations">
                    <div
                      className="flex items-center gap-2.5 bg-black/35 backdrop-blur-sm border border-primary/70 rounded-xl px-3.5 py-2.5 cursor-pointer hover:bg-black/50 hover:border-primary transition-colors"
                      data-testid={`tile-location-${loc.id}`}
                    >
                      <MapPin className="h-4 w-4 text-white/70 shrink-0" />
                      <div className="text-left">
                        <p className="text-sm text-white/90 font-medium leading-none">{loc.name}</p>
                        <p className="text-xs text-white/55 mt-0.5">{loc.city}, {loc.state}</p>
                      </div>
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </div>

          {/* RIGHT COLUMN: Promotions card + Testimonial carousel stacked */}
          <div
            className="hidden lg:flex lg:col-span-2 flex-col gap-3 opacity-0 animate-fade-in-up"
            style={{ animationDelay: "0.75s" }}
          >
            {/* Promotions card */}
            {showSpecialsCard && (
              <div className="relative bg-black/35 backdrop-blur-md border border-white/20 rounded-xl p-4 shadow-2xl overflow-hidden" data-testid="card-location-specials">
                <div className="absolute -top-6 -right-6 w-24 h-24 bg-primary/40 rounded-full blur-2xl pointer-events-none" />
                <div className="absolute -bottom-4 -left-4 w-20 h-20 bg-accent/30 rounded-full blur-xl pointer-events-none" />
                <div className="relative">
                  <div className="flex items-center gap-2 mb-3">
                    <div className="flex items-center justify-center w-6 h-6 rounded-full bg-accent text-white">
                      <Star className="h-3 w-3 fill-white" />
                    </div>
                    <span className="text-white font-semibold text-xs uppercase tracking-widest">Current Promotions</span>
                  </div>

                  {loadingPromos ? (
                    <div className="space-y-2 mb-3">
                      <Skeleton className="h-8 w-8 rounded-lg bg-white/20" />
                      <Skeleton className="h-3 w-3/4 bg-white/20" />
                      <Skeleton className="h-5 w-full bg-white/20" />
                      <Skeleton className="h-8 w-full bg-white/20" />
                    </div>
                  ) : currentSpecial ? (
                    <div key={safeIndex} className="animate-fade-in-up">
                      <div className="flex items-start gap-2 mb-2">
                        <div className="flex items-center justify-center w-8 h-8 rounded-lg bg-primary/60 text-white shrink-0">
                          <Tag className="h-4 w-4" />
                        </div>
                        <div>
                          <p className="text-white/55 text-xs font-medium mb-0 uppercase tracking-wide">
                            {currentSpecial.locationName}
                          </p>
                          <h3 className="text-white font-bold text-base leading-tight">{currentSpecial.headline}</h3>
                        </div>
                      </div>
                      {currentSpecial.detail && (
                        <p className="text-white/80 text-xs leading-relaxed mb-3 line-clamp-2">{currentSpecial.detail}</p>
                      )}
                      <div className="flex items-center justify-between gap-2">
                        {currentSpecial.badge && (
                          <Badge className="bg-accent/90 text-white border-0 font-semibold px-2 text-xs" data-testid={`badge-special-${safeIndex}`}>
                            {currentSpecial.badge}
                          </Badge>
                        )}
                        <Link href="/enroll">
                          <Button size="sm" className="bg-white text-primary font-bold h-7 px-3 text-xs hover:bg-white/90 ml-auto" data-testid="button-special-claim">
                            Claim Offer <ArrowRight className="ml-1 h-3 w-3" />
                          </Button>
                        </Link>
                      </div>
                    </div>
                  ) : null}

                  {!loadingPromos && promotions.length >= 1 && (
                    <div className="flex items-center gap-1.5 mt-3 pt-3 border-t border-white/15">
                      {promotions.length > 1 && promotions.map((_, i) => (
                        <button
                          key={i}
                          onClick={() => setActiveSpecial(i)}
                          className={`h-1 rounded-full transition-all duration-400 ${
                            i === safeIndex ? "bg-white w-5" : "bg-white/35 w-1.5"
                          }`}
                          aria-label={`Promotion ${i + 1}`}
                          data-testid={`dot-special-${i}`}
                        />
                      ))}
                      <span className="ml-auto text-white/45 text-xs tabular-nums">{safeIndex + 1} / {promotions.length}</span>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* Testimonial carousel */}
            {displayTestimonials.length > 0 && (() => {
              const safeT = activeTestimonial % displayTestimonials.length;
              const t = displayTestimonials[safeT];
              return (
                <div className="bg-black/35 backdrop-blur-sm border border-white/15 rounded-xl p-4" data-testid="card-testimonial-carousel">
                  <div className="flex items-center gap-0.5 mb-3">
                    {Array.from({ length: t.rating }).map((_, s) => (
                      <Star key={s} className="h-3 w-3 fill-white text-white" />
                    ))}
                  </div>
                  <p
                    key={safeT}
                    className="text-sm text-white/85 leading-snug line-clamp-2 mb-2 animate-fade-in-up"
                    data-testid="text-testimonial-quote"
                  >
                    "{t.quote}"
                  </p>
                  <p className="text-xs font-semibold text-white leading-none" data-testid="text-testimonial-name">
                    {t.name}
                  </p>
                  {(t.role || t.location) && (
                    <p className="text-[10px] text-white/55 mt-0.5">
                      {[t.role, t.location].filter(Boolean).join(" · ")}
                    </p>
                  )}
                  <div className="flex items-center justify-between gap-2 mt-3 pt-3 border-t border-white/15">
                    <div className="flex items-center gap-1.5">
                      {displayTestimonials.map((_, i) => (
                        <button
                          key={i}
                          onClick={() => setActiveTestimonial(i)}
                          className={`h-1 rounded-full transition-all duration-400 ${
                            i === safeT ? "bg-white w-5" : "bg-white/35 w-1.5"
                          }`}
                          aria-label={`Testimonial ${i + 1}`}
                          data-testid={`dot-testimonial-${i}`}
                        />
                      ))}
                    </div>
                    <Link href="/testimonials">
                      <Button size="sm" className="bg-white text-primary font-bold h-7 px-3 text-xs hover:bg-white/90" data-testid="button-share-testimonial">
                        Share Your Experience <ArrowUpRight className="ml-1 h-3 w-3" />
                      </Button>
                    </Link>
                  </div>
                </div>
              );
            })()}

          </div>
        </div>
      </div>

      {/* Carousel dots + scroll chevron */}
      <div className="relative z-10 flex flex-col items-center gap-2 pb-4">
        <div className="flex items-center gap-2" data-testid="carousel-dots">
          {HERO_IMAGES.map((_, i) => (
            <button
              key={i}
              onClick={() => setActiveSlide(i)}
              className={`h-1.5 rounded-full transition-all duration-400 ${
                i === activeSlide ? "bg-white w-7" : "bg-white/40 w-2"
              }`}
              aria-label={`Slide ${i + 1}`}
              data-testid={`dot-slide-${i}`}
            />
          ))}
        </div>
        <button
          onClick={() => {
            const el = document.getElementById("features");
            if (el) el.scrollIntoView({ behavior: "smooth" });
          }}
          className="text-white/60 animate-float focus:outline-none"
          aria-label="Scroll down"
          data-testid="button-scroll-down"
        >
          <ChevronDown className="h-8 w-8" />
        </button>
      </div>
    </section>
  );
}


function FeaturesSection() {
  const containerRef = useRef<HTMLDivElement>(null);
  useScrollRevealMany(containerRef, ".reveal");

  return (
    <section id="features" className="relative py-10 md:py-14 overflow-hidden" data-testid="section-features">
      <div
        className="absolute inset-0 bg-cover bg-center bg-no-repeat transition-transform duration-[8000ms] hover:scale-105"
        style={{
          backgroundImage: `url('${CarAllAgesImg}')`,
        }}
      />
      <div className="absolute inset-0 bg-gradient-to-b from-background/95 via-background/80 to-background/95" />
      
      <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8" ref={containerRef}>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {FEATURES.map((feature, i) => {
            const Icon = ICON_MAP[feature.icon];
            return (
              <Card
                key={i}
                className="reveal p-5 hover-elevate bg-card/50 backdrop-blur-sm border-primary/10"
                style={{ transitionDelay: `${i * 150}ms` }}
                data-testid={`card-feature-${i}`}
              >
                <div className="flex items-center gap-2 mb-2">
                  <Icon className="h-5 w-5 text-primary shrink-0" />
                  <h3 className="font-bold text-foreground text-xl leading-tight">{feature.title}</h3>
                </div>
                <p className="text-muted-foreground leading-relaxed">{feature.description}</p>
              </Card>
            );
          })}
        </div>
      </div>
    </section>
  );
}

const HOW_IT_WORKS_STEPS = [
  { icon: ClipboardList, title: "Choose a Package", description: "Browse our TDLR-approved packages and pick the one that fits your age and goals." },
  { icon: UserPlus, title: "Register Online", description: "Complete your enrollment in minutes with our simple online registration form." },
  { icon: Car, title: "Attend Classes & Drive", description: "Join classroom sessions and get behind-the-wheel training with expert instructors." },
  { icon: Award, title: "Get Your License", description: "Complete the program, pass your test, and hit the road as a confident, licensed driver." },
];

function HowItWorksSection() {
  const containerRef = useRef<HTMLDivElement>(null);
  useScrollRevealMany(containerRef, ".reveal");

  return (
    <section className="py-16 md:py-24 bg-card overflow-hidden" data-testid="section-how-it-works">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8" ref={containerRef}>
        <div className="text-center mb-16 reveal">
          <h2 className="text-3xl md:text-4xl font-bold text-foreground mb-4 font-heading" data-testid="text-how-it-works">
            How It Works
          </h2>
          <p className="text-muted-foreground max-w-2xl mx-auto text-lg">
            Getting your Texas driver's license is simple with our step-by-step process.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-stretch">
          <div className="space-y-8">
            {HOW_IT_WORKS_STEPS.map((step, i) => {
              const Icon = step.icon;
              return (
                <div
                  key={i}
                  className="reveal flex gap-6 items-start"
                  style={{ transitionDelay: `${i * 150}ms` }}
                  data-testid={`step-how-it-works-${i}`}
                >
                  <div className="relative shrink-0 mt-1">
                    <div className="w-12 h-12 rounded-xl bg-primary flex items-center justify-center text-primary-foreground shadow-lg shadow-primary/20">
                      <Icon className="h-6 w-6" />
                    </div>
                    <div className="absolute -top-2 -right-2 w-6 h-6 rounded-full bg-accent text-accent-foreground text-[10px] font-bold flex items-center justify-center border-2 border-card" data-testid={`badge-step-${i}`}>
                      {i + 1}
                    </div>
                  </div>
                  <div>
                    <h3 className="font-bold text-foreground text-xl mb-2">{step.title}</h3>
                    <p className="text-muted-foreground leading-relaxed">{step.description}</p>
                  </div>
                </div>
              );
            })}
          </div>

          <div className="reveal relative lg:h-auto min-h-[400px]" style={{ transitionDelay: "400ms" }}>
            <div className="lg:hidden h-56 w-full mb-8">
              <img
                src={DrivingLessonsImg}
                alt="Driving instructor with student"
                className="w-full h-full object-cover rounded-2xl shadow-xl"
              />
            </div>
            <div className="hidden lg:block h-full w-full">
              <img
                src={DrivingLessonsImg}
                alt="Driving instructor with student"
                className="w-full h-full object-cover rounded-2xl shadow-2xl transition-transform duration-[8000ms] hover:scale-105"
              />
              <div className="absolute inset-0 rounded-2xl ring-1 ring-inset ring-black/10" />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

// The next few upcoming classes, straight from the schedule (C1). Hidden when
// there's nothing to show so the page never renders an empty block.
function NextClassesSection() {
  const { data: rows } = useClassSchedule();
  const next = (rows ?? []).filter((r) => r.availability !== "FULL").slice(0, 5);
  if (next.length === 0) return null;
  return (
    <section className="py-12 md:py-16 bg-muted/40" data-testid="section-next-classes">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-end justify-between gap-3 mb-6">
          <div>
            <h2 className="text-2xl md:text-3xl font-bold text-foreground">Upcoming Classes</h2>
            <p className="text-muted-foreground">Pick a date and enroll online.</p>
          </div>
          <Link href="/schedule">
            <Button variant="outline" data-testid="link-full-schedule">Full schedule <ArrowRight className="ml-2 h-4 w-4" /></Button>
          </Link>
        </div>
        <div className="divide-y rounded-lg border bg-card">
          {next.map((row) => (
            <div key={row.offeringId} className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center" data-testid={`row-next-class-${row.offeringId}`}>
              <div className="flex-1 min-w-0">
                <p className="font-semibold text-foreground">{row.packageName}</p>
                <p className="text-sm text-muted-foreground">
                  {row.dateRange}{row.scheduleSummary ? ` · ${row.scheduleSummary}` : ""} · {locationLabel(row)}
                </p>
              </div>
              <div className="flex items-center justify-between gap-4 sm:justify-end">
                <span className="font-semibold text-foreground">{formatPrice(row.priceCents)}</span>
                <Link href={enrollHref(row)} onClick={() => trackSelectClass(row, "home")}>
                  <Button size="sm" data-testid={`button-next-enroll-${row.offeringId}`}>Enroll Now</Button>
                </Link>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

function PackagesSection() {
  return (
    <section className="py-16 md:py-20" data-testid="section-packages-teaser">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center mb-10">
          <h2 className="text-2xl md:text-3xl font-bold text-foreground mb-3">Our Packages</h2>
          <p className="text-muted-foreground">Choose the program that fits your needs</p>
        </div>
        <LocationPackageTabs />
        <div className="flex justify-center mt-10">
          <Link href="/packages">
            <Button variant="outline" data-testid="link-see-all-packages">
              See All Packages <ArrowRight className="ml-2 h-4 w-4" />
            </Button>
          </Link>
        </div>
      </div>
    </section>
  );
}


const TESTIMONIALS = [
  {
    name: "Maria G.",
    role: "Parent",
    location: "Austin, TX",
    rating: 5,
    quote: "My daughter was so nervous about driving, but the instructors here were incredibly patient and supportive. She passed her test on the first try and now drives with real confidence. Worth every penny!",
  },
  {
    name: "James T.",
    role: "Student",
    location: "Dallas, TX",
    rating: 5,
    quote: "The behind-the-wheel training was top-notch. My instructor taught me defensive driving techniques I use every day. The flexible scheduling made it easy to fit around my school and work.",
  },
  {
    name: "Sarah & Michael R.",
    role: "Parents",
    location: "Houston, TX",
    rating: 5,
    quote: "We enrolled both our teens here. The classroom instruction was thorough and engaging, and the online portal made tracking their progress simple. Highly recommend to any Texas family!",
  },
];

const TX_REQUIREMENTS = [
  {
    title: "Teen Drivers (14-17)",
    icon: BookOpen,
    items: [
      "32 hours of classroom instruction",
      "7 hours behind-the-wheel training",
      "7 hours observation time",
      "Parent-taught option available",
    ],
    link: "/packages",
    linkText: "Teen Packages",
  },
  {
    title: "Adult Drivers (18-24)",
    icon: UserCheck,
    items: [
      "6 hours of adult driver education",
      "No behind-the-wheel requirement",
      "Impact Texas Drivers (ITD) course",
      "Can complete online or in-person",
    ],
    link: "/packages",
    linkText: "Adult Packages",
  },
  {
    title: "Parents & Guardians",
    icon: Users,
    items: [
      "Supervise 30+ practice hours",
      "10 hours must be at night",
      "Log all practice in driving log",
      "Guide your teen to safe habits",
    ],
    link: "/packages",
    linkText: "Learn More",
  },
];


function TexasRequirementsSection() {
  const sectionRef = useRef<HTMLElement>(null);
  const activeLocationId = useActiveLocationId();
  useScrollRevealMany(sectionRef);

  return (
    <section ref={sectionRef} className="py-16 md:py-24 bg-card" data-testid="section-texas-requirements">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center mb-12">
          <Badge variant="secondary" className="mb-3" data-testid="badge-texas-info">
            <Shield className="h-3 w-3 mr-1" /> Texas TDLR Requirements
          </Badge>
          <h2 className="text-3xl md:text-4xl font-bold text-foreground mb-4 font-heading" data-testid="text-tx-requirements-title">
            Texas Driving Requirements
          </h2>
          <p className="text-muted-foreground max-w-2xl mx-auto text-lg">
            Understanding what Texas requires for your driver's license helps you choose the right program.
          </p>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          {TX_REQUIREMENTS.map((req, i) => {
            const Icon = req.icon;
            return (
              <Card
                key={i}
                className="reveal p-8 flex flex-col hover-elevate bg-background"
                style={{ transitionDelay: `${i * 100}ms` }}
                data-testid={`card-tx-requirement-${i}`}
              >
                <div className="inline-flex items-center justify-center w-14 h-14 rounded-xl bg-primary/10 text-primary mb-6">
                  <Icon className="h-7 w-7" />
                </div>
                <h3 className="font-bold text-foreground text-xl mb-4">{req.title}</h3>
                <ul className="space-y-3 text-sm text-muted-foreground mb-8 flex-1">
                  {req.items.map((item, j) => (
                    <li key={j} className="flex items-start gap-3">
                      <CheckCircle className="h-5 w-5 text-primary shrink-0 mt-0.5" />
                      <span className="text-base">{item}</span>
                    </li>
                  ))}
                </ul>
                <Link href={withLocation(req.link, activeLocationId)}>
                  <Button variant="outline" className="w-full h-11" data-testid={`button-tx-req-${i}`}>
                    {req.linkText} <ArrowUpRight className="ml-1 h-4 w-4" />
                  </Button>
                </Link>
              </Card>
            );
          })}
        </div>
      </div>
    </section>
  );
}

function CtaBanner({ schoolName }: { schoolName: string }) {
  return (
    <section className="relative overflow-hidden" data-testid="section-cta">
      <div
        className="absolute inset-0 bg-cover bg-center bg-no-repeat"
        style={{
          backgroundImage: "url('https://images.unsplash.com/photo-1558618666-fcd25c85cd64?w=1920&q=80&auto=format&fit=crop')",
        }}
      />
      <div className="absolute inset-0 bg-gradient-to-br from-primary/95 via-primary/80 to-primary/20 backdrop-blur-[2px]" />
      
      <svg
        className="relative z-10 w-full h-12 md:h-16 -mt-px rotate-180"
        viewBox="0 0 1200 48"
        preserveAspectRatio="none"
        aria-hidden="true"
      >
        <path
          d="M0 48L1200 48L1200 0C1000 40 800 48 600 32C400 16 200 8 0 48Z"
          className="fill-card"
        />
      </svg>

      <div className="relative z-10 py-20 md:py-28">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <h2 className="text-3xl md:text-5xl font-bold mb-6 text-white font-heading leading-tight" data-testid="text-cta-title">
            Ready to Get Started?
          </h2>
          <p className="text-xl text-white/90 mb-10 max-w-2xl mx-auto leading-relaxed">
            Join {schoolName} and take the first step towards becoming a safe, confident driver.
          </p>
          <div className="flex flex-col sm:flex-row justify-center gap-4">
            <Link href="/enroll">
              <Button
                size="lg"
                className="bg-white text-primary hover:bg-white/90 font-bold px-10 h-14 text-lg shadow-xl"
                data-testid="button-cta-enroll"
              >
                Enroll Now <ArrowRight className="ml-2 h-5 w-5" />
              </Button>
            </Link>
            <Link href="/contact">
              <Button
                size="lg"
                className="bg-white text-primary hover:bg-white/90 font-bold px-10 h-14 text-lg shadow-xl"
                data-testid="button-cta-contact"
              >
                Contact Us
              </Button>
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}

function LoadingSkeleton() {
  return (
    <div>
      <div className="min-h-[520px] bg-muted animate-pulse" />
      <div className="max-w-7xl mx-auto px-4 py-16">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {[1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-48 rounded-md" />
          ))}
        </div>
      </div>
    </div>
  );
}

export default function HomePage() {
  const { data: school, isLoading, error } = useSchool();

  if (isLoading) return <LoadingSkeleton />;

  if (error) {
    return (
      <div className="min-h-[400px] flex items-center justify-center px-4" data-testid="error-state">
        <div className="text-center">
          <h2 className="text-xl font-semibold text-foreground mb-2">Unable to load school information</h2>
          <p className="text-muted-foreground mb-4">Please try again later or contact us directly.</p>
          <p className="text-muted-foreground text-sm">Call: <LocationPhonesInline /></p>
        </div>
      </div>
    );
  }

  const schoolName = school?.tenant?.name || FALLBACK_SCHOOL_NAME;
  const locations = school?.locations || [];

  return (
    <>
      <HeroSection schoolName={schoolName} locations={locations} />
      <NextClassesSection />
      <FeaturesSection />
      <HowItWorksSection />
      <PackagesSection />
      <TexasRequirementsSection />
      <CtaBanner schoolName={schoolName} />
    </>
  );
}
