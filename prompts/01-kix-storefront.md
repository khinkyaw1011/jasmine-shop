# 01 · KIX storefront from the design system

Status: approved

Note (2026-12-08): the seed (`01-seed-plan.json`) is superseded by plan 04's catalog seed; its 9 shoes are to be deleted by the owner.

Request: "build from the design to the attached files" (with a screenshot of the KIX design system: brand colors, typography, buttons, input fields, navigation, product card variations, thumbnails, selectors, badges, icons).

## Goal

A shopper lands on a KIX-branded store that looks like the design system. They can browse Men, Women and Kids shoes, filter and sort them, and open a product page with a photo gallery, color and size selectors, and quantity. They add a shoe to the cart drawer and check out on Wix. The store owner manages the products, categories and photos in the Wix dashboard, and the site reads them live.

## Out of scope

- **Customize** (a 3D shoe customizer) and **Membership** (member accounts, login, account page). Both show in the nav as non-clickable "Coming soon" items and get their own plans (02, 03).
- Star ratings and reviews. The design shows stars, but the site has no review data and the kit forbids invented reviews. They come back with a Wix Reviews plan.
- Wishlist (heart), share and "Save Design" buttons. They have no backend in this plan.
- Analytics (PostHog), a custom domain, and payment setup. Payments are the owner's step, listed under "You need to".

## Decisions

- Decision: use the Wix Headless kit's storefront code (data layer, `useShop`, `useProductDetail`, `FilterPanel`, `OptionPicker`, `QuickAdd`, `CartButton`, `CartDrawer`) and design on top of it, **because** it is tested against live sites and covers variants, stock, filters, discounts and checkout. The user picked this over restyling `AppIsland.jsx`.
- Decision: upgrade Astro 5.8 → 7, `@wix/astro` 2 → 3, `@wix/astro-pages` 2 → 3, `@astrojs/react` 5 → 6 and `@wix/astro-wix-hosting-adapter` 2 → 3, matching the kit's composed storefront project, **because** the kit's code requires `@wix/astro` 3, which requires Astro 7.
- Decision: pages are Home, Shop (`/shop`), category pages (`/category/men`, `/category/women`, `/category/kids`), product page (`/products/[slug]`) and the cart drawer, **because** the user picked "Core store".
- Decision: seed 8 sample KIX shoes, additive and idempotent by name, so nothing already on the site is touched, **because** the user picked "Seed KIX sample shoes". The closing message says they are placeholder products and where to edit them.
- Decision: one AI-generated studio photo per product plus one per category (about 11 Wix AI credits), each on the pastel tile color from the design, **because** the user picked AI photos. No per-color photos, to keep credits low; the gallery has one image per shoe until the owner uploads more.
- Decision: drop `@wix/members` and the `/api/auth` login, logout and current-member code from this plan, **because** Membership is out of scope. The header's user icon is left out until plan 03.
- Decision: keep `/about` as a short KIX "Our story" page in the new layout, marked as placeholder copy, **because** the footer needs somewhere to go and the current page exists.
- Decision: the product tile's buy control is the shipped `QuickAdd`, styled through tokens. The design's black cart square in the tile corner is its visual target. If `QuickAdd` can't sit there without changing its internals, it stays as the last row of the tile text and the report says so, **because** the kit says to wire it as-is.
- Decision: the sale badge reads "NN% OFF", computed from `price` and `compareAtPrice`. The "NEW" badge is the merchant's ribbon, **because** badges must come from data, never be invented.
- Decision: add `"check": "astro sync && tsc --noEmit"` to `package.json`, **because** `agent_instructions.md` requires `npm run check` and the project has none. The kit says not to use `astro check`: it isn't installed and asks to install itself.
- Decision: bump the devDependency `@wix/cli` to latest, **because** the project's CLI 1.1.x reports "not logged in" while `npx wix whoami` reports a login. The seed and the site reader need the project CLI's token.

## Context

- Files read: `src/layouts/Layout.astro`, `src/pages/index.astro`, `src/pages/about.astro`, `src/components/AppIsland.jsx`, `astro.config.mjs`, `package.json`, `wix.config.json`, `AGENTS.md`, `prompts/agent_instructions.md`, `prompts/agentpreview.md` (the plan template).
- Skills loaded: `wix-headless-kit`, `wix-headless`, `wix-app`. Templates: `wix-headless-templates/storefront` (`INSTRUCTIONS.md`, `seed/SEED.md`, `seed/read-site.mjs`, `project/package.json`).
- Kit context (`install/context.mjs`): folder shape `wix-project` (never scaffold, `init` or reseed the project; deploy, edit, release), publisher `cli`, site `90189890-2ddb-4d46-8b3b-8a84d220e300`.
- Docs the seed uses: Stores Catalog V3 Create Category, Bulk Add Items To Category, Bulk Update Products (all listed in `SEED.md`).
- No earlier plans.

