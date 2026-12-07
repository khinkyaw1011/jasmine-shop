// Jasmine's create-account form (plan 03; mirrors the SIGN IN design until its own design arrives),
// on the kit's useMember hook. Email + password only: on managed Astro the built-in sign-up takes
// credentials only (PROFILE_ON_SIGNUP is false). The site's sign-up policy decides which state a
// new account ends in — signed in, an email code, or owner approval — and every one renders here.
import { type FormEvent, useEffect, useState } from "react";
import { useMember } from "../../hooks/members/useMember";
import { AuthAlert, GoogleButton, OrDivider, PasswordField, PendingNotice, VerifyStep, authMessage, safeReturnTo } from "./auth-ui";

export default function CreateAccountForm() {
  const { register, verifyEmail, error } = useMember();
  const [view, setView] = useState<"form" | "verify" | "pending">("form");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [errorCode, setErrorCode] = useState<string | undefined>();
  const [returnTo, setReturnTo] = useState("/account");

  useEffect(() => setReturnTo(safeReturnTo("/account")), []);

  async function submit(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    setMessage(null);
    try {
      const result = await register(email.trim(), password, undefined, { returnTo });
      if (result.state === "SUCCESS") return; // the store is navigating through Wix and back
      if (result.state === "EMAIL_VERIFICATION_REQUIRED") return setView("verify");
      if (result.state === "OWNER_APPROVAL_REQUIRED") return setView("pending");
      setErrorCode(result.errorCode);
      setMessage(authMessage(result.errorCode, result.error ?? error, "signup"));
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
    return authMessage(result.errorCode, result.error ?? "That code didn't work. Check it and try again.", "signup");
  }

  if (view === "pending") return <PendingNotice />;
  if (view === "verify") return <VerifyStep email={email} onVerify={verify} />;

  const signInHref = `/login${returnTo !== "/account" ? `?returnTo=${encodeURIComponent(returnTo)}` : ""}`;
  return (
    <form onSubmit={submit} className="space-y-5">
      {message && (
        <AuthAlert>
          {message}
          {errorCode === "emailAlreadyExists" && (
            <>
              {" "}
              <a href={signInHref} className="font-semibold underline underline-offset-2">Go to sign in</a>
            </>
          )}
        </AuthAlert>
      )}
      <div>
        <label htmlFor="signup-email" className="field-label">Email</label>
        <input
          id="signup-email"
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
        <label htmlFor="signup-password" className="field-label">Password</label>
        <PasswordField id="signup-password" value={password} onChange={setPassword} autoComplete="new-password" invalid={!!message} />
      </div>
      <button disabled={busy} className="btn-primary w-full text-base uppercase disabled:opacity-60">
        {busy ? "Creating account…" : "Create account"}
      </button>
      <OrDivider />
      <GoogleButton returnTo={returnTo} />
    </form>
  );
}
