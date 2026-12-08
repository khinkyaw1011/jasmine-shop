// Client-side cart state — a module-scope store, deliberately NOT a React context.
// A context can't span Astro islands (each island is its own React root); a module
// singleton is shared by every island in the page bundle, and works identically in a
// single-root SPA. Consume it through useCart() (hooks/), or subscribe directly.
import type { Cart } from "./types";
import {
  addToCart as apiAdd,
  applyCoupon as apiApplyCoupon,
  fetchCart,
  removeCoupon as apiRemoveCoupon,
  removeLine as apiRemove,
  setNote as apiSetNote,
  updateQuantity as apiUpdate,
  checkoutUrl,
  type AddToCartExtras,
} from "./cart";
import { captureError, logEvent, track } from "../../lib/analytics";
import { takeAddSource } from "../../lib/add-source";

export interface CartState {
  cart: Cart | null;
  /**
   * True while any cart operation is in flight — the DRAWER's flag (its steppers, remove, coupon
   * and checkout controls), not a card's: a product card disables its own add control on
   * `pendingProductId`, or every card in the grid dims for every add.
   */
  busy: boolean;
  /** The product whose add is in flight, null otherwise — what a card's add control binds to. */
  pendingProductId: string | null;
  /** Last failed operation's message — render it; a new operation clears it. */
  error: string | null;
  /** Cart drawer visibility (CartButton opens it, CartDrawer renders by it). */
  open: boolean;
}

const EMPTY: CartState = { cart: null, busy: false, pendingProductId: null, error: null, open: false };

let state: CartState = EMPTY;
const listeners = new Set<() => void>();
let loaded = false;

function setState(patch: Partial<CartState>): void {
  state = { ...state, ...patch };
  for (const l of listeners) l();
}

export function getCartState(): CartState {
  return state;
}

export function subscribeCart(fn: (state: CartState) => void): () => void {
  const listener = (): void => { try { fn(getCartState()); } catch (e) { console.error("cart-store listener failed", e); } };
  listeners.add(listener);
  // First subscriber triggers the initial load (browser only — SSR renders the empty state).
  if (!loaded && typeof window !== "undefined") {
    loaded = true;
    void refreshCart();
  }
  return () => listeners.delete(listener);
}

async function run(op: () => Promise<Cart>): Promise<void> {
  setState({ busy: true, error: null });
  try {
    setState({ cart: await op(), busy: false });
  } catch (e) {
    setState({ busy: false, error: e instanceof Error ? e.message : String(e) });
    throw e;
  }
}

export async function refreshCart(): Promise<void> {
  try {
    setState({ cart: await fetchCart() });
  } catch {
    /* no cart yet — leave the empty state */
  }
}

/** Add to cart and open the drawer. Throws (and sets .error) on refusal. */
export async function addLine(
  productId: string,
  variantId?: string | null,
  quantity = 1,
  extras?: AddToCartExtras,
): Promise<void> {
  setState({ pendingProductId: productId });
  // The line this add created or grew (cart lines carry no product id): compare before and after.
  const source = takeAddSource();
  const before = new Map((state.cart?.lines ?? []).map((l) => [l.lineItemId, l.quantity]));
  try {
    await run(() => apiAdd(productId, variantId, quantity, extras));
    const line = state.cart?.lines.find((l) => (before.get(l.lineItemId) ?? 0) < l.quantity);
    track("product_added_to_cart", {
      product_id: productId,
      variant_id: variantId ?? undefined,
      product_name: line?.productName,
      price: line?.unitPrice,
      // Option labels only (Color, Size) — never the shopper's free-text "Design code".
      options: line?.descriptionLines.filter((t) => /^(color|colour|size)s*:/i.test(t)),
      source,
      // Jasmine (plan 11): whether the line carries a Customize design code (never the text itself).
      design_code: Object.values(extras?.customTextFields ?? {}).some((v) => /^JS\d+-/i.test(v)),
      quantity,
      cart_item_count: state.cart?.itemCount,
      currency: state.cart?.currency,
    });
  } finally {
    setState({ pendingProductId: null });
    // Open either way. On success this shows the new line; on refusal it's the only thing that
    // makes .error visible — the drawer renders it, and a drawer that stays shut on failure
    // turns a refused add (out of stock, a digital product with no file) into silence.
    setState({ open: true });
  }
}

export async function updateLineQuantity(lineItemId: string, quantity: number): Promise<void> {
  await run(() => apiUpdate(lineItemId, quantity));
  track("cart_item_quantity_updated", { line_item_id: lineItemId, quantity, cart_item_count: state.cart?.itemCount });
}

export async function removeCartLine(lineItemId: string): Promise<void> {
  const line = state.cart?.lines.find((l) => l.lineItemId === lineItemId);
  await run(() => apiRemove(lineItemId));
  track("cart_item_removed", {
    line_item_id: lineItemId,
    product_name: line?.productName,
    quantity: line?.quantity,
    cart_item_count: state.cart?.itemCount ?? 0,
  });
}

/** Apply a coupon code; rejects (and sets .error with buyer copy) when the code is unknown, expired, or doesn't apply. */
export async function applyCartCoupon(code: string): Promise<void> {
  if (!code.trim()) return;
  try {
    await run(() => apiApplyCoupon(code));
  } catch (e) {
    track("coupon_apply_failed", { coupon_code: code.trim(), reason: e instanceof Error ? e.message : String(e) });
    throw e;
  }
  track("coupon_applied", { coupon_code: code.trim(), discount: state.cart?.discount, subtotal: state.cart?.subtotal });
}

export async function removeCartCoupon(): Promise<void> {
  await run(() => apiRemoveCoupon());
}

/** Save the buyer's note to the merchant (commit on blur, not on every keystroke). */
export async function setCartNote(note: string): Promise<void> {
  if ((state.cart?.note ?? "") === note.trim()) return;
  await run(() => apiSetNote(note));
}

/** Navigate to the Wix-hosted checkout. Never hand-build a checkout URL. */
export async function goToCheckout(): Promise<void> {
  setState({ busy: true, error: null });
  try {
    const url = await checkoutUrl();
    const cart = state.cart;
    track(
      "checkout_started",
      {
        item_count: cart?.itemCount ?? 0,
        line_count: cart?.lines.length ?? 0,
        subtotal: cart?.subtotal,
        total: cart?.total,
        currency: cart?.currency,
        has_coupon: Boolean(cart?.coupon),
      },
      true,
    );
    logEvent("info", "checkout started", {
      item_count: cart?.itemCount ?? 0,
      has_coupon: Boolean(cart?.coupon),
    });
    window.location.href = url;
  } catch (e) {
    setState({ busy: false, error: e instanceof Error ? e.message : String(e) });
    captureError(e, { source: "checkout" });
    logEvent("error", "checkout url request failed", { item_count: state.cart?.itemCount ?? 0 });
    throw e;
  }
}

export function setCartOpen(open: boolean): void {
  setState({ open });
}
