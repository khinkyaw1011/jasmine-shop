// The purchase controls for one product — option groups (swatches for a color option, pills
// otherwise, choices unavailable WITH the current selection disabled), choice and free-text
// modifiers (with the merchant's character limit), the plan picker for a subscription product, an
// optional quantity stepper capped at the stock left, and the buy button gated by the hook:
// disabled with a plain reason ("Choose Size") until every choice is made, "Pre-order" (with the
// merchant's pre-order note) when the resolved variant is pre-orderable, "Only N left" when stock
// runs low, an email form to be notified when a sold-out item returns, the hook's error inline.
// QuickAdd's picker and your product page mount the same component, so buying behaves the same
// in the gallery and on the PDP. Wire as-is; style via the tokens.
//
//   const d = useProductDetail({ initial });            // the PDP
//   <OptionPicker detail={d} showQuantity />
//
// Price, name, gallery, description, and layout stay yours — render d.price / d.compareAtPrice /
// d.pricePerUnit beside this (the range until every option is picked, then the variant's price).
//
// Jasmine (plan 07): `appearance="design"` restyles the same controls to the product-page design —
// "Color: <picked name>" legends, large round swatches, a 5-column size grid, a tall Add to Cart with
// the bag icon. An optional free-text field (Design code) moves under the button so the button
// stays in the first screen on phones; a mandatory one stays above. Gating, plans, notify-me and
// errors are unchanged.
import { useState, type ReactNode } from "react";
import { ONE_TIME_PLAN, type UseProductDetail } from "../../hooks/storefront/useProductDetail";
import { markAddSource } from "../../lib/add-source";
import { DESIGN_CODE_FIELD } from "./customize-parts";

