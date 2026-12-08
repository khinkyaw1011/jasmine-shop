// Plan 11: every paid order → one `order_paid` event in PostHog, with its revenue. Runs on Wix's
// backend when an order's payment status changes (Read Orders permission); only the change TO
// "PAID" is sent. The order arrives in the event, so no Wix call (and no elevation) is needed.
//
// - distinct_id is the order's Wix contact id (never the email); the browser's `order_completed`
//   on /thank-you carries the same order_id, which joins the shopper's session to this sale.
// - uuid is the order id itself, so a repeated delivery of the event is a duplicate PostHog drops,
//   not a second sale.
// - The PostHog project token and host are the browser's (PUBLIC_POSTHOG_PROJECT_TOKEN and
//   PUBLIC_POSTHOG_HOST), read at RUN time from the site's Wix environment variables (`wix env set`):
//   the backend-extension build doesn't inline .env.local, so they must exist on Wix, not only
//   locally. Missing values are logged; errors are logged, never thrown.
// docs: https://dev.wix.com/docs/api-reference/business-solutions/e-commerce/orders/orders/payment-status-updated
import { orders } from "@wix/ecom";

// Read per call, not at module load: the runtime fills process.env.
const env = (key: string): string | undefined => {
  const v = (globalThis as { process?: { env?: Record<string, string | undefined> } }).process?.env?.[key];
  return typeof v === "string" && v.trim() ? v.trim() : undefined;
};

type Raw = Record<string, any>;
const num = (m: Raw | null | undefined): number => {
  const n = Number(m?.amount);
  return Number.isFinite(n) ? n : 0;
};

function properties(order: Raw): Raw {
  const ps: Raw = order.priceSummary ?? {};
  const lines: Raw[] = order.lineItems ?? [];
  const coupon = ((order.appliedDiscounts ?? []) as Raw[]).find((d) => d.coupon?.code)?.coupon?.code ?? null;
  return {
    order_id: order._id,
    order_number: String(order.number ?? ""),
    revenue: num(ps.total),
    currency: order.currency ?? null,
    subtotal: num(ps.subtotal),
    discount: num(ps.discount),
    shipping: num(ps.shipping),
    tax: num(ps.tax),
    item_count: lines.reduce((n, l) => n + (Number(l.quantity) || 0), 0),
    has_custom_design: lines.some((l) => typeof l.catalogReference?.options?.customTextFields?.["Design code"] === "string"),
    coupon,
    channel: order.channelInfo?.type ?? null,
    is_member: Boolean(order.buyerInfo?.memberId),
    $process_person_profile: false, // a sale, not a profile update
  };
}

export default orders.onOrderPaymentStatusUpdated(async (event) => {
  try {
    const order = event.data?.order as Raw | undefined;
    if (!order?._id || order.paymentStatus !== "PAID" || event.data?.previousPaymentStatus === "PAID") return;
    const TOKEN = env("PUBLIC_POSTHOG_PROJECT_TOKEN");
    const HOST = env("PUBLIC_POSTHOG_HOST")?.replace(/\/+$/, "");
    if (!TOKEN || !HOST || !/^https:\/\//.test(HOST)) {
      console.error("order_paid: PostHog token or absolute host missing; event not sent", { order_id: order._id });
      return;
    }
    const res = await fetch(`${HOST}/batch/`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        api_key: TOKEN,
        batch: [
          {
            event: "order_paid",
            uuid: order._id,
            distinct_id: order.buyerInfo?.contactId ?? `wix-order-${order._id}`,
            timestamp: new Date(order._updatedDate ?? event.metadata?.eventTime ?? Date.now()).toISOString(),
            properties: properties(order),
          },
        ],
      }),
    });
    if (!res.ok) console.error("order_paid: PostHog answered", res.status, { order_id: order._id });
  } catch (e) {
    console.error("order_paid: failed", e instanceof Error ? e.message : e);
  }
});
