import { useEffect, useRef, useCallback, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Link, useSearch } from "wouter";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { CheckCircle, Clock, XCircle, Loader2, Mail, Calendar, UserCheck, ExternalLink, AlertCircle, DollarSign, Share2, Copy, Printer, User, Phone, AtSign, Users } from "lucide-react";
import { useSchool } from "@/hooks/use-school";
import { formatPrice, formatDate, FALLBACK_SCHOOL_NAME } from "@/lib/constants";
import { useToast } from "@/hooks/use-toast";
import { LocationPhonesInline } from "@/components/location-phones";
import { telHref } from "@/components/location-phones";
import { trackPurchase } from "@/lib/analytics";
import type { EnrollmentStatus, CheckoutStatus, CheckoutState } from "@shared/schema";

// Card customers get no email until the payment completes, so this page never
// claims "confirmed" on its own — only the server's enrollment status can.
const CARD_EMAIL_COPY = "Your confirmation email arrives once the payment completes.";
const CONFIRMED_STATUSES = new Set(["confirmed", "active", "in_progress", "completed"]);

function getStatusColor(status: string): "default" | "secondary" | "destructive" {
  switch (status) {
    case "confirmed": return "default";
    case "pending": return "secondary";
    default: return "secondary";
  }
}

function ConfettiCanvas() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;

    const colors = [
      "hsl(0, 100%, 40%)",
      "hsl(39, 42%, 57%)",
      "hsl(145, 65%, 35%)",
      "hsl(210, 80%, 55%)",
      "hsl(280, 60%, 50%)",
      "hsl(45, 100%, 55%)",
    ];

    interface Particle {
      x: number;
      y: number;
      w: number;
      h: number;
      color: string;
      vx: number;
      vy: number;
      rotation: number;
      rotSpeed: number;
      opacity: number;
    }

    const particles: Particle[] = [];
    for (let i = 0; i < 80; i++) {
      particles.push({
        x: Math.random() * canvas.width,
        y: Math.random() * canvas.height * -1,
        w: Math.random() * 8 + 4,
        h: Math.random() * 6 + 3,
        color: colors[Math.floor(Math.random() * colors.length)],
        vx: (Math.random() - 0.5) * 3,
        vy: Math.random() * 3 + 2,
        rotation: Math.random() * 360,
        rotSpeed: (Math.random() - 0.5) * 8,
        opacity: 1,
      });
    }

    let animId: number;
    let frame = 0;
    const maxFrames = 180;

    function animate() {
      if (!ctx || !canvas) return;
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      frame++;

      const fadeStart = maxFrames * 0.6;
      particles.forEach((p) => {
        p.x += p.vx;
        p.y += p.vy;
        p.vy += 0.05;
        p.rotation += p.rotSpeed;

        if (frame > fadeStart) {
          p.opacity = Math.max(0, 1 - (frame - fadeStart) / (maxFrames - fadeStart));
        }

        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate((p.rotation * Math.PI) / 180);
        ctx.globalAlpha = p.opacity;
        ctx.fillStyle = p.color;
        ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
        ctx.restore();
      });

      if (frame < maxFrames) {
        animId = requestAnimationFrame(animate);
      }
    }

    animId = requestAnimationFrame(animate);

    const handleResize = () => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
    };
    window.addEventListener("resize", handleResize);

    return () => {
      cancelAnimationFrame(animId);
      window.removeEventListener("resize", handleResize);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      className="fixed inset-0 pointer-events-none"
      style={{ zIndex: 50 }}
      data-testid="confetti-canvas"
    />
  );
}

function WhatHappensNext({ animationDelay = "0.7s", emailText }: { animationDelay?: string; emailText?: string }) {
  return (
    <Card className="p-6 mb-8 animate-fade-in-up" style={{ animationDelay }} data-testid="card-next-steps">
      <h2 className="font-semibold text-foreground mb-6 text-lg">What Happens Next</h2>
      <div className="space-y-6">
        <div className="flex items-start gap-4">
          <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center shrink-0">
            <Mail className="h-5 w-5 text-primary" />
          </div>
          <div>
            <p className="font-medium text-foreground mb-0.5">Check Your Email</p>
            <p className="text-sm text-muted-foreground">{emailText ?? "Look for a confirmation email with your enrollment details and next steps."}</p>
          </div>
        </div>
        <div className="flex items-start gap-4">
          <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center shrink-0">
            <Calendar className="h-5 w-5 text-primary" />
          </div>
          <div>
            <p className="font-medium text-foreground mb-0.5">Schedule Your Sessions</p>
            <p className="text-sm text-muted-foreground">The school will contact you to schedule your classroom and behind-the-wheel sessions.</p>
          </div>
        </div>
        <div className="flex items-start gap-4">
          <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center shrink-0">
            <UserCheck className="h-5 w-5 text-primary" />
          </div>
          <div>
            <p className="font-medium text-foreground mb-0.5">Track Your Progress</p>
            <p className="text-sm text-muted-foreground">Log into the student portal to monitor your progress throughout the course.</p>
          </div>
        </div>
      </div>
    </Card>
  );
}

