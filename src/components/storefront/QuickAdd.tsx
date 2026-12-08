// The card's purchase control — the gallery purchase paths, decided from the product:
//   • no options            → Direct Add: one click, the cheapest variant, quantity 1
//   • options / choice mods → Quick Add: a picker on the card (bottom sheet on small screens)
//   • free-text modifier    → the product page (the gallery can't collect the text)
//   • subscription plans    → the product page (the plan is chosen there, as on Wix's own storefront)
// Mount as the LAST ROW of the tile's text block (under name and price), as a direct child of the
// tile root that carries `relative flex flex-col` — the picker anchors to that root and takes its
// width, and the control pins itself to the tile's bottom (mt-auto) so the action row lines up
// across a grid row whether or not a neighbour carries swatches or a struck price. Never overlay
// it on the image, never wrap it in a narrower positioned box.
//   <QuickAdd product={p} />   Wire as-is; style via the tokens.
//
// Jasmine (plan 05): `appearance="icon"` is the design's black bag button on the photo, for the
// home tiles. Same three paths. The caller mounts it in an overlay box over the photo — positioned,
// photo-sized, OUTSIDE the tile's link — so the bag sits at the photo's bottom-right and the picker
// opens over the photo at the tile's width. A deliberate departure from "never overlay", approved
// by the owner; the default appearance is the kit's own.
import { useEffect, useRef, useState } from "react";
import { useCart } from "../../hooks/storefront/useCart";
import { useProductDetail } from "../../hooks/storefront/useProductDetail";
import type { ProductSummary } from "../../wix/storefront/types";
import OptionPicker from "./OptionPicker";

export type QuickAddAppearance = "button" | "icon";

export default function QuickAdd({ product, appearance = "button" }: { product: ProductSummary; appearance?: QuickAddAppearance }) {
  return (
    // A tile is often one big <a>. A click inside the buy control must never become a navigation
    // to the product page — this boundary cancels the link's default for everything below it
    // (the button, the picker, the sheet). Still: keep the control OUTSIDE the tile's link.
    <div
      className="contents"
      onClick={(e) => {
        e.preventDefault();
        e.stopPropagation();
      }}
    >
      {appearance === "icon" ? <QuickAddIcon product={product} /> : <QuickAddControl product={product} />}
    </div>
  );
}

const control = "w-full rounded-control border border-foreground py-2 text-center text-sm font-medium transition-colors hover:bg-foreground hover:text-background disabled:opacity-50";

function QuickAddControl({ product }: { product: ProductSummary }) {
  const { addToCart, pendingProductId } = useCart();
  // This card's add only: the cart's `busy` is the drawer's flag, and binding to it dims every card.
  const adding = pendingProductId === product.id;
  const [open, setOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (product.availability === "OUT_OF_STOCK" && !product.preorder) {
    // the PDP offers "notify me" when the merchant collects requests; a tile only says so
    return <a href={`/products/${encodeURIComponent(product.slug)}`} className="mt-auto block pt-3 text-sm text-muted-foreground">Out of stock</a>;
  }
  if (product.hasSubscriptions) {
    return (
      <div className="mt-auto pt-3">
        <a href={`/products/${encodeURIComponent(product.slug)}`} className={`block ${control}`}>Choose a plan</a>
      </div>
    );
  }
  if (product.quickAddable) {
    return (
      <div className="mt-auto pt-3">
        <button
          type="button"
          disabled={adding}
          aria-busy={adding}
          onClick={() =>
            addToCart(product.id, product.minPriceVariantId, 1).catch((e) => setError(e instanceof Error ? e.message : String(e)))
          }
          className={control}
        >
          {adding ? "Adding…" : product.preorder ? "Pre-order" : "Add to cart"}
        </button>
        {error && <p className="mt-1 text-xs text-destructive">{error}</p>}
      </div>
    );
  }
  // Options to pick, or a single variant that isn't plainly in stock (pre-order, partial stock):
  // the picker resolves it through useProductDetail, exactly as the PDP would.
  return (
    <div className="mt-auto pt-3">
      <button type="button" onClick={() => setOpen(true)} className={control}>
        {product.optionsSummary ? "Choose options" : product.preorder ? "Pre-order" : "Add to cart"}
      </button>
      {open && <QuickAddPicker product={product} onClose={() => setOpen(false)} />}
    </div>
  );
}

function BagIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M5 8h14l-1 12H6L5 8z" />
      <path d="M9 8V6.5a3 3 0 016 0V8" />
    </svg>
  );
}

const iconControl = "pointer-events-auto absolute bottom-2.5 right-2.5 flex h-10 w-10 items-center justify-center rounded-sm bg-foreground text-background shadow-sm transition-colors hover:bg-hover disabled:opacity-60";

