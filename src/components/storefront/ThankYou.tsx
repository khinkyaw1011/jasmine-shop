// The thank-you page (plan 11): Wix's hosted checkout returns here with ?orderId=. The order is read
// with the shopper's own identity (Get Order only returns an order to whoever placed it), so it
// shows the number, the lines (a custom design with its code and swatches) and the total. If the
// read fails (another browser, an expired session), the page still thanks them, without details.
// It refreshes the cart (the checkout emptied it) and sends `order_completed` once per order.
import { useEffect, useState } from "react";
import { useCart } from "../../hooks/storefront/useCart";
import { fetchMyOrder } from "../../wix/storefront/orders";
import { useDesignSwatches } from "./line-design";
import { DESIGN_CODE_FIELD } from "./customize-parts";
import { Icon } from "./icons";
import { track } from "../../lib/analytics";
import type { OrderSummary } from "../../lib/orders-core";

const SENT_KEY = "jasmine:order-completed";
const TILE_BG = ["bg-tile-1", "bg-tile-2", "bg-tile-3", "bg-tile-4"];

export default function ThankYou() {
  const { refresh } = useCart();
  const [state, setState] = useState<{ order: OrderSummary | null; loading: boolean }>({ order: null, loading: true });
  const swatches = useDesignSwatches((state.order?.lines ?? []).map((l, i) => ({ key: String(i), productId: l.productId, code: l.designCode })));

  useEffect(() => {
    void refresh().catch(() => {});
    const orderId = new URLSearchParams(location.search).get("orderId") ?? "";
    const sendOnce = (props: Record<string, unknown>) => {
      try {
        const sent: string[] = JSON.parse(localStorage.getItem(SENT_KEY) ?? "[]");
        if (!orderId || sent.includes(orderId)) return;
        localStorage.setItem(SENT_KEY, JSON.stringify([...sent.slice(-19), orderId]));
      } catch { /* storage blocked: send anyway */ }
      track("order_completed", { order_id: orderId || null, ...props });
    };
    if (!orderId) { setState({ order: null, loading: false }); return; }
    fetchMyOrder(orderId)
      .then((order) => {
        setState({ order, loading: false });
        sendOnce({
          order_number: order.number,
          revenue: order.totalAmount,
          currency: order.currency,
          item_count: order.itemCount,
          has_custom_design: order.lines.some((l) => l.designCode),
          details_loaded: true,
        });
      })
      .catch(() => {
        setState({ order: null, loading: false });
        sendOnce({ details_loaded: false });
      });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const { order, loading } = state;
  return (
    <div className="mx-auto max-w-3xl px-5 pb-16 pt-10 md:px-10 md:pb-24 md:pt-16">
      <span className="flex h-14 w-14 items-center justify-center rounded-full bg-success text-white"><Icon name="check" size={30} /></span>
      <h1 className="mt-5 font-display text-[2.5rem] font-bold uppercase leading-none md:text-[3.5rem]">Thank you!</h1>
      <p className="mt-3 text-lg text-muted-foreground" aria-live="polite">
        {loading ? "Loading your order…" : order ? <>Your order <strong className="text-foreground">#{order.number}</strong> is placed.</> : "Your order is placed."}
        {!loading && " A confirmation email is on its way."}
      </p>

      {order && (
        <section aria-labelledby="h-order" className="mt-8 rounded-sm border border-border bg-card p-6 md:p-7">
          <h2 id="h-order" className="text-xl font-bold uppercase">Order summary</h2>
          <ul className="mt-4">
            {order.lines.map((l, i) => (
              <li key={i} className="flex gap-4 border-b border-border py-4 first:pt-0">
                <div className={`h-20 w-20 shrink-0 overflow-hidden rounded-sm ${TILE_BG[i % 4]}`}>
                  {l.imageUrl && <img src={l.imageUrl} alt="" className="h-full w-full object-cover" />}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="font-display text-lg font-semibold uppercase leading-tight">{l.name}</p>
                  {l.details.filter((d) => !d.toLowerCase().startsWith(DESIGN_CODE_FIELD.toLowerCase() + ":")).map((d) => (
                    <p key={d} className="text-sm text-muted-foreground">{d}</p>
                  ))}
                  {l.designCode && (
                    <p className="mt-1 flex flex-wrap items-center gap-2 text-sm">
                      <span>Custom design <span className="font-semibold">{l.designCode}</span></span>
                      {swatches[String(i)] && (
                        <span className="inline-flex gap-1">
                          {swatches[String(i)].map((s) => <span key={s.zone} title={s.label} className="h-3.5 w-3.5 rounded-full border border-border" style={{ background: s.hex }} />)}
                        </span>
                      )}
                    </p>
                  )}
                  <p className="text-sm text-muted-foreground">Qty {l.quantity}</p>
                </div>
                <p className="font-display text-lg font-semibold">{l.price}</p>
              </li>
            ))}
          </ul>
          <dl className="mt-4 flex flex-col gap-2 text-base text-muted-foreground">
            <div className="flex justify-between"><dt>Subtotal</dt><dd className="text-foreground">{order.subtotal}</dd></div>
            {order.shipping && <div className="flex justify-between"><dt>Shipping</dt><dd className="text-foreground">{order.shipping}</dd></div>}
            {order.discount && <div className="flex justify-between"><dt>Discount</dt><dd className="text-success">−{order.discount}</dd></div>}
            {order.tax && <div className="flex justify-between"><dt>Tax</dt><dd className="text-foreground">{order.tax}</dd></div>}
            <div className="mt-2 flex justify-between border-t border-border pt-3 font-display text-xl font-semibold text-foreground"><dt>Total</dt><dd>{order.total}</dd></div>
          </dl>
        </section>
      )}

      <div className="mt-8 flex flex-wrap gap-3">
        <a href="/shop" className="btn-primary">Keep shopping</a>
        <a href="/account#my-orders" className="btn-secondary">My orders</a>
      </div>
    </div>
  );
}
