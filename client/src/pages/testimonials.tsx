import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useSchool } from "@/hooks/use-school";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Star, CheckCircle, MessageSquare, Send } from "lucide-react";
import { apiRequest } from "@/lib/queryClient";
import { FALLBACK_SCHOOL_NAME, normalizeTestimonials } from "@/lib/constants";
import type { ApiTestimonial } from "@/lib/constants";
import type { Location } from "@shared/schema";

const testimonialSchema = z.object({
  name: z.string().min(2, "Name must be at least 2 characters"),
  email: z.string().email("Please enter a valid email address"),
  rating: z.number().min(1).max(5),
  quote: z.string().min(20, "Please share at least 20 characters about your experience"),
  locationId: z.string().optional(),
  _honeypot: z.string().max(0, "Bot detected"),
});

type TestimonialForm = z.infer<typeof testimonialSchema>;

function StarPicker({ value, onChange }: { value: number; onChange: (v: number) => void }) {
  const [hovered, setHovered] = useState(0);
  return (
    <div className="flex items-center gap-1" data-testid="star-picker">
      {[1, 2, 3, 4, 5].map((star) => (
        <button
          key={star}
          type="button"
          onClick={() => onChange(star)}
          onMouseEnter={() => setHovered(star)}
          onMouseLeave={() => setHovered(0)}
          className="focus:outline-none transition-transform hover:scale-110"
          aria-label={`${star} star${star !== 1 ? "s" : ""}`}
          data-testid={`star-${star}`}
        >
          <Star
            className={`h-7 w-7 transition-colors ${
              star <= (hovered || value)
                ? "fill-accent text-accent"
                : "text-muted-foreground/30"
            }`}
          />
        </button>
      ))}
    </div>
  );
}