## Design tokens (from the screenshot)

| Token | Value | Use |
|---|---|---|
| primary | `#E10600` | NEW badge, sale price, focus accents |
| ink (black) | `#111111` | text, primary buttons, active icon button |
| background | `#F7F1E9` | page background |
| surface | `#EDE3DB` | cards, panels, first tile color |
| text-secondary | `#6B7280` | secondary text, hover button |
| success / warning / info | `#2F6B3A` / `#F6A21A` / `#2563EB` | stock and status messages |
| sale | `#FF6B6B` | sale badge background tint |
| border | `#E5E7EB` | inputs, outlined buttons, dividers |
| tile pastels | `#EDE3DB`, `#CDEBE6`, `#F7D9AE`, `#F8C9CC` | product tile backgrounds, in rotation |

- Font: Inter Tight (Google Fonts). Scale: Display 56/64, H1 40/48, H2 32/40, H3 24/32, Body 16/24, Small 14/20, Caption 12/16. Headings bold, tight tracking. Product names uppercase bold.
- Buttons: primary is solid black with a leading icon and a trailing chevron; secondary is white, outlined, with a chevron; icon buttons are 40px squares with an outline, black fill when active. States: hover `#6B6B6B`, pressed `#333`, disabled `#E5E7EB`. Small radius (4–6px).
- Inputs: white, 1px border, small radius, leading search icon, a select with a chevron, a quantity stepper (− n +).
- Nav: italic heavy "KIX" wordmark, uppercase small links (MEN, WOMEN, KIDS, CUSTOMIZE, MEMBERSHIP), cart icon on the right, breadcrumbs in an outlined bar.
- Cards: square pastel image tile, badge top-left, cart button bottom-right, uppercase name, price, and a red sale price with the old price struck through.
- Icons: 24px line icons.

## Approach

- **Code layers.** `deploy.mjs storefront --stack astro` puts the kit's files into `src/wix/`, `src/hooks/storefront/`, `src/components/storefront/`, `src/layouts/SiteLayout.astro` and `src/styles/global.css`, and adds their dependencies. Run it from the project root, then one `install.mjs`.
- **What I write.** The `@theme` tokens above in `global.css`; the KIX chrome in `SiteLayout.astro`; `ShopView.tsx` plus a `ProductCard.tsx` tile; `ProductDetailView.tsx`; and the pages `index.astro`, `shop.astro`, `category/[slug].astro`, `products/[slug].astro` and `about.astro`, following the kit's page skeletons exactly for SSR and SEO.
- **What I remove.** `AppIsland.jsx`, `Layout.astro`, and the `@wix/members` dependency.
- **Data flow.** Pages fetch on the server through `src/wix/storefront/catalog.ts` and pass DTOs to React islands. The cart is Cart V2 through `cart-store.ts`. Checkout is a Wix redirect session.
- **Who owns what.** Wix owns products, categories, cart, checkout and payments. The kit's code owns every Wix call. I own presentation only.
- No new secrets or events.

## Steps