function ShareSection({ schoolName }: { schoolName: string }) {
  const { toast } = useToast();

  const shareText = `I just enrolled at ${schoolName} for driver education! Excited to start my journey to getting my license.`;

  const handleCopyLink = useCallback(() => {
    navigator.clipboard.writeText(window.location.origin).then(() => {
      toast({ title: "Link copied!", description: "Share it with friends and family." });
    }).catch(() => {
      toast({ title: "Could not copy", description: "Please copy the URL manually.", variant: "destructive" });
    });
  }, [toast]);

  const handleShare = useCallback(() => {
    if (navigator.share) {
      navigator.share({
        title: `${schoolName} - Driver Education`,
        text: shareText,
        url: window.location.origin,
      }).catch(() => {});
    } else {
      handleCopyLink();
    }
  }, [schoolName, shareText, handleCopyLink]);

  return (
    <Card className="p-6 mb-8" data-testid="card-share">
      <div className="text-center">
        <Share2 className="h-6 w-6 text-muted-foreground mx-auto mb-2" />
        <h3 className="font-semibold text-foreground mb-1">Share with Friends</h3>
        <p className="text-sm text-muted-foreground mb-4">
          Know someone who needs driver education? Spread the word!
        </p>
        <div className="flex flex-wrap justify-center gap-3">
          <Button variant="outline" onClick={handleShare} data-testid="button-share">
            <Share2 className="mr-2 h-4 w-4" /> Share
          </Button>
          <Button variant="outline" onClick={handleCopyLink} data-testid="button-copy-link">
            <Copy className="mr-2 h-4 w-4" /> Copy Link
          </Button>
        </div>
      </div>
    </Card>
  );
}

function PrintHeader({ schoolName, studentName }: { schoolName: string; studentName?: string }) {
  const now = new Date();
  const dateStr = now.toLocaleDateString("en-US", {
    weekday: "long", year: "numeric", month: "long", day: "numeric",
  });
  return (
    <div className="hidden print:block" data-testid="print-receipt-header">
      <div className="flex items-start justify-between pb-3 mb-5" style={{ borderBottom: "2px solid #1e293b" }}>
        <div>
          <p className="text-xl font-bold leading-tight" style={{ color: "#1e293b" }}>{schoolName}</p>
          <p className="text-xs mt-1" style={{ color: "#64748b" }}>TDLR-Certified Driver Education · Texas</p>
        </div>
        <div className="text-right">
          <p className="font-bold uppercase tracking-widest text-xs mb-1" style={{ color: "#1e293b", letterSpacing: "0.15em" }}>Enrollment Receipt</p>
          <p className="text-xs" style={{ color: "#64748b" }}>{dateStr}</p>
          {studentName && <p className="text-xs font-medium mt-0.5" style={{ color: "#334155" }}>Student: {studentName}</p>}
        </div>
      </div>
    </div>
  );
}

function PrintFooter() {
  return (
    <div className="hidden print:block mt-6 pt-3 text-center" style={{ borderTop: "1px solid #e2e8f0" }} data-testid="print-receipt-footer">
      <p className="text-xs" style={{ color: "#94a3b8" }}>
        Texas Department of Licensing and Regulation (TDLR) Approved Driver Education Provider
      </p>
      <p className="mt-1" style={{ color: "#cbd5e1", fontSize: "9pt" }}>
        Please retain this receipt for your records. For support, contact us through our website.
      </p>
    </div>
  );
}

type OrderAddon = { name: string; priceCents: number };

type PendingOrder = {
  pkg: string | null;
  loc: string | null;
  cohort: string | null;
  startsAt: string | null;
  endsAt: string | null;
  total: number | null;
  cash: boolean;
  addons?: OrderAddon[];
  serviceFeeCents?: number | null;
  serviceFeeFlatCents?: number | null;
  subtotalCents?: number | null;
  totalCents?: number | null;
};

type PendingStudent = {
  firstName: string | null;
  lastName: string | null;
  email: string | null;
  phone: string | null;
  dob: string | null;
  parentName: string | null;
  parentEmail: string | null;
  parentPhone: string | null;
};

