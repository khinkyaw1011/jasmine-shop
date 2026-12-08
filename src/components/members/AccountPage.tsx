// The account page's one island: the gate and the view in a single React tree. Mount it from the
// Astro page as <AccountPage client:only="react" />. Do NOT write
// <RequireAuth client:only="react"><AccountView /></RequireAuth> in an .astro file: a framework
// component's children written in Astro are rendered once on the server as static HTML, so the
// view never hydrates and stays on its loading placeholder. Any gated surface you build follows
// the same shape — one React component that nests RequireAuth around the view.
import RequireAuth from "./RequireAuth";
import AccountView from "./AccountView";
import MyDesigns from "./MyDesigns";
import MyOrders from "./MyOrders";

export default function AccountPage() {
  return (
    <RequireAuth
      fallback={
        <div className="max-w-md rounded-lg border border-border bg-card p-6 sm:p-8">
          <p className="font-semibold">Sign in to see your account</p>
          <p className="mt-1 text-sm text-muted-foreground">Your profile, orders and saved designs live here.</p>
          <div className="mt-6 flex flex-wrap gap-3">
            <a href="/login?returnTo=%2Faccount" className="btn-primary">Sign in</a>
            <a href="/signup?returnTo=%2Faccount" className="btn-secondary">Create account</a>
          </div>
        </div>
      }
    >
      <AccountView />
      {/* Plan 11: past orders (server-checked, see /api/my-orders). */}
      <MyOrders />
      {/* Plan 10: the shopper's saved Customize designs. */}
      <MyDesigns />
    </RequireAuth>
  );
}
