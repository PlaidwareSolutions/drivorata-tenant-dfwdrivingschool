import { useRef } from "react";
import { Link } from "wouter";
import AdultEducationImg from "@assets/AdultEducation_1778969605854.webp";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import {
  BookOpen, Car, CheckCircle, Clock, Users, ArrowRight,
  Award, Check, MapPin, CalendarCheck, FileCheck, Zap,
} from "lucide-react";
import { useScrollReveal } from "@/hooks/use-scroll-reveal";
import { LocationPackageTabs } from "@/components/location-package-tabs";

const LICENSE_STEPS = [
  {
    icon: BookOpen,
    title: "Complete the 6-Hour Permit Class",
    detail: "Attend one Saturday class at any of our locations. Pass the written exam at the end and receive your ADE-1317 completion form. Available in English and Spanish.",
  },
  {
    icon: MapPin,
    title: "Visit Your Local DPS Office",
    detail: "Bring your ADE-1317 form plus a government-issued ID (or Birth Certificate) and your Social Security Number. DPS will take your fingerprints and photo for your learner's license.",
  },
  {
    icon: Car,
    title: "Complete In-Car Driving Lessons (If Required)",
    detail: "Book your behind-the-wheel sessions with one of our certified instructors. We prepare you for both city and highway driving, not just the road test.",
  },
  {
    icon: Award,
    title: "Take Your Road Test — Skip the DPS Wait",
    detail: "We are DPS-authorized to administer road tests on-site. Most DPS offices have waiting lists that stretch months. We'll get you tested and licensed faster.",
  },
];