export default function OptionPicker({
  detail: d,
  showQuantity = false,
  onAdded,
  appearance = "kit",
  colorExtra,
}: {
  detail: UseProductDetail;
  /** The PDP shows a quantity stepper; a tile picker adds one. */
  showQuantity?: boolean;
  /** Called after a successful add (a tile picker closes itself here). */
  onAdded?: () => void;
  /** "design": the Jasmine product-page look (plan 07); default: the kit's. */
  appearance?: "kit" | "design";
  /**
   * Plan 12 (design look): an extra swatch after the color choices ("Your design"), and what goes
   * right under the color row (the Customize card). While `active`, the legend shows `legend`
   * and no stock swatch is ringed.
   */
  colorExtra?: { swatch: ReactNode; active: boolean; legend?: string; below?: ReactNode };
}) {
  if (!d.product) return null;
  const design = appearance === "design";
  const legend = design
    ? "mb-2 font-display text-lg font-semibold md:mb-3"
    : "mb-1.5 text-xs font-medium uppercase tracking-wide text-muted-foreground";
  const swatch = (selected: boolean) =>
    design
      ? `h-9 w-9 rounded-full border border-border md:h-10 md:w-10 ring-offset-2 ring-offset-background disabled:opacity-30 ${selected ? "ring-2 ring-foreground" : ""}`
      : `h-8 w-8 rounded-full border-2 disabled:opacity-30 ${selected ? "border-foreground" : "border-border"}`;
  const pill = (selected: boolean) =>
    design
      ? `h-10 rounded-sm border font-display text-lg md:h-12 font-semibold disabled:line-through disabled:opacity-40 ${selected ? "border-foreground bg-foreground text-background" : "border-border bg-card hover:border-foreground"}`
      : `rounded-control border px-3 py-1 text-sm disabled:line-through disabled:opacity-40 ${selected ? "border-foreground bg-foreground text-background" : "border-border"}`;
  const textModifiers = (which: "before" | "after") =>
    // Plan 11: the Design code field is filled by Customize only, so it's never drawn.
    d.product!.modifiers.filter((m) => m.type === "text" && m.title !== DESIGN_CODE_FIELD && (!design || (which === "after") === !m.mandatory)).map((m) => {
        const value = d.modifierValues[m.key] ?? "";
        return (
          <label key={m.key} className={`flex flex-col gap-1.5 ${legend} mb-0`}>
            <span className="flex justify-between">
              <span>{m.title}{m.mandatory ? " *" : ""}</span>
              {m.maxChars && <span className="tabular-nums normal-case tracking-normal">{value.length}/{m.maxChars}</span>}
            </span>
            <textarea rows={2} value={value} maxLength={m.maxChars ?? undefined} onChange={(e) => d.setModifier(m.key, e.target.value)}
              className="rounded-md border border-border bg-background px-3 py-2 text-sm normal-case tracking-normal text-foreground" />
          </label>
        );
    });
  return (
    <div className={`flex flex-col ${design ? "gap-4 md:gap-6" : "gap-3"}`}>
      {d.optionGroups.map((g) => (
        <fieldset key={g.id}>
          <legend className={legend}>
            {g.name}
            {design && g.isColor && colorExtra?.active && colorExtra.legend ? (
              <>: <span className="font-sans text-base font-normal text-muted-foreground">{colorExtra.legend}</span></>
            ) : design && g.isColor && g.choices.some((c) => c.selected) && (
              <>: <span className="font-sans text-base font-normal text-muted-foreground">{g.choices.find((c) => c.selected)?.name}</span></>
            )}
          </legend>
          <div className={design && !g.isColor ? "grid grid-cols-5 gap-2" : design ? "flex flex-wrap gap-4" : "flex flex-wrap gap-1.5"}>
            {g.choices.map((c) => {
              // unavailable = sold out with the other picks, or no variant has this combination
              const unavailable = !c.inStock || !c.exists;
              return g.isColor && c.colorCode ? (
                <button key={c.choiceId} type="button" aria-label={c.name} title={unavailable ? `${c.name} (unavailable)` : c.name} aria-pressed={c.selected}
                  disabled={unavailable} onClick={() => d.selectOption(g.id, c.choiceId)}
                  className={swatch(c.selected && !(design && colorExtra?.active))}
                  style={{ backgroundColor: c.colorCode }} />
              ) : (
                <button key={c.choiceId} type="button" aria-pressed={c.selected} disabled={unavailable}
                  onClick={() => d.selectOption(g.id, c.choiceId)}
                  className={pill(c.selected)}>
                  {c.name}
                </button>
              );
            })}
            {design && g.isColor && colorExtra?.swatch}
          </div>
          {design && g.isColor && colorExtra?.below}
        </fieldset>
      ))}
      {d.product.modifiers.filter((m) => m.type === "choices").map((m) => (
        <fieldset key={m.key}>
          <legend className={legend}>
            {m.name}{m.mandatory ? " *" : ""}
          </legend>
          <div className="flex flex-wrap gap-1.5">
            {m.choices.map((c) => {
              const on = d.modifierValues[m.key] === c.key;
              return (
                <button key={c.key} type="button" aria-pressed={on}
                  // an optional modifier can be un-picked; a mandatory one only re-picked
                  onClick={() => d.setModifier(m.key, on && !m.mandatory ? "" : c.key)}
                  className={`rounded-control border px-3 py-1 text-sm ${on ? "border-foreground bg-foreground text-background" : "border-border"}`}>
                  {c.name}
                </button>
              );
            })}
          </div>
        </fieldset>
      ))}
      {textModifiers("before")}
      {d.plans.length > 0 && (
        <fieldset>
          <legend className={legend}>Purchase option</legend>
          <div className="flex flex-col gap-1.5">
            {d.plans.map((p) => (
              <label key={p.id} className={`flex cursor-pointer items-start justify-between gap-3 rounded-md border px-3 py-2 text-sm ${p.selected ? "border-foreground" : "border-border"}`}>
                <span className="flex items-start gap-2">
                  <input type="radio" name="purchase-option" className="mt-1" checked={p.selected} onChange={() => d.selectPlan(p.id)} />
                  <span>
                    <span className="font-medium">{p.name}</span>
                    <span className="block text-xs text-muted-foreground">{p.terms}{p.description ? ` · ${p.description}` : ""}</span>
                  </span>
                </span>
                {p.price && <span className="whitespace-nowrap tabular-nums">{p.price}</span>}
              </label>
            ))}
            {d.product.allowOneTimePurchase && (
              <label className={`flex cursor-pointer items-center gap-2 rounded-md border px-3 py-2 text-sm ${d.subscriptionPlanId === ONE_TIME_PLAN ? "border-foreground" : "border-border"}`}>
                <input type="radio" name="purchase-option" checked={d.subscriptionPlanId === ONE_TIME_PLAN} onChange={() => d.selectPlan(ONE_TIME_PLAN)} />
                <span className="font-medium">One-time purchase</span>
                {d.variant && <span className="ml-auto tabular-nums">{d.variant.price}</span>}
              </label>
            )}
          </div>
        </fieldset>
      )}
      <div className="flex items-stretch gap-2">
        {showQuantity && (
          <div className="flex items-center rounded-control border border-border">
            <button type="button" aria-label="Decrease quantity" disabled={d.quantity <= 1} onClick={() => d.setQuantity(d.quantity - 1)}
              className="px-3 py-2 text-sm disabled:opacity-40">−</button>
            <span className="min-w-6 text-center text-sm tabular-nums">{d.quantity}</span>
            <button type="button" aria-label="Increase quantity" disabled={d.quantity >= d.maxQuantity} onClick={() => d.setQuantity(d.quantity + 1)}
              className="px-3 py-2 text-sm disabled:opacity-40">+</button>
          </div>
        )}
        <button
          type="button"
          disabled={!d.canAdd || d.adding}
          onClick={() => {
            if (design) markAddSource("product_page"); // plan 07: the product page's own button
            d.add().then(() => onAdded?.()).catch(() => {});
          }}
          className={
            design
              ? "flex min-h-12 flex-1 items-center md:min-h-14 justify-center gap-3 rounded-sm bg-primary font-display text-xl font-semibold text-primary-foreground hover:bg-hover disabled:opacity-50 disabled:hover:bg-primary"
              : "flex-1 rounded-control bg-primary py-2.5 text-sm font-semibold text-primary-foreground disabled:opacity-50"
          }
        >
          {design && (
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" aria-hidden="true">
              <path d="M5 8h14l-1 12H6L5 8z" /><path d="M9 8V6a3 3 0 0 1 6 0v2" />
            </svg>
          )}
          {d.adding ? "Adding…" : d.isPreorder ? "Pre-order" : design ? "Add to Cart" : "Add to cart"}
        </button>
      </div>
      {design && textModifiers("after")}
      {d.remaining !== null && d.remaining > 0 && d.remaining <= 10 && d.canAdd && !d.isPreorder && (
        <p className="text-xs text-muted-foreground">Only {d.remaining} left in stock</p>
      )}
      {d.isPreorder && d.preorderMessage && <p className="text-xs text-muted-foreground">{d.preorderMessage}</p>}
      {d.blockedReason && !d.canAdd && <p className={design ? "-mt-3 text-sm text-muted-foreground" : "text-xs text-muted-foreground"}>{d.blockedReason}</p>}
      {d.canNotify && <NotifyMe detail={d} />}
      {d.error && <p className="text-xs text-destructive">{d.error}</p>}
    </div>
  );
}

