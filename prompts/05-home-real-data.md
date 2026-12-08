# 05 · Home page on real Wix data, matched to the design, with click tracking

Status: done

Request: "switch the home from placehoder data to real wix data following our data plan and the storefront part of the wix headless kit skill. The page should skill match the attached design exactly (@/prompts/prompt-accests/wix-home.png).Track product and promotion clicks with the postHog instructment product analysis skill."

Design: `prompts/prompt-assets/wix-home.png`.

## Goal

The home page reads only live Wix data, laid out like the design from the header to the footer:
- a hero carousel and a promo banner, from a Wix CMS collection the owner edits in the dashboard;
- Shop by Category, New Arrivals and Popular Right Now, from Wix Stores;
- "Members Get More", with the two perks the owner confirmed.

Clicks on products and promotions show up in PostHog as `product_clicked` and `promotion_clicked`, with the list, position and product.

## Out of scope

- Star ratings: no review data (data plan gap 1). The design's stars are left out, never invented.
- The newsletter box, social icons, and the Support and Company links that have no page (data plan gap 8).
- The redesign of the shop, product page and cart bodies (their own plans). They only pick up the shared font, header and footer.
- Release. That's one release at the end, when the owner asks.

## Decisions

- Decision: **promotions come from a Wix CMS collection, `HomePromos`**, because the owner chose CMS (2026-12-08), as the data plan proposed. Fields:
  - `placement` (`hero` | `banner` | `perk`), `order`, `active`;
  - `eyebrow`, `title`, `text`, `buttonLabel`, `link`;
  - `productSlug`, `image` (IMAGE, optional), `icon`.

  The permissions are the kit's public-read default (anyone reads, admin writes).
  - A hero or banner row names a Stores product by `productSlug`. Its photo and name come from Wix Stores, and `title` and `image` override them only when set. So the products and prices stay in Stores (data plan), and the copy stays in CMS.
  - Seeded rows:
    - hero × 3: eyebrow "New release", text "Timeless style. Reimagined for today.", button "Shop now", one row per New Arrivals shoe (Court 1 Retro, Strap High LX, Summit High);
    - banner × 1: the design's copy, "Limited collection" / "Built for what's next" / "Icons, reimagined." / "Explore", with the Nightshift High photo, linking to `/category/popular`;
    - perk × 2: Free shipping / "On orders over $100" (icon `shipping`), and Easy returns / "30-day return policy" (icon `returns`).
- Decision: **the bag icon sits on the photo** as in the design, because the owner chose it. The kit's `QuickAdd` gets an optional `appearance="icon"`: the same three purchase paths, opened from a 40px black square bag button at the photo's bottom-right. It sits in an overlay box outside the tile's link (valid HTML; the picker opens over the photo at tile width). This departs from the kit's "never overlay" layout rule on purpose. The default `appearance` is unchanged, so the shop keeps the kit's button.
- Decision: **Members Get More shows Free shipping (over $100) and 30-day returns only**. The owner confirmed these two (2026-12-08). "Exclusive access" is left out. The section heading stays "Members Get More", as in the design.
- Decision: **footer in the design's layout, real links only**, because the owner chose it:
  - wordmark and "© {year} Jasmine";
  - Shop: Men, Women, Kids;
  - Company: Our story;
  - Account: Sign in or Account.

  No newsletter, socials or missing pages.
- Decision: **header as in the design**: wordmark left; MEN, WOMEN, KIDS, CUSTOMIZE, MEMBERSHIP centered (uppercase, condensed, muted, with the active item dark); cart and account icons right.
  - "Shop all" leaves the header row; it stays in the mobile menu and the footer, and the View All links reach it.
  - **Membership now links** to `/account` (plan 03 built it), which asks a visitor to sign in.
  - Customize stays a non-link with a "Coming soon" tooltip and no badge (the design shows none).
