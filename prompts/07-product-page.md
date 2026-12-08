# 07 · Product page from the design, with view and add-to-cart tracking

Status: done

Request:
- "Build the product page from the attached design using real wix data from the storefront part of the wix headless kit skill."
- "include the photo gallery,color and size picker,add to cart, the details sections and the recommendations. show the 3D button and 3D view thumbnail but keep them disabled for now."
- "Track product views and adds to cart with the PostHog instrument product analysis skill."

Design: `prompts/prompt-assets/wix-details.png`.

## Goal

A shopper opens `/products/<slug>` and sees the design's product page. Everything except the fixed labels comes from Wix:
- the vertical thumbnail strip with a disabled 3D view thumbnail, and a large photo with ← → arrows, a full-screen button and a disabled 3D button;
- the category label, the name, the price with its "was" price, and the description;
- the Color picker with the color name and the Size grid, from the kit's `OptionPicker`;
- Add to Cart, which opens the cart drawer;
- the perk strip;
- About This Product (the Features bullets), and Product Details (Colorway, Material, Care, SKU when set);
- You Might Also Like (4 shoes from the same category).

The owner sees in PostHog each product view and each add to cart, with the product, the color and size, the price, and where the add came from.

## Out of scope

- Reviews, stars, "Write a Review": no data (data map gap 1). The kit forbids inventing them.
- A "16% OFF" badge computed from prices (kit rule). A merchant ribbon still shows.
- Style code, Origin, the Size Guide link, Fit & Sizing, and the "Learn More" policy text: no data (gaps 4, 6).
- A working 3D view: the 3D plan comes later. This plan shows the button and the thumbnail, disabled.
- The newsletter and socials in the footer (no source).

## Decisions

- Decision: **the 3D button and the 3D view thumbnail are shown but disabled**, as you asked. Each is a real `<button disabled>` labelled "3D view — coming soon", styled as in the design and dimmed, with the same "Coming soon" title as Customize in the header.
- Decision: **the gallery** follows the design. On `md` and up, vertical thumbnails sit left of a large photo; on phones, the photo is a bounded band (`max-h-[45vh]`, kit rule) with a row of thumbnails under it.
  - Thumbnails come from `gallery` (2 photos per shoe, one per color), followed by the disabled 3D thumbnail.
  - The ← → arrows step through the gallery, and a color pick still swaps the photo (`imageUrl`).
  - The full-screen button opens the photo in a root-level dialog: scroll lock, Escape to close, focus returned, arrows inside (kit overlay rules).
- Decision: **the buy column** keeps the kit's `OptionPicker`, restyled from the tokens to the design: round color swatches with the color name in the label, a 5-column size grid, and the full-width black Add to Cart with the bag icon. It also keeps the kit's behavior: `blockedReason` beside a disabled button, the optional Design code field, stock and pre-order messages, and opening the drawer after an add. There's no quantity stepper, as the design shows none.
- Decision: **the category label** ("Men's Shoe" in the design) is the product's main category from `breadcrumbs`, for example "Training shoe". It's hidden when there's no main category.
- Decision: **the perk strip** reuses the HomePromos perk rows from Wix CMS (Free Shipping over $100 and Easy Returns, which you confirmed), plus "Secure Checkout / Checkout secured by Wix". That last one is static, because it's true of Wix checkout. The strip is hidden if CMS fails.
- Decision: **About This Product** is the description (`descriptionHtml`), with the **Features** info section as an icon list beside it, one line per paragraph and one neutral icon. The design's per-line icons would imply a meaning we don't have.
- Decision: **Product Details**:
  - Colorway: the picked color;
  - Material: the **Materials** section;
  - Product Care: the **Care** section;
  - SKU: the resolved variant's SKU, only when the owner sets one.

  Rows without data are left out. Any other info section the owner adds shows below as an extra row, so nothing in Wix is hidden.