1. Upgrade the toolchain: set the dependency versions in `package.json` to the kit's composed storefront project, bump `@wix/cli` to latest, remove `@wix/members`, add the `check` script, and align `astro.config.mjs` with the composed project's. (check: `npm install` succeeds, `npx wix whoami` and the project CLI's token both work, `npm run build` passes on the old pages or the break is explained)
2. Deploy the kit's storefront code with `deploy.mjs storefront --stack astro`, then `install.mjs`. (check: `.install-exit` contains `0`, `npm run check` passes)
3. Read the site with `read-site.mjs` and record what it holds. Write `prompts/01-seed-plan.json` with 8 shoes and run `seed-storefront.mjs`. The shoes: Kix Stride 1 Retro, Kix Court One High, Kix Skate Zoom Drift, Kix Span II Premium (sale), Kix Glide Premium, Kix Runner Lite, Kix Trail Mid, Kix Mini Stride (kids). Categories: Men, Women, Kids, with each shoe in one or more. Options: Color (2–3 swatches) and Size (US 7–12 for adults, 11C–3Y for kids). One "New" ribbon. Currency USD. (check: the seed exits `0`, its JSON shows 8 products and 3 categories created or preexisting, and `imageFailures` is empty or explained)
4. Theme and chrome: Inter Tight, the `@theme` tokens, the KIX header (wordmark, nav, `CartButton`, mobile menu), breadcrumbs component, footer. (check: `npm run build` passes; the header matches the design at 1440px and 390px)
5. Product tile and Shop and category pages: `ProductCard` (pastel tile, badges, `QuickAdd`), `ShopView` inside `FilterPanel`, and the loading, empty, no-results and error states. (check: `/shop` and `/category/men` show the seeded shoes; filters narrow the results; screenshots at 1440px and 390px)
6. Product page: gallery with thumbnails, name, price or sale price, `OptionPicker` with color swatches, size and quantity, breadcrumbs, description, not-found state. (check: picking a color and size and adding opens the cart drawer with that variant; the buy button is in the first screen at 390px)
7. Home page: hero with the "New Release" product (from the "New" ribbon), category tiles for Men, Women and Kids linking to `/category/<slug>`, a featured products row, and a short brand strip. Then `/about` in the new layout. Remove `AppIsland.jsx` and `Layout.astro`. (check: no import of the removed files remains; `npm run check` and `npm run build` pass)
8. Release with `npx wix release`. (check: the release prints the live URL, and the home, shop and product pages load from it)

Each step is committed in the `jasmine` repo when its check passes.

## Files

- Create: `src/components/storefront/ShopView.tsx`, `src/components/storefront/ProductDetailView.tsx`, `src/components/storefront/ProductCard.tsx`, `src/components/Breadcrumbs.astro`, `src/pages/shop.astro`, `src/pages/category/[slug].astro`, `src/pages/products/[slug].astro`, `prompts/01-seed-plan.json`. Also the kit's deployed files: `src/wix/**`, `src/hooks/storefront/**`, `src/components/storefront/{CartButton,CartDrawer,FilterPanel,OptionPicker,QuickAdd}.tsx`, `src/layouts/SiteLayout.astro`, `src/styles/global.css`.
- Change: `package.json`, `package-lock.json`, `astro.config.mjs`, `src/pages/index.astro`, `src/pages/about.astro`, `prompts/readme.md`.
- Delete: `src/components/AppIsland.jsx`, `src/layouts/Layout.astro`.

## Acceptance criteria

- WHEN a shopper opens `/` THE SITE SHALL show the KIX header, a hero with a real product and a Shop Now button, and Men, Women and Kids tiles that link to their category pages.
- WHEN a shopper opens `/category/men` THE SITE SHALL show only Men shoes, with the filter sidebar on desktop and a filter sheet at 390px.
- WHEN a shopper picks a filter or sort THE SITE SHALL narrow or reorder the whole catalog and put the selection in the URL.
- WHEN a product has a compare-at price THE SITE SHALL show the red sale price, the struck old price and an "NN% OFF" badge.
- WHEN a shopper opens a product page at 390px THE SITE SHALL show the image, name, price, first option and buy button without scrolling.
- WHEN a shopper adds a shoe in a chosen color and size THE SITE SHALL open the cart drawer with that variant, and Checkout SHALL go to Wix checkout.
- WHEN a product or category slug doesn't exist THE SITE SHALL show only a not-found state.
- WHEN data is loading, empty or fails THE SITE SHALL show distinct loading, empty and error states.

## Verification

- `npm run check` and `npm run build`: output shown in the report.
- Seed result JSON: products and categories created, `imageFailures`.
- Screenshots of `/`, `/shop`, `/category/men` and one product page at 1440px and 390px, taken with Playwright against `npx wix dev`, set beside the design screenshot.
- One add-to-cart run in the dev server: cart drawer screenshot with the variant.
- Wix dashboard: the products and the Men, Women and Kids categories under Store Products (`https://manage.wix.com/dashboard/90189890-2ddb-4d46-8b3b-8a84d220e300`).
- Live URL from `wix release`.

## Risks and open questions

- **Cost:** about 11 Wix AI image credits for the seed, billed to the Wix account.
- **Astro 7 upgrade:** the existing pages may break during steps 1–2. They are replaced by step 7, so the site isn't released until step 8.
- **Node:** `package.json` asks for Node 24.x; this machine runs Node 26.14. If the build or the Wix CLI refuses it, I stop and ask.
- **CLI login:** if the latest `@wix/cli` still reports "not logged in", the seed can't run. You'd need to run `npx wix login` once.
- **Payments:** until payments are connected and the site is on a premium plan, Wix checkout says it can't accept online payments.
- `agent_instructions.md` names `prompts/TEMPLATE.md` and `prompts/README.md`, but the files are `prompts/agentpreview.md` and `prompts/readme.md`. I used the files that exist. I suggest renaming them or the references.

## Result

(Filled at close-out.)
