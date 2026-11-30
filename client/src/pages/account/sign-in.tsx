// DFW-3: sign in with a 6-digit code emailed to a student's or parent's
// address (the one used at enrollment).
import { useState } from "react";
import { useLocation } from "wouter";
import { Mail, KeyRound, ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { postAccount, resetAccountCache } from "@/hooks/use-account";

export default function AccountSignInPage() {
  const [, navigate] = useLocation();
  const [step, setStep] = useState<"email" | "code">("email");
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const sendCode = async (e?: React.FormEvent) => {
    e?.preventDefault();
    setBusy(true); setError(null);
    try {
      await postAccount("/api/account/login-code", { email });
      setStep("code");
    } catch (err) {
      setError((err as Error).message);
    } finally { setBusy(false); }
  };

  const signIn = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true); setError(null);
    try {
      await postAccount("/api/account/session", { email, code });
      resetAccountCache();
      navigate("/account", { replace: true });
    } catch (err) {
      setError((err as Error).message);
    } finally { setBusy(false); }
  };

  return (
    <div className="max-w-md mx-auto px-4 py-12 md:py-20" data-testid="page-account-sign-in">
      <h1 className="text-3xl font-bold font-heading text-foreground mb-2">Sign in</h1>
      <p className="text-muted-foreground mb-6">
        For students and parents. Use the email you gave when you enrolled and we'll email you a 6-digit code. No password needed.
      </p>
      <Card className="p-6">
        {step === "email" ? (
          <form onSubmit={sendCode} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="account-email">Email</Label>
              <Input id="account-email" type="email" autoComplete="email" required value={email}
                onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" data-testid="input-account-email" />
            </div>
            <Button type="submit" className="w-full" disabled={busy || !email.trim()} data-testid="button-send-code">
              <Mail className="h-4 w-4 mr-2" />{busy ? "Sending…" : "Email me a code"}
            </Button>
          </form>
        ) : (
          <form onSubmit={signIn} className="space-y-4">
            <p className="text-sm text-muted-foreground" data-testid="text-code-sent">
              If <span className="font-medium text-foreground">{email}</span> is on an enrollment with us, a code is on its way. It works for 15 minutes.
            </p>
            <div className="space-y-2">
              <Label htmlFor="account-code">6-digit code</Label>
              <Input id="account-code" inputMode="numeric" autoComplete="one-time-code" maxLength={6} required value={code}
                onChange={(e) => setCode(e.target.value.replace(/\D/g, "").slice(0, 6))} placeholder="------"
                className="text-center text-2xl tracking-[0.4em] font-mono" data-testid="input-account-code" />
            </div>
            <Button type="submit" className="w-full" disabled={busy || code.length !== 6} data-testid="button-sign-in">
              <KeyRound className="h-4 w-4 mr-2" />{busy ? "Signing in…" : "Sign in"}
            </Button>
            <div className="flex items-center justify-between text-sm">
              <button type="button" className="text-muted-foreground hover:text-foreground inline-flex items-center gap-1"
                onClick={() => { setStep("email"); setCode(""); setError(null); }}>
                <ArrowLeft className="h-3 w-3" /> Different email
              </button>
              <button type="button" className="text-primary hover:underline" disabled={busy} onClick={() => sendCode()} data-testid="button-resend-code">
                Send a new code
              </button>
            </div>
          </form>
        )}
        {error && <p className="text-sm text-destructive mt-4" role="alert" data-testid="text-sign-in-error">{error}</p>}
      </Card>
      <p className="text-xs text-muted-foreground mt-4">Not enrolled yet? Your account opens when you enroll.</p>
    </div>
  );
}
