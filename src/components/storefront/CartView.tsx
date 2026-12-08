// The cart page (plan 11, design `wix-cart.png`): "Your cart" with the count, the line rows
// (pastel photo tile, name, colorway, size, quantity stepper, Remove, price with the struck "was"),
// the Order summary card with Checkout, the Promo code card with the perk rows, and You Might Also
// Like. All cart state and every change is the kit's Wix cart through useCart (prices, discounts
// and totals come from Wix's estimate; checkout is Wix's hosted checkout). Shipping is never
// invented: the estimate has none before checkout, so it reads "Calculated at checkout".
// A line that carries a design code (Customize, plan 12) shows "Custom design CODE" and its swatches.
import { useEffect, useMemo, useRef, useState } from "react";
import { useCart } from "../../hooks/storefront/useCart";
import ProductTile from "./ProductTile";
import { Icon } from "./icons";
import { designCodeIn, DESIGN_CODE_FIELD } from "./customize-parts";
import { useDesignSwatches, type LineSwatch } from "./line-design";
import { track } from "../../lib/analytics";
import type { CartLine, ProductSummary } from "../../wix/storefront/types";
import type { Perk } from "./ProductDetailView";

const TILE_BG = ["bg-tile-1", "bg-tile-2", "bg-tile-3", "bg-tile-4"];

// Wix's line statuses in buyer words (as the drawer says them); IN_STOCK says nothing.
function lineStatusCopy(line: CartLine): string | null {
  switch (line.status) {
    case "IN_STOCK": return null;
    case "PARTIALLY_IN_STOCK": return line.availableQuantity !== null ? `Only ${line.availableQuantity} available — lower the quantity` : "Only part of this quantity is available";
    case "REMOVED_FROM_CATALOG": return "No longer sold";
    case "OUT_OF_STOCK": return "Out of stock";
    default: return "No longer available at this quantity";
  }
}

const itemsLabel = (n: number) => `${n} ${n === 1 ? "item" : "items"}`;

/** "Color: Team Red / White" → the colorway alone (the design's grey line); other options keep their label. */
function lineDetails(line: CartLine): { colorway: string | null; rest: string[] } {
  let colorway: string | null = null;
  const rest: string[] = [];
  for (const d of line.descriptionLines) {
    const m = /^colou?r:\s*(.+)$/i.exec(d);
    if (m && !colorway) colorway = m[1];
    else if (!d.toLowerCase().startsWith(DESIGN_CODE_FIELD.toLowerCase() + ":")) rest.push(d);
  }
  return { colorway, rest };
}

function Swatches({ swatches }: { swatches: LineSwatch[] }) {
  return (
    <span className="inline-flex items-center gap-1">
      {swatches.map((s) => (
        <span key={s.zone} title={s.label} aria-label={`${s.label} ${s.hex}`} className="h-3.5 w-3.5 rounded-full border border-border" style={{ background: s.hex }} />
      ))}
    </span>
  );
}