// "Notify me when it's back": one email field; the store validates, calls Wix, and reports
// "created" / "already-subscribed".
function NotifyMe({ detail: d }: { detail: UseProductDetail }) {
  const [email, setEmail] = useState("");
  if (d.notifyResult === "created") return <p className="text-xs text-muted-foreground">We'll email you when it's back in stock.</p>;
  if (d.notifyResult === "already-subscribed") return <p className="text-xs text-muted-foreground">You're already on the list for this item.</p>;
  return (
    <form
      className="flex flex-col gap-1.5"
      onSubmit={(e) => {
        e.preventDefault();
        d.notify(email).catch(() => {});
      }}
    >
      <label className="text-xs font-medium uppercase tracking-wide text-muted-foreground" htmlFor="notify-email">Notify me when it's back</label>
      <div className="flex gap-2">
        <input id="notify-email" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com"
          className="min-w-0 flex-1 rounded-md border border-border bg-background px-3 py-2 text-sm text-foreground" />
        <button type="submit" disabled={d.notifying} className="rounded-control border border-foreground px-4 py-2 text-sm font-medium disabled:opacity-50">
          {d.notifying ? "Saving…" : "Notify me"}
        </button>
      </div>
      {d.notifyError && <p className="text-xs text-destructive">{d.notifyError}</p>}
    </form>
  );
}
