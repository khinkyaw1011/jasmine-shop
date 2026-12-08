// "My orders" on My account (plan 11): the signed-in shopper's past orders, newest first, from
// /api/my-orders (the server checks the member, then runs one elevated Search Orders filtered to
// them). Each order shows its number, date, status, lines (a custom design with its code and
// swatches) and total.
import { useEffect, useState } from "react";
import { captureError } from "../../lib/analytics";
import { orderStatusLabel, type OrderSummary } from "../../lib/orders-core";
import { useDesignSwatches } from "../storefront/line-design";
import { DESIGN_CODE_FIELD } from "../storefront/customize-parts";

const date = (iso: string) => (iso ? new Date(iso).toLocaleDateString("en-US", { year: "numeric", month: "short", day: "numeric" }) : "");

export default function MyOrders() {
  const [orders, setOrders] = useState<OrderSummary[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const swatches = useDesignSwatches(
    (orders ?? []).flatMap((o) => o.lines.map((l, i) => ({ key: `${o.id}:${i}`, productId: l.productId, code: l.designCode }))),
  );

  useEffect(() => {
    fetch("/api/my-orders", { credentials: "same-origin" })
      .then(async (r) => {
        const body = await r.json().catch(() => ({}));
        if (!r.ok) throw new Error(body?.error ?? `HTTP ${r.status}`);
        setOrders(body.orders ?? []);
      })
      .catch((e) => {
        captureError(e, { stage: "orders_list" });
        setError("Your orders couldn't be loaded. Refresh to try again.");
      });
  }, []);

  return (
    <section id="my-orders" aria-labelledby="h-my-orders" className="mt-12 md:mt-16">
      <h2 id="h-my-orders" className="font-display text-h3 font-bold uppercase">My orders</h2>
      {error && <p role="alert" className="mt-3 text-sm text-destructive">{error}</p>}
      {orders === null && !error && (
        <div className="mt-5 flex flex-col gap-4" aria-busy="true">
          {[0, 1].map((i) => <div key={i} className="h-28 animate-pulse rounded-sm bg-secondary" />)}
        </div>
      )}
      {orders?.length === 0 && (
        <p className="mt-3 text-muted-foreground">
          No orders yet. <a href="/shop" className="underline underline-offset-4">Shop sneakers</a>
        </p>
      )}
      {!!orders?.length && (
        <ul className="mt-5 flex flex-col gap-4">
          {orders.map((o) => (
            <li key={o.id} className="rounded-sm border border-border bg-card p-5">
              <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
                <p className="font-display text-lg font-semibold uppercase">Order #{o.number}</p>
                <p className="text-sm text-muted-foreground">{date(o.createdDate)} · <span className="text-foreground">{orderStatusLabel(o)}</span></p>
              </div>
              <ul className="mt-3 flex flex-col gap-3">
                {o.lines.map((l, i) => {
                  const sw = swatches[`${o.id}:${i}`];
                  return (
                    <li key={i} className="flex items-center gap-3">
                      <div className="h-14 w-14 shrink-0 overflow-hidden rounded-sm bg-secondary">
                        {l.imageUrl && <img src={l.imageUrl} alt="" loading="lazy" className="h-full w-full object-cover" />}
                      </div>
                      <div className="min-w-0 flex-1 text-sm">
                        <p className="font-medium">{l.name}{l.quantity > 1 ? ` × ${l.quantity}` : ""}</p>
                        <p className="text-muted-foreground">{l.details.filter((d) => !d.toLowerCase().startsWith(DESIGN_CODE_FIELD.toLowerCase() + ":")).join(" · ")}</p>
                        {l.designCode && (
                          <p className="flex flex-wrap items-center gap-2">
                            Custom design <span className="font-semibold">{l.designCode}</span>
                            {sw && <span className="inline-flex gap-1">{sw.map((s) => <span key={s.zone} title={s.label} className="h-3 w-3 rounded-full border border-border" style={{ background: s.hex }} />)}</span>}
                          </p>
                        )}
                      </div>
                      <p className="text-sm">{l.price}</p>
                    </li>
                  );
                })}
              </ul>
              <p className="mt-3 flex justify-between border-t border-border pt-3 font-display text-lg font-semibold"><span>Total</span><span>{o.total}</span></p>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