/** The icon appearance: the same decisions as QuickAddControl, drawn as the design's bag button. */
function QuickAddIcon({ product }: { product: ProductSummary }) {
  const { addToCart, pendingProductId } = useCart();
  const adding = pendingProductId === product.id;
  const [open, setOpen] = useState(false);
  const href = `/products/${encodeURIComponent(product.slug)}`;

  if (product.availability === "OUT_OF_STOCK" && !product.preorder) {
    return <span className="pointer-events-none absolute bottom-2.5 right-2.5 rounded-sm bg-card px-2 py-1 text-xs text-muted-foreground">Out of stock</span>;
  }
  if (product.hasSubscriptions) {
    return <a href={href} aria-label={`Choose a plan for ${product.name}`} className={iconControl}><BagIcon /></a>;
  }
  if (product.quickAddable) {
    return (
      <button
        type="button"
        disabled={adding}
        aria-busy={adding}
        aria-label={`${product.preorder ? "Pre-order" : "Add"} ${product.name} ${product.preorder ? "" : "to cart"}`.trim()}
        // A refusal is recorded on the cart and shown in the drawer, which opens either way.
        onClick={() => addToCart(product.id, product.minPriceVariantId, 1).catch(() => {})}
        className={iconControl}
      >
        <BagIcon />
      </button>
    );
  }
  return (
    <>
      <button type="button" onClick={() => setOpen(true)} aria-label={`Choose options for ${product.name}`} aria-haspopup="dialog" className={iconControl}>
        <BagIcon />
      </button>
      {/* A sibling of the button, so it anchors to the caller's photo-sized overlay box. */}
      {open && <div className="pointer-events-auto"><QuickAddPicker product={product} onClose={() => setOpen(false)} /></div>}
    </>
  );
}

// The picker fetches the full product only when it opens — cards never carry PDP data. Its controls
// are the shipped OptionPicker, the same component the PDP mounts.
function QuickAddPicker({ product, onClose }: { product: ProductSummary; onClose: () => void }) {
  const d = useProductDetail({ slug: product.slug });
  const panelRef = useRef<HTMLElement>(null);

  // Overlay contract: Escape closes, scroll locks under md, focus moves in and back.
  useEffect(() => {
    const opener = document.activeElement;
    const isSmall = window.matchMedia("(max-width: 767px)").matches;
    const previousOverflow = document.body.style.overflow;
    if (isSmall) document.body.style.overflow = "hidden";
    panelRef.current?.focus();
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = previousOverflow;
      if (opener instanceof HTMLElement) opener.focus();
    };
  }, [onClose]);

  // Free text and plans belong on the product page.
  const needsPdp = (d.product?.modifiers ?? []).some((m) => m.type === "text") || (d.product?.subscriptions.length ?? 0) > 0;

  return (
    <>
      <div className="fixed inset-0 z-40 bg-foreground/40 md:hidden" onClick={onClose} />
      <section
        ref={panelRef}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-label={`Choose options for ${product.name}`}
        // md+: anchored to the tile (its nearest `relative` ancestor), the tile's full width — and never
        // narrower than 18rem even when mounted inside a small wrapper.
        className="fixed inset-x-0 bottom-0 z-50 max-h-[85vh] overflow-y-auto rounded-t-2xl bg-background p-5 text-foreground shadow-2xl outline-none md:absolute md:inset-x-auto md:bottom-0 md:right-0 md:w-[max(100%,18rem)] md:max-h-none md:rounded-lg md:p-4"
      >
        <div className="mb-3 flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold">{product.name}</p>
            <p className="text-sm">
              {d.price}
              {d.compareAtPrice && <span className="ml-2 text-muted-foreground line-through">{d.compareAtPrice}</span>}
              {d.pricePerUnit && <span className="ml-2 text-xs text-muted-foreground">{d.pricePerUnit}</span>}
            </p>
          </div>
          <button type="button" aria-label="Close" onClick={onClose} className="text-xl leading-none text-muted-foreground">×</button>
        </div>

        {!d.product && !d.notFound && <p className="text-sm text-muted-foreground">Loading options…</p>}
        {d.notFound && <p className="text-sm text-muted-foreground">This product isn't available anymore.</p>}

        {d.product && needsPdp && (
          <a href={`/products/${encodeURIComponent(product.slug)}`} className="block rounded-control bg-primary py-2.5 text-center text-sm font-semibold text-primary-foreground">
            Customize on the product page
          </a>
        )}

        {d.product && !needsPdp && <OptionPicker detail={d} onAdded={onClose} />}
      </section>
    </>
  );
}