function TestimonialCard({ testimonial }: { testimonial: ApiTestimonial }) {
  return (
    <Card className="p-5 flex flex-col gap-3" data-testid={`card-testimonial-${testimonial.id}`}>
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

export default function TestimonialsPage() {
  const [submitted, setSubmitted] = useState(false);
  const { data: school } = useSchool();
  const schoolName = school?.tenant?.name || FALLBACK_SCHOOL_NAME;

  const { data: testimonials, isLoading } = useQuery<unknown, Error, ApiTestimonial[]>({
    queryKey: ["/api/testimonials"],
    select: normalizeTestimonials,
  });

  const { data: locations } = useQuery<Location[]>({
    queryKey: ["/api/locations"],
  });

  const form = useForm<TestimonialForm>({
    resolver: zodResolver(testimonialSchema),
    defaultValues: {
      name: "",
      email: "",
      rating: 0,
      quote: "",
      locationId: "",
      _honeypot: "",
    },
  });

  const mutation = useMutation({
    mutationFn: async (data: TestimonialForm) => {
      const { _honeypot, locationId, ...payload } = data;
      if (_honeypot) throw new Error("Bot detected");
      return apiRequest("POST", "/api/testimonials", {
        ...payload,
        ...(locationId ? { locationId: Number(locationId) } : {}),
      });
    },
    onSuccess: () => setSubmitted(true),
  });

  const onSubmit = (data: TestimonialForm) => {
    if (data._honeypot) return;
    mutation.mutate(data);
  };

  const ratingValue = form.watch("rating");

  return (
    <div className="min-h-screen bg-background">
      {/* Hero */}
      <section className="relative py-16 md:py-24 bg-secondary text-secondary-foreground overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-br from-primary/10 via-transparent to-accent/10 pointer-events-none" />
        <div className="relative z-10 max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-primary/15 mb-4">
            <MessageSquare className="h-7 w-7 text-primary" />
          </div>
          <h1 className="text-4xl md:text-5xl font-heading font-bold text-foreground mb-4" data-testid="text-testimonials-title">
            What Our Students Say
          </h1>
          <p className="text-lg text-muted-foreground">
            Real reviews from {schoolName} students and families. Every experience matters.
          </p>
        </div>
      </section>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 md:py-16">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-12">

          {/* LEFT: Testimonials grid */}
          <div className="lg:col-span-2">
            <h2 className="text-2xl font-heading font-bold text-foreground mb-6" data-testid="text-reviews-heading">
              Testimonials
            </h2>

            {isLoading && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {[1, 2, 3, 4].map((i) => (
                  <Card key={i} className="p-5 space-y-3 animate-pulse">
                    <div className="h-4 bg-muted rounded w-24" />
                    <div className="h-16 bg-muted rounded" />
                    <div className="h-4 bg-muted rounded w-32" />
                  </Card>
                ))}
              </div>
            )}

            {!isLoading && (!testimonials || testimonials.length === 0) && (
              <div className="text-center py-16 text-muted-foreground" data-testid="text-no-testimonials">
                <MessageSquare className="h-10 w-10 mx-auto mb-3 opacity-30" />
                <p className="text-lg font-medium">No reviews yet</p>
                <p className="text-sm mt-1">Be the first to share your experience!</p>
              </div>
            )}

            {!isLoading && testimonials && testimonials.length > 0 && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {testimonials.map((t) => (
                  <TestimonialCard key={t.id} testimonial={t} />
                ))}
              </div>
            )}
          </div>

          {/* RIGHT: Submission form */}
          <div className="lg:col-span-1">
            <div className="sticky top-24">
              <h2 className="text-2xl font-heading font-bold text-foreground mb-2">
                Share Your Experience
              </h2>
              <p className="text-sm text-muted-foreground mb-6">
                Your review will appear after moderation. Thank you for helping others!
              </p>

              {submitted ? (
                <Card className="p-6 text-center" data-testid="card-submission-success">
                  <CheckCircle className="h-12 w-12 text-primary mx-auto mb-3" />
                  <h3 className="font-bold text-foreground text-lg mb-2">Thank You!</h3>
                  <p className="text-muted-foreground text-sm">
                    Your review has been submitted and is pending approval. We appreciate you taking the time to share your experience.
                  </p>
                </Card>
              ) : (
                <Card className="p-5">
                  <Form {...form}>
                    <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4" data-testid="form-testimonial">

                      {/* Honeypot — hidden from real users, catches bots */}
                      <div className="hidden" aria-hidden="true">
                        <input
                          type="text"
                          tabIndex={-1}
                          autoComplete="off"
                          {...form.register("_honeypot")}
                        />
                      </div>

                      <FormField
                        control={form.control}
                        name="name"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Your Name</FormLabel>
                            <FormControl>
                              <Input placeholder="Maria G." {...field} data-testid="input-testimonial-name" />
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
                            <FormLabel>Email Address</FormLabel>
                            <FormControl>
                              <Input type="email" placeholder="you@example.com" {...field} data-testid="input-testimonial-email" />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />

                      <FormField
                        control={form.control}
                        name="rating"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Your Rating</FormLabel>
                            <FormControl>
                              <StarPicker value={field.value} onChange={field.onChange} />
                            </FormControl>
                            {ratingValue === 0 && form.formState.isSubmitted && (
                              <p className="text-sm text-destructive">Please select a rating</p>
                            )}
                          </FormItem>
                        )}
                      />

                      <FormField
                        control={form.control}
                        name="quote"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Your Review</FormLabel>
                            <FormControl>
                              <Textarea
                                placeholder="Tell us about your experience..."
                                rows={4}
                                {...field}
                                data-testid="textarea-testimonial-quote"
                              />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />

                      {locations && locations.length > 0 && (
                        <FormField
                          control={form.control}
                          name="locationId"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>Location (optional)</FormLabel>
                              <Select onValueChange={field.onChange} defaultValue={field.value}>
                                <FormControl>
                                  <SelectTrigger data-testid="select-testimonial-location">
                                    <SelectValue placeholder="Select a location" />
                                  </SelectTrigger>
                                </FormControl>
                                <SelectContent>
                                  {locations.map((loc) => (
                                    <SelectItem key={loc.id} value={String(loc.id)} data-testid={`option-location-${loc.id}`}>
                                      {loc.name} — {loc.city}, {loc.state}
                                    </SelectItem>
                                  ))}
                                </SelectContent>
                              </Select>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                      )}

                      {mutation.isError && (
                        <p className="text-sm text-destructive" data-testid="text-submission-error">
                          Something went wrong. Please try again.
                        </p>
                      )}

                      <Button
                        type="submit"
                        className="w-full"
                        disabled={mutation.isPending}
                        data-testid="button-submit-testimonial"
                      >
                        {mutation.isPending ? (
                          "Submitting..."
                        ) : (
                          <>
                            Submit Review <Send className="ml-2 h-4 w-4" />
                          </>
                        )}
                      </Button>

                      <p className="text-[11px] text-muted-foreground text-center">
                        Reviews are moderated before appearing publicly.
                      </p>
                    </form>
                  </Form>
                </Card>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