function LineRow({ line, index, swatches }: { line: CartLine; index: number; swatches?: LineSwatch[] }) {
  const { busy, updateQuantity, removeLine } = useCart();
  const { colorway, rest } = lineDetails(line);
  const code = designCodeIn(line.descriptionLines, line.customText);
  const status = lineStatusCopy(line);
  const atMax = line.availableQuantity !== null && line.quantity >= line.availableQuantity;
  const href = line.productSlug ? `/products/${line.productSlug}` : null;
  const photo = (
    <div className={`aspect-square w-24 shrink-0 overflow-hidden rounded-sm sm:w-36 md:w-52 ${TILE_BG[index % TILE_BG.length]}`}>
      {line.imageUrl ? <img src={line.imageUrl} alt="" loading="lazy" className="h-full w-full object-cover" /> : null}
    </div>
  );
  return (
    <li className="flex gap-4 border-b border-border py-6 first:pt-0 md:gap-6">
      {href ? <a href={href} tabIndex={-1} aria-hidden="true">{photo}</a> : photo}
      <div className="flex min-w-0 flex-1 flex-col">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h2 className="font-display text-lg font-semibold uppercase leading-tight md:text-xl">
              {href ? <a href={href} className="text-foreground no-underline hover:underline">{line.productName}</a> : line.productName}
            </h2>
            {colorway && <p className="mt-1 text-sm text-muted-foreground md:text-base">{colorway}</p>}
            {code && (
              <p className="mt-1 flex flex-wrap items-center gap-2 text-sm">
                <span>Custom design <span className="font-semibold">{code}</span></span>
                {swatches && <Swatches swatches={swatches} />}
              </p>
            )}
            {rest.map((d) => <p key={d} className="mt-1.5 text-sm md:text-base">{d}</p>)}
            {line.subscription && <p className="mt-1 text-sm text-muted-foreground">Subscription: {line.subscription}</p>}
            {status && <p className="mt-1.5 text-sm text-destructive">{status}</p>}
          </div>
          <div className="shrink-0 text-right font-display">
            <p className="text-lg font-semibold md:text-xl">{line.linePrice}</p>
            {line.compareAtLinePrice && (
              <p className="text-sm text-muted-foreground line-through md:text-base"><span className="sr-only">Was </span>{line.compareAtLinePrice}</p>
            )}
          </div>
        </div>
        <div className="mt-auto flex flex-wrap items-center justify-between gap-3 pt-4">
          <div className="inline-flex h-10 items-stretch overflow-hidden rounded-control border border-border bg-card md:h-11">
            <button type="button" aria-label={`Decrease quantity of ${line.productName}`} disabled={busy || line.quantity <= 1}
              onClick={() => updateQuantity(line.lineItemId, line.quantity - 1).catch(() => {})}
              className="w-10 text-lg hover:bg-secondary disabled:opacity-40 md:w-11">−</button>
            <span aria-live="polite" className="flex w-10 items-center justify-center border-x border-border text-base tabular-nums md:w-12">
              <span className="sr-only">Quantity </span>{line.quantity}
            </span>
            <button type="button" aria-label={`Increase quantity of ${line.productName}`} disabled={busy || atMax}
              onClick={() => updateQuantity(line.lineItemId, line.quantity + 1).catch(() => {})}
              className="w-10 text-lg hover:bg-secondary disabled:opacity-40 md:w-11">+</button>
          </div>
          <button type="button" disabled={busy} onClick={() => removeLine(line.lineItemId).catch(() => {})}
            className="inline-flex items-center gap-1.5 text-sm text-foreground hover:underline disabled:opacity-40 md:text-base">
            <Icon name="trash" size={18} /> Remove<span className="sr-only"> {line.productName}</span>
          </button>
        </div>
      </div>
    </li>
  );
}

