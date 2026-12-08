// "My designs" on My account (plan 10): the signed-in shopper's saved Customize designs from the
// SavedDesigns collection (author-only read, so the query returns theirs only). Open goes back to
// the product page in 3D with Customize open; Delete asks first.
import { useEffect, useState } from "react";
import { deleteDesign, listMyDesigns, type SavedDesign } from "../../lib/saved-designs";
import { captureError, track } from "../../lib/analytics";

function swatches(colors: unknown): string[] {
  return (Array.isArray(colors) ? colors : [])
    .map((c) => (c as { color?: unknown })?.color)
    .filter((c): c is string => typeof c === "string" && /^#[0-9a-f]{6}$/i.test(c));
}

export default function MyDesigns() {
  const [designs, setDesigns] = useState<SavedDesign[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [confirming, setConfirming] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);

  useEffect(() => {
    listMyDesigns()
      .then(setDesigns)
      .catch((e) => {
        captureError(e, { stage: "designs_list" });
        setError("Your designs couldn't be loaded. Refresh to try again.");
      });
  }, []);

  const remove = async (d: SavedDesign) => {
    setBusy(d.id);
    try {
      await deleteDesign(d.id);
      track("design_deleted", { product_id: d.productId, product_slug: d.productSlug });
      setDesigns((all) => all?.filter((x) => x.id !== d.id) ?? null);
    } catch (e) {
      captureError(e, { stage: "design_delete", product_slug: d.productSlug });
      setError("That design couldn't be deleted. Try again.");
    } finally {
      setBusy(null);
      setConfirming(null);
    }
  };

  return (
    <section id="my-designs" aria-labelledby="h-my-designs" className="mt-12 md:mt-16">
      <h2 id="h-my-designs" className="font-display text-h3 font-bold uppercase">My designs</h2>
      {error && <p role="alert" className="mt-3 text-sm text-destructive">{error}</p>}
      {designs === null && !error && (
        <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3" aria-busy="true">
          {[0, 1, 2].map((i) => <div key={i} className="h-36 animate-pulse rounded-sm bg-secondary" />)}
        </div>
      )}
      {designs?.length === 0 && (
        <p className="mt-3 text-muted-foreground">
          No saved designs yet. Open a shoe in 3D, choose <strong>Customize</strong>, and save your colors.{" "}
          <a href="/shop" className="underline underline-offset-4">Shop sneakers</a>
        </p>
      )}
      {!!designs?.length && (
        <ul className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {designs.map((d) => (
            <li key={d.id} className="flex flex-col rounded-sm border border-border bg-card p-5">
              <p className="font-display text-lg font-semibold uppercase leading-tight">{d.title}</p>
              <p className="mt-0.5 text-sm text-muted-foreground">
                {d.productName}
                {d.baseColor && <> · from {d.baseColor}</>}
              </p>
              <div className="mt-3 flex flex-wrap gap-1.5" aria-label="Colors">
                {swatches(d.colors).map((hex, i) => (
                  <span key={i} title={hex} className="h-6 w-6 rounded-full border border-border" style={{ background: hex }} />
                ))}
              </div>
              <div className="mt-auto flex flex-wrap items-center gap-3 pt-4">
                <a href={`/products/${d.productSlug}?design=${encodeURIComponent(d.id)}`} className="btn-primary min-h-10 px-4 text-base">Open</a>
                {confirming === d.id ? (
                  <span className="flex items-center gap-3 text-sm">
                    Delete this design?
                    <button type="button" disabled={busy === d.id} onClick={() => void remove(d)} className="font-semibold text-destructive underline underline-offset-4">Delete</button>
                    <button type="button" onClick={() => setConfirming(null)} className="underline underline-offset-4">Keep</button>
                  </span>
                ) : (
                  <button type="button" onClick={() => setConfirming(d.id)} className="text-sm underline underline-offset-4">Delete</button>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
