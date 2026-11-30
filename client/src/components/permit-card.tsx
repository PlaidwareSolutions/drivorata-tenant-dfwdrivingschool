// PERMIT-1: send a photo of the learner permit and its issue date. The office
// checks the photo; the date counts toward the road test only after that.
import { useEffect, useRef, useState } from "react";
import { Camera, Clock, IdCard, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { AccountError, SignedOutError, sendPermit, shrinkPhoto, type PermitStatus } from "@/hooks/use-account";

const pretty = (d: string) => new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" }).format(new Date(`${d.slice(0, 10)}T00:00:00Z`));
const todayLocal = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};

export function PermitCard({ enrollmentId, firstName, permit, onSignedOut }: {
  enrollmentId: number; firstName: string; permit: PermitStatus | null | undefined; onSignedOut: () => void;
}) {
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [issuedAt, setIssuedAt] = useState("");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const input = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!file) { setPreview(null); return; }
    const url = URL.createObjectURL(file);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);

  if (permit?.status === "PENDING") {
    return (
      <div className="rounded-md border p-4 flex items-start gap-3 text-sm" data-testid={`permit-pending-${enrollmentId}`}>
        <Clock className="h-4 w-4 mt-0.5 text-primary shrink-0" />
        <div>
          <p className="font-medium">Permit photo sent {pretty(permit.sentAt)}</p>
          <p className="text-muted-foreground">The office is checking it. The issue date ({pretty(permit.issuedAt)}) counts toward the road test once they confirm it.</p>
        </div>
      </div>
    );
  }

  const send = async () => {
    setError(null);
    if (!file) return setError("Add a photo of the permit.");
    if (!issuedAt) return setError("Enter the issue date printed on the permit.");
    setSending(true);
    try {
      await sendPermit(enrollmentId, issuedAt, await shrinkPhoto(file));
      setFile(null); setIssuedAt("");
    } catch (err) {
      if (err instanceof SignedOutError) return onSignedOut();
      setError(err instanceof AccountError && err.code === "UPLOADS_NOT_CONFIGURED"
        ? "Photo uploads aren't available right now. Bring the permit to the office."
        : (err as Error).message);
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="rounded-md border p-4 space-y-3" data-testid={`permit-form-${enrollmentId}`}>
      <div className="flex items-start gap-3">
        <IdCard className="h-4 w-4 mt-0.5 text-primary shrink-0" />
        <div className="text-sm">
          <p className="font-medium">Send {firstName}'s learner permit</p>
          <p className="text-muted-foreground">A clear photo of the permit and the issue date printed on it. The office checks it before the date counts.</p>
        </div>
      </div>
      {permit?.status === "REJECTED" && (
        <p className="text-sm text-destructive" data-testid={`permit-rejected-${enrollmentId}`}>
          The office couldn't use the last photo{permit.note ? `: ${permit.note}` : "."} Please send a new one.
        </p>
      )}
      <div className="grid gap-3 sm:grid-cols-[auto_1fr] items-end">
        <div>
          <input ref={input} type="file" accept="image/*" className="hidden" onChange={(ev) => setFile(ev.target.files?.[0] ?? null)}
            data-testid={`input-permit-photo-${enrollmentId}`} />
          <Button type="button" variant="outline" onClick={() => input.current?.click()} data-testid={`button-permit-photo-${enrollmentId}`}>
            <Camera className="h-4 w-4 mr-2" />{file ? "Change photo" : "Add photo"}
          </Button>
        </div>
        <div className="space-y-1">
          <Label htmlFor={`permit-date-${enrollmentId}`} className="text-xs text-muted-foreground">Issue date</Label>
          <Input id={`permit-date-${enrollmentId}`} type="date" max={todayLocal()} value={issuedAt} onChange={(ev) => setIssuedAt(ev.target.value)}
            className="max-w-[200px]" data-testid={`input-permit-date-${enrollmentId}`} />
        </div>
      </div>
      {preview && <img src={preview} alt="Permit photo to send" className="max-h-48 rounded border object-contain" />}
      {error && <p className="text-sm text-destructive" role="alert">{error}</p>}
      <Button onClick={send} disabled={sending} data-testid={`button-permit-send-${enrollmentId}`}>
        {sending && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
        {sending ? "Sending…" : "Send to the office"}
      </Button>
    </div>
  );
}
