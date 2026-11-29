import { useRef, useEffect } from "react";
import { Link } from "wouter";
import { useQuery } from "@tanstack/react-query";
import RoadTestImg from "@assets/RoadTest_1778969605856.webp";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import {
  Shield, Car, Clock, ArrowRight, Check, CheckCircle,
  FileText, AlertCircle, Award, CalendarCheck, Zap, Users,
  ClipboardList, HelpCircle, Star,
} from "lucide-react";
import {
  TEEN_ROAD_TEST_REQUIREMENTS,
  ADULT_ROAD_TEST_REQUIREMENTS,
  formatPrice,
} from "@/lib/constants";
import { useScrollReveal, useScrollRevealMany } from "@/hooks/use-scroll-reveal";
import { useSchool } from "@/hooks/use-school";
import type { Package, Faq } from "@shared/schema";

function findRoadTestPackage(packages: Package[]): Package | null {
  return packages.find(p => /road.?test/i.test(p.name) && p.active) ?? null;
}

const WHY_US = [
  {
    icon: CalendarCheck,
    title: "Skip the Long Wait",
    body: "Most Texas DPS offices have road test waiting lists stretching 2–4 months. As a DPS-authorized testing site, we schedule tests within days of completing your training.",
  },
  {
    icon: Shield,
    title: "DPS-Authorized Examiners",
    body: "Our certified examiners are approved by the Texas DPS to administer official road tests. Your results are submitted directly — no extra trips to a government office.",
  },
  {
    icon: Zap,
    title: "Same-Day Results",
    body: "Pass today, drive tomorrow. We report your test results immediately so you (or your teen) can head straight to DPS for the license card.",
  },
];

const WHAT_TO_BRING = [
  { icon: FileText, label: "Valid Texas Learner's Permit", note: "Must not be expired" },
  { icon: Shield, label: "ITTD Certificate", note: "Impact Texas Drivers — must be less than 90 days old" },
  { icon: Car, label: "Vehicle Registration", note: "Current Texas registration for the test vehicle" },
  { icon: CheckCircle, label: "Proof of Insurance", note: "Financial responsibility for the test vehicle" },
  { icon: ClipboardList, label: "Photo ID", note: "Government-issued or school-issued ID" },
  { icon: Users, label: "VOE Form (teens only)", note: "Verification of Enrollment — dated within 30 days" },
];

const TEST_DAY_STEPS = [
  {
    title: "Check In at Our Location",
    detail: "Arrive 10 minutes early. Bring all required documents. Our staff will verify your paperwork and get you set up with an examiner.",
  },
  {
    title: "Vehicle Inspection",
    detail: "The examiner does a quick check of the test vehicle: lights, signals, horn, mirrors, tires, and wipers must all be operational.",
  },
  {
    title: "Pre-Drive Controls Check",
    detail: "Seated in the driver's seat, you'll be asked to identify vehicle controls — dashboard indicators, emergency brake, defroster, etc.",
  },
  {
    title: "Behind-the-Wheel Test",
    detail: "Approximately 15–20 minutes of driving. Examiners evaluate: turns, lane changes, intersections, parking, speed, and observation habits.",
  },
  {
    title: "Results & Next Steps",
    detail: "Your examiner reviews your score sheet immediately. Pass: we submit results to DPS and you can get your license. Fail: we explain what to work on and you can retest.",
  },
];

const TIPS = [
  "Practice in the same area where you'll test — same roads, same conditions",
  "Check all vehicle lights and signals before the test day",
  "Come to a complete stop — rolling stops are an automatic deduction",
  "Use your mirrors and check blind spots on every lane change",
  "Maintain consistent speed — slow down smoothly, don't brake abruptly",
  "Signal before every turn and lane change, not during",
  "Use two hands on the wheel throughout the entire test",
  "Stay calm — the examiner is noting what you do right, not just mistakes",
];

