// Plan 11: the signed-in member's past orders. Search Orders needs the owner-level Read Orders
// permission, so (kit CUSTOM_OPERATIONS.md) this endpoint reads the caller's member session on the
// server first — 401 for anyone signed out — then elevates exactly one call, filtered to that
// member's own id. The browser chooses nothing: no member id, filter, or page size comes from it.
// docs: https://dev.wix.com/docs/api-reference/business-solutions/e-commerce/orders/orders/search-orders
import type { APIRoute } from "astro";
import { auth } from "@wix/essentials";
import { orders } from "@wix/ecom";
import { members } from "@wix/members";
import { toOrderSummary } from "../../lib/orders-core";

const elevatedSearchOrders = auth.elevate(orders.searchOrders);

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json", "Cache-Control": "private, no-store" } });

async function callerMemberId(): Promise<string | null> {
  try {
    const { member } = await members.getCurrentMember();
    return member?._id ?? null;
  } catch {
    return null;
  }
}

export const GET: APIRoute = async () => {
  const memberId = await callerMemberId();
  if (!memberId) return json({ error: "Sign in to see your orders" }, 401);
  try {
    const res = await elevatedSearchOrders({
      filter: { "buyerInfo.memberId": { $eq: memberId } },
      sort: [{ fieldName: "_createdDate", order: "DESC" }],
      cursorPaging: { limit: 20 },
    });
    const list = ((res.orders ?? []) as Record<string, unknown>[])
      // Belt and braces: never return an order that isn't this member's, whatever the filter did.
      .filter((o) => (o.buyerInfo as { memberId?: string } | undefined)?.memberId === memberId)
      .map(toOrderSummary);
    return json({ orders: list });
  } catch (e) {
    console.error("my-orders: search failed", e instanceof Error ? e.message : e);
    return json({ error: "Your orders couldn't load right now." }, 502);
  }
};