export default function AdultPage() {
  const heroRef = useScrollReveal();
  const stepsRef = useScrollReveal();
  const inCarRef = useScrollReveal();
  const packagesRef = useScrollReveal();

  return (
    <div data-testid="page-adult">
      {/* Hero */}
      <section
        ref={heroRef}
        className="relative py-16 md:py-24 overflow-hidden"
        data-testid="section-adult-hero"
      >
        <div
          className="absolute inset-0 bg-cover bg-center transition-transform duration-[8000ms] hover:scale-105"
          style={{ backgroundImage: `url('${AdultEducationImg}')` }}
        />
        <div className="absolute inset-0 bg-gradient-to-br from-primary/90 via-primary/75 to-primary/50" />
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_bottom_left,_hsl(var(--accent)/0.3),_transparent_60%)]" />

        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
          <div className="max-w-2xl animate-fade-in-up">
            <Badge variant="secondary" className="mb-4 no-default-active-elevate text-sm px-3 py-1">
              <Users className="h-3.5 w-3.5 mr-1.5" /> Ages 18 & Up
            </Badge>
            <h1 className="text-4xl md:text-6xl font-bold font-heading text-white mb-5 leading-tight">
              Adult Drivers<br />Education
            </h1>
            <p className="text-white/85 text-lg md:text-xl leading-relaxed mb-8">
              Get your Texas driver's license faster. Our adult permit class, in-car instruction, and on-site road test let you skip the long DPS waitlist and get on the road — on your schedule.
            </p>
            <div className="flex flex-wrap gap-3">
              <Link href="/adult/enroll">
                <Button size="lg" variant="secondary" className="font-semibold" data-testid="button-adult-enroll-hero">
                  Start Enrollment <ArrowRight className="ml-2 h-4 w-4" />
                </Button>
              </Link>
              <a href="#packages">
                <Button size="lg" variant="secondary" className="font-semibold">
                  View Packages
                </Button>
              </a>
            </div>
          </div>
        </div>
      </section>

      {/* Quick facts bar */}
      <div className="bg-primary/5 border-y border-border">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-center">
            {[
              { value: "6 hrs", label: "Permit class", icon: Clock },
              { value: "English & Spanish", label: "Class language", icon: BookOpen },
              { value: "Every Week", label: "Class availability", icon: CalendarCheck },
              { value: "On-Site", label: "Road test", icon: Award },
            ].map(({ value, label, icon: Icon }) => (
              <div key={label} className="flex flex-col items-center gap-1 py-2">
                <Icon className="h-5 w-5 text-primary mb-1" />
                <span className="text-base font-bold text-foreground">{value}</span>
                <span className="text-xs text-muted-foreground">{label}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* How to get licensed — step by step */}
      <section ref={stepsRef} className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 md:py-20" data-testid="section-adult-steps">
        <div className="text-center mb-12">
          <h2 className="text-3xl md:text-4xl font-bold font-heading text-foreground mb-3">Your Path to a Texas License</h2>
          <p className="text-muted-foreground max-w-xl mx-auto">Four clear steps — from class to licensed driver. We guide you through every one.</p>
        </div>
        <div className="relative">
          <div className="hidden md:block absolute left-[39px] top-10 bottom-10 w-0.5 bg-border" aria-hidden />
          <div className="space-y-6">
            {LICENSE_STEPS.map((step, i) => (
              <div key={i} className="flex gap-5" data-testid={`adult-step-${i}`}>
                <div className="flex flex-col items-center shrink-0">
                  <div className="w-[78px] h-[78px] rounded-2xl bg-primary/10 border-2 border-primary/20 flex flex-col items-center justify-center shrink-0 z-10">
                    <step.icon className="h-6 w-6 text-primary mb-0.5" />
                    <span className="text-xs font-bold text-primary">Step {i + 1}</span>
                  </div>
                </div>
                <Card className="p-5 flex-1 hover-elevate">
                  <h3 className="font-semibold font-heading text-foreground mb-2">{step.title}</h3>
                  <p className="text-sm text-muted-foreground leading-relaxed">{step.detail}</p>
                </Card>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Permit class highlight */}
      <section className="bg-muted/30 py-14 md:py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-start">
            <div data-testid="section-permit-class">
              <div className="flex items-center gap-3 mb-6">
                <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center shrink-0">
                  <BookOpen className="h-5 w-5 text-primary" />
                </div>
                <h2 className="text-2xl font-bold font-heading text-foreground">The 6-Hour Permit Class</h2>
              </div>
              <p className="text-muted-foreground mb-5 leading-relaxed">
                Our adult permit class covers the complete <strong>Texas DPS Handbook</strong> — everything you need to know to pass the written knowledge test and get your learner's license. The final hour of class is the written exam.
              </p>
              <div className="space-y-3 mb-6">
                {[
                  "Covers all DPS Handbook topics: signs, rules, right-of-way, safe driving",
                  "Small class sizes — personalized attention from certified instructors",
                  "Available in English and Spanish every week",
                  "Classes held on Saturdays at all locations",
                  "Walk-in welcome (pre-register for discount)",
                  "Receive ADE-1317 form upon passing — take it straight to DPS",
                ].map((item, i) => (
                  <div key={i} className="flex items-start gap-2.5 text-sm text-foreground">
                    <CheckCircle className="h-4 w-4 text-primary shrink-0 mt-0.5" />{item}
                  </div>
                ))}
              </div>
              <Card className="p-4 bg-primary/5 border-primary/20">
                <div className="flex items-center gap-4 flex-wrap">
                  <div className="text-center">
                    <p className="text-2xl font-bold text-primary">$80</p>
                    <p className="text-xs text-muted-foreground">Pre-register</p>
                  </div>
                  <div className="text-muted-foreground text-sm">|</div>
                  <div className="text-center">
                    <p className="text-2xl font-bold text-foreground">$100</p>
                    <p className="text-xs text-muted-foreground">Day of class</p>
                  </div>
                  <div className="flex-1 text-sm text-muted-foreground ml-2">
                    Save $20 by pre-registering online today.
                  </div>
                </div>
              </Card>
            </div>

            {/* Road test highlight */}
            <div ref={inCarRef} data-testid="section-adult-road-test">
              <div className="flex items-center gap-3 mb-6">
                <div className="w-10 h-10 rounded-lg bg-accent/20 flex items-center justify-center shrink-0">
                  <Zap className="h-5 w-5 text-accent-foreground" />
                </div>
                <h2 className="text-2xl font-bold font-heading text-foreground">Skip the DPS Waitlist</h2>
              </div>
              <p className="text-muted-foreground mb-5 leading-relaxed">
                Most DPS offices have road test waiting lists stretching <strong>months</strong>. As a DPS-authorized testing site, we can administer your road test right here — often within days of completing your training.
              </p>
              <div className="space-y-4">
                <Card className="p-4 flex items-start gap-3 hover-elevate">
                  <FileCheck className="h-5 w-5 text-primary mt-0.5 shrink-0" />
                  <div>
                    <p className="font-medium text-sm text-foreground">Requirements to Test Here</p>
                    <ul className="mt-2 space-y-1">
                      {[
                        "Valid Texas learner's permit (not expired)",
                        "ITTD certificate less than 90 days old",
                        "Proof of vehicle registration & insurance",
                      ].map((r, i) => (
                        <li key={i} className="flex items-center gap-1.5 text-xs text-muted-foreground">
                          <Check className="h-3 w-3 text-primary shrink-0" />{r}
                        </li>
                      ))}
                    </ul>
                  </div>
                </Card>
                <Card className="p-4 flex items-start gap-3 hover-elevate">
                  <Car className="h-5 w-5 text-primary mt-0.5 shrink-0" />
                  <div>
                    <p className="font-medium text-sm text-foreground">In-Car Driving Instruction</p>
                    <p className="text-xs text-muted-foreground mt-1">Our instructors offer flexible scheduling for behind-the-wheel sessions. We cover city streets, highway merging, parking, and everything the road test evaluates.</p>
                  </div>
                </Card>
                <div className="p-4 rounded-lg bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800">
                  <p className="text-sm font-medium text-amber-800 dark:text-amber-200 mb-1">Need your ITTD certificate?</p>
                  <p className="text-xs text-amber-700 dark:text-amber-300 mb-2">The Impact Texas Drivers video is required by state law before any road test. Watch the "Young Adult" version and print your 90-day certificate.</p>
                  <a href="https://impacttexasdrivers.dps.texas.gov/" target="_blank" rel="noopener noreferrer">
                    <Button size="sm" variant="outline" className="border-amber-300" data-testid="button-adult-ittd">
                      Watch ITTD Video <ArrowRight className="ml-1.5 h-3.5 w-3.5" />
                    </Button>
                  </a>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Packages */}
      <section id="packages" ref={packagesRef} className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 md:py-20" data-testid="section-adult-packages">
        <div className="text-center mb-10">
          <h2 className="text-3xl md:text-4xl font-bold font-heading text-foreground mb-3">Adult Programs & Pricing</h2>
          <p className="text-muted-foreground max-w-xl mx-auto">Choose the package that fits where you are in your licensing journey.</p>
        </div>
        <LocationPackageTabs audienceFilter="ADULTS" enrollPath="/adult/enroll" />
      </section>

      {/* CTA strip */}
      <section className="bg-primary text-primary-foreground py-12 md:py-16" data-testid="section-adult-cta">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <h2 className="text-3xl md:text-4xl font-bold font-heading mb-4">Start Your License Journey Today</h2>
          <p className="text-primary-foreground/80 mb-8 text-lg">
            Don't wait months for a DPS appointment. Enroll now, take your road test with us today, and get your license faster.
          </p>
          <div className="flex flex-wrap justify-center gap-4">
            <Link href="/adult/enroll">
              <Button size="lg" variant="secondary" className="font-semibold" data-testid="button-adult-cta">
                Enroll Now <ArrowRight className="ml-2 h-5 w-5" />
              </Button>
            </Link>
            <Link href="/contact">
              <Button size="lg" variant="outline" className="border-white/30 text-white bg-white/10 font-semibold">
                Ask a Question
              </Button>
            </Link>
          </div>
        </div>
      </section>

      {/* Mobile sticky bottom bar */}
      <div className="fixed bottom-0 left-0 right-0 z-40 md:hidden bg-background/95 backdrop-blur border-t border-border px-4 py-3" data-testid="mobile-sticky-cta-adult">
        <Link href="/adult/enroll">
          <Button className="w-full" size="lg" data-testid="button-adult-sticky-mobile">
            Enroll Now — Adult Program <ArrowRight className="ml-2 h-4 w-4" />
          </Button>
        </Link>
      </div>
      <div className="h-20 md:hidden" />
    </div>
  );
}