export default function RoadTestPage() {
  const { data: school } = useSchool();
  const schoolName = school?.tenant?.name || "All Ages Driving School";

  useEffect(() => {
    document.title = `Road Test | ${schoolName}`;
  }, [schoolName]);

  const { data: packages, isLoading: pkgsLoading } = useQuery<Package[]>({
    queryKey: ["/api/packages"],
  });
  const roadTestPkg = packages ? findRoadTestPackage(packages) : null;
  const { data: allFaqs } = useQuery<Faq[]>({
    queryKey: ["/api/faqs"],
  });
  const faqs = (allFaqs ?? []).filter(f => f.category === "road-test");

  const heroRef = useScrollReveal();
  const whyRef = useScrollReveal();
  const whyCardsRef = useRef<HTMLDivElement>(null);
  const reqRef = useScrollReveal();
  const bringRef = useScrollReveal();
  const stepperRef = useRef<HTMLDivElement>(null);
  const tipsRef = useScrollReveal();
  const faqRef = useScrollReveal();

  useScrollRevealMany(whyCardsRef, ".reveal");
  useScrollRevealMany(stepperRef, ".reveal");

  return (
    <div data-testid="page-road-test">
      {/* Hero */}
      <section className="relative py-20 md:py-32 overflow-hidden" data-testid="section-road-test-hero">
        <div
          className="absolute inset-0 bg-cover bg-center"
          style={{ backgroundImage: `url('https://images.unsplash.com/photo-1449965408869-eaa3f722e40d?w=1920&q=80&auto=format&fit=crop')` }}
        />
        <div className="absolute inset-0 bg-gradient-to-br from-primary/92 via-primary/78 to-primary/50" />
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_bottom_right,_hsl(var(--accent)/0.25),_transparent_55%)]" />

        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div ref={heroRef} className="max-w-2xl animate-fade-in-up">
            <Badge variant="secondary" className="mb-4 no-default-active-elevate" data-testid="badge-dps-authorized">
              <Shield className="h-3 w-3 mr-1" /> DPS Authorized
            </Badge>
            <h1 className="text-4xl md:text-6xl font-bold font-heading text-white mb-5 leading-tight" data-testid="text-hero-heading">
              Skip the DPS Waitlist —<br className="hidden sm:block" /> Take Your Road Test With Us TODAY!
            </h1>
            <p className="text-white/80 text-lg md:text-xl leading-relaxed mb-6">
              Most Texas DPS offices are booked months out. As a DPS-authorized testing facility, we schedule your road test fast — often within days of completing your training.
            </p>

            {pkgsLoading ? (
              <Skeleton className="h-6 w-48 mb-6 bg-white/20" />
            ) : roadTestPkg ? (
              <p className="text-white/90 font-semibold text-lg mb-6" data-testid="text-hero-price">
                Road Test Add-On: <span className="text-[hsl(var(--accent))]">{formatPrice(roadTestPkg.price)}</span>
              </p>
            ) : (
              <p className="text-white/70 text-sm mb-6" data-testid="text-hero-price-fallback">
                Call us for current road test pricing.
              </p>
            )}

            <div className="flex flex-wrap gap-3">
              <Link href="/teen/enroll">
                <Button size="lg" variant="secondary" className="font-semibold" data-testid="button-hero-teen">
                  Enroll — Teen <ArrowRight className="ml-2 h-4 w-4" />
                </Button>
              </Link>
              <Link href="/adult/enroll">
                <Button size="lg" variant="secondary" className="font-semibold" data-testid="button-hero-adult">
                  Enroll — Adult <ArrowRight className="ml-2 h-4 w-4" />
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Quick stats bar */}
      <div className="bg-primary/5 border-y border-border">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-center">
            {[
              { value: "Days", label: "Avg wait time (vs months at DPS)", icon: CalendarCheck },
              { value: "DPS Auth.", label: "Authorized testing site", icon: Shield },
              { value: "15–20 min", label: "Driving portion", icon: Clock },
              { value: "Same Day", label: "Results to DPS", icon: Award },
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

      {/* Why With Us */}
      <section ref={whyRef} className="py-16 md:py-24" data-testid="section-why-us">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-12">
            <Badge variant="outline" className="mb-3 no-default-active-elevate">
              <Star className="h-3 w-3 mr-1" /> Why Test With Us
            </Badge>
            <h2 className="text-3xl md:text-4xl font-bold font-heading text-foreground mb-3" data-testid="text-why-heading">
              The Faster Path to Your Texas License
            </h2>
            <p className="text-muted-foreground max-w-xl mx-auto">
              Don't spend months on a DPS waitlist. Our DPS-authorized facility gets you tested and licensed — on your schedule.
            </p>
          </div>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-10 items-center">
            <div ref={whyCardsRef} className="grid grid-cols-1 sm:grid-cols-2 gap-5 lg:gap-6">
              {WHY_US.map((item, i) => (
                <Card
                  key={item.title}
                  className="reveal p-5 hover-elevate flex flex-col"
                  style={{ transitionDelay: `${i * 100}ms` }}
                  data-testid={`card-why-${i}`}
                >
                  <div className="w-11 h-11 rounded-xl bg-primary/10 flex items-center justify-center mb-3">
                    <item.icon className="h-5 w-5 text-primary" />
                  </div>
                  <h3 className="font-semibold font-heading text-foreground mb-1.5">{item.title}</h3>
                  <p className="text-sm text-muted-foreground leading-relaxed">{item.body}</p>
                </Card>
              ))}
            </div>
            <div className="overflow-hidden rounded-2xl shadow-2xl">
              <img
                src={RoadTestImg}
                alt="Road test at All Ages Driving School"
                className="w-full h-72 lg:h-full object-cover object-center"
                data-testid="img-road-test"
              />
            </div>
          </div>
        </div>
      </section>

      {/* Requirements — Teen vs Adult */}
      <section ref={reqRef} className="py-16 md:py-24 bg-muted/30" data-testid="section-requirements">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-12">
            <Badge variant="outline" className="mb-3 no-default-active-elevate">
              <ClipboardList className="h-3 w-3 mr-1" /> Eligibility
            </Badge>
            <h2 className="text-3xl md:text-4xl font-bold font-heading text-foreground mb-3" data-testid="text-req-heading">
              Requirements to Test With Us
            </h2>
            <p className="text-muted-foreground max-w-xl mx-auto">
              Make sure you meet all requirements before scheduling. Missing documents will result in a rescheduled test.
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            {/* Teen */}
            <Card className="p-6 hover-elevate" data-testid="card-teen-requirements">
              <div className="flex items-center gap-3 mb-5">
                <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center shrink-0">
                  <Users className="h-5 w-5 text-primary" />
                </div>
                <div>
                  <h3 className="font-semibold font-heading text-foreground">Teen Requirements</h3>
                  <p className="text-xs text-muted-foreground">Ages 16–17</p>
                </div>
              </div>
              <div className="space-y-3">
                {TEEN_ROAD_TEST_REQUIREMENTS.map((req, i) => (
                  <div key={i} className="flex items-start gap-3 p-3 rounded-lg bg-background border border-border" data-testid={`req-teen-${i}`}>
                    <div className="w-5 h-5 rounded-full bg-primary text-primary-foreground flex items-center justify-center text-[10px] font-bold shrink-0 mt-0.5">
                      {i + 1}
                    </div>
                    <p className="text-sm text-foreground leading-relaxed">{req}</p>
                  </div>
                ))}
              </div>
              <div className="mt-5">
                <Link href="/teen/enroll">
                  <Button className="w-full" data-testid="button-req-teen-enroll">
                    Teen Enrollment <ArrowRight className="ml-2 h-4 w-4" />
                  </Button>
                </Link>
              </div>
            </Card>

            {/* Adult */}
            <Card className="p-6 hover-elevate" data-testid="card-adult-requirements">
              <div className="flex items-center gap-3 mb-5">
                <div className="w-10 h-10 rounded-lg bg-accent/20 flex items-center justify-center shrink-0">
                  <Award className="h-5 w-5 text-accent-foreground" />
                </div>
                <div>
                  <h3 className="font-semibold font-heading text-foreground">Adult Requirements</h3>
                  <p className="text-xs text-muted-foreground">Ages 18 &amp; up</p>
                </div>
              </div>
              <div className="space-y-3">
                {ADULT_ROAD_TEST_REQUIREMENTS.map((req, i) => (
                  <div key={i} className="flex items-start gap-3 p-3 rounded-lg bg-background border border-border" data-testid={`req-adult-${i}`}>
                    <div className="w-5 h-5 rounded-full bg-primary text-primary-foreground flex items-center justify-center text-[10px] font-bold shrink-0 mt-0.5">
                      {i + 1}
                    </div>
                    <p className="text-sm text-foreground leading-relaxed">{req}</p>
                  </div>
                ))}
              </div>
              <div className="mt-5">
                <Link href="/adult/enroll">
                  <Button className="w-full" data-testid="button-req-adult-enroll">
                    Adult Enrollment <ArrowRight className="ml-2 h-4 w-4" />
                  </Button>
                </Link>
              </div>
            </Card>
          </div>
        </div>
      </section>

      {/* What to Bring */}
      <section ref={bringRef} className="py-16 md:py-24" data-testid="section-what-to-bring">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-10">
            <Badge variant="outline" className="mb-3 no-default-active-elevate">
              <FileText className="h-3 w-3 mr-1" /> Checklist
            </Badge>
            <h2 className="text-3xl md:text-4xl font-bold font-heading text-foreground mb-3" data-testid="text-bring-heading">
              What to Bring on Test Day
            </h2>
            <p className="text-muted-foreground max-w-lg mx-auto">
              Missing any of these items means your test must be rescheduled. Double-check the night before.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {WHAT_TO_BRING.map((item, i) => (
              <div
                key={i}
                className="flex items-start gap-4 p-4 rounded-lg border border-border bg-card hover-elevate"
                data-testid={`item-bring-${i}`}
              >
                <div className="w-10 h-10 rounded-md bg-primary/10 flex items-center justify-center shrink-0">
                  <item.icon className="h-5 w-5 text-primary" />
                </div>
                <div>
                  <p className="font-medium text-sm text-foreground">{item.label}</p>
                  <p className="text-xs text-muted-foreground mt-0.5">{item.note}</p>
                </div>
              </div>
            ))}
          </div>

          <div className="mt-6 p-4 rounded-lg bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800">
            <div className="flex items-start gap-3">
              <AlertCircle className="h-5 w-5 text-amber-700 dark:text-amber-300 shrink-0 mt-0.5" />
              <div>
                <p className="text-sm font-medium text-amber-800 dark:text-amber-200">Need your ITTD certificate?</p>
                <p className="text-xs text-amber-700 dark:text-amber-300 mt-1 mb-2">
                  The Impact Texas Drivers video is required by state law before any road test. Watch it free online and print your 90-day certificate.
                </p>
                <a href="https://impacttexasdrivers.dps.texas.gov/" target="_blank" rel="noopener noreferrer">
                  <Button size="sm" variant="outline" className="border-amber-300 dark:border-amber-700 text-amber-800 dark:text-amber-200" data-testid="button-ittd">
                    Watch ITTD Video <ArrowRight className="ml-1.5 h-3.5 w-3.5" />
                  </Button>
                </a>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Test Day Stepper */}
      <section className="py-16 md:py-24 bg-muted/30" data-testid="section-test-day">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-12">
            <Badge variant="outline" className="mb-3 no-default-active-elevate">
              <Car className="h-3 w-3 mr-1" /> Test Day
            </Badge>
            <h2 className="text-3xl md:text-4xl font-bold font-heading text-foreground mb-3" data-testid="text-stepper-heading">
              What to Expect on Test Day
            </h2>
            <p className="text-muted-foreground max-w-lg mx-auto">
              Five steps from arrival to license. No surprises.
            </p>
          </div>

          <div ref={stepperRef} className="relative">
            <div className="hidden md:block absolute left-[39px] top-10 bottom-10 w-0.5 bg-border" aria-hidden />
            <div className="space-y-5">
              {TEST_DAY_STEPS.map((step, i) => (
                <div key={i} className="reveal flex gap-5" style={{ transitionDelay: `${i * 80}ms` }} data-testid={`step-test-day-${i}`}>
                  <div className="flex flex-col items-center shrink-0">
                    <div className="w-[78px] h-[78px] rounded-2xl bg-primary/10 border-2 border-primary/20 flex flex-col items-center justify-center z-10">
                      <Car className="h-5 w-5 text-primary mb-0.5" />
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
        </div>
      </section>

      {/* Tips for Passing */}
      <section ref={tipsRef} className="py-16 md:py-24" data-testid="section-tips">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-10">
            <Badge variant="outline" className="mb-3 no-default-active-elevate">
              <Star className="h-3 w-3 mr-1" /> Pro Tips
            </Badge>
            <h2 className="text-3xl md:text-4xl font-bold font-heading text-foreground mb-3" data-testid="text-tips-heading">
              Tips for Passing Your Road Test
            </h2>
            <p className="text-muted-foreground max-w-lg mx-auto">
              These are the things examiners watch most closely. Make them habits before test day.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {TIPS.map((tip, i) => (
              <div
                key={i}
                className="flex items-start gap-3 p-4 rounded-lg bg-card border border-border"
                data-testid={`tip-${i}`}
              >
                <div className="w-6 h-6 rounded-full bg-green-100 dark:bg-green-900/30 flex items-center justify-center shrink-0 mt-0.5">
                  <Check className="h-3.5 w-3.5 text-green-700 dark:text-green-400" />
                </div>
                <p className="text-sm text-foreground leading-relaxed">{tip}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* FAQ */}
      <section ref={faqRef} className="py-16 md:py-24 bg-muted/30" data-testid="section-faq">
        <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-10">
            <Badge variant="outline" className="mb-3 no-default-active-elevate">
              <HelpCircle className="h-3 w-3 mr-1" /> FAQ
            </Badge>
            <h2 className="text-3xl md:text-4xl font-bold font-heading text-foreground mb-3" data-testid="text-faq-heading">
              Frequently Asked Questions
            </h2>
          </div>

          <Accordion type="single" collapsible className="w-full space-y-2">
            {faqs.map((faq, i) => (
              <AccordionItem
                key={faq.id}
                value={`faq-${faq.id}`}
                className="bg-card border border-border rounded-lg px-5 data-[state=open]:shadow-sm"
                data-testid={`accordion-faq-${i}`}
              >
                <AccordionTrigger
                  className="text-left font-medium text-foreground hover:no-underline py-4"
                  data-testid={`button-faq-${i}`}
                >
                  {faq.question}
                </AccordionTrigger>
                <AccordionContent className="text-sm text-muted-foreground leading-relaxed pb-4" data-testid={`text-faq-answer-${i}`}>
                  {faq.answer}
                </AccordionContent>
              </AccordionItem>
            ))}
          </Accordion>
        </div>
      </section>

      {/* CTA Banner */}
      <section className="bg-primary text-primary-foreground py-14 md:py-20" data-testid="section-cta">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <div className="inline-flex items-center justify-center w-14 h-14 rounded-xl bg-white/15 mb-5">
            <Award className="h-7 w-7 text-white" />
          </div>
          <h2 className="text-3xl md:text-4xl font-bold font-heading mb-4" data-testid="text-cta-heading">
            Ready to Get Your Texas License?
          </h2>
          <p className="text-primary-foreground/80 mb-8 text-lg max-w-xl mx-auto">
            Don't wait months for a DPS appointment. Enroll today, train with our certified instructors, and take your road test right here.
          </p>

          {pkgsLoading ? (
            <Skeleton className="h-6 w-56 mx-auto mb-6 bg-white/20" />
          ) : roadTestPkg ? (
            <p className="text-primary-foreground/90 font-semibold text-lg mb-6" data-testid="text-cta-price">
              Road Test Add-On from <span className="text-[hsl(var(--accent))]">{formatPrice(roadTestPkg.price)}</span>
            </p>
          ) : (
            <p className="text-primary-foreground/70 text-sm mb-6" data-testid="text-cta-price-fallback">
              Call us for current road test pricing.
            </p>
          )}

          <div className="flex flex-wrap justify-center gap-4">
            <Link href="/teen/enroll">
              <Button size="lg" variant="secondary" className="font-semibold" data-testid="button-cta-teen">
                Enroll — Teen Program <ArrowRight className="ml-2 h-5 w-5" />
              </Button>
            </Link>
            <Link href="/adult/enroll">
              <Button
                size="lg"
                variant="secondary"
                className="font-semibold"
                data-testid="button-cta-adult"
              >
                Enroll — Adult Program <ArrowRight className="ml-2 h-5 w-5" />
              </Button>
            </Link>
          </div>

          <p className="mt-6 text-sm text-primary-foreground/60">
            Questions? <Link href="/contact"><span className="underline underline-offset-2 hover:text-primary-foreground cursor-pointer" data-testid="link-cta-contact">Contact us</span></Link> — we're happy to help.
          </p>
        </div>
      </section>

      {/* Mobile sticky CTA */}
      <div className="fixed bottom-0 left-0 right-0 z-40 md:hidden bg-background/95 backdrop-blur border-t border-border px-4 py-3" data-testid="mobile-sticky-cta">
        <div className="flex gap-2">
          <Link href="/teen/enroll" className="flex-1">
            <Button className="w-full" data-testid="button-mobile-teen">
              Teen Enroll
            </Button>
          </Link>
          <Link href="/adult/enroll" className="flex-1">
            <Button variant="outline" className="w-full" data-testid="button-mobile-adult">
              Adult Enroll
            </Button>
          </Link>
        </div>
      </div>
      <div className="h-20 md:hidden" />
    </div>
  );
}
