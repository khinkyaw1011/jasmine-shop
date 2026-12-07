// Jasmine's sign-in form (plan 03, the SIGN IN design), on the kit's useMember hook.
// All four LoginResult states render here: SUCCESS navigates (the store sends the browser through
// Wix and back to returnTo), EMAIL_VERIFICATION_REQUIRED shows the code step, OWNER_APPROVAL_REQUIRED
// a notice, FAILURE the design's alert. "Forgot password?" posts to @wix/astro's built-in reset route.
import { type FormEvent, useEffect, useState } from "react";
import { useMember } from "../../hooks/members/useMember";
import { AuthAlert, GoogleButton, OrDivider, PasswordField, PendingNotice, VerifyStep, authMessage, safeReturnTo } from "./auth-ui";

export interface SignInFormProps {
  /** Where to land after signing in when the URL has no ?returnTo. The page uses /account, the menu-bar panel the current page. */
  fallbackReturnTo?: string;
  /** Prefix for element ids, so the page and the menu-bar panel can both mount a form. */
  idPrefix?: string;
}

export default function SignInForm({ fallbackReturnTo = "/account", idPrefix = "signin" }: SignInFormProps) {
  const { login, verifyEmail, error } = useMember();
  const [view, setView] = useState<"signin" | "forgot" | "verify" | "pending">("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [returnTo, setReturnTo] = useState(fallbackReturnTo);

  useEffect(() => {
    setReturnTo(safeReturnTo(fallbackReturnTo));
    if (new URLSearchParams(window.location.search).get("reset") === "failed") {
      setMessage("We couldn't start a password reset for that email. Check it and try again.");
    }
  }, [fallbackReturnTo]);

  async function submit(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    setMessage(null);
    try {
      const result = await login(email.trim(), password, { returnTo });
      if (result.state === "SUCCESS") return; // the store is navigating through Wix and back
      if (result.state === "EMAIL_VERIFICATION_REQUIRED") return setView("verify");
      if (result.state === "OWNER_APPROVAL_REQUIRED") return setView("pending");
      setMessage(authMessage(result.errorCode, result.error ?? error, "signin"));
    } finally {
      setBusy(false);
    }
  }

  async function verify(code: string): Promise<string | null> {
    const result = await verifyEmail(code);
    if (result.state === "SUCCESS") return null;
    if (result.state === "OWNER_APPROVAL_REQUIRED") {
      setView("pending");
      return null;
    }
    return authMessage(result.errorCode, result.error ?? "That code didn't work. Check it and try again.", "signin");
  }

  if (view === "pending") return <PendingNotice />;
  if (view === "verify") return <VerifyStep email={email} onVerify={verify} />;

  if (view === "forgot") {
    return (
      <form method="post" action="/api/auth/reset-password" className="space-y-5">
        <p className="text-sm text-muted-foreground">Enter your email and we'll take you to reset your password.</p>
        <input type="hidden" name="failureUrl" value="/login?reset=failed" />
        <div>
          <label htmlFor={`${idPrefix}-reset-email`} className="field-label">Email</label>
          <input id={`${idPrefix}-reset-email`} name="email" required type="email" autoComplete="email" placeholder="you@example.com" defaultValue={email} className="field-input" />
        </div>
        <button className="btn-primary w-full uppercase">Reset password</button>
        <button type="button" onClick={() => setView("signin")} className="block w-full text-center text-[0.8125rem] underline underline-offset-2">
          Back to sign in
        </button>
      </form>
    );
  }

  return (
    <form onSubmit={submit} className="space-y-5" noValidate={false}>
      {message && <AuthAlert>{message}</AuthAlert>}
      <div>
        <label htmlFor={`${idPrefix}-email`} className="field-label">Email</label>
        <input
          id={`${idPrefix}-email`}
          required
          type="email"
          autoComplete="email"
          placeholder="you@example.com"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          aria-invalid={!!message || undefined}
          className="field-input"
        />
      </div>
      <div>
        <label htmlFor={`${idPrefix}-password`} className="field-label">Password</label>
        <PasswordField id={`${idPrefix}-password`} value={password} onChange={setPassword} autoComplete="current-password" invalid={!!message} />
        <div className="mt-3 text-right">
          <button type="button" onClick={() => setView("forgot")} className="text-[0.8125rem] text-muted-foreground underline underline-offset-2 hover:text-foreground">
            Forgot password?
          </button>
        </div>
      </div>
      <button disabled={busy} className="btn-primary w-full text-base uppercase disabled:opacity-60">
        {busy ? "Signing in…" : "Sign in"}
      </button>
      <OrDivider />
      <GoogleButton returnTo={returnTo} />
    </form>
  );
}
