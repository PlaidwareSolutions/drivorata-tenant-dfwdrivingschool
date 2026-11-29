import { QUICK_LINKS, TEEN_DOCS, ADULT_DOCS, DOWNLOADS, STUDY_MATERIALS, VIDEOS, CSEA_TOPICS } from "@/content/state-tx";
import { useState, useRef, useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import type { Faq } from "@shared/schema";
import csea1Img from "@assets/csea-step-1-pull-over.png";
import csea2Img from "@assets/csea-step-2-engine-off.png";
import csea3Img from "@assets/csea-step-3-hands-visible.png";
import csea4Img from "@assets/csea-step-4-wait-for-officer.png";
import csea5Img from "@assets/csea-step-5-present-documents.png";
import csea6Img from "@assets/csea-step-6-stay-calm.png";
import csea7Img from "@assets/csea-step-7-address-later.png";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useScrollReveal, useScrollRevealMany } from "@/hooks/use-scroll-reveal";
import {
  ExternalLink, Download, Play, FileText, Shield, BookOpen,
  ChevronDown, ChevronUp, CheckSquare, AlertCircle, Video,
  Scale, Users, MessageSquare, Youtube,
} from "lucide-react";









const CSEA_STEPS = [
  {
    title: "Pull Over Safely",
    desc: "Signal immediately, slow down, and move to the right shoulder.",
    img: csea1Img,
  },
  {
    title: "Turn Off the Engine",
    desc: "Shut off the car and turn on your hazard lights.",
    img: csea2Img,
  },
  {
    title: "Hands Visible",
    desc: "Place both hands on the steering wheel where the officer can see them.",
    img: csea3Img,
  },
  {
    title: "Wait for Instructions",
    desc: "Do not reach for your wallet or glove box until told to do so.",
    img: csea4Img,
  },
  {
    title: "Present Your Documents",
    desc: "Provide your license, registration, and proof of insurance when asked.",
    img: csea5Img,
  },
  {
    title: "Stay Calm & Respectful",
    desc: "Speak clearly, remain cooperative, and follow all lawful instructions.",
    img: csea6Img,
  },
  {
    title: "Address Issues Later",
    desc: "If you believe your rights were violated, resolve it after the stop — not during.",
    img: csea7Img,
  },
];

const TOC_ITEMS = [
  { id: "study-materials", label: "Textbooks & Handbooks" },
  { id: "ittd", label: "ITTD Video" },
  { id: "csea", label: "Community Safety Act" },
  { id: "csea-topics", label: "Required Topics", indent: true },
  { id: "traffic-stop", label: "Traffic Stop Guide", indent: true },
  { id: "csea-materials", label: "CSEA Study Materials", indent: true },
  { id: "document-checklist", label: "Document Checklist" },
  { id: "faq", label: "FAQ" },
  ...(DOWNLOADS.length > 0 ? [{ id: "downloads", label: "Downloads" }] : []),
  ...(VIDEOS.length > 0 ? [{ id: "videos", label: "Study Videos" }] : []),
];

function ResourcesTOC() {
  const [activeId, setActiveId] = useState<string>("");

  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((e) => e.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio);
        if (visible.length > 0) setActiveId(visible[0].target.id);
      },
      { rootMargin: "-15% 0% -65% 0%", threshold: 0 }
    );
    TOC_ITEMS.forEach(({ id }) => {
      const el = document.getElementById(id);
      if (el) observer.observe(el);
    });
    return () => observer.disconnect();
  }, []);

  const handleClick = (id: string) => {
    const el = document.getElementById(id);
    if (el) el.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  return (
    <aside className="hidden xl:block w-52 shrink-0 sticky top-24 h-fit self-start" data-testid="toc-aside">
      <nav
        aria-label="Table of contents"
        data-testid="toc-nav"
      >
        <div className="bg-card border border-border rounded-lg shadow-sm p-4">
          <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-3">
            On This Page
          </p>
          <ul className="space-y-0.5">
            {TOC_ITEMS.map((item) => (
              <li key={item.id}>
                <button
                  onClick={() => handleClick(item.id)}
                  className={`w-full text-left text-xs leading-snug rounded px-2 py-1.5 transition-colors ${
                    item.indent ? "pl-5" : ""
                  } ${
                    activeId === item.id
                      ? "bg-primary/10 text-primary font-semibold"
                      : "text-muted-foreground hover:text-foreground hover:bg-muted"
                  }`}
                  data-testid={`toc-item-${item.id}`}
                >
                  {item.indent && (
                    <span className="mr-1 text-muted-foreground/40">↳</span>
                  )}
                  {item.label}
                </button>
              </li>
            ))}
          </ul>
        </div>
      </nav>
    </aside>
  );
}

