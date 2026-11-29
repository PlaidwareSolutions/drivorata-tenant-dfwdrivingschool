import { Link } from "wouter";
import { useQuery } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { Shield, BookOpen, HelpCircle } from "lucide-react";
import { useScrollReveal } from "@/hooks/use-scroll-reveal";
import { LocationPackageTabs } from "@/components/location-package-tabs";
import type { Faq } from "@shared/schema";

export default function PackagesPage() {
  const heroRef = useScrollReveal();
  const faqRef = useScrollReveal();
  const trustRef = useScrollReveal();
  const { data: allFaqs, isLoading: faqsLoading } = useQuery<Faq[]>({
    queryKey: ["/api/faqs"],
  });
  const faqs = (allFaqs ?? []).filter(f => f.category === "packages");

  return (
    <div data-testid="page-packages">
      <section
        ref={heroRef}
        className="relative py-10 md:py-14 overflow-hidden"
        data-testid="section-packages-hero"
      >
        <div
          className="absolute inset-0 bg-cover bg-center transition-transform duration-[8000ms] hover:scale-110"
          style={{ backgroundImage: `url('https://images.unsplash.com/photo-1503376780353-7e6692767b70?w=1920&q=80&auto=format&fit=crop')` }}
        />
        <div className="absolute inset-0 bg-gradient-to-br from-primary/85 via-primary/70 to-primary/50" />
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,_hsl(var(--accent)/0.25),_transparent_60%)]" />
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
          <div className="max-w-2xl animate-fade-in-up">
            <Badge variant="secondary" className="mb-4 no-default-active-elevate" data-testid="badge-packages-hero">
              <BookOpen className="h-3 w-3 mr-1" />
              TDLR Approved Programs
            </Badge>
            <h1 className="text-3xl md:text-5xl font-bold font-heading text-white mb-4" data-testid="text-packages-heading">
              Our Packages
            </h1>
            <p className="text-lg text-white/80 leading-relaxed">
              Choose from our TDLR-approved driver education packages. All programs meet Texas Department of Licensing and Regulation requirements and are designed to build confident, safe drivers.
            </p>
          </div>
        </div>
      </section>

      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 md:py-16">
        <LocationPackageTabs />
      </section>

      <section ref={trustRef} className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-8">
        <div className="text-center" data-testid="section-tdlr-trust">
          <Card className="inline-flex items-center gap-3 px-8 py-4 flex-wrap">
            <Shield className="h-8 w-8 text-primary" />
            <div className="text-left">
              <p className="font-semibold text-foreground">TDLR Approved</p>
              <p className="text-xs text-muted-foreground">Licensed by the Texas Department of Licensing and Regulation</p>
            </div>
          </Card>
        </div>
      </section>

      <section ref={faqRef} className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-12 md:py-16" data-testid="section-packages-faq">
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-12 h-12 rounded-full bg-primary/10 mb-4">
            <HelpCircle className="h-6 w-6 text-primary" />
          </div>
          <h2 className="text-2xl md:text-3xl font-bold font-heading text-foreground mb-2">
            Frequently Asked Questions
          </h2>
          <p className="text-muted-foreground">
            Have questions about our programs? Find answers below or contact us directly.
          </p>
        </div>

        {faqsLoading ? (
          <div className="space-y-3">
            {[...Array(4)].map((_, i) => <Skeleton key={i} className="h-12 w-full rounded-md" />)}
          </div>
        ) : (
          <Accordion type="single" collapsible className="w-full">
            {faqs.map((item, index) => (
              <AccordionItem key={item.id} value={`faq-${item.id}`} data-testid={`accordion-faq-${index}`}>
                <AccordionTrigger className="text-left" data-testid={`button-faq-${index}`}>
                  {item.question}
                </AccordionTrigger>
                <AccordionContent data-testid={`text-faq-answer-${index}`}>
                  <p className="text-muted-foreground leading-relaxed">{item.answer}</p>
                </AccordionContent>
              </AccordionItem>
            ))}
          </Accordion>
        )}

        <div className="mt-8 text-center">
          <p className="text-sm text-muted-foreground mb-3">Still have questions?</p>
          <Link href="/contact">
            <Button variant="outline" data-testid="button-faq-contact">
              Contact Us
            </Button>
          </Link>
        </div>
      </section>
    </div>
  );
}
