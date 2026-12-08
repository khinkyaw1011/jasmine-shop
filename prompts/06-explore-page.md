# 06 · Explore page (shop and category pages) from the design, with filter tracking

Status: done

Request:
- "Build the expore page from the attached design using real wix data from the storefront part of the mix headless kit skill."
- "Include the category list with counts, price and color filters, search and the product grid, and keep the chosen filter in the page address so a filtered view can be shared"
- "Track browsing filter with the postHog instrment product analysis skill."

Design: `prompts/prompt-assets/wix-explore.png`.

## Goal

A shopper opens `/shop` or any category page (for example `/category/lifestyle`) and sees the design's explore layout:
- a left sidebar with the category list and product counts, then FILTER with Price, Color and Size;
- a heading with the live result count ("12 Lifestyle sneakers") and a search box beside it;
- a 3-column grid of the home-style tiles: pastel photo, bag button, name and price.

Every product, count, price, color and size comes from Wix Stores through the kit's `useShop`, with filtering, search and paging done on Wix. The chosen filters live in the page address, so a copied link opens the same filtered view. The owner sees in PostHog which filters, searches and categories shoppers use, and how many results each gives.

## Out of scope

- Star ratings and review counts. The design shows them, but no review data exists (data map gap 1), and the kit forbids inventing them.
- The Sort menu and the In stock only filter. They're hidden, as the design shows neither; links that already carry them still apply.
- Any change to the kit's data layer or store (`shop-store.ts`, `catalog*.ts`, `useShop.ts`).
- The product page, cart, and home (apart from the shared tile being moved into its own file).

## Decisions

- Decision: **adapt the kit's FilterPanel**, as you chose. It gets small additive props, and its defaults keep the kit's behavior:
  - `heading` replaces the toolbar's count text;
  - `sidebarTop` sits above the filter groups (for the category list);
  - `showSort` and `showAvailability` (default true).

  The filtering, the URL sync, the price slider and the mobile bottom sheet stay the kit's code. A header comment records the departure, as with QuickAdd in plan 05.
- Decision: **filters are Price, Color, Size**, as you chose. Color comes before Size (`isColor` first). Sort and In stock only are hidden.
- Decision: **the page address is the kit's**. The store already mirrors sort, price, stock, search and facet choices into the query string with `replaceState` (`?min=&max=&q=&choice=…`) and reads them back on load. The search box only calls `setFilters({ search })`, so `q=` goes through the same path. No new URL code.
- Decision: **both `/shop` and `/category/[slug]` use the explore layout** through the shared `ShopView`. The category page keeps its SEO tags, breadcrumbs and real 404.
- Decision: **the heading** is `{total} {scope} sneakers`:
  - `/shop` shows "N sneakers";
  - a sport (a child of Sports) shows "N Lifestyle sneakers";
  - other categories show "N {name}" (for example "3 New Arrivals").

  It's the page's `h1`. Before the count loads it shows without the number.
- Decision: **the category list** is titled "Sneakers" and keeps the kit's link rule:
  - on `/shop`, the top-level categories;
  - on a category page, its children, else its siblings (the sports on `/category/lifestyle`, as drawn).

  Each item is a real link with its `productCount` from Wix. A category with subcategories (Sports) shows no number, because Wix counts only directly assigned products, so it would read "(0)". The active item has the design's left bar. Under `md`, the list is a horizontal row of links above the grid.
- Decision: **search** is the design's box with a black button, inside the current scope. It submits on Enter or the button, and an empty submit clears it. It searches on Wix, with the store's `search` filter.
- Decision: **tiles** are the home tile, moved into `src/components/storefront/ProductTile.tsx` and shared by home and explore: pastel square photo, bag button (`QuickAdd` icon), name and price on one row that wraps instead of clipping, and the struck "was" price from the DTO. No swatches, as the design shows none. The grid is 2 columns under `lg` and 3 from `lg`, with the kit's Load more below.
- Decision: **tracking with the project's PostHog setup**. The "instrument product analytics" skill isn't installed. As in plan 05, I follow the in-project wizard skill (`.posthog/…/integration-astro-hybrid`) and `track()`: guarded, no PII, autocapture on.
  - `products_filtered` is sent once the new results load after a shopper's own change, not on every slider step. Properties:
    - `filter_type`: `price` | `color` | `size` | `search` | `clear`;
    - `price_min`, `price_max`;
    - `colors[]` and `sizes[]` (choice names);
    - `search_term` (trimmed, at most 100 characters, as you chose);
    - `category_slug` (`all` on `/shop`);
    - `result_count`;
    - `page: "explore"`.
  - `category_selected`, sent with beacon before navigating: `category_slug`, `category_name`, `position`, `from_category`.
  - `product_clicked`, reused from plan 05, with `list: "explore"`, `page: "explore"` and `category_slug`.
  - All three are added to `.posthog-events.json`.
- Default: the states stay the kit's. Skeletons on first load, the grid dims on a change, "No shoes match these filters" with Clear filters, and the error with Try again.

## Context

- Kit: `wix-headless-templates/storefront/INSTRUCTIONS.md`, read for the `useShop` contract, the FilterPanel rule, categories as links, server-side sorting and filtering, and the URL mirroring.
- Project files: `src/components/storefront/ShopView.tsx`, `FilterPanel.tsx`, `src/wix/storefront/shop-store.ts` (URL keys `sort min max stock q choice category`), `catalog-core.ts` (`productCount` from `itemCounter`), `src/pages/shop.astro`, `src/pages/category/[slug].astro`.
- Builds on plan 04 (the categories, the sports under Sports) and plan 05 (the tile, `track()`, the display font).

