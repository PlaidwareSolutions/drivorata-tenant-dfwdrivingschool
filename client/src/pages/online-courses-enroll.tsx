import { useState, useEffect, useRef } from "react";
import { useSearch, useLocation, Link } from "wouter";
import { useActiveLocationId, withLocation } from "@/hooks/use-location-preference";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Label } from "@/components/ui/label";
import {
  CheckCircle, ArrowLeft, ArrowRight, CreditCard, DollarSign, AlertCircle,
  Shield, Lock, Award, RefreshCw, Monitor, Users, Clock, Check,
} from "lucide-react";
import { SiPaypal } from "react-icons/si";
import { apiRequest } from "@/lib/queryClient";
import {
  studentSchema, type StudentFormData, type Package, type PaymentMethods, type OnlineCourseEnrollmentPayload,
} from "@shared/schema";
import {
  formatPrice, calculateAge, getAgeLabel, getPackageAgeMin, getPackageAgeMax,
  previewServiceFee, providerCarriesFee, formatPercent,
} from "@/lib/constants";
import type { EnrollCheckoutResponse, CheckoutProvider } from "@shared/schema";
import { getAttribution } from "@/lib/attribution";
import { trackBeginCheckout } from "@/lib/analytics";

const STEPS = ["Student Info", "Payment"];

