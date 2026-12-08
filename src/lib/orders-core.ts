// Plan 11: a Wix eCom order → the trimmed DTO the thank-you page and My orders render. Shared by the
// browser (Get Order as the shopper) and the /api/my-orders endpoint (elevated Search Orders), so
// both show the same fields — and nothing personal: no email, no address, no contact id.
// Order shape: https://dev.wix.com/docs/api-reference/business-solutions/e-commerce/orders/orders/get-order
import { imgSrc } from "../wix/media";
import { designCodeIn } from "../components/storefront/customize-parts";

type Raw = Record<string, any>;

export interface OrderLine {
  productId: string;
  name: string;
  imageUrl: string;
  /** "Color: Team Red / White", "Size: 9", "Design code: JS1-04A0". */
  details: string[];
  /** The line's design code (Customize), or null. */
  designCode: string | null;
  quantity: number;
  price: string;
}

export interface OrderSummary {
  id: string;
  number: string;
  createdDate: string;
  /** Wix's values: PAID, NOT_PAID, PARTIALLY_PAID, PENDING, … */
  paymentStatus: string;
  /** Wix's values: NOT_FULFILLED, FULFILLED, PARTIALLY_FULFILLED. */
  fulfillmentStatus: string;
  /** Wix's values: APPROVED, CANCELED, … */
  status: string;
  currency: string;
  lines: OrderLine[];
  itemCount: number;
  subtotal: string;
  shipping: string;
  tax: string;
  discount: string;
  total: string;
  /** The total as a number, for analytics (revenue); 0 when unknown. */
  totalAmount: number;
}

const text = (t: Raw | string | null | undefined): string =>
  typeof t === "string" ? t : t?.translated ?? t?.original ?? "";

function money(m: Raw | null | undefined, currency: string): string {
  if (!m) return "";
  if (typeof m.formattedAmount === "string" && m.formattedAmount) return m.formattedAmount;
  const n = Number(m.amount);
  if (!Number.isFinite(n)) return "";
  try {
    return new Intl.NumberFormat("en-US", { style: "currency", currency: currency || "USD" }).format(n);
  } catch {
    return String(n);
  }
}

function details(line: Raw): string[] {
  return ((line.descriptionLines ?? []) as Raw[])
    .map((d) => {
      const label = text(d.name);
      const value = text(d.plainText) || text(d.colorInfo);
      return label && value ? `${label}: ${value}` : value || label;
    })
    .filter(Boolean);
}

export function toOrderSummary(raw: Raw): OrderSummary {
  const currency: string = raw.currency ?? "USD";
  const ps: Raw = raw.priceSummary ?? {};
  const lines: OrderLine[] = ((raw.lineItems ?? []) as Raw[]).map((l) => {
    const d = details(l);
    return {
      productId: l.catalogReference?.catalogItemId ?? "",
      name: text(l.productName),
      imageUrl: imgSrc(l.image, 200, 200),
      details: d,
      designCode: designCodeIn(d, l.catalogReference?.options?.customTextFields),
      quantity: Number(l.quantity) || 0,
      price: money(l.totalPriceAfterTax ?? l.totalPriceBeforeTax ?? l.price, currency),
    };
  });
  const discount = Number(ps.discount?.amount) > 0 ? money(ps.discount, currency) : "";
  return {
    id: raw._id ?? raw.id ?? "",
    number: String(raw.number ?? ""),
    createdDate: raw._createdDate ? new Date(raw._createdDate).toISOString() : "",
    paymentStatus: raw.paymentStatus ?? "",
    fulfillmentStatus: raw.fulfillmentStatus ?? "",
    status: raw.status ?? "",
    currency,
    lines,
    itemCount: lines.reduce((n, l) => n + l.quantity, 0),
    subtotal: money(ps.subtotal, currency),
    shipping: money(ps.shipping, currency),
    tax: Number(ps.tax?.amount) > 0 ? money(ps.tax, currency) : "",
    discount,
    total: money(ps.total, currency),
    totalAmount: Number(ps.total?.amount) || 0,
  };
}

/** Wix order statuses in buyer words. */
export function orderStatusLabel(o: OrderSummary): string {
  if (o.status === "CANCELED") return "Canceled";
  if (o.fulfillmentStatus === "FULFILLED") return "Shipped";
  if (o.fulfillmentStatus === "PARTIALLY_FULFILLED") return "Partly shipped";
  if (o.paymentStatus === "PAID") return "Paid · preparing";
  if (o.paymentStatus === "PARTIALLY_PAID") return "Partly paid";
  if (o.paymentStatus === "REFUNDED" || o.paymentStatus === "FULLY_REFUNDED") return "Refunded";
  return "Awaiting payment";
}

export const GUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
