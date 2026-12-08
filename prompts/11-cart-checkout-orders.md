# 11 · Cart page, Wix checkout with a thank-you page, custom designs in the cart, past orders, and paid orders in PostHog

Status: approved

Request: "Build the cart page from the attached design using Wix's cart, and send shoppers to Wix's hosted checkout with a thank you page at the end. Let shoppers add a customized shoe to the cart with its design code, using the wix manage skill to add a design code field to the products. Show past orders on the account page, and use the wix app skill to add a backend event that sends every paid order to PostHog with its revenue."

Design: the attached cart image (`prompt-assets/wix-cart.png`):
- "Your cart" with the item count and "Continue shopping";
- line rows: photo on a pastel tile, name, colorway, size, quantity stepper, Remove, price with the struck "was" price;
- an Order summary card: subtotal, shipping, discount, total, and Checkout;
- a Promo code card with Apply and the applied-code chip;
- the perk rows;
- "You might also like".

What changes from the image, as in earlier plans:
- the Jasmine brand instead of the logo shown;
- no star ratings (the store has no reviews);
- no Shop Pay button (checkout is Wix's).

## Goal

The bag icon opens a **cart page** (`/cart`) drawn from the design, on the Wix cart: change quantities, remove lines, apply a promo code, and see Wix's own totals. **Checkout** goes to Wix's hosted checkout, which returns to a Jasmine **thank-you page** with the order number and summary.

A shopper who customized a shoe can **add that design to the cart**. The cart line carries its short **design code** (for example `JS-7K3QX2`), so the order shows exactly which design was bought, and the owner can look it up in the CMS.

**My account** lists the shopper's **past orders**. Every **paid order** is sent from a Wix backend event to PostHog as `order_paid`, with its revenue.

## Out of scope

- Making custom shoes (fulfillment). The order records the design code; how it's made is yours.
- A different price for custom shoes. They cost the same as stock.
- Reviews, star ratings, Shop Pay, wish lists.
- Changing Wix's checkout page itself (its look is set in the Wix dashboard).

## Decisions

- Decision: **the cart is the kit's Wix cart**, unchanged (`cart.ts` and `cart-store.ts`): lines, quantity, remove, coupon, the totals estimate and the checkout redirect. The page is new presentation on `useCart`.
  - Price, "was" price, discount and total come from Wix.
  - Shipping shows Wix's estimate when it has one, and otherwise "Calculated at checkout". A "FREE" shipping line is never invented.
  - The perk rows come from the HomePromos CMS rows, as on the product page.
  - "You might also like" holds 4 products not already in the cart.
- Decision: **the bag icon goes to `/cart`**. The kit's slide-over drawer stays as the confirmation after Add to Cart, gaining a "View cart" button (your choice).
- Decision: **the thank-you page**: the kit's checkout redirect gets `thankYouPageUrl: <origin>/thank-you`, and `postFlowUrl` becomes `<origin>/cart` (abandoned or interrupted checkouts go back to the cart). Wix adds `?orderId=` to the thank-you URL (Create Redirect Session docs).
  - The page reads the order through a small server endpoint (next decision) and shows: the order number, the lines (with design code when there is one), the total, and "A confirmation email is on its way".
  - It refreshes the cart, and sends `order_completed` from the browser with the order id. This joins the shopper's PostHog session to the server's `order_paid`.
- Decision: **orders are read on the server**: Wix's Search Orders needs the owner-level "Read Orders" permission, so a visitor or member can't call it. Following the kit's `CUSTOM_OPERATIONS.md`, two narrow `src/pages/api/` endpoints read the caller's identity on the server first, then elevate one call with `auth.elevate()`:
  - `GET /api/my-orders`: a signed-in member only (401 otherwise). Search Orders is filtered by `buyerInfo.memberId` = the caller's member id, newest first, up to 20.
  - `GET /api/order?id=`: a valid GUID only. It returns the order if `buyerInfo.memberId` is the signed-in caller's. For a guest, it returns a reduced summary (number, lines, total) only within 2 hours of the order's creation. The order id is a random GUID that only the shopper's own redirect carries.
  - Both return a trimmed DTO: number, date, payment and fulfillment status, lines (name, photo, color, size, quantity, price, design code), and totals. No email or address.
- Decision: **design codes**: a saved design gets a short unique code at save: `JS-` + 6 characters, no look-alike letters, fitting the field's 20-character limit. It's stored in a new `designCode` field on `SavedDesigns`. The Wix item id (36 characters) is too long for the field.
  - In Customize, **"Add design to cart"** saves the design (or updates it), closes the panel and returns to the buy column. It then shows "Your design: <name> · JS-7K3QX2" with its swatches and a Remove link.
  - The shopper picks a size, and **Add to Cart** sends the code in the product's Design code field (`setModifier`).
  - Signed out: the button reads "Sign in to add your design", using plan 10's draft round trip.
  - The cart line shows "Custom design JS-7K3QX2" with its swatches.
- Decision: **the Design code field on the products**: plan 04 put an optional "Design code" text field (20 characters) on the 12 catalog shoes. These are exactly the 12 with 3D models, the only ones that can be customized. With the wix-manage Stores recipe, I read each product's modifiers and add the field to any of the 12 missing it (all 12 have it today, per the live product pages).
  - The 9 older shoes have no 3D model, so they get no field.
  - The manual text box on the product page is hidden, and the code is filled only by Customize (your choice).
- Decision: **the paid-order event** (wix-app skill, `npm run generate -- --params '{"extensionType":"EVENT",…}'`): handler `orders.onOrderPaymentStatusUpdated` from `@wix/ecom` (permission "Read Orders").
  - When the new payment status is `PAID`, it sends one `order_paid` event to PostHog's capture API with the project's public token, which is already in the environment.
  - Properties: `order_id`, `order_number`, `revenue` (the order total), `currency`, `subtotal`, `discount`, `shipping`, `tax`, `item_count`, `has_custom_design`, `coupon` (code only), and `channel`.
  - `distinct_id` is the Wix contact id, never the email. A fixed `uuid` per order makes a repeated delivery a duplicate PostHog can drop, not a second sale.
  - Errors are logged, not thrown.
- Decision: **tracking** (browser, as before): `cart_viewed`, `cart_quantity_changed` (the kit already sends `cart_item_quantity_updated`, kept), `cart_item_removed`, `coupon_applied` / `coupon_failed`, `checkout_started` (value, item count), `order_completed` (thank-you page), and `custom_design_added_to_cart`. `product_added_to_cart` gains `design_code: true|false` (never the code itself in browser events).

## Context

- Design `prompt-assets/wix-cart.png`; plans 05, 07 (perks, recommendations, tracking), 10 (`SavedDesigns`, the draft round trip).
- Kit: `src/wix/storefront/cart.ts` (`checkoutUrl`: currently returns to `/` for both callbacks), `cart-store.ts`, `CartDrawer.tsx`, `useCart`, `useProductDetail().setModifier`; `wix-headless-templates/shared/CUSTOM_OPERATIONS.md` (privileged operations → validated `src/pages/api/` endpoint with `auth.elevate()`).
- Docs read:
  - Create Redirect Session (`thankYouPageUrl` receives `orderId`; `postFlowUrl` for abandoned checkouts);
  - Search Orders (scope `SCOPE.DC-STORES.READ-ORDERS`, filter `buyerInfo.memberId`);
  - Order Payment Status Updated (`orders.onOrderPaymentStatusUpdated`, Read Orders).
- Skills: wix-app `BACKEND_EVENT.md` and `COMMON-EVENTS.md` (scaffold with `npm run generate`, `auth.elevate`, and the first event forcing a major release), and wix-manage Stores (product modifiers).

## Approach

- **Browser**: `/cart` (Astro page + `CartView` island on `useCart`), `/thank-you` (island calling `/api/order`), the account page's `MyOrders` (calling `/api/my-orders`), and the Customize → buy column hand-off with `setModifier`.
- **Astro server**: the two read endpoints (member check, then one elevated Search Orders or Get Order call, then a trimmed DTO).
- **Wix backend**: the event extension, deployed with the site's release, posts to PostHog.
- **Wix data**: `SavedDesigns.designCode` (new field, same script as plan 10) and the Stores Design code modifier.
- New tokens: none (the design's colors are already in `global.css`). New secrets: none (the PostHog project token is public).

## Steps

1. [x] **Design code field**: wix-manage read of the 12 products' modifiers; add the field where missing. (check: all 12 have "Design code", 20 characters.) Commit the script.
2. [ ] **Design codes on designs**: `designCode` on `SavedDesigns` (schema script), generated at save. (check: `npm run check`; GET collection shows the field.) Commit.
3. [ ] **Cart page**: `/cart` from the design on `useCart`. The bag icon links to `/cart`, and the drawer gets "View cart". (check: `npm run check`, `npm run build`.) Commit.
4. [ ] **Checkout and thank-you**: the redirect callbacks, `/api/order`, and `/thank-you`. (check: `npm run check`; the redirect URL carries the thank-you and cart URLs.) Commit.
5. [ ] **Custom design to cart**: "Add design to cart", the buy column's design chip, `setModifier`, the cart line label, and the hidden manual field. (check: `npm run check`.) Commit.
6. [ ] **Past orders**: `/api/my-orders` and `MyOrders` on My account. (check: `npm run check`; 401 when signed out.) Commit.
7. [ ] **Paid-order event**: scaffold with `npm run generate`, then the handler that posts `order_paid` to PostHog. (check: `npm run check`, `npm run build`.) Commit.
8. [ ] **Tracking**: browser events and `.posthog-events.json`. Commit.
9. [ ] **Verify**:
   - on the preview: the cart page against the design at 1440px and 390px; quantity, remove and promo code; Checkout lands on Wix's checkout with our return URLs; the endpoints refuse a signed-out or wrong caller; the events;
   - a real order: needs your test order, see Risks;
   - the backend event: verified after you release (your choice). I check the build output and the handler logic before then.
10. [ ] **Close out**: Result, Status done, readme.

## Files

- Create:
  - `src/pages/cart.astro`, `src/components/storefront/CartView.tsx`;
  - `src/pages/thank-you.astro`, `src/components/storefront/ThankYou.tsx`;
  - `src/pages/api/order.ts`, `src/pages/api/my-orders.ts`, `src/lib/orders-core.ts` (the trimmed DTO);
  - `src/components/members/MyOrders.tsx`;
  - the event extension (folder from `npm run generate`), `scripts/seed/design-code-field.mjs`.
- Change:
  - `src/wix/storefront/cart.ts` (the two callback URLs: a deliberate, commented change to kit code);
  - `CartButton.tsx`, `CartDrawer.tsx`, `ProductDetailView.tsx`, `CustomizePanel.tsx`, `OptionPicker.tsx` (hide the manual field), `src/lib/saved-designs.ts`, `scripts/seed/saved-designs.mjs`, `AccountPage.tsx`;
  - `src/extensions.ts` (generated), `.posthog-events.json`, `prompts/readme.md`.

## Acceptance criteria

- WHEN a shopper opens `/cart` THE SITE SHALL show the Wix cart's lines and totals as drawn, and quantity, remove and promo code SHALL change the Wix cart.
- WHEN they press Checkout THE SITE SHALL send them to Wix's hosted checkout. After paying THEY SHALL land on `/thank-you` with their order number.
- WHEN a shopper adds a customized shoe THE cart line and the order SHALL carry its design code.
- WHEN a signed-in shopper opens My account THE SITE SHALL list their own past orders and no one else's.
- WHEN an order's payment status becomes PAID THE backend event SHALL send one `order_paid` with its revenue to PostHog.
- `npm run check` and `npm run build` pass.

## Verification

- Playwright on the preview, with screenshots at 1440px and 390px beside the design, the event payloads, and the endpoints' 401/404 answers.
- Your test order (risk 1): the thank-you page, My orders, the design code on the order in the dashboard, and `order_paid` in PostHog Activity with its revenue.

## Risks and open questions

1. **A real order is needed** to test the thank-you page, past orders and `order_paid`. That needs payments set up on the site (or the manual/offline payment method) and someone placing an order. I can't pay, and sign-up needs an emailed code (plan 10). You would place one test order (and mark it paid in the dashboard if it's offline). That can be refunded or archived.
2. **The backend event only runs after `wix release`**, which publishes the live site. The first event needs a major version (`wix release --version-type major`). You release it yourself (your choice).
3. Guests' thank-you details rely on the order GUID's secrecy for 2 hours (members are checked by id).
4. The kit's `cart.ts` is edited for the two return URLs. The note goes in its header, so a later kit update doesn't silently undo it.
5. No credits or money are spent, beyond any test order you choose to place.

## Result

_To be filled in at close-out._
