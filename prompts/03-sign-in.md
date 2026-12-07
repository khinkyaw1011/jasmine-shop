# 03 · Sign in and create account

Status: approved

Builds on plans 01 (storefront, design tokens) and 02 (Jasmine brand).

## Goal

Shoppers can sign in and create an account on Jasmine's own pages, styled like the sign-in design, and from a sign-in panel in the menu bar. Errors, email verification and owner approval show as states in the form.

## Out of scope

- Account page beyond the kit's shipped profile view (orders, saved items, settings).
- Member-only content (nothing is gated; browsing and checkout stay public).
- "Remember me": Wix keeps members signed in on its own, so a checkbox would do nothing.
- Apple/Facebook sign-in.

## Decisions

- **Forms:** our own `SignInForm` and `CreateAccountForm` on the kit's shipped `useMember` hook (`login`, `register`, `verifyEmail`). No auth code is written: the hook posts to `@wix/astro`'s built-in routes. The kit's `LoginForm` is not mounted (it has one page with tabs, no eye toggle, no forgot password); the owner chose design-matched forms on the hook (2026-12-07).
- **States** (from the hook's `LoginResult`), all in both forms: success → navigate to `returnTo` (same-site path) else `/account`; verification → a code field + Verify; pending approval → a notice; error → the design's alert box with a human message per `errorCode` (`invalidPassword` → "That email and password don't match.", `invalidEmail` → "We can't find an account with that email.", `emailAlreadyExists` → "An account with this email already exists. Sign in instead.", `resetPassword` → "Reset your password to continue."; anything else → the hook's message).
- **Pages:** `/login` (sign in) and `/signup` (create account) share one split layout: left a full-height logo-free sneaker photo (Unsplash, Wix-hosted product photo `Jasmine Stride 1 Retro`'s file) with "SNEAKERS MOVE CULTURE FORWARD" and "Same passion. A more personal experience."; right a white card. Mobile: card first, photo hidden below `md`.
- **Create account** mirrors sign in (no design yet): title CREATE ACCOUNT, Email, Password (eye toggle, "At least 8 characters" hint only if Wix returns a password error), Create account, OR, Continue with Google, "Already have an account? Sign in". No name fields: on managed Astro, sign-up stores only email and password (`PROFILE_ON_SIGNUP` is false).
- **Sign in card:** SIGN IN, alert, Email, Password with eye toggle, "Forgot password?" link (right-aligned), SIGN IN button, OR divider, Continue with Google, and "New to Jasmine? Create account" below the card.
- **Forgot password:** a small form (email) that POSTs to `/api/auth/reset-password` with `failureUrl=/login?reset=failed`; Wix hosts the reset. Shown in place of the password fields when "Forgot password?" is clicked.
- **Google:** a plain link to `/api/auth/login?idp=google&returnToUrl=<returnTo>`. Needs Google login turned on in the Wix dashboard (owner step, before release).
- **Menu bar:** a person icon right of the cart. For a visitor it opens a panel under the header (desktop: a 380px dropdown anchored right; mobile: full-width sheet) holding the same `SignInForm` plus "Create account" link; Escape and outside click close it. For a member it shows the name initial and a small menu: Account, Sign out. While the session loads: an icon placeholder (no flash of "Sign in").
- **Account page:** the kit's shipped `/account` (profile card + log out) inside our layout, wrapped in `RequireAuth`.
- **Members Area app:** installed by the kit's `seed-members.mjs` so profile data (name, email) exists.
- **Components:** our design-system classes and tokens (`.btn-primary`, `.btn-secondary`, inputs per plan 01, `.badge`), Inter Tight; error alert uses `sale-tint` fill, `destructive` text and border.

## Context

- Kit members vertical: `wix-headless-templates/members/INSTRUCTIONS.md` (contracts: `useMember`, `LoginResult`, error codes, Astro wiring incl. Google link and reset form).
- Deploy: `node <kit>/install/deploy.mjs members --stack astro` from the project root (copies only missing files; adds `@wix/members` to package.json). Then `npm install`.
- Seed: `node <templates>/members/seed/seed-members.mjs` from the project root.
- Local dev: `npm run dev`; preview `npx wix build && npx wix preview`.

## Steps

1. [x] **Deploy members:** run deploy, `npm install`, `npm run check`. Check that no existing file changed (`git status` shows only new files + package files). Commit.
2. [x] **Install Members Area:** run `seed-members.mjs`; read the result (installed or already there).
3. [x] **Forms:** `src/components/members/SignInForm.tsx`, `CreateAccountForm.tsx`, `PasswordField.tsx` (eye toggle), `AuthAlert.tsx`, on `useMember`; every hook before any return. Check: `npm run check`. Commit.
4. [x] **Pages:** `src/layouts/AuthLayout.astro` (split layout), `src/pages/login.astro`, `src/pages/signup.astro` (replace the shipped `login.astro` mount with ours). Check: `npm run check`, `npm run build`. Commit.
5. [x] **Menu bar:** `src/components/members/AccountButton.tsx` (icon, panel, member menu) in `SiteLayout.astro` header and the mobile menu ("Sign in" / "Account"). Commit.
6. [x] **Verify:** (sign-up blocked by the site's reCAPTCHA setting until the owner turns it off; re-test then) preview build; screenshots of `/login`, `/signup`, the open menu-bar panel at 1440px and 390px, compared with the design; a wrong password shows "That email and password don't match."; a new test account reaches verification or the account page; sign out returns to a visitor header.
7. [ ] **Release** with everything else when the owner asks (one release at the end).

## Files

- New: `src/components/members/{SignInForm,CreateAccountForm,PasswordField,AuthAlert,AccountButton}.tsx`, `src/layouts/AuthLayout.astro`, `src/pages/signup.astro`
- Changed: `src/pages/login.astro` (shipped shell → our page), `src/pages/account.astro` (our layout), `src/layouts/SiteLayout.astro` (account button)
- Deployed by the kit (unchanged): `src/wix/members/*`, `src/hooks/members/*`, `src/components/members/{LoginForm,MemberMenu,RequireAuth,AccountView,AccountPage}.tsx`
- `package.json`, `package-lock.json` (`@wix/members`)

## Acceptance criteria

- `/login` and `/signup` match the sign-in design's layout, type and controls at 1440px and 390px (photo replaced, Remember me left out).
- Wrong credentials show the design's alert with "That email and password don't match." and keep the email filled.
- Sign up ends in one of: signed in, a verification code step, or a pending-approval notice — never a dead end.
- The menu-bar icon opens the sign-in panel for a visitor and shows Account / Sign out for a member.
- `npm run check` and `npm run build` pass. No auth code outside the kit's files.

## Verification

- `npm run check`, `npm run build` output; `git status` after deploy.
- Screenshots at 1440px and 390px: `/login`, `/signup`, `/login` with the error, the menu-bar panel open.
- A real sign-up with a test address and a wrong-password sign-in on the preview.

## Risks and open questions

- Google sign-in errors until the owner turns it on (Settings → Member login).
- The site's sign-up policy (dashboard) decides whether new members verify by email or wait for approval; both are handled as states.
- The create-account page is a mirror of sign in until its design arrives.

## Result

_To be filled in at close-out._
