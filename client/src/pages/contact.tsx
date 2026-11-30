import { useState, useRef } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQuery } from "@tanstack/react-query";
import { useSchool } from "@/hooks/use-school";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Phone, Mail, MapPin, CheckCircle, Send, Clock, HelpCircle } from "lucide-react";
import { contactSchema, type ContactMessage, type Faq } from "@shared/schema";
import { FALLBACK_SCHOOL_NAME } from "@/lib/constants";
import { LocationPhoneLinks, telHref } from "@/components/location-phones";
import { useScrollReveal, useScrollRevealMany } from "@/hooks/use-scroll-reveal";
import type { Location } from "@shared/schema";
import { SUPPORT_REASONS } from "@/content/journeys";

export default function ContactPage() {
  const [submitted, setSubmitted] = useState(false);
  const { data: school } = useSchool();
  const { data: locations } = useQuery<Location[]>({
    queryKey: ["/api/locations"],
  });
  const { data: allFaqs } = useQuery<Faq[]>({
    queryKey: ["/api/faqs"],
  });
  const faqs = (allFaqs ?? []).filter(f => f.category === "contact");
  const heroRef = useScrollReveal();
  const contentRef = useRef<HTMLDivElement>(null);
  useScrollRevealMany(contentRef, ".reveal");
  const honeypotRef = useRef<HTMLInputElement>(null);
  const [reason, setReason] = useState<string>(SUPPORT_REASONS[0]);
  const [locationName, setLocationName] = useState<string>("");

  const schoolName = school?.tenant?.name || FALLBACK_SCHOOL_NAME;
  // Only the school email from the API; no hardcoded fallback address.
  const email = school?.tenant?.email || "";

  const form = useForm<ContactMessage>({
    resolver: zodResolver(contactSchema),
    defaultValues: { name: "", email: "", phone: "", message: "" },
  });

  const mutation = useMutation({
    mutationFn: async (data: ContactMessage) => {
      // The office sees where and why at the top of the message.
      const header = [locationName && `Location: ${locationName}`, `I want to: ${reason}`].filter(Boolean).join("\n");
      const payload = { ...data, message: `${header}\n\n${data.message}`, website: honeypotRef.current?.value ?? "" };
      const res = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
        credentials: "include",
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Failed to send message");
      return json;
    },
    onSuccess: () => {
      setSubmitted(true);
      form.reset();
    },
  });

  return (
    <div data-testid="page-contact">
      <section
        ref={heroRef}
        className="relative py-16 md:py-24 overflow-hidden"
      >
        {/* Background Image with Zoom Effect */}
        <div className="absolute inset-0 z-0">
          <img
            src="https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=1920&q=80&auto=format&fit=crop"
            alt="Friendly person smiling"
            className="w-full h-full object-cover transition-transform duration-[8000ms] scale-105"
            onLoad={(e) => (e.currentTarget.style.transform = "scale(1)")}
          />
          <div className="absolute inset-0 bg-gradient-to-r from-primary/85 via-primary/70 to-transparent" />
        </div>

        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10 text-center">
          <div className="animate-fade-in-up">
            <h1
              className="text-3xl md:text-4xl lg:text-5xl font-bold font-heading text-white mb-3"
              data-testid="text-contact-heading"
            >
              Contact Us
            </h1>
            <p className="text-white/90 text-lg max-w-2xl mx-auto">
              Have a question? We'd love to hear from you. Reach out and we'll respond as soon as we can.
            </p>
          </div>
        </div>
      </section>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10" ref={contentRef}>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-12">
          <div>
            <Card className="reveal overflow-visible" data-testid="card-contact-info">
              <div className="h-1 bg-gradient-to-r from-primary via-accent to-primary rounded-t-md" />
              <div className="p-6">
                <h2 className="font-semibold text-foreground mb-4 text-lg">Get in Touch</h2>
                <div className="space-y-4 text-sm">
                  <div className="flex items-start gap-3 text-muted-foreground" data-testid="contact-phones">
                    <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center shrink-0">
                      <Phone className="h-4 w-4 text-primary" />
                    </div>
                    <div>
                      <p className="font-medium text-foreground">Call the location nearest you</p>
                      <LocationPhoneLinks
                        className="mt-1 space-y-1"
                        itemClassName="gap-2 hover:text-foreground"
                        showIcon={false}
                        testIdPrefix="link-contact-phone"
                      />
                    </div>
                  </div>
                  {email && (
                    <a href={`mailto:${email}`} className="flex items-center gap-3 text-muted-foreground" data-testid="link-contact-email">
                      <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center shrink-0">
                        <Mail className="h-4 w-4 text-primary" />
                      </div>
                      <div>
                        <p className="font-medium text-foreground">Email</p>
                        <p className="break-all">{email}</p>
                      </div>
                    </a>
                  )}
                </div>
              </div>
            </Card>

            <Card className="reveal mt-6 overflow-visible" style={{ transitionDelay: "100ms" }} data-testid="card-office-hours">
              <div className="p-6">
                <div className="flex items-center gap-2 mb-4">
                  <Clock className="h-5 w-5 text-accent" />
                  <h2 className="font-semibold text-foreground text-lg">Office Hours</h2>
                </div>
                <div className="space-y-2 text-sm">
                  <div className="flex justify-between gap-2">
                    <span className="text-muted-foreground">Monday – Friday</span>
                    <span className="font-medium text-foreground">2:00 PM – 7:00 PM</span>
                  </div>
                  <div className="flex justify-between gap-2">
                    <span className="text-muted-foreground">Saturday</span>
                    <span className="font-medium text-foreground">9:00 AM – 2:00 PM</span>
                  </div>
                  <div className="flex justify-between gap-2">
                    <span className="text-muted-foreground">Sunday</span>
                    <span className="font-medium text-foreground">Closed</span>
                  </div>
                </div>
              </div>
            </Card>

            {locations && locations.length > 0 && (
              <div className="space-y-3 mt-6">
                <h3 className="font-semibold text-foreground text-sm reveal" style={{ transitionDelay: "200ms" }}>Our Locations</h3>
                {locations.map((loc, idx) => (
                  <Card
                    key={loc.id}
                    className="reveal p-4 overflow-visible"
                    style={{ transitionDelay: `${250 + idx * 80}ms` }}
                    data-testid={`card-contact-location-${loc.id}`}
                  >
                    <div className="flex items-start gap-3 text-sm">
                      <MapPin className="h-4 w-4 text-primary mt-0.5 shrink-0" />
                      <div>
                        <p className="font-medium text-foreground">{loc.name}</p>
                        <p className="text-muted-foreground">
                          {loc.address}{loc.addressLine2 ? `, ${loc.addressLine2}` : ""}, {loc.city}, {loc.state} {loc.zip}
                        </p>
                        {loc.phone && (
                          <a href={telHref(loc.phone)} className="inline-block text-muted-foreground mt-1 hover:text-foreground" data-testid={`link-contact-location-phone-${loc.id}`}>
                            {loc.phone}
                          </a>
                        )}
                      </div>
                    </div>
                  </Card>
                ))}
              </div>
            )}
          </div>

          <div>
            {submitted ? (
              <Card className="p-8 text-center" data-testid="contact-success">
                <CheckCircle className="h-12 w-12 text-green-600 mx-auto mb-4" />
                <h2 className="text-xl font-semibold text-foreground mb-2">Message Sent!</h2>
                <p className="text-muted-foreground mb-6">
                  Thank you for reaching out. We'll get back to you as soon as possible.
                </p>
                <Button variant="outline" onClick={() => setSubmitted(false)} data-testid="button-send-another">
                  Send Another Message
                </Button>
              </Card>
            ) : (
              <Card className="reveal overflow-visible" style={{ transitionDelay: "100ms" }} data-testid="card-contact-form">
                <div className="h-1 bg-gradient-to-r from-accent via-primary to-accent rounded-t-md" />
                <div className="p-6">
                  <h2 className="font-semibold text-foreground mb-4 text-lg">Send Us a Message</h2>
                  <Form {...form}>
                    <form onSubmit={form.handleSubmit((data) => mutation.mutate(data))} className="space-y-4">
                      {/* Honeypot — invisible to humans, traps bots that fill every field */}
                      <input
                        ref={honeypotRef}
                        type="text"
                        name="website"
                        tabIndex={-1}
                        autoComplete="off"
                        style={{ position: "absolute", opacity: 0, left: "-9999px", height: 0, width: 0, pointerEvents: "none" }}
                      />
                      <FormField
                        control={form.control}
                        name="name"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Full Name</FormLabel>
                            <FormControl>
                              <Input placeholder="Your name" {...field} data-testid="input-contact-name" />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      <FormField
                        control={form.control}
                        name="email"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Email</FormLabel>
                            <FormControl>
                              <Input type="email" placeholder="your@email.com" {...field} data-testid="input-contact-email" />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      <FormField
                        control={form.control}
                        name="phone"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Phone Number</FormLabel>
                            <FormControl>
                              <Input type="tel" placeholder="+1 (555) 000-0000" {...field} data-testid="input-contact-phone" />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      <div className="grid gap-4 sm:grid-cols-2">
                        <label className="flex flex-col gap-2 text-sm font-medium">
                          Location
                          <select value={locationName} onChange={(e) => setLocationName(e.target.value)} className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm" data-testid="select-contact-location">
                            <option value="">Either location</option>
                            {(locations ?? []).map((l) => <option key={l.id} value={l.name}>{l.name}</option>)}
                          </select>
                        </label>
                        <label className="flex flex-col gap-2 text-sm font-medium">
                          I want to
                          <select value={reason} onChange={(e) => setReason(e.target.value)} className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm" data-testid="select-contact-reason">
                            {SUPPORT_REASONS.map((r) => <option key={r} value={r}>{r}</option>)}
                          </select>
                        </label>
                      </div>
                      <FormField
                        control={form.control}
                        name="message"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Message</FormLabel>
                            <FormControl>
                              <Textarea
                                placeholder="How can we help you?"
                                className="min-h-[120px] resize-none"
                                {...field}
                                data-testid="input-contact-message"
                              />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      {mutation.error && (
                        <p className="text-sm text-destructive" data-testid="text-contact-error">
                          {(mutation.error as Error).message || "Something went wrong. Please try again or call us directly."}
                        </p>
                      )}
                      <Button type="submit" className="w-full" disabled={mutation.isPending} data-testid="button-submit-contact">
                        {mutation.isPending ? "Sending..." : (
                          <>Send Message <Send className="ml-2 h-4 w-4" /></>
                        )}
                      </Button>
                    </form>
                  </Form>
                </div>
              </Card>
            )}
          </div>
        </div>

        <section className="mt-16">
          <h2 className="reveal text-2xl font-bold font-heading text-foreground text-center mb-8" data-testid="text-faq-heading">
            Frequently Asked Questions
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {faqs.map((faq, idx) => (
              <Card
                key={faq.id}
                className="reveal p-6 overflow-visible"
                style={{ transitionDelay: `${idx * 100}ms` }}
                data-testid={`card-faq-${idx}`}
              >
                <div className="w-10 h-10 rounded-full bg-accent/10 flex items-center justify-center mb-4">
                  <HelpCircle className="h-5 w-5 text-accent" />
                </div>
                <h3 className="font-semibold text-foreground mb-2">{faq.question}</h3>
                <p className="text-sm text-muted-foreground">{faq.answer}</p>
              </Card>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
