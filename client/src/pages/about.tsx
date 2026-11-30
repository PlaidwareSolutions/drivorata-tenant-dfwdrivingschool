import { useQuery } from "@tanstack/react-query";
import { Link } from "wouter";
import { useEffect, useRef, useState } from "react";
import { useSchool } from "@/hooks/use-school";
import { IMAGES } from "@/content/images";
import { useScrollReveal, useScrollRevealMany } from "@/hooks/use-scroll-reveal";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
  Shield,
  ArrowRight,
  Heart,
  Target,
  Car,
  Users,
  CalendarDays,
  Award,
  MapPin,
  CheckCircle,
  GraduationCap,
  Clock,
  Star,
  MessageSquare,
} from "lucide-react";
import { FALLBACK_SCHOOL_NAME, ABOUT_MISSION, ABOUT_VISION, ABOUT_STORY, normalizeTestimonials } from "@/lib/constants";
import type { ApiTestimonial } from "@/lib/constants";
import type { Instructor } from "@shared/schema";

function TestimonialCard({ testimonial }: { testimonial: ApiTestimonial }) {
  return (
    <Card className="p-5 flex flex-col gap-3 hover-elevate" data-testid={`card-about-testimonial-${testimonial.id}`}>
      <div className="flex items-center gap-0.5">
        {Array.from({ length: Math.min(5, testimonial.rating) }).map((_, i) => (
          <Star key={i} className="h-4 w-4 fill-accent text-accent" />
        ))}
      </div>
      <p className="text-sm text-muted-foreground leading-relaxed flex-1">
        "{testimonial.quote}"
      </p>
      <div>
        <p className="text-sm font-semibold text-foreground">{testimonial.name}</p>
        {(testimonial.role || testimonial.location) && (
          <p className="text-xs text-muted-foreground mt-0.5">
            {[testimonial.role, testimonial.location].filter(Boolean).join(" · ")}
          </p>
        )}
      </div>
    </Card>
  );
}

function useCountUp(target: number, duration = 2000, shouldStart = false) {
  const [count, setCount] = useState(0);
  const hasStarted = useRef(false);

  useEffect(() => {
    if (!shouldStart || hasStarted.current) return;
    hasStarted.current = true;

    const startTime = performance.now();
    const step = (currentTime: number) => {
      const elapsed = currentTime - startTime;
      const progress = Math.min(elapsed / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      setCount(Math.round(eased * target));
      if (progress < 1) {
        requestAnimationFrame(step);
      }
    };
    requestAnimationFrame(step);
  }, [shouldStart, target, duration]);

  return count;
}

function StatCounter({ value, suffix, label, icon: Icon }: { value: number; suffix: string; label: string; icon: typeof Shield }) {
  const ref = useRef<HTMLDivElement>(null);
  const [isVisible, setIsVisible] = useState(false);
  const count = useCountUp(value, 2000, isVisible);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setIsVisible(true);
          observer.unobserve(el);
        }
      },
      { threshold: 0.3 }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return (
    <div ref={ref} className="text-center" data-testid={`stat-${label.toLowerCase().replace(/\s+/g, "-")}`}>
      <div className="inline-flex items-center justify-center w-14 h-14 rounded-md bg-primary/10 mb-4">
        <Icon className="h-7 w-7 text-primary" />
      </div>
      <div className="text-3xl md:text-4xl font-bold font-heading text-foreground mb-1">
        {count}{suffix}
      </div>
      <div className="text-sm text-muted-foreground">{label}</div>
    </div>
  );
}

const STATS = [
  { value: 10, suffix: "+", label: "Years Experience", icon: Award },
  { value: 500, suffix: "+", label: "Graduates", icon: GraduationCap },
  { value: 3, suffix: "", label: "Locations", icon: MapPin },
  { value: 100, suffix: "%", label: "TDLR Compliance", icon: CheckCircle },
];

