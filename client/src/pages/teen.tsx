import { useRef } from "react";
import { Link } from "wouter";
import TeenEducationImg from "@assets/TeenEducation_1778969605856.webp";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import {
  BookOpen, Car, CheckCircle, Clock, Users, Shield, ArrowRight,
  FileText, AlertCircle, Award, Check,
} from "lucide-react";
import { TEEN_ROAD_TEST_REQUIREMENTS } from "@/lib/constants";
import { useScrollReveal } from "@/hooks/use-scroll-reveal";
import { LocationPackageTabs } from "@/components/location-package-tabs";

const DL15_URL = "https://www.dps.texas.gov/internetforms/Forms/DL-15.pdf";

const DOCUMENTS = [
  {
    label: "Proof of Identification",
    detail: "Birth Certificate",
    link: DL15_URL,
  },
  {
    label: "Proof of Social Security Number",
    detail: "SSN card or document",
    link: DL15_URL,
  },
  {
    label: "Proof of US Citizenship or Legal Residency",
    detail: "Passport, visa, or citizenship docs",
    link: DL15_URL,
  },
  {
    label: "Proof of Texas Residency",
    detail: "Utility bill, bank statement, etc.",
    link: DL15_URL,
  },
  {
    label: "Verification of Enrollment & Attendance (VOE)",
    detail: "Required to verify school enrollment",
    link: "https://www.tdlr.texas.gov/driver/forms/VOE.pdf",
  },
  {
    label: "DPS DL-15 Document Checklist",
    detail: "Download and check off before your visit",
    link: DL15_URL,
  },
  {
    label: "Schedule DPS appointment - Location",
    detail: "Book your DPS appointment online",
    link: "https://www.dps.texas.gov/section/driver-license/driver-license-services-appointments",
  },
];