function Summary() {
  const { cart, busy, error, checkout } = useCart();
  if (!cart) return null;
  const row = "flex items-baseline justify-between gap-3 text-base text-muted-foreground md:text-lg";
  return (
    <section aria-labelledby="h-summary" className="rounded-sm border border-border bg-card p-6 md:p-7">
      <h2 id="h-summary" className="text-[1.75rem] font-bold uppercase leading-none">Order summary</h2>
      <dl className="mt-6 flex flex-col gap-3">
        <div className={row}><dt>Subtotal ({itemsLabel(cart.itemCount)})</dt><dd className="text-foreground">{cart.subtotal}</dd></div>
        <div className={row}><dt>Shipping</dt><dd className="text-foreground">Calculated at checkout</dd></div>
        {cart.discounts.map((d, i) => (
          <div className={row} key={`d${i}`}><dt>{d.name || "Discount"}</dt><dd className="text-success">−{d.amount}</dd></div>
        ))}
        {cart.fees.map((f, i) => (
          <div className={row} key={`f${i}`}><dt>{f.name || "Fee"}</dt><dd className="text-foreground">{f.amount}</dd></div>
        ))}
        {!cart.pricesIncludeTax && cart.taxes.map((t, i) => (
          <div className={row} key={`t${i}`}><dt>{t.name || "Tax"}</dt><dd className="text-foreground">{t.amount}</dd></div>
        ))}
      </dl>
      <div className="mt-5 flex items-baseline justify-between gap-3 border-t border-border pt-5 font-display">
        <span className="text-2xl font-semibold">Total</span>
        <strong className="text-[1.75rem] font-bold">{cart.total}</strong>
      </div>
      <p className="mt-2 text-sm text-muted-foreground">
        {cart.pricesIncludeTax ? "Prices include tax." : cart.taxes.length ? "" : "Taxes are calculated at checkout."}
      </p>
      {error && <p role="alert" className="mt-3 text-sm text-destructive">{error}</p>}
      <button type="button" disabled={busy || cart.itemCount === 0} onClick={() => checkout().catch(() => {})}
        className="btn-primary mt-5 min-h-13 w-full font-display text-lg uppercase tracking-wide disabled:opacity-50">
        {busy ? "One moment…" : "Checkout"}
      </button>
      <p className="mt-3 flex items-center justify-center gap-1.5 text-xs text-muted-foreground"><Icon name="lock" size={14} /> Secure checkout by Wix</p>
    </section>
  );
}

