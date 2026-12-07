// Shared pieces of Jasmine's sign-in and create-account forms (plan 03), on the design-system
// classes in global.css. No auth logic here: the forms call the kit's useMember hook.
import { type FormEvent, type ReactNode, useState } from "react";

/** Where a successful sign-in lands: ?returnTo when it is a same-site path, else `fallback`. */
export function safeReturnTo(fallback: string): string {
  if (typeof window === "undefined") return fallback;
  const wanted = new URLSearchParams(window.location.search).get("returnTo");
  if (wanted?.startsWith("/") && !wanted.startsWith("//")) return wanted;
  return fallback;
}

/**
 * A shopper-facing sentence for a failed sign-in/sign-up (LoginResult.errorCode), else the kit's own
 * message. The built-in login route answers `invalidCredentials`, and the kit names any unrecognised
 * login error `invalidEmail`, so on sign-in every credential failure gets the design's one sentence
 * (which also doesn't reveal whether an email has an account).
 */
export function authMessage(errorCode: string | undefined, fallback: string | null | undefined, form: "signin" | "signup"): string {
  switch (errorCode) {
    case "invalidCredentials":
    case "invalidPassword":
      return "That email and password don't match.";
    case "invalidEmail":
      return form === "signin" ? "That email and password don't match." : "Enter a valid email address.";
    case "emailAlreadyExists":
      return "An account with this email already exists.";
    case "resetPassword":
      return "Reset your password to continue. Use “Forgot password?” below.";
    default:
      return fallback || "Something went wrong. Please try again.";
  }
}

export function AuthAlert({ children }: { children: ReactNode }) {
  return (
    <div role="alert" className="flex items-start gap-2.5 rounded-sm border border-destructive bg-sale-tint px-3.5 py-3 text-[0.8125rem] text-foreground">
      <svg className="mt-px shrink-0 text-destructive" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
        <circle cx="12" cy="12" r="9" />
        <path d="M12 7.5v5.5M12 16.5v.01" strokeLinecap="round" />
      </svg>
      <span>{children}</span>
    </div>
  );
}

export function PasswordField({
  id,
  value,
  onChange,
  autoComplete,
  invalid,
}: {
  id: string;
  value: string;
  onChange: (value: string) => void;
  autoComplete: "current-password" | "new-password";
  invalid?: boolean;
}) {
  const [shown, setShown] = useState(false);
  return (
    <div className="relative">
      <input
        id={id}
        required
        type={shown ? "text" : "password"}
        autoComplete={autoComplete}
        placeholder="Enter your password"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        aria-invalid={invalid || undefined}
        className="field-input pr-11"
      />
      <button
        type="button"
        onClick={() => setShown((s) => !s)}
        aria-label={shown ? "Hide password" : "Show password"}
        aria-pressed={shown}
        className="absolute inset-y-0 right-0 flex w-11 items-center justify-center text-muted-foreground hover:text-foreground"
      >
        {shown ? (
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
            <path d="M3 3l18 18M10.6 10.6a2 2 0 002.8 2.8M9.9 5.2A9.8 9.8 0 0112 5c5 0 9 4.5 10 7-.4 1-1.2 2.3-2.4 3.5M6.2 6.2C4.2 7.6 2.7 9.6 2 12c1 2.5 5 7 10 7 1.7 0 3.3-.5 4.6-1.3" strokeLinecap="round" />
          </svg>
        ) : (
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
            <path d="M2 12c1-2.5 5-7 10-7s9 4.5 10 7c-1 2.5-5 7-10 7S3 14.5 2 12z" />
            <circle cx="12" cy="12" r="3" />
          </svg>
        )}
      </button>
    </div>
  );
}

export function OrDivider() {
  return (
    <div className="flex items-center gap-4 text-xs text-muted-foreground" aria-hidden="true">
      <span className="h-px flex-1 bg-border" />
      OR
      <span className="h-px flex-1 bg-border" />
    </div>
  );
}

/** Google sign-in through @wix/astro's built-in route; Google must be on in the dashboard's member login settings. */
export function GoogleButton({ returnTo }: { returnTo: string }) {
  return (
    <a href={`/api/auth/login?idp=google&returnToUrl=${encodeURIComponent(returnTo)}`} className="btn-secondary w-full font-medium">
      <svg width="20" height="20" viewBox="0 0 48 48" aria-hidden="true">
        <path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3 0 5.8 1.1 7.9 3l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z" />
        <path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.7 15.1 19 12 24 12c3 0 5.8 1.1 7.9 3l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z" />
        <path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z" />
        <path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z" />
      </svg>
      Continue with Google
    </a>
  );
}

/** EMAIL_VERIFICATION_REQUIRED: the code Wix emailed. `onVerify` resolves to an error message or null. */
export function VerifyStep({ email, onVerify }: { email: string; onVerify: (code: string) => Promise<string | null> }) {
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  async function submit(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    try {
      setMessage(await onVerify(code.trim()));
    } finally {
      setBusy(false);
    }
  }
  return (
    <form onSubmit={submit} className="space-y-5">
      <p className="text-sm text-muted-foreground">
        We sent a verification code to <span className="font-medium text-foreground">{email}</span>. Enter it below to finish.
      </p>
      {message && <AuthAlert>{message}</AuthAlert>}
      <div>
        <label htmlFor="verify-code" className="field-label">Verification code</label>
        <input id="verify-code" required inputMode="numeric" autoComplete="one-time-code" value={code} onChange={(e) => setCode(e.target.value)} className="field-input tracking-widest" />
      </div>
      <button disabled={busy} className="btn-primary w-full uppercase disabled:opacity-60">{busy ? "Verifying…" : "Verify"}</button>
    </form>
  );
}

/**
 * A member's round avatar: their photo, or their initial when there is none OR the photo fails to
 * load. Photos imported from Google sign-in can be dead links (seen live: lh3.googleusercontent.com
 * answering 400), so a broken image must never show.
 */
export function Avatar({ photoUrl, name, className }: { photoUrl?: string; name?: string; className: string }) {
  const [failed, setFailed] = useState(false);
  const initial = (name || "M").trim().charAt(0).toUpperCase();
  if (photoUrl && !failed) {
    return <img src={photoUrl} alt="" referrerPolicy="no-referrer" onError={() => setFailed(true)} className={`${className} rounded-full object-cover`} />;
  }
  return (
    <span aria-hidden="true" className={`${className} flex items-center justify-center rounded-full bg-foreground font-bold text-background`}>
      {initial}
    </span>
  );
}

export function PendingNotice() {
  return (
    <div role="status" className="rounded-sm border border-border bg-secondary p-4 text-sm">
      <p className="font-semibold">Your account is waiting for approval</p>
      <p className="mt-1 text-muted-foreground">You can sign in as soon as the store approves it.</p>
    </div>
  );
}