export default function TeenPage() {
  const heroRef = useScrollReveal();
  const phasesRef = useScrollReveal();
  const docsRef = useScrollReveal();
  const roadTestRef = useScrollReveal();
  const packagesRef = useScrollReveal();

  return (
    <div data-testid="page-teen">
      {/* Hero */}
      <section
        ref={heroRef}
        className="relative py-16 md:py-24 overflow-hidden"
        data-testid="section-teen-hero"
      >
        <div
          className="absolute inset-0 bg-cover bg-center transition-transform duration-[8000ms] hover:scale-105"
          style={{ backgroundImage: `url('${TeenEducationImg}')` }}
        />
        <div className="absolute inset-0 bg-gradient-to-br from-primary/90 via-primary/75 to-primary/50" />
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,_hsl(var(--accent)/0.3),_transparent_60%)]" />

        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
          <div className="max-w-2xl animate-fade-in-up">
            <Badge variant="secondary" className="mb-4 no-default-active-elevate text-sm px-3 py-1">
              <Users className="h-3.5 w-3.5 mr-1.5" /> Ages 14–17
            </Badge>
            <h1 className="text-4xl md:text-6xl font-bold font-heading text-white mb-5 leading-tight">
              Teen Drivers<br />Education
            </h1>
            <p className="text-white/85 text-lg md:text-xl leading-relaxed mb-8">
              Comprehensive, TDLR-approved driver education built for teens. Our expert instructors guide students from first classroom lesson to road-ready confidence — safely and thoroughly.
            </p>
            <div className="flex flex-wrap gap-3">
              <Link href="/teen/enroll">
                <Button size="lg" variant="secondary" className="font-semibold" data-testid="button-teen-enroll-hero">
                  Start Enrollment <ArrowRight className="ml-2 h-4 w-4" />
                </Button>
              </Link>
              <a href="#packages">
                <Button size="lg" variant="secondary" className="font-semibold" data-testid="button-teen-view-packages">
                  View Packages
                </Button>
              </a>
            </div>
          </div>
        </div>
      </section>

      {/* Program stats bar */}
      <div className="bg-primary/5 border-y border-border">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-center">
            {[
              { value: "24 hrs", label: "Classroom instruction", icon: BookOpen },
              { value: "14 hrs", label: "Behind-the-wheel", icon: Car },
              { value: "7", label: "Drive sessions", icon: Clock },
              { value: "7", label: "Observation sessions", icon: Clock },
            ].map(({ value, label, icon: Icon }) => (
              <div key={label} className="flex flex-col items-center gap-1 py-2">
                <Icon className="h-5 w-5 text-primary mb-1" />
                <span className="text-xl font-bold text-foreground">{value}</span>
                <span className="text-xs text-muted-foreground">{label}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Two Phases */}
      <section ref={phasesRef} className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 md:py-20">
        <div className="text-center mb-12">
          <h2 className="text-3xl md:text-4xl font-bold font-heading text-foreground mb-3">How the Program Works</h2>
          <p className="text-muted-foreground max-w-xl mx-auto">Our two-phase program meets every TDLR requirement and builds real driving skill — not just exam knowledge.</p>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          {/* Phase 1 */}
          <Card className="p-0 overflow-hidden hover-elevate" data-testid="card-phase-1">
            <div className="h-2 bg-primary" />
            <div className="p-7">
              <div className="flex items-center gap-3 mb-5">
                <div className="w-12 h-12 rounded-xl bg-primary/10 flex items-center justify-center shrink-0">
                  <BookOpen className="h-6 w-6 text-primary" />
                </div>
                <div>
                  <p className="text-xs font-semibold text-primary uppercase tracking-widest">Phase 1</p>
                  <h3 className="text-xl font-bold font-heading text-foreground">Classroom Instruction</h3>
                </div>
              </div>
              <p className="text-muted-foreground mb-5 leading-relaxed">
                Students attend <strong>2 hours of class per day for 12 days</strong> — 24 total classroom hours. Our instructors use the latest technology and proven pedagogy to deliver an engaging learning experience.
              </p>
              <div className="bg-muted/50 rounded-lg p-4 mb-5">
                <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-3">Topics Covered</p>
                <div className="grid grid-cols-2 gap-2">
                  {["Traffic Laws & Signs","Driver Preparation","Distracted Driving","Alcohol & Drug Awareness","Consumer Responsibility","Defensive Driving"].map(t => (
                    <div key={t} className="flex items-center gap-1.5 text-sm text-foreground">
                      <Check className="h-3.5 w-3.5 text-primary shrink-0" />{t}
                    </div>
                  ))}
                </div>
              </div>
              <div className="flex items-start gap-2 p-3 rounded-lg bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800">
                <AlertCircle className="h-4 w-4 text-amber-600 shrink-0 mt-0.5" />
                <p className="text-xs text-amber-800 dark:text-amber-200">
                  A minimum grade of <strong>70</strong> on all coursework is required to receive the DE-964 TDLR completion certificate.
                </p>
              </div>
              <div className="mt-4 flex items-center gap-2 text-sm text-muted-foreground">
                <Award className="h-4 w-4 text-primary" />
                <span>Students can apply for permit at DPS after attending 3 days of class and passing the written exam with 70% grade</span>
              </div>
            </div>
          </Card>

          {/* Phase 2 */}
          <Card className="p-0 overflow-hidden hover-elevate" data-testid="card-phase-2">
            <div className="h-2 bg-accent" />
            <div className="p-7">
              <div className="flex items-center gap-3 mb-5">
                <div className="w-12 h-12 rounded-xl bg-accent/15 flex items-center justify-center shrink-0">
                  <Car className="h-6 w-6 text-accent-foreground" />
                </div>
                <div>
                  <p className="text-xs font-semibold text-accent-foreground uppercase tracking-widest">Phase 2</p>
                  <h3 className="text-xl font-bold font-heading text-foreground">In-Car Instruction</h3>
                </div>
              </div>
              <p className="text-muted-foreground mb-5 leading-relaxed">
                After receiving your learner's permit, you'll complete <strong>7 driving sessions of 2 hours each</strong> — 1 hour driving + 1 hour observing — for <strong>14 total hours</strong> of in-car experience.
              </p>
              <div className="bg-muted/50 rounded-lg p-4 mb-5">
                <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-3">Session Structure</p>
                <div className="space-y-2">
                  {[
                    "Instructor reviews your previous session grade before each drive",
                    "Students are graded on performance every session",
                    "Progress letter sent home after session 3–4 if extra help is needed",
                    "By session 7, students are road-test ready",
                  ].map(item => (
                    <div key={item} className="flex items-start gap-1.5 text-sm text-foreground">
                      <Check className="h-3.5 w-3.5 text-primary shrink-0 mt-0.5" />{item}
                    </div>
                  ))}
                </div>
              </div>
              <div className="flex items-start gap-2 p-3 rounded-lg bg-blue-50 dark:bg-blue-950/30 border border-blue-200 dark:border-blue-800">
                <Shield className="h-4 w-4 text-blue-600 shrink-0 mt-0.5" />
                <p className="text-xs text-blue-800 dark:text-blue-200">
                  <strong>Permit required before Phase 2 begins.</strong> Your permit is obtained at DPS after passing the written test, which you can prepare for during Phase 1.
                </p>
              </div>
            </div>
          </Card>
        </div>
      </section>

      {/* Documents + Road Test */}
      <section ref={docsRef} className="bg-muted/30 py-14 md:py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-12">
            {/* Documents */}
            <div data-testid="section-documents">
              <div className="flex items-center gap-3 mb-6">
                <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center shrink-0">
                  <FileText className="h-5 w-5 text-primary" />
                </div>
                <h2 className="text-2xl font-bold font-heading text-foreground">Getting Your Learner's Permit</h2>
              </div>
              <p className="text-muted-foreground mb-6">Bring the following documents to your local DPS office to obtain your learner's permit after day 3 of the classroom phase.</p>
              <div className="space-y-3">
                {DOCUMENTS.map((doc, i) => (
                  <a
                    key={i}
                    href={doc.link}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-start gap-3 p-3.5 rounded-lg bg-background border border-border hover:border-primary/50 hover:bg-primary/5 transition-colors group"
                    data-testid={`doc-link-${i}`}
                  >
                    <CheckCircle className="h-5 w-5 text-primary shrink-0 mt-0.5" />
                    <div>
                      <p className="text-sm font-medium text-foreground group-hover:text-primary transition-colors">{doc.label}</p>
                      <p className="text-xs text-muted-foreground mt-0.5">{doc.detail}</p>
                    </div>
                    <ArrowRight className="h-4 w-4 text-muted-foreground group-hover:text-primary shrink-0 mt-0.5 ml-auto transition-colors" />
                  </a>
                ))}
              </div>
            </div>

            {/* Road Test */}
            <div ref={roadTestRef} data-testid="section-road-test-requirements">
              <div className="flex items-center gap-3 mb-6">
                <div className="w-10 h-10 rounded-lg bg-accent/20 flex items-center justify-center shrink-0">
                  <Award className="h-5 w-5 text-accent-foreground" />
                </div>
                <h2 className="text-2xl font-bold font-heading text-foreground">Road Test Requirements</h2>
              </div>
              <p className="text-muted-foreground mb-6">
                We are DPS-authorized to administer road tests — skip the long DPS waiting list and take your test right here. To be eligible, students must meet all of the following requirements:
              </p>
              <div className="space-y-3">
                {TEEN_ROAD_TEST_REQUIREMENTS.map((req, i) => (
                  <div key={i} className="flex items-start gap-3 p-3.5 rounded-lg bg-background border border-border" data-testid={`road-test-req-${i}`}>
                    <div className="w-6 h-6 rounded-full bg-primary text-primary-foreground flex items-center justify-center text-xs font-bold shrink-0 mt-0.5">
                      {i + 1}
                    </div>
                    <p className="text-sm text-foreground leading-relaxed">{req}</p>
                  </div>
                ))}
              </div>
              <div className="mt-5 p-4 rounded-lg bg-primary/5 border border-primary/20">
                <p className="text-sm text-foreground font-medium mb-1">Need the ITTD Impact Video?</p>
                <p className="text-xs text-muted-foreground mb-2">All students must watch this Texas-required video before taking their road test. Certificate valid for 90 days.</p>
                <a href="https://impacttexasdrivers.dps.texas.gov/" target="_blank" rel="noopener noreferrer">
                  <Button size="sm" variant="outline" data-testid="button-ittd-link">
                    Watch ITTD Video <ArrowRight className="ml-1.5 h-3.5 w-3.5" />
                  </Button>
                </a>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Packages */}
      <section id="packages" ref={packagesRef} className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 md:py-20" data-testid="section-teen-packages">
        <div className="text-center mb-10">
          <h2 className="text-3xl md:text-4xl font-bold font-heading text-foreground mb-3">Choose Your Package</h2>
          <p className="text-muted-foreground max-w-xl mx-auto">All teen packages are TDLR-approved and include instruction from our certified educators.</p>
        </div>
        <LocationPackageTabs audienceFilter="TEENS" enrollPath="/teen/enroll" />
      </section>

      {/* CTA strip */}
      <section className="bg-primary text-primary-foreground py-12 md:py-16" data-testid="section-teen-cta">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <h2 className="text-3xl md:text-4xl font-bold font-heading mb-4">Ready to Get Started?</h2>
          <p className="text-primary-foreground/80 mb-8 text-lg">
            Enroll today and reserve your spot in the next available class. Limited seats — don't wait.
          </p>
          <div className="flex flex-wrap justify-center gap-4">
            <Link href="/teen/enroll">
              <Button size="lg" variant="secondary" className="font-semibold" data-testid="button-teen-cta">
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
      <div className="fixed bottom-0 left-0 right-0 z-40 md:hidden bg-background/95 backdrop-blur border-t border-border px-4 py-3" data-testid="mobile-sticky-cta-teen">
        <Link href="/teen/enroll">
          <Button className="w-full" size="lg" data-testid="button-teen-sticky-mobile">
            Enroll Now — Teen Program <ArrowRight className="ml-2 h-4 w-4" />
          </Button>
        </Link>
      </div>
      <div className="h-20 md:hidden" />
    </div>
  );
}