function StepBar({ step }: { step: number }) {
  return (
    <div className="mb-8" data-testid="step-bar">
      <div className="flex items-center justify-center gap-0">
        {STEPS.map((label, i) => (
          <div key={i} className="flex items-center">
            <div className="flex flex-col items-center">
              <div
                className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-semibold transition-all duration-400 ${
                  i < step
                    ? "bg-primary text-primary-foreground"
                    : i === step
                    ? "bg-primary text-primary-foreground"
                    : "bg-muted text-muted-foreground"
                }`}
                data-testid={`step-circle-${i}`}
              >
                {i < step ? <CheckCircle className="h-4 w-4" /> : i + 1}
              </div>
              <span className="text-xs text-muted-foreground mt-1 hidden sm:block">{label}</span>
            </div>
            {i < STEPS.length - 1 && (
              <div className="w-12 sm:w-20 h-0.5 mx-2 bg-muted overflow-hidden rounded-full">
                <div
                  className="h-full bg-primary transition-all duration-500 ease-out rounded-full"
                  style={{ width: i < step ? "100%" : "0%" }}
                />
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}

function StudentInfoStep({
  form,
  onNext,
  course,
}: {
  form: ReturnType<typeof useForm<StudentFormData>>;
  onNext: (data: StudentFormData) => void;
  course: Package | null;
}) {
  const dob = form.watch("dateOfBirth");
  const isMinor = dob ? calculateAge(dob) < 18 : false;

  return (
    <div data-testid="step-student-info">
      <h2 className="text-xl font-semibold text-foreground mb-1">Student Information</h2>
      <p className="text-sm text-muted-foreground mb-5">
        Enter your details below. Your course login credentials will be sent to the email address you provide.
      </p>

      {course && (
        <Card className="p-4 mb-5 bg-primary/5 border-primary/20" data-testid="card-selected-course">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-md bg-primary/10 flex items-center justify-center shrink-0">
              <Monitor className="h-4 w-4 text-primary" />
            </div>
            <div className="flex-1 min-w-0">
              <p className="font-medium text-foreground text-sm truncate">{course.name}</p>
              <div className="flex items-center gap-2 text-xs text-muted-foreground mt-0.5">
                {course.classroomHoursRequired > 0 && (
                  <span className="flex items-center gap-1"><Clock className="h-3 w-3" />{course.classroomHoursRequired} hrs</span>
                )}
                <span className="flex items-center gap-1">
                  <Users className="h-3 w-3" />
                  {getAgeLabel(getPackageAgeMin(course), getPackageAgeMax(course))}
                </span>
              </div>
            </div>
            <p className="font-bold text-primary shrink-0">{formatPrice(course.price)}</p>
          </div>
        </Card>
      )}

      <Form {...form}>
        <form onSubmit={form.handleSubmit(onNext)} className="space-y-4" id="student-form">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <FormField
              control={form.control}
              name="firstName"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>First Name *</FormLabel>
                  <FormControl>
                    <Input placeholder="First name" {...field} data-testid="input-first-name" />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="lastName"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Last Name *</FormLabel>
                  <FormControl>
                    <Input placeholder="Last name" {...field} data-testid="input-last-name" />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <FormField
              control={form.control}
              name="email"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Email *</FormLabel>
                  <FormControl>
                    <Input type="email" placeholder="student@email.com" {...field} data-testid="input-email" />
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
                  <FormLabel>Phone *</FormLabel>
                  <FormControl>
                    <Input type="tel" placeholder="(555) 123-4567" {...field} data-testid="input-phone" />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
          </div>

          <FormField
            control={form.control}
            name="dateOfBirth"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Date of Birth *</FormLabel>
                <FormControl>
                  <Input type="date" {...field} data-testid="input-dob" />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          {isMinor && (
            <Card className="p-4 bg-amber-50 dark:bg-amber-950/30 border-amber-200 dark:border-amber-800" data-testid="parent-fields">
              <p className="text-sm font-medium text-amber-800 dark:text-amber-200 mb-3">
                <AlertCircle className="h-4 w-4 inline mr-1" />
                Student is under 18 — Parent/Guardian information is required
              </p>
              <div className="space-y-4">
                <FormField
                  control={form.control}
                  name="parentName"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Parent/Guardian Full Name *</FormLabel>
                      <FormControl>
                        <Input placeholder="Parent/Guardian name" {...field} data-testid="input-parent-name" />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <FormField
                    control={form.control}
                    name="parentEmail"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Parent Email</FormLabel>
                        <FormControl>
                          <Input type="email" placeholder="parent@email.com" {...field} data-testid="input-parent-email" />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="parentPhone"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Parent Phone *</FormLabel>
                        <FormControl>
                          <Input type="tel" placeholder="(555) 123-4567" {...field} data-testid="input-parent-phone" />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>
              </div>
            </Card>
          )}

          <div className="flex justify-end pt-2">
            <Button type="submit" data-testid="button-next-step-1">
              Continue to Payment <ArrowRight className="ml-2 h-4 w-4" />
            </Button>
          </div>
        </form>
      </Form>
    </div>
  );
}

function PaymentStep({
  course,
  studentData,
  paymentMethods,
  paymentMethod,
  onSelectMethod,
  onBack,
  onSubmit,
  isSubmitting,
  error,
  feeUpdateNotice,
}: {
  course: Package | null;
  studentData: StudentFormData | null;
  paymentMethods: PaymentMethods | null;
  paymentMethod: string;
  onSelectMethod: (m: string) => void;
  onBack: () => void;
  onSubmit: () => void;
  isSubmitting: boolean;
  error: string | null;
  feeUpdateNotice?: {
    subtotalCents: number;
    percentCents: number;
    flatCents: number;
    totalFeeCents: number;
    bps: number;
  } | null;
}) {
  const subtotalCents = course?.price ?? 0;
  const localFee = previewServiceFee({
    subtotalCents,
    bps: paymentMethods?.serviceFeeBps ?? 0,
    flatCents: paymentMethods?.serviceFeeFlatCents ?? 0,
    provider: paymentMethod,
  });
  const displayedFee = feeUpdateNotice ?? localFee;
  const displayedSubtotal = feeUpdateNotice?.subtotalCents ?? subtotalCents;
  const displayedBps = feeUpdateNotice
    ? (feeUpdateNotice.bps ?? 0)
    : (providerCarriesFee(paymentMethod) ? (paymentMethods?.serviceFeeBps ?? 0) : 0);
  const totalCents = displayedSubtotal + displayedFee.totalFeeCents;
  const showBreakdown = displayedFee.totalFeeCents > 0;
  return (
    <div data-testid="step-payment">
      <h2 className="text-xl font-semibold text-foreground mb-1">Payment</h2>
      <p className="text-sm text-muted-foreground mb-5">
        Choose how you'd like to pay. After payment is confirmed, you'll receive your course login by email.
      </p>

      <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
        <div className="lg:col-span-3 space-y-4">
          <h3 className="text-sm font-semibold text-foreground">Payment Method</h3>
          <RadioGroup value={paymentMethod} onValueChange={onSelectMethod} className="space-y-2">
            {paymentMethods?.card && (
              <div
                className={`flex items-center gap-3 p-3.5 rounded-md border cursor-pointer transition-colors ${paymentMethod === paymentMethods.card.provider ? "border-primary bg-primary/5" : "border-border"}`}
                onClick={() => onSelectMethod(paymentMethods.card!.provider)}
                data-testid="radio-card"
              >
                <RadioGroupItem value={paymentMethods.card.provider} id="oc-card" />
                <Label htmlFor="oc-card" className="flex items-center gap-3 cursor-pointer flex-1">
                  <CreditCard className="h-5 w-5 text-primary" />
                  <div>
                    <p className="font-medium text-foreground text-sm">Credit/Debit Card</p>
                    <p className="text-xs text-muted-foreground">Secure card payment</p>
                  </div>
                </Label>
              </div>
            )}
            {paymentMethods?.paypal && (
              <div
                className={`flex items-center gap-3 p-3.5 rounded-md border cursor-pointer transition-colors ${paymentMethod === "PAYPAL" ? "border-primary bg-primary/5" : "border-border"}`}
                onClick={() => onSelectMethod("PAYPAL")}
                data-testid="radio-paypal"
              >
                <RadioGroupItem value="PAYPAL" id="oc-paypal" />
                <Label htmlFor="oc-paypal" className="flex items-center gap-3 cursor-pointer flex-1">
                  <SiPaypal className="h-5 w-5 text-[#003087]" />
                  <div>
                    <p className="font-medium text-foreground text-sm">PayPal</p>
                    <p className="text-xs text-muted-foreground">Fast and secure checkout</p>
                  </div>
                </Label>
              </div>
            )}
            {paymentMethods?.cash && (
              <div
                className={`flex items-center gap-3 p-3.5 rounded-md border cursor-pointer transition-colors ${paymentMethod === "CASH" ? "border-primary bg-primary/5" : "border-border"}`}
                onClick={() => onSelectMethod("CASH")}
                data-testid="radio-cash"
              >
                <RadioGroupItem value="CASH" id="oc-cash" />
                <Label htmlFor="oc-cash" className="flex items-center gap-3 cursor-pointer flex-1">
                  <DollarSign className="h-5 w-5 text-green-600" />
                  <div>
                    <p className="font-medium text-foreground text-sm">Pay In Person (Cash)</p>
                    <p className="text-xs text-muted-foreground">Enrollment pending until payment received at office</p>
                  </div>
                </Label>
              </div>
            )}
          </RadioGroup>
        </div>

        <div className="lg:col-span-2">
          <Card className="p-5 sticky top-24" data-testid="order-summary">
            <h3 className="font-semibold text-foreground mb-4 text-sm uppercase tracking-wide">Order Summary</h3>
            <div className="space-y-3 text-sm">
              {course && (
                <div className="flex justify-between gap-2">
                  <span className="text-muted-foreground leading-snug">{course.name}</span>
                  <span className="font-medium text-foreground shrink-0">{formatPrice(course.price)}</span>
                </div>
              )}
              {studentData && (
                <div className="flex justify-between gap-2 text-xs">
                  <span className="text-muted-foreground">Student</span>
                  <span className="text-foreground font-medium">{studentData.firstName} {studentData.lastName}</span>
                </div>
              )}
              <div className="flex justify-between gap-2 text-xs">
                <span className="text-muted-foreground">Delivery</span>
                <span className="text-foreground font-medium flex items-center gap-1">
                  <Monitor className="h-3 w-3" /> 100% Online
                </span>
              </div>
              {showBreakdown ? (
                <>
                  <div className="border-t border-border pt-3 flex justify-between gap-2" data-testid="row-subtotal">
                    <span className="text-muted-foreground text-sm">Subtotal</span>
                    <span className="font-medium text-foreground">{formatPrice(displayedSubtotal)}</span>
                  </div>
                  {displayedFee.percentCents > 0 && (
                    <div className="flex justify-between gap-2" data-testid="row-service-fee">
                      <span className="text-muted-foreground text-sm">
                        Service fee ({formatPercent(displayedBps)})
                      </span>
                      <span className="font-medium text-foreground">+{formatPrice(displayedFee.percentCents)}</span>
                    </div>
                  )}
                  {displayedFee.flatCents > 0 && (
                    <div className="flex justify-between gap-2" data-testid="row-admin-fee">
                      <span className="text-muted-foreground text-sm">Admin fee</span>
                      <span className="font-medium text-foreground">+{formatPrice(displayedFee.flatCents)}</span>
                    </div>
                  )}
                  <div className="flex justify-between gap-2" data-testid="row-total">
                    <span className="font-semibold text-foreground">Total</span>
                    <span className="font-bold text-xl text-primary" data-testid="total-price">{formatPrice(totalCents)}</span>
                  </div>
                </>
              ) : (
                <div className="border-t border-border pt-3 flex justify-between gap-2" data-testid="row-total">
                  <span className="font-semibold text-foreground">Total</span>
                  <span className="font-bold text-xl text-primary" data-testid="total-price">
                    {course ? formatPrice(totalCents) : "—"}
                  </span>
                </div>
              )}
            </div>

            <div className="mt-4 pt-4 border-t border-border space-y-2">
              <div className="flex items-center gap-2 text-xs text-muted-foreground">
                <Lock className="h-3.5 w-3.5 text-green-600" />
                <span>Secure checkout</span>
              </div>
              <div className="flex items-center gap-2 text-xs text-muted-foreground">
                <Award className="h-3.5 w-3.5 text-blue-600" />
                <span>TDLR Approved Course</span>
              </div>
              <div className="flex items-center gap-2 text-xs text-muted-foreground">
                <RefreshCw className="h-3.5 w-3.5 text-amber-600" />
                <span>Money-Back Guarantee</span>
              </div>
            </div>
          </Card>
        </div>
      </div>

      {error && (
        <Card className="p-4 mt-4 bg-destructive/10 border-destructive/20" data-testid="enroll-error">
          <div className="flex items-start gap-2">
            <AlertCircle className="h-5 w-5 text-destructive shrink-0 mt-0.5" />
            <div>
              <p className="font-medium text-destructive text-sm">Enrollment Failed</p>
              <p className="text-sm text-destructive/80">{error}</p>
            </div>
          </div>
        </Card>
      )}

      {feeUpdateNotice && (
        <Card
          className="p-4 mt-4 bg-amber-50 dark:bg-amber-950/30 border-amber-200 dark:border-amber-800"
          data-testid="notice-fee-updated"
        >
          <div className="flex items-start gap-2">
            <AlertCircle className="h-5 w-5 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
            <div>
              <p className="font-medium text-amber-800 dark:text-amber-200 text-sm">
                Fee updated, please review the total.
              </p>
              <p className="text-xs text-amber-700/80 dark:text-amber-200/80 mt-0.5">
                New total: {formatPrice(totalCents)}. Click Confirm new total to continue.
              </p>
            </div>
          </div>
        </Card>
      )}

      <div className="flex justify-between gap-3 mt-6">
        <Button variant="outline" onClick={onBack} data-testid="button-back">
          <ArrowLeft className="mr-2 h-4 w-4" /> Back
        </Button>
        <Button
          onClick={onSubmit}
          disabled={!paymentMethod || isSubmitting}
          data-testid="button-confirm-checkout"
          id="button-submit"
        >
          {isSubmitting
            ? "Processing..."
            : feeUpdateNotice
              ? <><Shield className="mr-2 h-4 w-4" />Confirm new total</>
              : <><Shield className="mr-2 h-4 w-4" />Complete Enrollment</>}
        </Button>
      </div>
    </div>
  );
}

export default function OnlineCoursesEnrollPage() {
  const search = useSearch();
  const [, navigate] = useLocation();
  const activeLocationId = useActiveLocationId();
  const params = new URLSearchParams(search);
  const preselectedPkgId = params.get("packageId");
  const preselectedLocId = params.get("locationId");

  const [step, setStep] = useState(0);
  const [studentData, setStudentData] = useState<StudentFormData | null>(null);
  const [paymentMethod, setPaymentMethod] = useState("");
  const [enrollError, setEnrollError] = useState<string | null>(null);
  const expectedFeeCentsRef = useRef<number>(0);
  const [feeUpdateNotice, setFeeUpdateNotice] = useState<{
    subtotalCents: number;
    percentCents: number;
    flatCents: number;
    totalFeeCents: number;
    bps: number;
  } | null>(null);
  const [pendingRedirect, setPendingRedirect] = useState<EnrollCheckoutResponse | null>(null);
  useEffect(() => {
    setPendingRedirect(null);
    setFeeUpdateNotice(null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [paymentMethod, preselectedPkgId]);

  const { data: onlineCourses, isLoading: loadingPackages } = useQuery<Package[]>({
    queryKey: ["/api/online-courses"],
  });
  const { data: paymentMethods } = useQuery<PaymentMethods>({
    queryKey: ["/api/payment-methods"],
  });

  const course = onlineCourses?.find(
    p => p.id === Number(preselectedPkgId)
  ) ?? null;

  const form = useForm<StudentFormData>({
    resolver: zodResolver(studentSchema),
    defaultValues: {
      firstName: "", lastName: "", email: "", phone: "", dateOfBirth: "",
      parentName: "", parentEmail: "", parentPhone: "",
    },
  });

  const dob = form.watch("dateOfBirth");
  const isMinorFromDob = dob ? calculateAge(dob) < 18 : false;

  const minorSchemaExtended = studentSchema.extend({
    parentName: z.string().min(1, "Parent/guardian name is required"),
    parentPhone: z.string().min(10, "Parent/guardian phone is required"),
  });

  useEffect(() => {
    form.clearErrors();
  }, [isMinorFromDob]);

  function parseApiError(err: Error): string {
    const raw = err.message || "";
    const colonIdx = raw.indexOf(": ");
    if (colonIdx !== -1) {
      const body = raw.slice(colonIdx + 2).trim();
      try {
        const parsed = JSON.parse(body);
        if (typeof parsed?.message === "string") return parsed.message;
        if (typeof parsed?.error === "string") return parsed.error;
      } catch {}
      if (body.length < 300) return body;
    }
    return "Something went wrong. Please try again.";
  }

  const finalizeCheckout = (data: EnrollCheckoutResponse) => {
    if (data.redirectUrl) {
      window.location.href = data.redirectUrl;
    } else if (data.cashPayment && data.enrollmentId) {
      navigate(`/thank-you?enrollment=${data.enrollmentId}&cash=true${data.reference ? `&ref=${encodeURIComponent(data.reference)}` : ""}`);
    } else {
      navigate("/thank-you");
    }
  };

  const enrollMutation = useMutation({
    mutationFn: async (payload: OnlineCourseEnrollmentPayload) => {
      const res = await apiRequest("POST", "/api/online-course-enroll", payload);
      return res.json() as Promise<EnrollCheckoutResponse>;
    },
    onSuccess: (data) => {
      const serverFee = Math.max(0, data.serviceFeeCents ?? 0);
      const respBps = data.serviceFeeBps ?? paymentMethods?.serviceFeeBps ?? 0;
      const respFlat = data.serviceFeeFlatCents ?? paymentMethods?.serviceFeeFlatCents ?? 0;
      const respSubtotal = data.subtotalCents ?? (course?.price ?? 0);
      const fromResponse = previewServiceFee({
        subtotalCents: respSubtotal,
        bps: respBps,
        flatCents: respFlat,
        provider: paymentMethod,
      });
      const mismatch =
        serverFee !== expectedFeeCentsRef.current ||
        serverFee !== fromResponse.totalFeeCents;
      if (mismatch) {
        const flat = Math.max(0, data.serviceFeeFlatCents ?? fromResponse.flatCents);
        const percent = Math.max(0, serverFee - flat);
        setFeeUpdateNotice({
          subtotalCents: respSubtotal,
          percentCents: percent,
          flatCents: flat,
          totalFeeCents: serverFee,
          bps: respBps,
        });
        setPendingRedirect(data);
        return;
      }
      finalizeCheckout(data);
    },
    onError: (err: Error) => {
      setEnrollError(parseApiError(err));
    },
  });

  const handleStudentNext = (data: StudentFormData) => {
    const isMinor = data.dateOfBirth ? calculateAge(data.dateOfBirth) < 18 : false;
    if (isMinor) {
      const result = minorSchemaExtended.safeParse(data);
      if (!result.success) {
        result.error.errors.forEach(err => {
          const field = err.path[0] as keyof StudentFormData;
          form.setError(field, { message: err.message });
        });
        return;
      }
    }
    setStudentData(data);
    setStep(1);
  };

  const handleSubmit = () => {
    if (pendingRedirect) {
      const data = pendingRedirect;
      setPendingRedirect(null);
      setFeeUpdateNotice(null);
      finalizeCheckout(data);
      return;
    }
    if (!course || !studentData) return;
    setEnrollError(null);
    expectedFeeCentsRef.current = previewServiceFee({
      subtotalCents: course.price,
      bps: paymentMethods?.serviceFeeBps ?? 0,
      flatCents: paymentMethods?.serviceFeeFlatCents ?? 0,
      provider: paymentMethod,
    }).totalFeeCents;
    trackBeginCheckout(course.price + expectedFeeCentsRef.current, [
      { item_id: `online-course-${course.id}`, item_name: course.name, item_category: "Online", price: course.price / 100, quantity: 1 },
    ]);
    const origin = window.location.origin;
    const payload: OnlineCourseEnrollmentPayload = {
      provider: paymentMethod as CheckoutProvider,
      onlineCourseId: course.id,
      ...(preselectedLocId ? { locationId: Number(preselectedLocId) } : {}),
      student: {
        firstName: studentData.firstName,
        lastName: studentData.lastName,
        email: studentData.email,
        phone: studentData.phone,
        dateOfBirth: studentData.dateOfBirth,
        ...(studentData.parentName ? { parentName: studentData.parentName } : {}),
        ...(studentData.parentEmail ? { parentEmail: studentData.parentEmail } : {}),
        ...(studentData.parentPhone ? { parentPhone: studentData.parentPhone } : {}),
      },
      externalSuccessUrl: `${origin}/thank-you`,
      externalCancelUrl: `${origin}/online-courses/enroll?packageId=${course.id}`,
      ...getAttribution(),
    };
    enrollMutation.mutate(payload);
  };

  if (loadingPackages) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-12">
        <Skeleton className="h-8 w-64 mb-8" />
        <Skeleton className="h-64 rounded-md" />
      </div>
    );
  }

  if (!preselectedPkgId || !course) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-24 text-center" data-testid="no-course-selected">
        <div className="inline-flex items-center justify-center w-16 h-16 rounded-md bg-muted mb-4">
          <Monitor className="h-8 w-8 text-muted-foreground" />
        </div>
        <h2 className="text-xl font-semibold text-foreground mb-2">No Course Selected</h2>
        <p className="text-muted-foreground mb-6 text-sm">Please select an online course before enrolling.</p>
        <Button asChild data-testid="button-back-to-courses">
          <Link href={withLocation("/online-courses", activeLocationId)}>Browse Online Courses</Link>
        </Button>
      </div>
    );
  }

  return (
    <div data-testid="page-online-enroll">
      <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-10 md:py-16">
        <div className="mb-8">
          <Badge variant="secondary" className="mb-3 no-default-active-elevate">
            <Monitor className="h-3 w-3 mr-1" /> Online Enrollment
          </Badge>
          <h1 className="text-2xl md:text-3xl font-bold font-heading text-foreground">
            Enroll in Online Course
          </h1>
          <p className="text-muted-foreground mt-1 text-sm">
            Complete the steps below — your login credentials arrive by email after payment is confirmed.
          </p>
        </div>

        <StepBar step={step} />

        <Card className="p-6 sm:p-8">
          {step === 0 && (
            <StudentInfoStep
              form={form}
              onNext={handleStudentNext}
              course={course}
            />
          )}
          {step === 1 && (
            <PaymentStep
              course={course}
              studentData={studentData}
              paymentMethods={paymentMethods ?? null}
              paymentMethod={paymentMethod}
              onSelectMethod={setPaymentMethod}
              onBack={() => setStep(0)}
              onSubmit={handleSubmit}
              isSubmitting={enrollMutation.isPending}
              error={enrollError}
              feeUpdateNotice={feeUpdateNotice}
            />
          )}
        </Card>

        <div className="mt-6 flex flex-wrap items-center justify-center gap-4 text-xs text-muted-foreground">
          <span className="flex items-center gap-1.5"><Lock className="h-3.5 w-3.5 text-green-600" />Secure Checkout</span>
          <span className="flex items-center gap-1.5"><Award className="h-3.5 w-3.5 text-blue-600" />TDLR Approved</span>
          <span className="flex items-center gap-1.5"><Check className="h-3.5 w-3.5 text-primary" />Money-Back Guarantee</span>
        </div>
      </div>
    </div>
  );
}