const WHY_CHOOSE_US = [
  {
    icon: Car,
    title: "Modern Vehicles",
    description: "Learn in well-maintained, modern vehicles equipped with the latest safety features for a comfortable experience.",
  },
  {
    icon: Users,
    title: "Experienced Instructors",
    description: "Our TDLR-certified instructors bring years of teaching experience and a patient, encouraging approach.",
  },
  {
    icon: Clock,
    title: "Flexible Scheduling",
    description: "Choose from weekday, evening, and weekend sessions that fit your busy lifestyle and commitments.",
  },
  {
    icon: Shield,
    title: "TDLR Certified",
    description: "Fully licensed and regulated by the Texas Department of Licensing and Regulation for quality assurance.",
  },
];

export default function AboutPage() {
  const { data: school } = useSchool();
  const { data: instructors, isLoading: loadingInstructors } = useQuery<Instructor[]>({
    queryKey: ["/api/instructors"],
  });
  const { data: testimonials, isLoading: loadingTestimonials } = useQuery<unknown, Error, ApiTestimonial[]>({
    queryKey: ["/api/testimonials"],
    select: normalizeTestimonials,
  });

  const schoolName = school?.tenant?.name || FALLBACK_SCHOOL_NAME;

  const missionRef = useScrollReveal();
  const valuesRef = useScrollReveal();
  const whyChooseRef = useRef<HTMLDivElement>(null);
  const instructorsContainerRef = useRef<HTMLDivElement>(null);

  useScrollRevealMany(whyChooseRef, ".reveal");
  useScrollRevealMany(instructorsContainerRef, ".reveal");

  return (
    <div data-testid="page-about">
      <section className="relative py-20 md:py-28 overflow-hidden" data-testid="section-about-hero">
        <div 
          className="absolute inset-0 bg-cover bg-center transition-transform duration-[8000ms] hover:scale-110"
          style={{ backgroundImage: `url('https://images.unsplash.com/photo-1580582932707-520aed937b7b?w=1920&q=80&auto=format&fit=crop')` }}
        />
        <div className="absolute inset-0 bg-gradient-to-r from-primary/85 via-primary/70 to-primary/40" />
        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl animate-fade-in-up">
            <Badge variant="secondary" className="mb-4 no-default-active-elevate" data-testid="badge-about-label">
              About Us
            </Badge>
            <h1 className="text-3xl md:text-5xl font-bold font-heading text-white mb-4" data-testid="text-about-heading">
              About {schoolName}
            </h1>
            <p className="text-lg text-white/70 leading-relaxed">
              {ABOUT_STORY}
            </p>
          </div>
        </div>
      </section>

      <section className="py-16 md:py-20 bg-card" data-testid="section-stats">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-8 md:gap-12">
            {STATS.map((stat) => (
              <StatCounter key={stat.label} {...stat} />
            ))}
          </div>
        </div>
      </section>

      <section className="py-16 md:py-20" data-testid="section-mission">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-12 items-center">
            <div className="space-y-12">
              <div ref={missionRef}>
                <div className="flex items-center gap-2 mb-4">
                  <Target className="h-6 w-6 text-primary" />
                  <h2 className="text-2xl font-bold font-heading text-foreground">Our Mission</h2>
                </div>
                <p className="text-muted-foreground leading-relaxed">{ABOUT_MISSION}</p>
                <h2 className="mt-8 mb-4 text-2xl font-bold font-heading text-foreground">Our Vision</h2>
                <p className="text-muted-foreground leading-relaxed" data-testid="text-about-vision">{ABOUT_VISION}</p>
              </div>
              <div ref={valuesRef}>
                <div className="flex items-center gap-2 mb-4">
                  <Heart className="h-6 w-6 text-primary" />
                  <h2 className="text-2xl font-bold font-heading text-foreground">Our Values</h2>
                </div>
                <ul className="space-y-3 text-muted-foreground">
                  <li className="flex items-start gap-2">
                    <Shield className="h-4 w-4 text-primary mt-1 shrink-0" />
                    <span><strong className="text-foreground">Safety First</strong> — Every lesson prioritizes safe driving habits</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <Shield className="h-4 w-4 text-primary mt-1 shrink-0" />
                    <span><strong className="text-foreground">Patient Instruction</strong> — We meet every student where they are</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <Shield className="h-4 w-4 text-primary mt-1 shrink-0" />
                    <span><strong className="text-foreground">TDLR Compliance</strong> — Full adherence to Texas regulations</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <Shield className="h-4 w-4 text-primary mt-1 shrink-0" />
                    <span><strong className="text-foreground">Community Focus</strong> — Building safer roads for everyone</span>
                  </li>
                </ul>
              </div>
            </div>
            <div className="reveal overflow-hidden rounded-2xl shadow-xl">
              <img 
                src={IMAGES.continuingEducation}
                alt="Instructor-led continuing education"
                className="h-full min-h-[320px] object-cover w-full transition-transform duration-[8000ms] hover:scale-110"
              />
            </div>
          </div>
        </div>
      </section>

      <section className="py-16 md:py-20 bg-card" data-testid="section-why-choose">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-12">
            <h2 className="text-2xl md:text-3xl font-bold font-heading text-foreground mb-3" data-testid="text-why-choose-heading">
              Why {schoolName}
            </h2>
            <p className="text-muted-foreground max-w-2xl mx-auto">
              We stand apart through our commitment to excellence, safety, and student success.
            </p>
          </div>
          <div ref={whyChooseRef} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {WHY_CHOOSE_US.map((item, index) => (
              <Card
                key={item.title}
                className="reveal p-6 text-center hover-elevate"
                style={{ transitionDelay: `${index * 100}ms` }}
                data-testid={`card-why-${item.title.toLowerCase().replace(/\s+/g, "-")}`}
              >
                <div className="inline-flex items-center justify-center w-14 h-14 rounded-md bg-gradient-to-br from-primary/20 to-accent/20 mb-4">
                  <item.icon className="h-7 w-7 text-primary" />
                </div>
                <h3 className="font-semibold font-heading text-foreground mb-2">{item.title}</h3>
                <p className="text-sm text-muted-foreground leading-relaxed">{item.description}</p>
              </Card>
            ))}
          </div>
        </div>
      </section>

      <section className="py-16 md:py-20" data-testid="section-instructors">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-12">
            <h2 className="text-2xl md:text-3xl font-bold font-heading text-foreground mb-3">Our Instructors</h2>
            <p className="text-muted-foreground">Meet our team of experienced, dedicated driving instructors</p>
          </div>

          {loadingInstructors ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
              {[1, 2, 3, 4].map((i) => (
                <Skeleton key={i} className="h-48 rounded-md" />
              ))}
            </div>
          ) : !instructors || instructors.length === 0 ? (
            <div className="flex flex-col items-center gap-6" data-testid="empty-instructors">
              <div className="w-full max-w-sm overflow-hidden rounded-2xl shadow-lg">
                <img
                  src={IMAGES.instructorLed}
                  alt="Instructor-led driving education"
                  className="w-full h-56 object-cover"
                  data-testid="img-instructor-led-fallback"
                />
              </div>
              <p className="text-muted-foreground">Our instructor profiles are being updated. Check back soon!</p>
            </div>
          ) : (
            <div ref={instructorsContainerRef} className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
              {instructors.map((inst, index) => (
                <Card
                  key={inst.id}
                  className="reveal p-6 text-center hover-elevate"
                  style={{ transitionDelay: `${index * 100}ms` }}
                  data-testid={`card-instructor-${inst.id}`}
                >
                  <Avatar className="h-20 w-20 mx-auto mb-4">
                    {inst.profileImageUrl ? (
                      <AvatarImage src={inst.profileImageUrl} alt={`${inst.firstName} ${inst.lastName}`} />
                    ) : null}
                    <AvatarFallback className="text-lg font-semibold bg-primary/10 text-primary">
                      {inst.firstName[0]}{inst.lastName[0]}
                    </AvatarFallback>
                  </Avatar>
                  <h3 className="font-semibold text-foreground" data-testid={`text-instructor-name-${inst.id}`}>
                    {inst.firstName} {inst.lastName}
                  </h3>
                  {inst.instructorType && (
                    <Badge variant="secondary" className="mt-2 no-default-active-elevate" data-testid={`badge-instructor-type-${inst.id}`}>
                      {inst.instructorType}
                    </Badge>
                  )}
                </Card>
              ))}
            </div>
          )}
        </div>
      </section>

      <section className="py-16 md:py-20 bg-card" data-testid="section-about-testimonials">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-12">
            <div className="inline-flex items-center justify-center w-14 h-14 rounded-md bg-primary/10 mb-4">
              <MessageSquare className="h-7 w-7 text-primary" />
            </div>
            <h2 className="text-2xl md:text-3xl font-bold font-heading text-foreground mb-3" data-testid="text-about-testimonials-heading">
              What Our Students Say
            </h2>
            <p className="text-muted-foreground max-w-xl mx-auto">
              Real experiences from students who started their driving journey with us.
            </p>
          </div>

          {loadingTestimonials && (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {[1, 2, 3].map((i) => (
                <Card key={i} className="p-5 space-y-3" data-testid={`skeleton-about-testimonial-${i}`}>
                  <Skeleton className="h-4 w-24" />
                  <Skeleton className="h-16 w-full" />
                  <Skeleton className="h-4 w-32" />
                </Card>
              ))}
            </div>
          )}

          {!loadingTestimonials && testimonials && testimonials.length > 0 && (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {testimonials.slice(0, 3).map((t) => (
                <TestimonialCard key={t.id} testimonial={t} />
              ))}
            </div>
          )}

          {!loadingTestimonials && (!testimonials || testimonials.length === 0) && (
            <div className="text-center py-10 text-muted-foreground" data-testid="text-about-no-testimonials">
              <MessageSquare className="h-10 w-10 mx-auto mb-3 opacity-30" />
              <p className="text-base font-medium">No reviews yet — check back soon!</p>
            </div>
          )}

          <div className="text-center mt-10">
            <Link href="/testimonials">
              <Button variant="outline" data-testid="link-see-all-reviews">
                See All Reviews <ArrowRight className="ml-2 h-4 w-4" />
              </Button>
            </Link>
          </div>
        </div>
      </section>

      <section className="py-16 md:py-20" data-testid="section-tdlr">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-10 items-center">
            <div className="overflow-hidden rounded-2xl shadow-xl">
              <img
                src={IMAGES.stateImpact}
                alt="Texas DPS impact and compliance"
                className="w-full h-64 object-cover transition-transform duration-[8000ms] hover:scale-110"
                data-testid="img-texas-dps-impact"
              />
            </div>
            <div className="text-center md:text-left">
              <div className="inline-flex items-center justify-center w-16 h-16 rounded-md bg-primary/10 mb-6">
                <Shield className="h-8 w-8 text-primary" />
              </div>
              <h2 className="text-2xl font-bold font-heading text-foreground mb-4">TDLR Certified & Compliant</h2>
              <p className="text-muted-foreground leading-relaxed mb-8">
                {schoolName} is fully licensed and regulated by the Texas Department of Licensing and Regulation (TDLR).
                Our curriculum meets all state requirements for driver education, and our instructors hold valid TDLR certifications.
                You can trust that your education meets the highest standards set by the State of Texas.
              </p>
              <Link href="/enroll">
                <Button size="lg" data-testid="button-about-enroll">
                  Start Your Journey <ArrowRight className="ml-2 h-4 w-4" />
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