- Decision: **You Might Also Like** is fetched on the server: `fetchProductsByCategory(<main category>, { limit: 5 })` minus this shoe, topped up from `fetchProducts`, 4 shoes as the shared `ProductTile`. View All links to the main category. Clicks send `product_clicked` with `list: "recommendations"` and `page: "product"`.
- Decision: **tracking with the project's PostHog setup**. As in plans 05 and 06, the "instrument product analytics" skill isn't installed, so I follow the in-project wizard skill and `track()`. Both events already exist and get more properties (no PII):
  - `product_viewed`: add `category_slug`, `compare_at_price` and `currency`.
  - `product_added_to_cart`: add `product_name`, `price`, and `options` (color and size, from the new cart line's `descriptionLines`). Also add `source` (`product_page` | `quick_add`, from the page path).
  - Both descriptions are updated in `.posthog-events.json`.
- Default: the not-found state and the loading skeleton stay. The breadcrumbs move above the buy column's label, in small text, as in the design.

- Decision: **the wishlist heart is hidden**, as you chose (no wishlist data), so Add to Cart takes the full width.
- Decision: **the full-screen photo view works**, as you chose: an overlay with arrows that Escape closes.

## Context

- Kit: `storefront/INSTRUCTIONS.md`, read for the `useProductDetail` contract, the `ProductDetailView` skeleton, the first-screen rule at 390px, the overlay rules, and "no invented reviews".
- Project files: `src/components/storefront/ProductDetailView.tsx`, `OptionPicker.tsx`, `src/pages/products/[slug].astro`, `src/wix/storefront/cart-store.ts` (the existing `product_added_to_cart`), and `.seed/kix-catalog/products/*/product.json` (the Features, Materials and Care sections).
- Plan 04 data map (product page rows), plan 05 (HomePromos perks, `track()`), plan 06 (`ProductTile`).

## Approach

- `[slug].astro` fetches the product, the SEO config, the HomePromos perks and the recommendations in parallel, each guarded, and passes DTOs to `ProductDetailView` (`client:load`).
- `ProductDetailView` lays out the gallery, the buy column, the perks, About, Details and You Might Also Like.
- `OptionPicker` gets small props for the design (`appearance="design"`); its default stays the kit's look.
- No new data function, token or secret.

## Steps

1. [x] **Server data**: perks and recommendations in `[slug].astro`. (check: `npm run check`.) Commit.
2. [x] **Gallery**: vertical thumbnails, arrows, the full-screen dialog, and the disabled 3D thumbnail and button. (check: `npm run check`.) Commit.
3. [x] **Buy column**: label, name, price, `OptionPicker` design look, Add to Cart. (check: `npm run check`.) Commit.
4. [x] **Sections**: perks, About This Product, Product Details, You Might Also Like. (check: `npm run check`, `npm run build`.) Commit.
5. [ ] **Tracking**: enriched `product_viewed` and `product_added_to_cart`, the recommendations `product_clicked`, and `.posthog-events.json`. (check: on the preview, the Playwright spy opens a product, picks a color and a size, adds to cart, quick-adds from a recommendation tile, clicks a recommendation, and prints each event; PostHog POSTs return 200.) Commit.
6. [ ] **Verify**:
   - preview screenshots at 1440px and 390px beside the design, including the first screen at 390px with the photo, name, price, first choice and button;
   - a color pick swaps the photo, the arrows and full screen work, and the 3D controls are disabled;
   - the drawer opens with the line;
   - no overflow and no page errors.
7. [ ] **Close out**: Result, Status done, readme.

## Files

- Change: `src/pages/products/[slug].astro`, `src/components/storefront/ProductDetailView.tsx`, `OptionPicker.tsx` (additive appearance prop), `src/components/storefront/ProductTile.tsx` (new list value), `src/wix/storefront/cart-store.ts` (richer `product_added_to_cart`), `.posthog-events.json`, `prompts/readme.md`.

## Acceptance criteria

- WHEN a shopper opens a product THE SITE SHALL show its Wix gallery, category label, name, price ("was" when set), color swatches with the color name, the size grid and Add to Cart, all in the first screen at 1440px and 390px.
- WHEN they pick a color THE photo SHALL change to that color.
- WHEN they add THE drawer SHALL open with the line. The 3D button and the 3D thumbnail SHALL be visible and disabled.
- THE page SHALL show the perks, About This Product (description and Features), Product Details (only rows with data) and 4 recommendations, with no stars, reviews or invented details.
- WHEN a product is viewed or added THE SITE SHALL send `product_viewed` / `product_added_to_cart` with the properties above, and no PII. `npm run check` and `npm run build` pass.

## Verification

- Playwright on the preview: the event payloads, the PostHog statuses, the interactions above, and screenshots beside `wix-details.png`.
- PostHog Activity (you check it).

## Risks and open questions

- Two photos per shoe make a short thumbnail strip, not the design's six angles (gap 7).
- Restyling `OptionPicker` is a departure through props only. Its gating logic is untouched.
- No credits or money are spent.

## Result

Done on 2026-12-08.

- `/products/<slug>` follows `wix-details.png`:
  - vertical thumbnails plus the disabled 3D thumbnail, and the photo with arrows, a full-screen view (Escape closes it) and the disabled 3D button;
  - breadcrumbs, "Running shoe", the name, the sale price with its "was" price, "Color: Ocean Blue" swatches, the 5-column size grid, and the full-width Add to Cart (heart hidden);
  - the perk strip (2 CMS rows plus Secure Checkout), About This Product with the 4 Features lines, Product Details (Colorway, Material, Product Care), and 4 recommendations.
- Verified on the preview with Playwright (Pacer 2):
  - the color pick swaps the photo, and the arrows and full screen work;
  - both 3D controls are disabled, and "Choose Size" shows while the button is disabled;
  - the add opens the drawer with "Color: Ocean Blue, Size: 8.5";
  - at 390px Add to Cart starts at y=784 of 844;
  - no overflow and no page errors.
- Events seen by the spy, with all PostHog POSTs returning 200:
  - `product_viewed` with `compare_at_price` and `category_slug: running`;
  - `product_added_to_cart` with `product_name`, `price`, `options: ["Color: Ocean Blue","Size: 8.5"]` and `source: product_page`;
  - `product_clicked` with `list: recommendations`.
- Deviations:
  - **Main category**: the product's own `breadcrumbs` point at Wix's hidden "All Products". The page now picks the shoe's sport (a child of Sports), else its first visible category, and builds the breadcrumbs from that category's parents.
  - **First screen at 390px**: the optional Design code field moved under Add to Cart in the design look (a mandatory one stays above), and the mobile photo band is `32vh`.
  - **`source`** comes from an explicit marker (`src/lib/add-source.ts`) set by the product page's own button, not from the URL. With the URL, a quick-add from a recommendation tile on a product page would read as `product_page`.
  - `product_viewed` has no `currency`: `ProductDetail` doesn't carry one. The cart events do.
  - Steps 1–4 were committed together, because the server props and the view depend on each other.
  - The recommendation tiles' bag sends the shopper to the product page (the Design code field), so the quick-add `source` was only checked by code.
- `npm run check` and `npm run build` pass.