function formatDob(dob: string | null): string {
  if (!dob) return "";
  const d = new Date(dob + "T00:00:00");
  return d.toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric" });
}

function StudentInfoCard({ student }: { student: PendingStudent }) {
  const hasParent = !!(student.parentName || student.parentPhone || student.parentEmail);
  return (
    <Card className="p-6 mb-6 animate-fade-in-up" data-testid="card-student-info">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
        <div>
          <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-3 flex items-center gap-1.5">
            <User className="h-3.5 w-3.5" /> Student
          </h3>
          <div className="space-y-2 text-sm">
            {(student.firstName || student.lastName) && (
              <div className="font-medium text-foreground" data-testid="text-student-name">
                {[student.firstName, student.lastName].filter(Boolean).join(" ")}
              </div>
            )}
            {student.dob && (
              <div className="flex items-center gap-2 text-muted-foreground" data-testid="text-student-dob">
                <Calendar className="h-3.5 w-3.5 shrink-0" />
                <span>DOB: {formatDob(student.dob)}</span>
              </div>
            )}
            {student.email && (
              <div className="flex items-center gap-2 text-muted-foreground" data-testid="text-student-email">
                <AtSign className="h-3.5 w-3.5 shrink-0" />
                <span className="break-all">{student.email}</span>
              </div>
            )}
            {student.phone && (
              <div className="flex items-center gap-2 text-muted-foreground" data-testid="text-student-phone">
                <Phone className="h-3.5 w-3.5 shrink-0" />
                <span>{student.phone}</span>
              </div>
            )}
          </div>
        </div>
        {hasParent && (
          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-3 flex items-center gap-1.5">
              <Users className="h-3.5 w-3.5" /> Parent / Guardian
            </h3>
            <div className="space-y-2 text-sm">
              {student.parentName && (
                <div className="font-medium text-foreground" data-testid="text-parent-name">
                  {student.parentName}
                </div>
              )}
              {student.parentEmail && (
                <div className="flex items-center gap-2 text-muted-foreground" data-testid="text-parent-email">
                  <AtSign className="h-3.5 w-3.5 shrink-0" />
                  <span className="break-all">{student.parentEmail}</span>
                </div>
              )}
              {student.parentPhone && (
                <div className="flex items-center gap-2 text-muted-foreground" data-testid="text-parent-phone">
                  <Phone className="h-3.5 w-3.5 shrink-0" />
                  <span>{student.parentPhone}</span>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </Card>
  );
}

const POLL_INTERVAL_MS = 3_000;
const POLL_WINDOW_MS = 120_000;

function readPendingStudent(): PendingStudent | null {
  try {
    const raw = sessionStorage.getItem("aads_pending_student");
    if (!raw) return null;
    sessionStorage.removeItem("aads_pending_student");
    return JSON.parse(raw) as PendingStudent;
  } catch {
    return null;
  }
}

function providerLabel(provider: string): string {
  if (provider === "STRIPE" || provider === "AUTHORIZE_NET") return "Card";
  if (provider === "PAYPAL") return "PayPal";
  if (provider === "CASH") return "Cash at the office";
  return provider;
}

function CallLine({ phone }: { phone: string | null }) {
  return phone
    ? <a href={telHref(phone)} className="font-medium underline underline-offset-2">{phone}</a>
    : <LocationPhonesInline />;
}

// Thank-you driven by the checkout reference (backend contract C2). The server
// state is the only source of truth: "enrolled" is shown only for `paid`.
function CheckoutStatusView({ reference }: { reference: string }) {
  const { data: school } = useSchool();
  const schoolName = school?.tenant?.name || FALLBACK_SCHOOL_NAME;
  const [student] = useState<PendingStudent | null>(readPendingStudent);
  const [startedAt] = useState(() => Date.now());
  const [timedOut, setTimedOut] = useState(false);

  useEffect(() => {
    try {
      sessionStorage.removeItem("aads_pending_order");
    } catch {}
    const t = setTimeout(() => setTimedOut(true), POLL_WINDOW_MS);
    return () => clearTimeout(t);
  }, []);

  const { data, isLoading, error } = useQuery<CheckoutStatus>({
    queryKey: [`/api/checkout/${encodeURIComponent(reference)}/status`],
    staleTime: 0,
    refetchInterval: (query) => {
      const state = query.state.data?.state;
      if (query.state.error || (state && state !== "pending")) return false;
      return Date.now() - startedAt < POLL_WINDOW_MS ? POLL_INTERVAL_MS : false;
    },
  });

  // purchase / Ads conversion: only once the server says paid; deduped per reference.
  useEffect(() => {
    if (data?.state === "paid") trackPurchase(data);
  }, [data]);

  if (isLoading) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-16 text-center" data-testid="checkout-status-loading">
        <Loader2 className="h-10 w-10 mx-auto mb-4 animate-spin text-primary" />
        <p className="text-muted-foreground">Checking your payment…</p>
      </div>
    );
  }

  if (error || !data) {
    const notFound = error instanceof Error && error.message.startsWith("404");
    return (
      <div className="max-w-2xl mx-auto px-4 py-16 text-center" data-testid="checkout-status-error">
        <AlertCircle className="h-12 w-12 mx-auto mb-4 text-muted-foreground" />
        <h1 className="text-2xl font-bold text-foreground mb-3">
          {notFound ? "We couldn't find that enrollment" : "We couldn't check your payment right now"}
        </h1>
        <p className="text-muted-foreground mb-2">{CARD_EMAIL_COPY}</p>
        <p className="text-sm text-muted-foreground mb-6">
          Questions? Call <LocationPhonesInline /> and mention reference <strong>{reference}</strong>.
        </p>
        <Link href="/"><Button>Return Home</Button></Link>
      </div>
    );
  }

  const phone = data.items.find((i) => i.locationPhone)?.locationPhone ?? null;
  const state: CheckoutState = data.state;
  const stillPending = state === "pending" && timedOut;

  const heading: Record<CheckoutState, string> = {
    paid: "You're Enrolled!",
    pending: stillPending ? "Still confirming your payment" : "Payment processing…",
    cash_due: "Your spot is reserved",
    not_completed: "Payment didn't go through",
    refunded: "This payment was refunded",
  };
  const icon = state === "paid"
    ? <CheckCircle className="h-10 w-10 text-green-600 dark:text-green-400" />
    : state === "pending"
      ? (stillPending ? <Clock className="h-10 w-10 text-primary" /> : <Loader2 className="h-10 w-10 text-primary animate-spin" />)
      : state === "cash_due"
        ? <DollarSign className="h-10 w-10 text-amber-600" />
        : <XCircle className="h-10 w-10 text-destructive" />;

  return (
    <div className="max-w-2xl mx-auto px-4 sm:px-6 py-16" data-testid="page-thank-you" data-state={state}>
      {state === "paid" && <ConfettiCanvas />}
      <PrintHeader schoolName={schoolName} studentName={student ? [student.firstName, student.lastName].filter(Boolean).join(" ") || undefined : undefined} />

      <div className="text-center mb-8">
        <div className="w-20 h-20 rounded-full bg-muted flex items-center justify-center mx-auto mb-6 print:hidden">{icon}</div>
        <h1 className="text-3xl md:text-4xl font-bold text-foreground mb-3 font-heading" data-testid="text-checkout-heading">
          {heading[state]}
        </h1>
        <div className="text-muted-foreground space-y-2" data-testid="text-checkout-message">
          {state === "paid" && <p>Your payment is complete and your confirmation email is on its way.</p>}
          {state === "pending" && !stillPending && <p>This usually takes a few seconds — please keep this page open.</p>}
          {stillPending && (
            <p>{CARD_EMAIL_COPY} If it hasn't arrived within an hour, call <CallLine phone={phone} /> and mention reference <strong>{data.reference}</strong>.</p>
          )}
          {state === "cash_due" && <p>Please pay at the office to complete your enrollment. Questions? Call <CallLine phone={phone} />.</p>}
          {state === "not_completed" && <p>No enrollment was completed. Please try again, or call <CallLine phone={phone} /> and we'll help.</p>}
          {state === "refunded" && <p>If you have questions, call <CallLine phone={phone} />.</p>}
        </div>
        {state === "not_completed" && (
          <Link href="/schedule"><Button className="mt-5" data-testid="button-try-again">Try again</Button></Link>
        )}
      </div>

      <Card className="p-6 mb-6" data-testid="card-checkout-summary">
        <h2 className="font-semibold text-foreground mb-4">Enrollment details</h2>
        <div className="space-y-4 text-sm">
          {data.items.map((item, i) => (
            <div key={i} className="space-y-1" data-testid={`text-checkout-item-${i}`}>
              <p className="font-medium text-foreground">{item.name}</p>
              {item.startsAt && <p className="text-muted-foreground">Starts {formatDate(item.startsAt, "America/Chicago")}</p>}
              {item.locationName && (
                <p className="text-muted-foreground">
                  {item.locationName}
                  {item.locationPhone && <> · <a href={telHref(item.locationPhone)} className="underline underline-offset-2">{item.locationPhone}</a></>}
                </p>
              )}
            </div>
          ))}
          <div className="flex items-center justify-between gap-2 pt-3 border-t">
            <span className="text-muted-foreground">Amount</span>
            <span className="font-semibold text-foreground" data-testid="text-checkout-amount">{formatPrice(data.amountCents)}</span>
          </div>
          <div className="flex items-center justify-between gap-2">
            <span className="text-muted-foreground">Payment</span>
            <span className="text-foreground">{providerLabel(data.provider)}</span>
          </div>
          <div className="flex items-center justify-between gap-2">
            <span className="text-muted-foreground">Reference</span>
            <span className="font-mono text-foreground" data-testid="text-checkout-reference">{data.reference}</span>
          </div>
        </div>
      </Card>

      {student && <StudentInfoCard student={student} />}

      {(state === "paid" || state === "pending" || state === "cash_due") && (
        <WhatHappensNext animationDelay="0s" emailText={state === "paid" ? "Your confirmation email has the class details and next steps." : CARD_EMAIL_COPY} />
      )}

      <PrintFooter />
      <div className="flex flex-wrap justify-center gap-3 print:hidden">
        {state === "paid" && (
          <Button variant="outline" onClick={() => window.print()} data-testid="button-print-receipt">
            <Printer className="mr-2 h-4 w-4" /> Print Receipt
          </Button>
        )}
        <Link href="/"><Button data-testid="button-go-home">Return Home</Button></Link>
      </div>
    </div>
  );
}

export default function ThankYouPage() {
  const reference = new URLSearchParams(useSearch()).get("ref");
  return reference ? <CheckoutStatusView reference={reference} /> : <LegacyThankYou />;
}

// Fallback for return URLs without a checkout reference.
function LegacyThankYou() {
  const search = useSearch();
  const params = new URLSearchParams(search);
  const enrollmentId = params.get("enrollment");
  const isCash = params.get("cash") === "true";
  const { data: school } = useSchool();

  const [pendingOrder, setPendingOrder] = useState<PendingOrder | null>(null);
  useEffect(() => {
    if (!enrollmentId) return;
    const raw = sessionStorage.getItem("aads_pending_order");
    if (!raw) return;
    sessionStorage.removeItem("aads_pending_order");
    try {
      const parsed = JSON.parse(raw) as PendingOrder;
      setPendingOrder(parsed);
    } catch {}
  }, [enrollmentId]);

  const [studentData] = useState<PendingStudent | null>(() => {
    try {
      const raw = sessionStorage.getItem("aads_pending_student");
      if (!raw) return null;
      sessionStorage.removeItem("aads_pending_student");
      return JSON.parse(raw) as PendingStudent;
    } catch {
      return null;
    }
  });

  const schoolName = school?.tenant?.name || FALLBACK_SCHOOL_NAME;
  const slug = school?.tenant?.slug || "";

  const { data: enrollment, isLoading, error } = useQuery<EnrollmentStatus>({
    queryKey: ["/api/enrollment", enrollmentId],
    enabled: !!enrollmentId,
  });

  if (!enrollmentId) {
    const pkg = params.get("pkg");
    const loc = params.get("loc");
    const dates = params.get("dates");
    const totalParam = params.get("total");
    const totalCents = totalParam ? Number(totalParam) : null;
    const cash = params.get("cash") === "true";
    let addonItems: OrderAddon[] = [];
    try {
      const raw = params.get("addons");
      if (raw) addonItems = JSON.parse(raw) as OrderAddon[];
    } catch {}

    return (
      <div className="max-w-2xl mx-auto px-4 py-16" data-testid="no-enrollment">
        <PrintHeader schoolName={schoolName} studentName={studentData ? [studentData.firstName, studentData.lastName].filter(Boolean).join(" ") || undefined : undefined} />
        <div className="text-center mb-10">
          <div className="animate-scale-in print:hidden">
            <div className="w-20 h-20 rounded-full bg-green-100 dark:bg-green-950/40 flex items-center justify-center mx-auto mb-6">
              <CheckCircle className="h-10 w-10 text-green-600 dark:text-green-400" />
            </div>
          </div>
          <h1 className="text-3xl font-bold text-foreground mb-2 font-heading animate-fade-in-up" style={{ animationDelay: "0.2s" }} data-testid="text-thank-you-heading">
            {cash ? "Enrollment Received" : "Thank You!"}
          </h1>
          <p className="text-muted-foreground animate-fade-in-up" style={{ animationDelay: "0.4s" }} data-testid="text-thank-you-status">
            {cash
              ? "Your spot is held until your cash payment is received."
              : CARD_EMAIL_COPY}
          </p>
          <p className="text-sm text-muted-foreground mt-3 animate-fade-in-up print:hidden" style={{ animationDelay: "0.5s" }}>
            Questions? Call <LocationPhonesInline />
          </p>
        </div>

        {pkg && (
          <Card className="p-6 mb-6 animate-fade-in-up" style={{ animationDelay: "0.5s" }} data-testid="card-order-summary">
            <h2 className="font-semibold text-foreground mb-4">Order Summary</h2>
            <div className="space-y-3 text-sm">
              <div className="flex items-start justify-between gap-2">
                <span className="text-muted-foreground shrink-0">Package</span>
                <span className="font-medium text-foreground text-right">{pkg}</span>
              </div>
              {loc && (
                <div className="flex items-center justify-between gap-2">
                  <span className="text-muted-foreground shrink-0">Location</span>
                  <span className="font-medium text-foreground">{loc}</span>
                </div>
              )}
              {dates && (
                <div className="flex items-center justify-between gap-2">
                  <span className="text-muted-foreground shrink-0">Dates</span>
                  <span className="font-medium text-foreground">{dates}</span>
                </div>
              )}
              {addonItems.length > 0 && (
                <div className="pt-2 border-t space-y-2">
                  {addonItems.map((a, i) => (
                    <div key={i} className="flex items-center justify-between gap-2" data-testid={`text-addon-${i}`}>
                      <span className="text-muted-foreground">{a.name}</span>
                      <span className="font-medium text-foreground">+{formatPrice(a.priceCents)}</span>
                    </div>
                  ))}
                </div>
              )}
              {totalCents != null && Number.isFinite(totalCents) && (
                <div className="flex items-center justify-between gap-2 pt-3 border-t">
                  <span className="font-semibold text-foreground">Total</span>
                  <span className="font-bold text-primary text-lg" data-testid="text-order-total">{formatPrice(totalCents)}</span>
                </div>
              )}
            </div>
          </Card>
        )}

        {studentData && <StudentInfoCard student={studentData} />}

        {cash && pkg && (
          <Card className="p-4 mb-6 bg-amber-50 dark:bg-amber-950/30 border-amber-200 dark:border-amber-800 animate-fade-in-up print:hidden" style={{ animationDelay: "0.6s" }} data-testid="cash-banner">
            <div className="flex items-start gap-3">
              <DollarSign className="h-5 w-5 text-amber-600 shrink-0 mt-0.5" />
              <div>
                <p className="font-semibold text-amber-800 dark:text-amber-200">Cash Payment Required</p>
                <p className="text-sm text-amber-700 dark:text-amber-300">
                  Please bring payment to your first class or visit our office to complete your enrollment.
                </p>
              </div>
            </div>
          </Card>
        )}

        {cash && pkg && (
          <div className="hidden print:block mb-5 p-4" style={{ border: "2px solid #92400e", borderRadius: "6px" }} data-testid="cash-banner-print">
            <p className="font-bold text-sm mb-1" style={{ color: "#92400e" }}>CASH PAYMENT REQUIRED</p>
            <p className="text-sm" style={{ color: "#78350f" }}>
              Please bring payment to your first class or visit our office to complete your enrollment.
              Your spot is reserved — payment is due before your first session begins.
            </p>
          </div>
        )}

        <WhatHappensNext animationDelay={pkg ? "0.7s" : "0.6s"} emailText={cash ? undefined : CARD_EMAIL_COPY} />

        <div className="animate-fade-in-up print:hidden" style={{ animationDelay: pkg ? "0.9s" : "0.8s" }}>
          <ShareSection schoolName={schoolName} />
        </div>

        <PrintFooter />

        <div className="animate-fade-in-up flex flex-wrap justify-center gap-3 print:hidden" style={{ animationDelay: pkg ? "1.0s" : "0.9s" }}>
          {pkg && (
            <Button variant="outline" onClick={() => window.print()} data-testid="button-print-receipt">
              <Printer className="mr-2 h-4 w-4" /> Print Receipt
            </Button>
          )}
          <Link href="/">
            <Button data-testid="button-go-home">Return Home</Button>
          </Link>
        </div>
      </div>
    );
  }

  if (isLoading) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-16">
        <div className="text-center mb-8">
          <Skeleton className="h-16 w-16 rounded-full mx-auto mb-6" />
          <Skeleton className="h-8 w-64 mx-auto mb-4" />
          <Skeleton className="h-5 w-96 mx-auto" />
        </div>
        <Skeleton className="h-48 rounded-md" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-16 text-center" data-testid="enrollment-error">
        <AlertCircle className="h-16 w-16 text-muted-foreground mx-auto mb-6" />
        <h1 className="text-2xl font-bold text-foreground mb-4">Unable to Load Enrollment</h1>
        <p className="text-muted-foreground mb-8">
          We couldn't verify your enrollment status. Please check your email for confirmation or contact us.
        </p>
        <Link href="/contact">
          <Button data-testid="button-contact-us">Contact Us</Button>
        </Link>
      </div>
    );
  }

  const studentName = enrollment
    ? `${enrollment.firstName} ${enrollment.lastName}`
    : studentData
    ? [studentData.firstName, studentData.lastName].filter(Boolean).join(" ") || undefined
    : undefined;
  const isConfirmed = !!enrollment && CONFIRMED_STATUSES.has(enrollment.status);

  return (
    <div className="max-w-2xl mx-auto px-4 sm:px-6 py-16" data-testid="page-thank-you">
      {isConfirmed && <ConfettiCanvas />}
      <PrintHeader schoolName={schoolName} studentName={studentName} />

      <div className="text-center mb-10">
        <div className="animate-scale-in print:hidden">
          <div className="w-20 h-20 rounded-full bg-green-100 dark:bg-green-950/40 flex items-center justify-center mx-auto mb-6">
            <CheckCircle className="h-10 w-10 text-green-600 dark:text-green-400" />
          </div>
        </div>
        <h1 className="text-3xl md:text-4xl font-bold text-foreground mb-2 font-heading animate-fade-in-up" style={{ animationDelay: "0.2s" }} data-testid="text-enrolled-heading">
          {isConfirmed ? "You're Enrolled!" : "Enrollment Received"}
        </h1>
        {enrollment && (
          <p className="text-lg text-muted-foreground animate-fade-in-up" style={{ animationDelay: "0.4s" }}>
            Welcome, {enrollment.firstName} {enrollment.lastName}!
          </p>
        )}
      </div>

      {isCash && (
        <Card className="p-4 mb-6 bg-amber-50 dark:bg-amber-950/30 border-amber-200 dark:border-amber-800 animate-fade-in-up" style={{ animationDelay: "0.5s" }} data-testid="cash-banner">
          <div className="flex items-start gap-3">
            <DollarSign className="h-5 w-5 text-amber-600 shrink-0 mt-0.5" />
            <div>
              <p className="font-semibold text-amber-800 dark:text-amber-200">Payment Required</p>
              <p className="text-sm text-amber-700 dark:text-amber-300">
                Please visit our office to complete your cash payment. Your enrollment will be confirmed once payment is received.
              </p>
            </div>
          </div>
        </Card>
      )}

      {enrollment && (
        <Card className="p-6 mb-8 animate-fade-in-up" style={{ animationDelay: "0.5s" }} data-testid="card-enrollment-summary">
          <h2 className="font-semibold text-foreground mb-4 flex items-center gap-2">
            Enrollment Summary
          </h2>
          <div className="space-y-3 text-sm">
            <div className="flex items-center justify-between gap-2">
              <span className="text-muted-foreground">Package</span>
              <span className="font-medium text-foreground" data-testid="text-package-name">
                {enrollment.packageSnapshot?.name}
              </span>
            </div>
            <div className="flex items-center justify-between gap-2">
              <span className="text-muted-foreground">Amount</span>
              <span className="font-medium text-foreground" data-testid="text-amount">
                {formatPrice(enrollment.priceSnapshotCents || enrollment.payment?.amountCents || 0)}
              </span>
            </div>
            <div className="flex items-center justify-between gap-2">
              <span className="text-muted-foreground">Payment Status</span>
              <Badge variant={getStatusColor(enrollment.payment?.status || enrollment.status)} className="no-default-active-elevate" data-testid="badge-payment-status">
                {(enrollment.payment?.status || enrollment.status || "pending").replace("_", " ")}
              </Badge>
            </div>
            {enrollment.payment?.provider && (
              <div className="flex items-center justify-between gap-2">
                <span className="text-muted-foreground">Payment Method</span>
                <span className="font-medium text-foreground capitalize">{enrollment.payment.provider.toLowerCase()}</span>
              </div>
            )}
          </div>
        </Card>
      )}

      {pendingOrder?.pkg && (
        <Card className="p-6 mb-8 animate-fade-in-up" style={{ animationDelay: "0.6s" }} data-testid="card-order-details">
          <h2 className="font-semibold text-foreground mb-4">Order Details</h2>
          <div className="space-y-3 text-sm">
            <div className="flex items-start justify-between gap-2">
              <span className="text-muted-foreground shrink-0">Package</span>
              <span className="font-medium text-foreground text-right">{pendingOrder.pkg}</span>
            </div>
            {pendingOrder.loc && (
              <div className="flex items-center justify-between gap-2">
                <span className="text-muted-foreground shrink-0">Location</span>
                <span className="font-medium text-foreground">{pendingOrder.loc}</span>
              </div>
            )}
            {pendingOrder.startsAt && pendingOrder.endsAt && (
              <div className="flex items-center justify-between gap-2">
                <span className="text-muted-foreground shrink-0">Dates</span>
                <span className="font-medium text-foreground">
                  {formatDate(pendingOrder.startsAt)} – {formatDate(pendingOrder.endsAt)}
                </span>
              </div>
            )}
            {pendingOrder.addons && pendingOrder.addons.length > 0 && (
              <div className="pt-2 border-t space-y-2">
                {pendingOrder.addons.map((a, i) => (
                  <div key={i} className="flex items-center justify-between gap-2" data-testid={`text-order-addon-${i}`}>
                    <span className="text-muted-foreground">{a.name}</span>
                    <span className="font-medium text-foreground">+{formatPrice(a.priceCents)}</span>
                  </div>
                ))}
              </div>
            )}
            {(() => {
              const receiptServiceFee = pendingOrder.serviceFeeCents ?? 0;
              const receiptAdminFee = pendingOrder.serviceFeeFlatCents ?? 0;
              const receiptPercentFee = Math.max(0, receiptServiceFee - receiptAdminFee);
              const receiptSubtotal = pendingOrder.subtotalCents ?? pendingOrder.total;
              const receiptTotal = pendingOrder.totalCents ?? (
                receiptSubtotal != null && receiptServiceFee > 0
                  ? receiptSubtotal + receiptServiceFee
                  : receiptSubtotal
              );
              if (receiptTotal == null || !Number.isFinite(receiptTotal)) return null;
              return receiptServiceFee > 0 ? (
                <>
                  <div className="flex items-center justify-between gap-2 pt-3 border-t">
                    <span className="text-muted-foreground">Subtotal</span>
                    <span className="font-medium text-foreground">{receiptSubtotal != null ? formatPrice(receiptSubtotal) : "—"}</span>
                  </div>
                  {receiptPercentFee > 0 && (
                    <div className="flex items-center justify-between gap-2" data-testid="text-service-fee">
                      <span className="text-muted-foreground">Service fee</span>
                      <span className="font-medium text-foreground">+{formatPrice(receiptPercentFee)}</span>
                    </div>
                  )}
                  {receiptAdminFee > 0 && (
                    <div className="flex items-center justify-between gap-2" data-testid="text-admin-fee">
                      <span className="text-muted-foreground">Admin fee</span>
                      <span className="font-medium text-foreground">+{formatPrice(receiptAdminFee)}</span>
                    </div>
                  )}
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-foreground">Total</span>
                    <span className="font-bold text-primary text-lg" data-testid="text-order-details-total">
                      {formatPrice(receiptTotal)}
                    </span>
                  </div>
                </>
              ) : (
                <div className="flex items-center justify-between gap-2 pt-3 border-t">
                  <span className="font-semibold text-foreground">Total</span>
                  <span className="font-bold text-primary text-lg" data-testid="text-order-details-total">
                    {formatPrice(receiptTotal)}
                  </span>
                </div>
              );
            })()}
          </div>
        </Card>
      )}

      {studentData && <StudentInfoCard student={studentData} />}

      <WhatHappensNext animationDelay="0.7s" emailText={!isConfirmed && !isCash ? CARD_EMAIL_COPY : undefined} />

      <div className="animate-fade-in-up print:hidden" style={{ animationDelay: "0.9s" }}>
        <ShareSection schoolName={schoolName} />
      </div>

      <PrintFooter />

      <div className="flex flex-wrap gap-3 justify-center animate-fade-in-up print:hidden" style={{ animationDelay: "1.0s" }}>
        <Button variant="outline" onClick={() => window.print()} data-testid="button-print-receipt">
          <Printer className="mr-2 h-4 w-4" /> Print Receipt
        </Button>
        <Link href="/">
          <Button variant="outline" data-testid="button-return-home">Return Home</Button>
        </Link>
        <a
          href={`https://drivorata.com/login?tenant=${slug}`}
          target="_blank"
          rel="noopener noreferrer"
        >
          <Button variant="outline" data-testid="button-student-portal">
            Student Portal <ExternalLink className="ml-2 h-4 w-4" />
          </Button>
        </a>
      </div>
    </div>
  );
}