function FaqItem({ question, answer, index }: { question: string; answer: string; index: number }) {
  const [open, setOpen] = useState(false);
  return (
    <div
      className="border border-border rounded-md overflow-hidden"
      data-testid={`faq-item-${index}`}
    >
      <button
        onClick={() => setOpen(o => !o)}
        className="w-full flex items-center justify-between gap-3 p-4 text-left hover:bg-muted/50 transition-colors"
        data-testid={`faq-toggle-${index}`}
        aria-expanded={open}
      >
        <span className="font-medium text-foreground text-sm leading-snug">{question}</span>
        {open
          ? <ChevronUp className="h-4 w-4 text-primary shrink-0" />
          : <ChevronDown className="h-4 w-4 text-muted-foreground shrink-0" />
        }
      </button>
      {open && (
        <div className="px-4 pb-4 text-sm text-muted-foreground border-t border-border bg-muted/20" data-testid={`faq-answer-${index}`}>
          <p className="pt-3 leading-relaxed">{answer}</p>
        </div>
      )}
    </div>
  );
}

export default function ResourcesPage() {
  const heroRef = useScrollReveal();
  const quickLinksRef = useRef<HTMLDivElement>(null);
  const studyMaterialsRef = useRef<HTMLDivElement>(null);
  const checklistRef = useRef<HTMLDivElement>(null);
  const downloadsRef = useRef<HTMLDivElement>(null);
  const videosRef = useRef<HTMLDivElement>(null);
  const cseaTopicsRef = useRef<HTMLDivElement>(null);
  const cseaStepperRef = useRef<HTMLDivElement>(null);
  const ittdRef = useScrollReveal();
  const faqHeadRef = useScrollReveal();

  const { data: allFaqs } = useQuery<Faq[]>({ queryKey: ["/api/faqs"] });
  const faqs = (allFaqs ?? []).filter(f => f.category === "resources");

  useScrollRevealMany(quickLinksRef, ".reveal");
  useScrollRevealMany(studyMaterialsRef, ".reveal");
  useScrollRevealMany(checklistRef, ".reveal");
  useScrollRevealMany(downloadsRef, ".reveal");
  useScrollRevealMany(videosRef, ".reveal");
  useScrollRevealMany(cseaTopicsRef, ".reveal");
  useScrollRevealMany(cseaStepperRef, ".reveal");

  return (
    <div data-testid="page-resources">
      {/* Hero — full-width, outside two-column layout */}
      <section className="relative py-20 md:py-28 overflow-hidden bg-primary" data-testid="section-resources-hero">
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,_hsl(var(--accent)/0.30),_transparent_60%)]" />
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_bottom_left,_rgba(0,0,0,0.35),_transparent_65%)]" />
        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl animate-fade-in-up" ref={heroRef}>
            <Badge variant="secondary" className="mb-4 no-default-active-elevate" data-testid="badge-resources-label">
              Student Resources
            </Badge>
            <h1 className="text-3xl md:text-5xl font-bold font-heading text-white mb-4" data-testid="text-resources-heading">
              Resources &amp; Documents
            </h1>
            <p className="text-lg text-white/75 leading-relaxed">
              Everything you need — TDLR info, document checklists, study links, and answers to common questions — all in one place.
            </p>
          </div>
        </div>
      </section>

      {/* Two-column layout: main content (flex-1) + sticky TOC (xl+) */}
      <div className="xl:flex xl:items-start xl:gap-8 xl:max-w-7xl xl:mx-auto">
        <main className="flex-1 min-w-0">

      <section className="py-16 md:py-20" data-testid="section-quick-links">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-10">
            <h2 className="text-2xl md:text-3xl font-bold font-heading text-foreground mb-3" data-testid="text-quick-links-heading">
              Quick Links
            </h2>
            <p className="text-muted-foreground max-w-xl mx-auto text-sm">
              Official Texas government and regulatory resources you'll need during your driver education journey.
            </p>
          </div>
          <div ref={quickLinksRef} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {QUICK_LINKS.map((link, i) => (
              <a
                key={link.label}
                href={link.href}
                target="_blank"
                rel="noopener noreferrer"
                className={`reveal block rounded-md border p-5 hover-elevate transition-all ${link.color}`}
                style={{ transitionDelay: `${i * 80}ms` }}
                data-testid={`link-quick-${i}`}
              >
                <div className={`w-10 h-10 rounded-md flex items-center justify-center mb-3 ${link.iconBg}`}>
                  <link.icon className={`h-5 w-5 ${link.iconColor}`} />
                </div>
                <p className="font-semibold text-foreground text-sm mb-1">{link.label}</p>
                <p className="text-xs text-muted-foreground leading-snug">{link.description}</p>
                <div className="flex items-center gap-1 mt-3 text-xs font-medium text-primary">
                  Visit site <ExternalLink className="h-3 w-3" />
                </div>
              </a>
            ))}
          </div>
        </div>
      </section>

      {/* ── Study Materials: Textbooks & Handbooks ── */}
      <section className="py-16 md:py-20 bg-muted/30" data-testid="section-study-materials" id="study-materials">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-10">
            <Badge variant="outline" className="mb-3 no-default-active-elevate">
              <BookOpen className="h-3 w-3 mr-1" /> Textbooks &amp; Handbooks
            </Badge>
            <h2 className="text-2xl md:text-3xl font-bold font-heading text-foreground mb-3" data-testid="text-study-materials-heading">
              Study Materials
            </h2>
            <p className="text-muted-foreground max-w-xl mx-auto text-sm">
              Official handbooks and in-class course materials for Teen Drivers Education. Click any cover to access the document.
            </p>
          </div>
          <div ref={studyMaterialsRef} className="grid grid-cols-2 md:grid-cols-4 gap-5 max-w-4xl mx-auto">
            {STUDY_MATERIALS.map((material, i) => (
              <a
                key={i}
                href={material.href}
                target="_blank"
                rel="noopener noreferrer"
                className="reveal block group"
                style={{ transitionDelay: `${i * 80}ms` }}
                data-testid={`link-study-material-${i}`}
              >
                <Card className="overflow-hidden hover-elevate h-full flex flex-col">
                  <div className="relative overflow-hidden bg-muted aspect-[3/4]">
                    {material.img ? (
                      <img
                        src={material.img}
                        alt={material.imgAlt}
                        className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                        data-testid={`img-study-material-${i}`}
                      />
                    ) : (
                      <div className="w-full h-full flex flex-col items-center justify-center gap-2 p-4 text-center bg-gradient-to-br from-primary/15 to-accent/20" data-testid={`img-study-material-${i}`}>
                        <BookOpen className="h-10 w-10 text-foreground/70" />
                        <span className="text-xs font-semibold text-foreground/80">{material.title}</span>
                      </div>
                    )}
                    <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300 flex items-end p-3">
                      <div className="flex items-center gap-1.5 text-white text-xs font-semibold">
                        <material.ctaIcon className="h-3.5 w-3.5" />
                        {material.cta}
                      </div>
                    </div>
                  </div>
                  <div className="p-3 flex flex-col gap-1 flex-1">
                    <p className="font-semibold text-foreground text-xs leading-snug">{material.title}</p>
                    <p className="text-xs text-muted-foreground leading-snug flex-1 line-clamp-3">{material.description}</p>
                    <div className="flex items-center gap-1 text-xs font-medium text-primary mt-1">
                      <material.ctaIcon className="h-3 w-3" /> {material.cta}
                    </div>
                  </div>
                </Card>
              </a>
            ))}
          </div>
        </div>
      </section>

      <section className="py-14 md:py-20 bg-primary text-white" data-testid="section-ittd" id="ittd">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center" ref={ittdRef}>
          <div className="inline-flex items-center justify-center w-14 h-14 rounded-md bg-white/10 mb-6">
            <Play className="h-7 w-7 text-white" />
          </div>
          <h2 className="text-2xl md:text-3xl font-bold font-heading mb-4" data-testid="text-ittd-heading">
            Texas Impact Traffic &amp; Driving (ITTD) Video
          </h2>
          <p className="text-white/80 leading-relaxed max-w-2xl mx-auto mb-8 text-sm md:text-base">
            Required for <strong className="text-white">ALL students</strong> seeking a Texas driver's license.
            Watch the Teen or Young Adult video before your road test. Your ITTD certificate is valid for only <strong className="text-white">90 days</strong>.
          </p>
          <Button
            size="lg"
            variant="secondary"
            className="font-semibold"
            asChild
            data-testid="button-ittd-video"
          >
            <a
              href="https://impacttexasdrivers.dps.texas.gov/"
              target="_blank"
              rel="noopener noreferrer"
              data-testid="link-ittd-video"
            >
              Watch ITTD Video <ExternalLink className="ml-2 h-4 w-4" />
            </a>
          </Button>
        </div>
      </section>

      {/* ── Community Safety Education Act ── */}

      {/* 1: Intro band */}
      <section className="py-14 md:py-20 bg-primary text-primary-foreground" data-testid="section-csea-intro" id="csea">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col md:flex-row md:items-center gap-10 md:gap-16">
            <div className="flex-1">
              <Badge variant="secondary" className="mb-4 no-default-active-elevate text-foreground" data-testid="badge-csea">
                Required by Texas Law · SB 30
              </Badge>
              <h2 className="text-2xl md:text-4xl font-bold font-heading mb-4" data-testid="text-csea-heading">
                Community Safety Education Act
              </h2>
              <p className="text-primary-foreground/80 text-sm md:text-base leading-relaxed max-w-lg">
                Passed by the 85th Texas Legislature in 2017, SB 30 standardizes how Texas drivers and law enforcement
                interact during traffic stops — and is a required part of every Texas drivers education course.
              </p>
            </div>
            <div className="flex gap-10 md:gap-14 shrink-0">
              {[
                { value: "2017", label: "Year Enacted" },
                { value: "5", label: "Required Topics" },
                { value: "16 min", label: "Flashing Lights Video" },
              ].map(stat => (
                <div key={stat.label} className="text-center" data-testid={`csea-stat-${stat.label.replace(/\s/g,"-").toLowerCase()}`}>
                  <div className="text-3xl md:text-4xl font-bold font-heading text-[hsl(var(--accent))]">{stat.value}</div>
                  <div className="text-xs text-primary-foreground/70 mt-1 leading-tight max-w-[80px]">{stat.label}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* 2: Five required topics */}
      <section className="py-16 md:py-20 bg-background" data-testid="section-csea-topics" id="csea-topics">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-10">
            <Badge variant="outline" className="mb-3 no-default-active-elevate">
              5 Required Curriculum Topics
            </Badge>
            <h2 className="text-2xl md:text-3xl font-bold font-heading text-foreground mb-3" data-testid="text-csea-topics-heading">
              What You're Required to Learn
            </h2>
            <p className="text-muted-foreground max-w-xl mx-auto text-sm">
              Every Texas drivers education course must cover all five of these topics under SB 30.
            </p>
          </div>
          <div ref={cseaTopicsRef} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 max-w-5xl mx-auto">
            {CSEA_TOPICS.map((topic, i) => (
              <Card
                key={i}
                className={`reveal p-5 border-l-4 ${topic.border} overflow-visible${i === 4 ? " lg:col-start-2" : ""}`}
                style={{ transitionDelay: `${i * 80}ms` }}
                data-testid={`card-csea-topic-${i}`}
              >
                <div className="flex items-start justify-between mb-4">
                  <div className={`w-12 h-12 rounded-lg flex items-center justify-center ${topic.iconBg}`}>
                    <topic.icon className={`h-8 w-8 ${topic.iconColor}`} />
                  </div>
                  <span className={`text-xs font-bold font-mono ${topic.numColor} bg-muted px-2 py-0.5 rounded-full`}>
                    {topic.num}
                  </span>
                </div>
                <h3 className="font-semibold text-foreground text-sm leading-snug mb-1" data-testid={`text-csea-topic-title-${i}`}>{topic.title}</h3>
                <p className="text-xs text-muted-foreground leading-relaxed">{topic.desc}</p>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* 3: Traffic stop stepper */}
      <section className="py-16 md:py-20 bg-card" data-testid="section-csea-stepper" id="traffic-stop">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-12">
            <Badge variant="outline" className="mb-3 no-default-active-elevate">Traffic Stop Guide</Badge>
            <h2 className="text-2xl md:text-3xl font-bold font-heading text-foreground mb-2" data-testid="text-csea-stepper-heading">
              What To Do If You're Pulled Over
            </h2>
            <p className="text-muted-foreground text-sm">Follow these 7 steps — in order.</p>
          </div>
          <div ref={cseaStepperRef}>
            {CSEA_STEPS.map((step, i) => (
              <div
                key={i}
                className="reveal flex gap-4 md:gap-6"
                style={{ transitionDelay: `${i * 70}ms` }}
                data-testid={`csea-step-${i}`}
              >
                {/* Circle + dashed connector */}
                <div className="flex flex-col items-center shrink-0">
                  <div className="w-10 h-10 rounded-full bg-primary text-primary-foreground flex items-center justify-center font-bold text-sm shadow-md">
                    {i + 1}
                  </div>
                  {i < CSEA_STEPS.length - 1 && (
                    <div className="flex-1 border-l-2 border-dashed border-primary/25 my-1" style={{ minHeight: "36px" }} />
                  )}
                </div>
                {/* Card: text left, image right */}
                <Card className={`flex-1 overflow-hidden flex flex-col sm:flex-row ${i < CSEA_STEPS.length - 1 ? "mb-4" : ""}`}>
                  <div className="flex-1 p-4 flex flex-col justify-center">
                    <h3 className="font-semibold text-foreground text-sm md:text-base leading-snug" data-testid={`text-csea-step-title-${i}`}>
                      {step.title}
                    </h3>
                    <p className="text-xs md:text-sm text-muted-foreground mt-1 leading-relaxed">{step.desc}</p>
                  </div>
                  <div className="sm:w-48 md:w-56 shrink-0 overflow-hidden bg-muted">
                    <img
                      src={step.img}
                      alt={step.title}
                      className="w-full h-full object-cover aspect-video sm:aspect-auto"
                      style={{ minHeight: "110px", maxHeight: "160px" }}
                      data-testid={`img-csea-step-${i}`}
                    />
                  </div>
                </Card>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 4: CTA resources bar */}
      <section className="py-12 md:py-16 bg-muted/40 border-y border-border" data-testid="section-csea-cta" id="csea-materials">
        <div className="max-w-xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <h3 className="font-semibold text-foreground mb-6 text-base" data-testid="text-csea-cta-heading">
            Study the Official Materials
          </h3>
          <div className="flex flex-col sm:flex-row gap-3 justify-center">
            <a
              href="https://www.youtube.com/watch?v=i27qK1hRGFg"
              target="_blank"
              rel="noopener noreferrer"
              data-testid="link-csea-video"
            >
              <Button size="lg" className="gap-2 w-full sm:w-auto">
                <Play className="h-4 w-4" /> Watch Flashing Lights Video
              </Button>
            </a>
            <a
              href="https://www.texasgateway.org/resource/flashing-lights-senate-bill-30"
              target="_blank"
              rel="noopener noreferrer"
              data-testid="link-csea-gateway"
            >
              <Button size="lg" variant="outline" className="gap-2 w-full sm:w-auto">
                <ExternalLink className="h-4 w-4" /> Official Materials — Texas Gateway
              </Button>
            </a>
          </div>
          <p className="text-sm text-muted-foreground mt-5">
            The 16-minute Flashing Lights video is required for all Texas drivers ed students.
          </p>
        </div>
      </section>

      <section className="py-16 md:py-20 bg-card" data-testid="section-checklist" id="document-checklist">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-10">
            <Badge variant="outline" className="mb-3 no-default-active-elevate">
              <CheckSquare className="h-3 w-3 mr-1" /> Document Checklist
            </Badge>
            <h2 className="text-2xl md:text-3xl font-bold font-heading text-foreground mb-3" data-testid="text-checklist-heading">
              What to Bring to DPS
            </h2>
            <p className="text-muted-foreground max-w-xl mx-auto text-sm">
              Make sure you have everything ready before your DPS visit to avoid delays.
            </p>
          </div>
          <div ref={checklistRef} className="grid grid-cols-1 md:grid-cols-2 gap-6 max-w-4xl mx-auto">
            <Card className="reveal p-6 overflow-visible" data-testid="card-checklist-teen">
              <div className="flex items-center gap-2 mb-5">
                <div className="w-8 h-8 rounded-md bg-blue-100 dark:bg-blue-900/40 flex items-center justify-center shrink-0">
                  <Shield className="h-4 w-4 text-blue-600 dark:text-blue-400" />
                </div>
                <h3 className="font-semibold text-foreground">Teen Students</h3>
                <Badge variant="secondary" className="ml-auto text-xs no-default-active-elevate">Ages 14–17</Badge>
              </div>
              <ul className="space-y-3">
                {TEEN_DOCS.map((doc, i) => (
                  <li key={i} className="flex items-start gap-2 text-sm" data-testid={`teen-doc-${i}`}>
                    <CheckSquare className="h-4 w-4 text-primary mt-0.5 shrink-0" />
                    {doc.href ? (
                      <a
                        href={doc.href}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-primary underline underline-offset-2 hover:text-primary/80 transition-colors"
                        data-testid={`teen-doc-link-${i}`}
                      >
                        {doc.label}
                      </a>
                    ) : (
                      <span className="text-muted-foreground">{doc.label}</span>
                    )}
                  </li>
                ))}
              </ul>
            </Card>

            <Card className="reveal p-6 overflow-visible" style={{ transitionDelay: "100ms" }} data-testid="card-checklist-adult">
              <div className="flex items-center gap-2 mb-5">
                <div className="w-8 h-8 rounded-md bg-green-100 dark:bg-green-900/40 flex items-center justify-center shrink-0">
                  <Shield className="h-4 w-4 text-green-600 dark:text-green-400" />
                </div>
                <h3 className="font-semibold text-foreground">Adult Students</h3>
                <Badge variant="secondary" className="ml-auto text-xs no-default-active-elevate">Ages 18+</Badge>
              </div>
              <ul className="space-y-3">
                {ADULT_DOCS.map((doc, i) => (
                  <li key={i} className="flex items-start gap-2 text-sm" data-testid={`adult-doc-${i}`}>
                    <CheckSquare className="h-4 w-4 text-primary mt-0.5 shrink-0" />
                    <span className="text-muted-foreground">{doc.label}</span>
                  </li>
                ))}
              </ul>
              <div className="mt-5 p-3 rounded-md bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 flex items-start gap-2">
                <AlertCircle className="h-4 w-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
                <p className="text-xs text-amber-700 dark:text-amber-300 leading-snug">
                  Your ITTD certificate must be less than 90 days old at the time of your road test.
                </p>
              </div>
            </Card>
          </div>
        </div>
      </section>

      <section className="py-16 md:py-20" data-testid="section-faq" id="faq">
        <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-10" ref={faqHeadRef}>
            <Badge variant="outline" className="mb-3 no-default-active-elevate">FAQ</Badge>
            <h2 className="text-2xl md:text-3xl font-bold font-heading text-foreground mb-3" data-testid="text-faq-heading">
              Frequently Asked Questions
            </h2>
            <p className="text-muted-foreground text-sm">
              Answers to the most common questions about Texas driver education requirements and our programs.
            </p>
          </div>
          <div className="space-y-2" data-testid="faq-list">
            {faqs.map((faq, i) => (
              <FaqItem key={faq.id} question={faq.question} answer={faq.answer} index={i} />
            ))}
          </div>
        </div>
      </section>

      {DOWNLOADS.length > 0 && (
      <section className="py-16 md:py-20 bg-card" data-testid="section-downloads" id="downloads">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-10">
            <Badge variant="outline" className="mb-3 no-default-active-elevate">
              <Download className="h-3 w-3 mr-1" /> Downloads
            </Badge>
            <h2 className="text-2xl md:text-3xl font-bold font-heading text-foreground mb-3" data-testid="text-downloads-heading">
              Downloadable Forms &amp; Documents
            </h2>
            <p className="text-muted-foreground max-w-xl mx-auto text-sm">
              Official Texas government forms — all links open the source document directly.
            </p>
          </div>
          <div ref={downloadsRef} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 max-w-5xl mx-auto">
            {DOWNLOADS.map((doc, i) => (
              <a
                key={i}
                href={doc.href}
                target="_blank"
                rel="noopener noreferrer"
                className="reveal block"
                style={{ transitionDelay: `${i * 80}ms` }}
                data-testid={`link-download-${i}`}
              >
                <Card className="p-5 hover-elevate h-full flex flex-col gap-3 overflow-visible">
                  <div className="flex items-start gap-3">
                    <div className="w-9 h-9 rounded-md bg-primary/10 flex items-center justify-center shrink-0 mt-0.5">
                      <FileText className="h-4 w-4 text-primary" />
                    </div>
                    <div>
                      <p className="font-semibold text-foreground text-sm leading-snug">{doc.label}</p>
                      <p className="text-xs text-muted-foreground mt-1 leading-snug">{doc.description}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-1 text-xs font-medium text-primary mt-auto">
                    <Download className="h-3.5 w-3.5" /> Open Document
                  </div>
                </Card>
              </a>
            ))}
          </div>
        </div>
      </section>
      )}

      {VIDEOS.length > 0 && (
      <section className="py-16 md:py-20" data-testid="section-videos" id="videos">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-10">
            <Badge variant="outline" className="mb-3 no-default-active-elevate">
              <Video className="h-3 w-3 mr-1" /> Video Resources
            </Badge>
            <h2 className="text-2xl md:text-3xl font-bold font-heading text-foreground mb-3" data-testid="text-videos-heading">
              Helpful Videos
            </h2>
            <p className="text-muted-foreground max-w-xl mx-auto text-sm">
              Curated YouTube videos to help you prepare for your driver's license exam and road test.
            </p>
          </div>
          <div ref={videosRef} className="grid grid-cols-1 md:grid-cols-3 gap-6 max-w-5xl mx-auto">
            {VIDEOS.map((video, i) => (
              <a
                key={i}
                href={video.href}
                target="_blank"
                rel="noopener noreferrer"
                className="reveal block group"
                style={{ transitionDelay: `${i * 100}ms` }}
                data-testid={`link-video-${i}`}
              >
                <Card className="overflow-hidden hover-elevate h-full flex flex-col" data-testid={`card-video-${i}`}>
                  <div className="relative overflow-hidden bg-muted aspect-video">
                    <img
                      src={`https://img.youtube.com/vi/${video.videoId}/hqdefault.jpg`}
                      alt={video.title}
                      className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                    />
                    <div className="absolute inset-0 bg-black/30 flex items-center justify-center">
                      <div className="w-12 h-12 rounded-full bg-white/90 flex items-center justify-center shadow-lg group-hover:scale-110 transition-transform duration-200">
                        <Play className="h-5 w-5 text-primary ml-0.5" />
                      </div>
                    </div>
                  </div>
                  <div className="p-4 flex flex-col gap-2 flex-1">
                    <p className="font-semibold text-foreground text-sm leading-snug">{video.title}</p>
                    <p className="text-xs text-muted-foreground leading-relaxed flex-1">{video.description}</p>
                    <div className="flex items-center gap-1 text-xs font-medium text-primary mt-1">
                      Watch on YouTube <ExternalLink className="h-3 w-3" />
                    </div>
                  </div>
                </Card>
              </a>
            ))}
          </div>
          <div className="text-center mt-10">
            <a
              href="https://www.youtube.com/channel/UC70NX0jr2581Gxy4KxTIvAw"
              target="_blank"
              rel="noopener noreferrer"
              data-testid="link-youtube-channel"
            >
              <Button variant="outline" className="gap-2">
                <Youtube className="h-4 w-4 text-red-500" />
                Browse all study videos on YouTube
                <ExternalLink className="h-3.5 w-3.5 text-muted-foreground" />
              </Button>
            </a>
          </div>
        </div>
      </section>
      )}

        </main>
        <ResourcesTOC />
      </div>
    </div>
  );
}