- Decision: **a condensed display font**. Every attached design (and the design-system board) sets headings, nav, product names and buttons in a condensed bold face, and plan 01 used Inter Tight throughout.
  - Add **Barlow Condensed** (Google Fonts, 500/600/700/800) as `--font-display`, applied site-wide to h1–h3, nav, product names and `.btn-*`. Body text stays Inter Tight.
  - It's one token, so the shop and product page change type too. That matches their designs.
- Decision: **section data**, all through the kit's existing exports (no new data function):

  | Section | Source |
  |---|---|
  | Hero | `queryItems("HomePromos", active, placement hero, by order)` + product by `productSlug` (from the fetched lists, else `fetchProductBySlug`) |
  | Shop by Category | `fetchCategories()`, children of Sports, `imageUrl`; View All → `/category/sports` |
  | New Arrivals | `fetchProductsByCategory(<new-arrivals>, { limit: 3 })`; View All → `/category/new-arrivals` |
  | Banner | `HomePromos` placement banner |
  | Popular Right Now | `fetchProductsByCategory(<popular>, { limit: 4 })`; View All → `/category/popular` |
  | Members Get More | `HomePromos` placement perk |

- Decision: **tiles as in the design**: pastel square photo, bag icon, the name in uppercase condensed, and the price at the right of the name. The row is `flex-wrap`, so at 390px the price wraps under the name instead of being clipped (the kit rule's intent). Sale prices keep the struck "was" (from the DTO). Swatches are dropped on home tiles (the design shows none). The shop tiles keep them.
- Decision: **carousels**. The hero has dots bottom-left and ← → buttons bottom-right; the banner has dots bottom-right (as drawn). Neither auto-advances (no motion surprise, and simpler to test). The keyboard works through the buttons and dots, and each slide is a real link. With 1 slide, the controls are hidden.
- Decision: **tracking with the project's PostHog setup**. The PostHog skill named in the request ("instrument product analytics") isn't installed here. I follow the in-project PostHog wizard skill (`.posthog/…/integration-astro-hybrid`) and its existing helper `track()` in `src/lib/analytics.ts`: no PII, guarded, a no-op without a token, and autocapture stays on. New events:
  - `product_clicked`: `product_id`, `product_slug`, `product_name`, `price`, `list` (`new_arrivals` | `popular`), `position` (1-based), `page: "home"`.
  - `promotion_clicked`: `promotion_id` (CMS `_id`), `promotion_title`, `placement` (`hero` | `banner`), `position`, `destination`, `product_slug`.
  - Both are sent with `sendBeacon`, because the click navigates away. They're added to `.posthog-events.json`.
- Decision: **commit the owner's existing PostHog setup first**, as its own commit. That's `src/lib/analytics.ts`, `src/components/posthog.astro`, the `SiteLayout` mount, the tracking in `cart-store.ts`, `member-store.ts` and `ProductDetailView.tsx`, `package.json`/lock (`posthog-js`), `.env.example` and `.posthog-events.json`. The home tracking imports it, and a commit that imports an uncommitted file doesn't build from a clean checkout. No secrets are in these files (checked); `.env.local` stays ignored. The wizard's `.posthog/` working folder stays uncommitted.
- Default: the empty and error states. If the CMS read fails or has no rows, the hero falls back to the first New Arrivals product with no eyebrow, and the banner and perks are hidden. If a product list fails, that section shows a short message. If everything fails, the existing "couldn't load" alert shows. Nothing throws during SSR.

## Context

- Design: `prompts/prompt-assets/wix-home.png` (774×2032).
- Data plan: plan 04, Home section and gaps 1, 4, 5 and 8.
- Kit: `wix-headless-templates/storefront/INSTRUCTIONS.md` (home rules, ProductSummary, QuickAdd), `cms/INSTRUCTIONS.md` (queryItems, CmsItem flat fields, hard rules), `cms/seed/SEED.md` (plan format, IMAGE values, public-read permissions).
- Deploy: `node <kit>/install/deploy.mjs cms --stack astro` (copies only missing files, adds `@wix/data`); seed `node <templates>/cms/seed/seed-cms.mjs prompts/05-cms-plan.json`.
- PostHog: `.posthog/wizard-spellbook-3GPpjQ/skills/integration-astro-hybrid/SKILL.md` and `references/COMMANDMENTS.md` (no PII, guarded, beacon on navigation, bot filter in automated browsers); `src/lib/analytics.ts`.
- Code: `src/pages/index.astro`, `src/components/storefront/{ProductCard,ProductGrid,QuickAdd}.tsx`, `src/layouts/SiteLayout.astro`, `src/styles/global.css`.

## Approach

1. **Data in the page frontmatter** (SSR, guarded):
   - `Promise.all` of categories, the promos query, New Arrivals (3) and Popular (4);
   - then products for any promo slug not already in hand.

   Plain DTOs go to the islands.
2. **Islands**:
   - `HomeCarousel.tsx` (`client:load`): the hero and banner variants, slides as links, with `promotion_clicked` on click.
   - `HomeProductRow.tsx` (`client:load`): the design tiles with `QuickAdd appearance="icon"`, and `product_clicked` on the tile link.

   Category tiles and perks are static Astro.
3. **Styling**: Tailwind on the `@theme` tokens. The new token is `--font-display`. Tile pastels use the existing `tile-1…4`. The banner uses a new `--color-promo: #d9c7c3` (the design's mauve).

Who owns what:
- Wix Stores owns products and categories. Wix CMS owns promo copy. The kit's code owns every Wix call (`catalog.ts`, `cms/items.ts`).
- PostHog owns analytics, through the existing `track()`.
- No new secrets. `PUBLIC_POSTHOG_PROJECT_TOKEN` is already set locally. For a release, the build reads it from `.env.local`.

## Steps

1. [x] **Commit the existing PostHog setup** (owner's work, unchanged). (check: `npm run check`, `npm run build`; `git status` shows only `.posthog/`, `.seed/` and design assets untracked.)
2. [x] **CMS**: deploy the kit's cms vertical, `npm install`, and write `prompts/05-cms-plan.json` (HomePromos, 6 rows). Run `seed-cms.mjs`. (check: deploy only adds files; seed exit 0, 6 items verified; `queryItems` returns them through the data layer on the preview.) Commit.
3. [x] **Type and chrome**: `--font-display` and `--color-promo` in `global.css`; header and footer in `SiteLayout.astro`. (check: `npm run check`; header and footer screenshots at 1440px and 390px.) Commit.
4. [x] **QuickAdd icon appearance** plus the `HomeProductRow` tile. (check: `npm run check`; on the preview, the bag on a tile opens the picker, and an add lands in the cart drawer.) Commit.
5. [x] **Home page**: rewrite `index.astro` with the sections above, plus `HomeCarousel.tsx`. (check: `npm run check`, `npm run build`; no hard-coded product, price or copy except headings and the empty and error states.) Commit.
6. [x] **Tracking**: `product_clicked` and `promotion_clicked`, and `.posthog-events.json`. (check: on the preview, Playwright spies on `window.posthog.capture` (with the bot filter defeated per the skill), clicks a New Arrivals tile, a Popular tile, the hero and the banner, and prints the captured events and properties; and the requests to the PostHog host return 200.) Commit.
7. [x] **Verify against the design**: preview screenshots of `/` at 1440px and 390px beside `wix-home.png`; `/shop` and one product page at 1440px for the font and chrome. Check no overflow and no page errors, the carousel buttons and dots, and that the View All links resolve.
8. [x] **Close out**: Result, status done, readme.

## Files

- Create: `src/components/home/HomeCarousel.tsx`, `src/components/home/HomeProductRow.tsx`, `prompts/05-cms-plan.json`, `prompts/05-cms-result.json`. Kit cms files: `src/wix/cms/*`, `src/hooks/cms/*`.
- Change: `src/pages/index.astro`, `src/layouts/SiteLayout.astro`, `src/styles/global.css`, `src/components/storefront/QuickAdd.tsx` (optional `appearance`), `.posthog-events.json`, `package.json`/lock (`@wix/data`), `prompts/readme.md`.
- Committed as-is in step 1: the owner's PostHog files (listed under Decisions).

## Acceptance criteria

- WHEN a shopper opens `/` THE SITE SHALL show, in the design's order:
  - the hero carousel of the CMS hero rows, each with its Stores product photo and name and a Shop now link to the product;
  - Shop by Category (5 sports with images, linking to their pages);
  - New Arrivals (3 shoes);
  - the banner;
  - Popular Right Now (4 shoes);
  - Members Get More (2 perks);
  - the design's header and footer.
- WHEN the owner edits a HomePromos row in the dashboard THE home page SHALL show the change on the next load, with no code change.
- WHEN a shopper clicks a product tile THE SITE SHALL send `product_clicked` with `list` and `position`. WHEN they click a hero or banner slide THE SITE SHALL send `promotion_clicked` with `placement` and `position`. Neither sends PII.
- WHEN a shopper clicks a tile's bag THE SITE SHALL open the kit's option picker (or add directly) without navigating.
- No star ratings, invented copy, or invented promises are shown. `npm run check` and `npm run build` pass.

## Verification

- Deploy and seed output; `git status` after each commit.
- Playwright on the preview: the captured `product_clicked` and `promotion_clicked` payloads, plus the PostHog request status.
- Screenshots of `/` at 1440px and 390px beside the design; `/shop` and `/products/jasmine-court-1-retro` at 1440px.
- Dashboard: CMS › HomePromos shows 6 rows (`https://manage.wix.com/dashboard/90189890-2ddb-4d46-8b3b-8a84d220e300`).
- PostHog: the two events in Activity (the owner checks this; I can't reach the PostHog project).

## Risks and open questions

- "Exactly" has limits. There are no stars (no data), the newsletter and socials are left out (no source), and the photos are the catalog's AI photos, not the design's. The font is a close free match to the design's condensed face, not the same file.
- The bag-on-photo control departs from the kit's layout rule on purpose. On 390px the picker opens as the kit's bottom sheet, as before.
- "Limited collection" and "Members Get More" are design copy. The owner should keep them true (edit the banner row in CMS if the drop isn't limited).
- The owner sets the $100 free-shipping rule in the dashboard (Settings › Shipping), or the perk isn't true at checkout.
- The CMS install adds the Wix Data app if it's missing (free). Images are product photos already in Stores: no upload, no AI credits.

## Result

Done on 2026-12-08.

- The home page reads only Wix data:
  - hero and banner: Wix CMS `HomePromos` rows joined to their Wix Stores products;
  - Shop by Category: the 5 sports under Sports;
  - New Arrivals: 3 shoes; Popular Right Now: 4 shoes;
  - Members Get More: the 2 perk rows.
  The section order and layout follow `wix-home.png`.
- Tracking was verified on the preview. A Playwright spy on `window.posthog.capture` (bot filter defeated) captured:
  - `product_clicked` with `list: new_arrivals` and with `list: popular`;
  - `promotion_clicked` with `placement: hero` and with `placement: banner`.
  All four were sent with `sendBeacon`, carried no PII, and every PostHog POST returned 200.
- Deviation: the home islands hydrate with `client:load`, not `client:visible`. The first test run showed that a click on Popular before it hydrated navigated without sending the event.
- Checks:
  - the carousel arrows and dots move the slides;
  - the View All links return 200;
  - no horizontal overflow at 1440px or 390px, and no page errors;
  - the bag on a tile opens the kit picker. Summit High has the optional Design code field, so its picker sends the shopper to the product page.
- `npm run check` and `npm run build` pass.
- Still the owner's to do:
  - set the $100 free-shipping rule;
  - keep the "Limited collection" copy true;
  - check the two events in PostHog Activity.
