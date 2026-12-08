// Jasmine (plan 11): the shopper's own order, read with the caller's identity. Wix's Get Order
// returns an order to a member or visitor only if they placed it, so no elevation is needed —
// the thank-you page reads the order its own checkout just created. Anyone else gets an error.
// docs: https://dev.wix.com/docs/api-reference/business-solutions/e-commerce/orders/orders/get-order
import { orders as ordersModule } from "@wix/ecom";
import { wixModule } from "../sdk";
import { GUID, toOrderSummary, type OrderSummary } from "../../lib/orders-core";

const ordersApi = wixModule(ordersModule);

/** The caller's own order by id; throws when the id is malformed or the order isn't theirs. */
export async function fetchMyOrder(orderId: string): Promise<OrderSummary> {
  if (!GUID.test(orderId)) throw new Error("That order link isn't valid.");
  const raw = await ordersApi.getOrder(orderId);
  return toOrderSummary(raw as Record<string, unknown>);
}