function PromoAndPerks({ perks }: { perks: Perk[] }) {
  const { cart, busy, applyCoupon, removeCoupon } = useCart();
  const [code, setCode] = useState("");
  const [failed, setFailed] = useState<string | null>(null);
  return (
    <section aria-labelledby="h-promo" className="rounded-sm border border-border bg-card p-6 md:p-7">
      <h2 id="h-promo" className="text-xl font-bold uppercase">Promo code</h2>
      <form className="mt-4 flex gap-2" onSubmit={(e) => {
        e.preventDefault();
        setFailed(null);
        applyCoupon(code).then(() => setCode("")).catch((err: unknown) => setFailed(err instanceof Error ? err.message : "That code didn't work."));
      }}>
        <label htmlFor="promo-code" className="sr-only">Promo code</label>
        <input id="promo-code" className="field-input min-w-0 flex-1" value={code} placeholder="Enter promo code" autoComplete="off"
          onChange={(e) => { setCode(e.target.value); setFailed(null); }} />
        <button type="submit" disabled={busy || !code.trim()} className="btn-primary px-5 font-display uppercase disabled:opacity-50">Apply</button>
      </form>
      {failed && <p role="alert" className="mt-2 text-sm text-destructive">{failed}</p>}
      {cart?.coupon && (
        <div className="mt-4 flex items-center justify-between gap-3 text-success">
          <span className="flex items-center gap-2 text-base font-medium"><Icon name="tag" size={20} /> {cart.coupon.code} applied!</span>
          <button type="button" disabled={busy} onClick={() => removeCoupon().catch(() => {})} aria-label={`Remove code ${cart.coupon.code}`}
            className="icon-btn h-8 w-8 text-muted-foreground disabled:opacity-40"><Icon name="close" size={16} /></button>
        </div>
      )}
      {perks.length > 0 && (
        <ul className="mt-6 border-t border-border" aria-label="Shopping perks">
          {perks.map((k) => (
            <li key={k.title} className="flex items-center gap-5 border-b border-border py-4 last:border-b-0 last:pb-0">
              <Icon name={k.icon} />
              <span>
                <span className="block text-base font-medium">{k.title}</span>
                {k.text && <span className="block text-sm text-muted-foreground">{k.text}</span>}
              </span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

export default function CartView({ perks, recommendations }: { perks: Perk[]; recommendations: ProductSummary[] }) {
  const { cart } = useCart();
  const lines = cart?.lines ?? [];
  const inCart = new Set(lines.map((l) => l.productId));
  const recs = recommendations.filter((p) => !inCart.has(p.id)).slice(0, 4);
  const swatches = useDesignSwatches(lines.map((l) => ({ key: l.lineItemId, productId: l.productId, code: designCodeIn(l.descriptionLines, l.customText) })));
  const allPerks = useMemo(() => (perks.length ? [...perks, { title: "Secure Checkout", text: "Checkout secured by Wix", icon: "lock" }] : []), [perks]);

  // cart_viewed once, when the cart has loaded.
  const viewed = useRef(false);
  useEffect(() => {
    if (!cart || viewed.current) return;
    viewed.current = true;
    track("cart_viewed", {
      item_count: cart.itemCount,
      line_count: cart.lines.length,
      subtotal: cart.subtotal,
      total: cart.total,
      coupon: cart.coupon?.code ?? null,
      has_custom_design: cart.lines.some((l) => designCodeIn(l.descriptionLines, l.customText)),
    });
  }, [cart]);

  return (
    <div className="mx-auto max-w-[1440px] px-5 pb-16 pt-8 md:px-10 md:pb-24 md:pt-14">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-[2.5rem] font-bold uppercase leading-none md:text-[3.5rem] lg:text-[4rem]">Your cart</h1>
          <p className="mt-2 font-display text-xl font-semibold uppercase text-muted-foreground md:text-2xl" aria-live="polite">
            {cart ? itemsLabel(cart.itemCount) : "\u00a0"}
          </p>
        </div>
        <a href="/shop" className="inline-flex items-center gap-2 font-display text-base font-semibold uppercase text-muted-foreground no-underline hover:text-foreground md:text-lg">
          Continue shopping <Icon name="arrow" size={20} />
        </a>
      </div>

      {!cart ? (
        <p className="mt-10 text-muted-foreground" role="status">Loading your cart…</p>
      ) : lines.length === 0 ? (
        <div className="mt-10 max-w-md rounded-sm border border-border bg-card p-6 md:p-8">
          <p className="font-display text-2xl font-semibold uppercase">Your cart is empty</p>
          <p className="mt-1 text-muted-foreground">Find your next pair and it will wait for you here.</p>
          <a href="/shop" className="btn-primary mt-6 inline-flex">Shop sneakers</a>
        </div>
      ) : (
        <div className="mt-8 grid gap-8 md:mt-10 lg:grid-cols-[minmax(0,1fr)_400px] lg:gap-12 xl:grid-cols-[minmax(0,1fr)_440px]">
          <ul aria-label="Cart items">
            {lines.map((l, i) => <LineRow key={l.lineItemId} line={l} index={i} swatches={swatches[l.lineItemId]} />)}
          </ul>
          <div className="flex flex-col gap-6 lg:sticky lg:top-[calc(var(--header-h,4rem)+1.5rem)] lg:self-start">
            <Summary />
            <PromoAndPerks perks={allPerks} />
          </div>
        </div>
      )}

      {recs.length > 0 && (
        <section aria-labelledby="h-recs" className="mt-14 md:mt-20">
          <div className="flex items-end justify-between gap-4">
            <h2 id="h-recs" className="text-[1.75rem] font-bold uppercase md:text-[2.5rem]">You might also like</h2>
            <a href="/shop" className="inline-flex items-center gap-2 font-display text-base font-semibold uppercase text-muted-foreground no-underline hover:text-foreground md:text-lg">
              View all <Icon name="arrow" size={20} />
            </a>
          </div>
          <div className="mt-6 grid grid-cols-2 gap-x-4 gap-y-8 md:grid-cols-4 md:gap-x-6">
            {recs.map((r, i) => (
              <ProductTile key={r.id} product={r} index={i} list="recommendations" page="cart" sizes="(min-width: 768px) 23vw, 50vw" />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
