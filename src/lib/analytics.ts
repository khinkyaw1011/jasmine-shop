// PostHog helpers for client code. The browser snippet in components/posthog.astro installs
// window.posthog; this module only talks to that global, so it never creates a second client and
// is a no-op on the server or when PostHog isn't loaded (no token, blocked by an ad blocker).
// Analytics must never break the shop: every call is guarded and swallows its own errors.
import type { PostHog, Properties } from "posthog-js";
import type { CurrentMember } from "../wix/members/types";

declare global {
  interface Window {
    posthog?: PostHog;
  }
}

function client(): PostHog | undefined {
  return typeof window === "undefined" ? undefined : window.posthog;
}

/**
 * Capture a custom event. Pass `beforeNavigation` when the page is about to unload (login
 * redirect, checkout, logout) so the event goes out via sendBeacon instead of being dropped.
 * Never put PII (email, name, address) in `properties` — that belongs in identifyMember().
 */
export function track(event: string, properties?: Properties, beforeNavigation = false): void {
  try {
    client()?.capture(event, properties, beforeNavigation ? { transport: "sendBeacon" } : undefined);
  } catch {
    /* analytics must never break the app */
  }
}

/** Report a caught error to PostHog error tracking (the stub has no captureException until loaded). */
export function captureError(error: unknown, properties?: Properties): void {
  try {
    client()?.captureException?.(error, properties);
  } catch {
    /* analytics must never break the app */
  }
}

/**
 * Send a structured log line to PostHog Logs through the dedicated posthog.logger (not the console,
 * and not the app's existing console output). Only call it at meaningful points, and never put PII,
 * secrets, request bodies or user-entered text in `attributes`.
 */
export function logEvent(
  level: "debug" | "info" | "warn" | "error",
  message: string,
  attributes?: Record<string, string | number | boolean | undefined>,
): void {
  try {
    // The stub has no logger until posthog-js finishes loading, so a line before that is skipped.
    client()?.logger?.[level](message, attributes);
  } catch {
    /* logging must never break the app */
  }
}

let identifiedId: string | null = null;

/** Tie this browser to the member: called on login and on every page load of a signed-in member. */
export function identifyMember(member: CurrentMember): void {
  if (identifiedId === member.id) return;
  try {
    const ph = client();
    if (!ph) return;
    // Switching directly between accounts: drop the previous person first.
    if (identifiedId !== null) ph.reset();
    identifiedId = member.id;
    ph.identify(member.id, {
      ...(member.loginEmail ? { email: member.loginEmail } : {}),
      ...(member.displayName ? { name: member.displayName } : {}),
      ...(member.memberSince ? { member_since: member.memberSince } : {}),
    });
  } catch {
    /* analytics must never break the app */
  }
}

/** Forget the identified person — only on the transition out of a signed-in session. */
export function resetAnalytics(): void {
  identifiedId = null;
  try {
    client()?.reset();
  } catch {
    /* analytics must never break the app */
  }
}
