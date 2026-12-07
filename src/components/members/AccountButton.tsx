// The menu-bar account control (plan 03), on the kit's useMember hook (in place of the kit's
// MemberMenu reference). Loading: an icon placeholder, never a flash of the visitor state.
// Visitor: the person icon opens a sign-in panel under the header. Member: their initial opens
// a small menu with Account and Sign out.
import { useEffect, useRef, useState } from "react";
import { useMember } from "../../hooks/members/useMember";
import SignInForm from "./SignInForm";

function PersonIcon() {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" aria-hidden="true">
      <circle cx="12" cy="8" r="3.75" />
      <path d="M4.5 20.25c.9-3.6 3.9-5.75 7.5-5.75s6.6 2.15 7.5 5.75" />
    </svg>
  );
}

export default function AccountButton() {
  const { member, loggedIn, loading, logout } = useMember();
  const [open, setOpen] = useState(false);
  const [here, setHere] = useState("/");
  const root = useRef<HTMLDivElement>(null);

  useEffect(() => setHere(window.location.pathname + window.location.search), []);

  // Close on Escape and on a click outside the control.
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    const onClick = (e: MouseEvent) => root.current && !root.current.contains(e.target as Node) && setOpen(false);
    document.addEventListener("keydown", onKey);
    document.addEventListener("mousedown", onClick);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("mousedown", onClick);
    };
  }, [open]);

  if (loading) {
    return (
      <span className="flex h-10 w-10 items-center justify-center text-foreground/40" aria-hidden="true">
        <PersonIcon />
      </span>
    );
  }

  const onAuthPage = here.startsWith("/login") || here.startsWith("/signup");

  if (!loggedIn) {
    // On /login and /signup the form is already on the page: the icon just links there.
    if (onAuthPage) {
      return (
        <a href="/login" aria-label="Sign in" className="flex h-10 w-10 items-center justify-center text-foreground">
          <PersonIcon />
        </a>
      );
    }
    return (
      <div ref={root} className="md:relative">
        <button
          type="button"
          onClick={() => setOpen((o) => !o)}
          aria-label="Sign in"
          aria-expanded={open}
          aria-controls="account-panel"
          className="flex h-10 w-10 items-center justify-center text-foreground"
        >
          <PersonIcon />
        </button>
        {open && (
          <div
            id="account-panel"
            role="dialog"
            aria-label="Sign in"
            className="absolute inset-x-0 top-16 z-50 max-h-[calc(100dvh-4rem)] overflow-y-auto border-b border-border bg-card p-5 shadow-lg md:inset-x-auto md:right-0 md:top-[calc(100%+0.75rem)] md:w-[380px] md:rounded-lg md:border md:p-6"
          >
            <p className="mb-5 text-h3 font-extrabold uppercase tracking-tight">Sign in</p>
            <SignInForm fallbackReturnTo={here} idPrefix="panel" />
            <p className="mt-5 text-center text-[0.8125rem]">
              New to Jasmine?{" "}
              <a href={`/signup?returnTo=${encodeURIComponent(here)}`} className="font-semibold underline underline-offset-2">Create account</a>
            </p>
          </div>
        )}
      </div>
    );
  }

  const initial = (member?.displayName || member?.loginEmail || "M").trim().charAt(0).toUpperCase();
  return (
    <div ref={root} className="relative">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-label="Your account"
        aria-expanded={open}
        aria-haspopup="menu"
        className="flex h-10 w-10 items-center justify-center"
      >
        {member?.photoUrl ? (
          <img src={member.photoUrl} alt="" className="h-8 w-8 rounded-full object-cover" />
        ) : (
          <span className="flex h-8 w-8 items-center justify-center rounded-full bg-foreground text-sm font-bold text-background">{initial}</span>
        )}
      </button>
      {open && (
        <div role="menu" className="absolute right-0 top-[calc(100%+0.5rem)] z-50 w-56 rounded-lg border border-border bg-card py-2 shadow-lg">
          {member && (
            <p className="border-b border-border px-4 pb-2 pt-1 text-sm">
              <span className="block font-semibold">{member.displayName}</span>
              {member.loginEmail && <span className="block truncate text-xs text-muted-foreground">{member.loginEmail}</span>}
            </p>
          )}
          <a role="menuitem" href="/account" className="block px-4 py-2.5 text-sm no-underline hover:bg-secondary">Account</a>
          <button role="menuitem" type="button" onClick={() => logout("/")} className="block w-full px-4 py-2.5 text-left text-sm hover:bg-secondary">
            Sign out
          </button>
        </div>
      )}
    </div>
  );
}