## Approach

- `shop.astro` and `[slug].astro` fetch on the server as now and pass DTOs to `ShopView` (`client:load`, so tracking clicks never race hydration). The old `h1` and subtitle move into the island, because the count is live.
- `ShopView` lays out `FilterPanel`:
  - `heading`: the `h1` with the count, the search form, and the mobile Filters button;
  - `sidebarTop`: the category list;
  - children: the `ProductTile` grid and the states.
- Tracking lives in `src/lib/shop-tracking.ts`. `ShopView` already wraps the shopper's actions (`mark`); each wrapper records the filter type, and an effect sends `products_filtered` when `loading` turns false with the new `total`.
- No new data function, token or secret.

## Steps

1. [x] **ProductTile**: move the tile out of `HomeProductRow`, with props for `list`, `page` and `categorySlug`. (check: `npm run check`; the home looks unchanged, with a 1440px screenshot.) Commit.
2. [x] **FilterPanel props**: `heading`, `sidebarTop`, `showSort`, `showAvailability`, with defaults that keep the kit's behavior, and the design's group styling. (check: `npm run check`; the diff is additive.) Commit.
3. [x] **Explore layout**: `ShopView`, `shop.astro`, `[slug].astro`, the category list with counts, and search. (check: `npm run check`, `npm run build`.) Commit.
4. [ ] **Tracking**: `src/lib/shop-tracking.ts`, the three events, and `.posthog-events.json`. (check: on the preview, a Playwright spy on `window.posthog.capture` (bot filter defeated) sets a price range, picks a color and a size, searches, clears, clicks a category and a tile, and prints each event; PostHog POSTs return 200.) Commit.
5. [ ] **Verify**:
   - preview screenshots of `/category/lifestyle` at 1440px and 390px beside the design, and `/shop` at 1440px;
   - a filtered URL (`?min=…&max=…&choice=…&q=…`) opened in a fresh browser shows the same filters, chips and results;
   - no overflow, no page errors, and the bag picker opens.
6. [ ] **Close out**: Result, Status done, readme.

## Files

- Create: `src/components/storefront/ProductTile.tsx`, `src/lib/shop-tracking.ts`.
- Change: `src/components/storefront/ShopView.tsx`, `FilterPanel.tsx` (additive props), `src/components/home/HomeProductRow.tsx` (uses ProductTile), `src/pages/shop.astro`, `src/pages/category/[slug].astro`, `.posthog-events.json`, `prompts/readme.md`.

## Acceptance criteria

- WHEN a shopper opens `/category/lifestyle` THE SITE SHALL show:
  - the sidebar list of sports with Wix product counts, Lifestyle marked;
  - FILTER with Price, Color and Size;
  - the heading "N Lifestyle sneakers" and a search box;
  - a 3-column grid of tiles with the bag, name and price, and no stars.
- WHEN they change a filter or search THE SITE SHALL refetch from Wix and write the selection into the address. WHEN that address is opened elsewhere THE SITE SHALL show the same filtered results.
- WHEN results load after a filter change THE SITE SHALL send one `products_filtered` with the filter state and `result_count`. A category link sends `category_selected`, and a tile sends `product_clicked` with `page: "explore"`. None carries PII.
- `/shop` uses the same layout with the top-level categories. `npm run check` and `npm run build` pass.

## Verification

- Playwright on the preview: the event payloads and PostHog statuses, the shared-URL test, and screenshots at 1440px and 390px beside `wix-explore.png`.
- PostHog Activity shows the events (you check this; I can't reach the PostHog project, and its MCP isn't authorized in this session).

## Risks and open questions

- "632 Lifestyle sneakers" becomes the real count (a handful of shoes). The color list is long while the 21 old items are still in the store; it shrinks when you delete them.
- FilterPanel departs from "wire as-is" through props only. A kit update would need these props re-applied (noted in the file header).
- Wix counts only directly assigned products, so a parent category shows no number.
- No credits or money are spent.

## Result

Done on 2026-12-08.

- `/shop` and every `/category/[slug]` use the explore layout:
  - the "Sneakers" list with Wix counts, e.g. LIFESTYLE (4), RUNNING (2), and no number on Sports;
  - FILTER with Price, Color and Size;
  - the live "4 LIFESTYLE SNEAKERS" heading with search;
  - a 3-column grid of the shared `ProductTile`.
- Shared links work. `/shop?min=120&choice=…` opened in a fresh browser showed the same chips (Cloud White, Price 120–690), the same min field and the same count. `q=` is written for searches.
- Tracking was verified on the preview with the Playwright spy:
  - `products_filtered` for price (19 results), color, size, clear (33) and search ("court", 4);
  - `category_selected` (beacon);
  - `product_clicked` with `page: explore`;
  - all PostHog POSTs returned 200.
- Deviations found while testing:
  - **On a refetch, the kit store keeps `loading` false** (`query()` marks the new selection current at once) and resets `total` to null. Tracking waits for `total` to go null and then return. The kit's dimming during a refetch therefore never shows; this was already true before this plan.
  - **The kit's count ignores the name search**: `countProducts` gets the filter without the search expression, so "court" read 33 while the grid showed 4. `resultCount()` in `src/lib/shop-tracking.ts` uses the loaded results while a search is active (no number while more pages exist), for both the heading and the event. The data layer is unchanged; this is worth reporting to Wix.
- No overflow at 1440px or 390px, and no page errors. `npm run check` and `npm run build` pass.
- Lesson: with a kit store, check what the flags really do in `getState()` before keying behavior on them.
