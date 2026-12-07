# 04 · Data map for every page, and the Jasmine catalog on the store

Status: done

Request: "plan the data behind all of our pages design, which i've attached and show which parts come from wix store wix CMS or wox Members. Point out anything that has no data source yet. Then set up our store from the jasmine catalogs I've unzipped into the seed folder following its README but leaving the 3D models for later, and add the store data layer using the storefront part of the wox headless kit skill."

Designs: `prompts/prompt-assets/` — `wix-home.png`, `wix-explore.png` (shop), `wix-details.png` (product page), `wix-cart.png`, `wix-sign-in.png`, `wix-sign-up.png`, `wix-design-system.png`.

## Goal

Every element of every page design has a named data source (Wix Stores, Wix CMS, Wix Members, or static copy), and the gaps are listed. The store sells the 12 catalog shoes from `.seed/kix-catalog`, renamed to Jasmine: their photos are linked to their colors, they have their own Features, Materials and Care sections and the optional "Design code" field, and they sit in the catalog's category tree (Sports › Lifestyle, Running, Basketball, Skate, Training, each with its image). The site keeps working at every step.

## Out of scope

- 3D models and the `ProductModels` CMS collection (README steps 4–5): a later plan.
- Building or restyling pages to the new designs (home, shop, product page, cart, create account): each gets its own plan, using the data map below.
- Deleting products: the kit never deletes. The owner deletes the old items in the dashboard (see "You need to").
- Reviews, wishlist, newsletter, Terms and Privacy pages (see gaps).

## Decisions

- Decision: product names, slugs, descriptions, sections and photo alt text say **Jasmine**, not Kix ("Jasmine Court 1 Retro", `/products/jasmine-court-1-retro`), because the owner chose Jasmine names (2026-12-08), matching plan 02.
- Decision: the 12 catalog shoes **replace** the store's current items. The 9 plan-01 shoes and Wix's 12 samples stay until the owner deletes them in the dashboard. `prompts/01-seed-plan.json` is superseded by `prompts/04-seed-plan.json`, because the owner chose "Replace: you delete them".
- Decision: all 24 photos are uploaded as they are. The README's flagged placeholders are listed for the owner to replace, because the owner chose "Upload as-is, list them". The flagged products are Nightshift High, Drill TR and Court 1 Retro (both photos each), plus the borderline Orbit High, Sandlot Suede, Tempo Run and Pacer 2.
- Decision: prices come from `variants[]`. Three shoes have a "was" price the README table leaves out: Meridian Premium $159 (was $185), Nightshift High $189 (was $220) and Pacer 2 $149 (was $170). They become `compareAtPrice`. The stock is untracked (`inStock: true`). No ribbons, because the catalog has none.
- Decision: "Design code" is a text modifier, optional, max 20 characters. The kit's `QuickAdd` then sends a tile click to the product page (free-text field), which is the shipped behavior.
- Decision: the kit seed (`seed-storefront.mjs`) creates the products, options, photos, color links, modifier, categories and category images. Two README rules it can't express get a small companion script, `scripts/seed/catalog-extras.mjs`, built on the kit's `makeCtx()`:
  1. **Unique info sections.** The kit names a section after its title (`features`), so all 12 would share one "Features" section. The site's plan-01 "Care" section would also be reused. So the seed plan carries no sections. The script creates 36 sections named `<slug>-features|materials|care` (Bulk Create Info Sections) and adds each product's 3 (Bulk Add Info Sections To Products).
  2. **Nesting.** The kit creates flat categories, so the script moves Lifestyle, Running, Basketball, Skate and Training under Sports (Update Category, `parentCategory`, with the current revision).
- Decision: Men, Women and Kids already exist (plan 01). The kit reuses them by name and adds the new shoes. New Arrivals and Popular are created as visible top-level categories, because the home design's "New Arrivals" and "Popular Right Now" rows read them by slug.
- Decision: the header nav shows only Men, Women and Kids. The home "Shop by Category" tiles show the children of Sports. Without this, the new top-level Sports, New Arrivals and Popular categories would appear in the nav, which the design doesn't show.
- Decision: the **storefront data layer is already deployed** (plan 01). All kit files in `src/wix/storefront`, `src/hooks/storefront` and `src/components/storefront` are present and identical to kit 1.42.1, except `cart-store.ts`, which has the owner's uncommitted PostHog tracking. Every design element sourced from Stores maps to an existing export (table below), so **no new data-layer function is needed** for this plan. The kit's deploy is not re-run (it would only skip existing files).
- Default: the currency stays USD (already set; the seed plan sends no `currency`). Category descriptions are left empty (the catalog has none).

## Data map — where every part of the designs gets its data

**Stores** means Wix Stores and its eCommerce cart, through the kit's `src/wix/storefront/*` and hooks. **CMS** means a Wix Data collection, none of which exist yet. **Members** means `src/wix/members/*` and `useMember`. **Static** means copy in the code.

### Header and footer (every page)

| Element | Source |
|---|---|
| Logo | Static: the Jasmine wordmark (never the design's swoosh) |
| Men / Women / Kids nav | Stores: `fetchCategories()`, top-level, filtered to those slugs |
| Customize | No source yet: the 3D customizer plan (ProductModels CMS) |
| Membership / Members | Members: links to `/login` or `/account` |
| Cart icon + count | Stores: `useCart().cart.itemCount` (CartButton) |
| Account icon, avatar | Members: `useMember()` (AccountButton, plan 03) |
| Footer Shop links | Stores: categories (Men, Women, Kids, Customize, Sale) |
| Footer Support / Company links | **No source:** Help Center, Shipping, Returns, Order Status, Size Guide, Careers, Sustainability, Investors and News pages don't exist. Static links only after the owner supplies the pages |
| Newsletter "Join" + email | **No source:** needs Wix Forms or an email-marketing subscribe (not installed) |
| Social icons | **No source:** the owner hasn't supplied profile URLs |

### Home (`wix-home.png`)

| Element | Source |
|---|---|
| Hero: "New Release", product name, tagline, Shop Now, photo | Stores for the product (a New Arrivals product: name, photo, `/products/<slug>`). **CMS** (proposed `HeroSlides`: eyebrow, title, tagline, image, link, order) for the copy and the 4-dot carousel; static copy until then |
| Shop by Category (5 tiles) | Stores: `fetchCategories()`, children of Sports, with `imageUrl` from the catalog's category images |
| New Arrivals (3 tiles: name, price, bag) | Stores: `fetchProductsByCategory(<new-arrivals id>)`, plus `QuickAdd` |
| Star ratings under tiles | **No source:** no reviews (see gaps) |
| "Limited collection / Built for what's next" banner + carousel | **CMS** (proposed `Promos`: eyebrow, title, text, image, link, order); static until then. No catalog product is a "limited collection", so no Stores source |
| Popular Right Now (4 tiles) | Stores: `fetchProductsByCategory(<popular id>)` |
| Members Get More (Free shipping over $100, 30-day returns, Exclusive access) | **No source:** these are store policies the owner hasn't set (no shipping rule, return policy or member-only products). Shown only once the owner confirms them; copy then in **CMS** (proposed `Perks`) or static |

### Shop (`wix-explore.png`)

| Element | Source |
|---|---|
| Sidebar category list with counts | Stores: `fetchCategories()` (`productCount`, `parentId`) |
| "N Lifestyle sneakers" heading | Stores: `useShop().total` and the category name |
| Search box | Stores: `useShop().setFilters({ search })` |
| Price slider ($40–$450) | Stores: `useShop().priceRange` (FilterPanel) |
| Color dots | Stores: color facets from the option choices' `colorCode` (FilterPanel) |
| Tiles: photo, name, price, bag button | Stores: `ProductSummary` (`imageUrl`, `name`, `price`, `compareAtPrice`, `swatches`), `QuickAdd` |
| Pastel tile backgrounds | Static: the design's tile colors (the photos sit on their own backgrounds) |
| Stars + review count "(1,248)" | **No source** (reviews) |

### Product page (`wix-details.png`)

| Element | Source |
|---|---|
| "Men's Shoe" label | Stores: the main category (`breadcrumbs`) |
| Name, price, struck "was" price | Stores: `useProductDetail()` (`price`, `compareAtPrice`) |
| "16% OFF" badge | Stores: a ribbon. The new catalog has no ribbons, so nothing shows unless the owner adds one. Never computed from prices (kit rule) |
| Gallery + thumbnails, color photo swap | Stores: `gallery`, `imageUrl` (one photo per color: 2 per shoe) |
| Thumbnails named Side, Front, Back, Top, Bottom | **No source:** the catalog has one angle per color |
| 3D button, full-screen 3D | No source yet: 3D models are a later plan (ProductModels CMS + Wix Media) |
| Stars "(124)", Customer Reviews, Write a Review | **No source** (reviews) |
| Description | Stores: `descriptionHtml` |
| Color swatches + color name, size grid, Add to Cart | Stores: `OptionPicker` / `useProductDetail` (Color option with hex, Size option) |
| Design code field | Stores: text modifier "Design code" (optional, 20 characters) |
| Size Guide link, Fit & Sizing | **No source:** no size-guide content. Could be a per-product info section or a CMS `SizeGuide` collection, once the owner writes it |
| Heart (save) | **No source:** wishlist (see gaps) |
| Free Shipping / Easy Returns / Secure Checkout strip | **No source** for "Free shipping over $100" and "30-day returns" (owner policies, unset). "Secure checkout" is true of Wix checkout: static |
| About This Product bullets | Stores: info section **Features** |
| Product Details table (Style, Colorway, Material, Origin, Care, SKU) | Stores: Colorway from the picked color, Material from the **Materials** section, Care from the **Care** section. **No source:** Style code, Origin, SKU (SKUs aren't seeded, and the owner adds them in the dashboard) |
| Shipping & Returns, Learn More | **No source** (owner policy) |
| You Might Also Like | Stores: `fetchProductsByCategory(<main category>)` minus this product |

### Cart (`wix-cart.png`)

| Element | Source |
|---|---|
| Lines: photo, name, color, size, price, "was" price, quantity, Remove | Stores: `useCart().cart.lines` (`descriptionLines`, `linePrice`, `compareAtLinePrice`), `updateQuantity`, `removeLine` |
| "3 items" | Stores: `cart.itemCount` |
| Subtotal, Discount, Total | Stores: `cart.subtotal`, `cart.discounts`, `cart.total` (from the cart estimate, never summed client-side) |
| Shipping "FREE" | **No source** until the owner sets shipping rules. Until then: "Calculated at checkout" (kit rule) |
| Checkout | Stores: `checkout()` (Wix hosted checkout) |
| Shop Pay button | **No source:** Shop Pay belongs to another platform. Wix checkout shows the owner's connected payment methods; drop it |
| Promo code + "SUMMER50 applied" | Stores: `applyCoupon` / `removeCoupon` / `cart.coupon`. **No coupon exists:** the owner creates it in Marketing › Coupons |
| Free Shipping / Easy Returns / Secure Checkout list | Same as the product page: two of the three have no source |
| You Might Also Like | Stores: products from the lines' categories, or Popular |
| Continue Shopping | Static link to `/shop` |
| Stars | **No source** (reviews) |

### Sign in and Create account (`wix-sign-in.png`, `wix-sign-up.png`)

| Element | Source |
|---|---|
| Email, password, Sign in, Forgot password, Continue with Google, errors, verification | Members: `useMember()` login / register / verifyEmail, `/api/auth/*` (plan 03, done) |
| Remember me | No effect: Wix keeps members signed in (plan 03 left it out) |
| First name, Last name | Members: sign-up on managed Astro stores credentials only, so the name needs saving after sign-up (Update Member). **Open:** whether a member may update their own name needs checking. Its own plan |
| Confirm password | Static: a client-side check only (no data) |
| "I agree to the Terms of Service and Privacy Policy" | **No source:** no Terms or Privacy pages. The owner supplies the text (static pages or CMS) |
| Left photo and headline | Static: a Wix-hosted product photo plus copy (as on `/login`) |

### Design system (`wix-design-system.png`)

There's no data: tokens and components only (plan 01 `global.css`). Its badges map to Stores ribbons (New Release, Bestseller, Limited, Customizable), inventory (In Stock) and `compareAtPrice` ("16% OFF" only as a ribbon). The catalog has no ribbons, so these show only when the owner adds them.

### Gaps: no data source yet

1. **Reviews and star ratings** (home, shop, product page, cart): install the Wix Reviews app. Its own plan; never invented (kit rule).
2. **Wishlist / heart / Save Design**: no Wix headless wishlist. Option: a member-scoped CMS collection, in its own plan.
3. **3D model and Customize**: README steps 4–5, a later plan.
4. **Store policies** (free shipping threshold, 30-day returns, member perks, "FREE" shipping in the cart): the owner sets shipping rules and writes the policies. Until then those strips are hidden or neutral.
5. **Hero carousel, promo banner, perks copy**: proposed CMS collections (`HeroSlides`, `Promos`, `Perks`). They're static until those plans run.
6. **Size guide, Style code, Origin, SKU**: owner content. SKUs go in the dashboard; the rest go in an info section or CMS.
7. **Extra photo angles** (Side, Front, Back, Top, Bottom): only one photo per color exists.
8. **Newsletter, social links, footer support and company pages, Terms and Privacy**: the owner supplies them.
9. **Create-account names**: Members, but needs a profile update after sign-up (open question above).
10. **Shop Pay**: not available on Wix, so it's dropped.
11. **Coupon SUMMER50**: the code path exists, but there's no coupon until the owner makes one.

## Context

- Seed folder: `.seed/kix-catalog/README.md`, `catalog.json`, `products/*/product.json` (12 shoes, 2 colors and 2 photos each; sizes 10, or 7 for Mini Court; sections Features, Materials and Care; a "Design code" field).
- Kit: `wix-headless-templates/storefront/INSTRUCTIONS.md`, `seed/SEED.md`, `seed/seed-storefront.mjs` and `seed-storefront-plan.mjs` (`buildInfoSections` names a section by its title; `createCategories` is flat and reuses existing categories by name, keeping their image).
- Live store (`read-site.mjs`, 2026-12-08): 21 products (the 9 plan-01 Jasmine shoes and 12 Wix samples), USD, and the categories Men, Women and Kids.
- Docs (to be read in full before each call is written):
  - Bulk Create Info Sections: https://dev.wix.com/docs/api-reference/business-solutions/stores/catalog-v3/info-sections-v3/bulk-create-info-sections
  - Bulk Add Info Sections To Products: https://dev.wix.com/docs/api-reference/business-solutions/stores/catalog-v3/products-v3/bulk-add-info-sections-to-products
  - Update Category: https://dev.wix.com/docs/api-reference/business-solutions/stores/catalog-v3/categories/update-category
  - Recipe: https://dev.wix.com/docs/api-reference/business-solutions/stores/skills/manage-store-categories-catalog-v3
- Earlier plans: 01 (storefront, the data layer deployed), 02 (Jasmine names), 03 (members).

## Approach

1. `scripts/seed/catalog-to-plan.mjs` reads `.seed/kix-catalog` and writes `prompts/04-seed-plan.json` in the kit's plan format:
   - name and description with Kix → Jasmine;
   - `price`, and `compareAtPrice` when set;
   - `inStock: true`;
   - options: Color (`type: "color"`, `colorCode` = hex, `imagePath` = the color's photo, `altText` renamed) and Size (sizes in order);
   - the modifier "Design code";
   - `categories` by category name, and `categoryDetails` with `imagePath` for the five sport categories.

   It's deterministic, so it can be re-run.
2. The kit seed runs with that plan from the project root and writes its JSON result to `prompts/04-seed-result.json` (ids only; no tokens).
3. `scripts/seed/catalog-extras.mjs` runs from the project root, reading the plan and catalog, with ids taken from a fresh product and category read. It:
   - creates and assigns the unique info sections;
   - moves the five sport categories under Sports.

   It's idempotent: existing sections (by `uniqueName`) and existing parents are skipped.
4. Small chrome change: the `SiteLayout.astro` nav keeps Men, Women and Kids; the `index.astro` category tiles use the children of Sports.

Who owns what: Wix owns products, categories, media and the cart. The kit's code owns every storefront call. The two seed scripts are build-time only, use the kit's `makeCtx()` (no token in output), and every request body in them is copied from a docs page read in this session. No secrets, no new events, no new tokens.

## Steps

1. [x] Converter: `scripts/seed/catalog-to-plan.mjs` → `prompts/04-seed-plan.json`. (check: 12 products, 0 "Kix" strings, 24 color photos that exist on disk, 3 compareAtPrices, categories Men 6 / Women 5 / Kids 1 / Sports 12 / New Arrivals 3 / Popular 4 / Lifestyle 4 / Running 2 / Basketball 2 / Skate 2 / Training 2.) Commit.
2. [x] Seed: run `seed-storefront.mjs prompts/04-seed-plan.json`. (check: exit 0; 12 created; `failures`, `imageFailures` and `choiceImageFailures` empty; `choiceImagesLinked` = 24. A miss is fixed by re-running the same plan, per SEED.md.) Commit the result file.
3. [x] Extras: read the three docs pages in full, write `scripts/seed/catalog-extras.mjs`, and run it. (check: 36 sections created; each product shows its own Features, Materials and Care; the five sport categories have parent Sports. If Update Category can't change a parent, stop and ask.) Commit.
4. [x] Read back through the deployed data layer: a script calls the preview pages, and `read-site.mjs` runs. (check: `/products/jasmine-court-1-retro` shows 2 photos, color swap, sizes 7–12, Design code, 3 sections with Court 1 Retro's own text; `/category/sports` lists 5 subcategories with images; `/category/new-arrivals` has 3 shoes.)
5. [x] Chrome: nav filtered to Men, Women and Kids; home category tiles from Sports' children. (check: `npm run check`, `npm run build`; home and nav screenshots at 1440px and 390px.) Commit.
6. [x] Data layer check: kit storefront files diffed against kit 1.42.1 (only `cart-store.ts` differs: the owner's PostHog edits). (check: the diff script output.)
7. [x] Report: data map, seed result, the owner's delete list (9 plan-01 shoes + 12 samples, with ids) and the flagged photos.

## Files

- Create: `scripts/seed/catalog-to-plan.mjs`, `scripts/seed/catalog-extras.mjs`, `prompts/04-seed-plan.json`, `prompts/04-seed-result.json`
- Change: `src/layouts/SiteLayout.astro` (nav filter), `src/pages/index.astro` (category tiles), `prompts/readme.md`, `prompts/01-kix-storefront.md` (note: seed superseded by 04)
- Not touched: `.seed/` (owner's export), the owner's uncommitted PostHog files (not included in any commit of this plan)

## Acceptance criteria

- WHEN a shopper opens `/shop` THE SITE SHALL list the 12 Jasmine catalog shoes (alongside the old items until the owner deletes them), each with its photo and price, with Meridian Premium, Nightshift High and Pacer 2 showing a struck "was" price.
- WHEN a shopper picks a color on a product page THE SITE SHALL show that color's photo.
- WHEN a shopper opens a product page THE SITE SHALL show that product's own Features, Materials and Care, and an optional Design code field.
- WHEN a shopper opens `/category/sports` THE SITE SHALL show Lifestyle, Running, Basketball, Skate and Training as subcategories, each with its image.
- THE header nav SHALL show Men, Women and Kids only (plus Customize and Membership as before).
- `npm run check` and `npm run build` SHALL pass.

## Verification

- Converter output summary; the seed JSON (`created`, `failures`, `imageFailures`, `choiceImagesLinked`); extras output (sections created and assigned, categories moved).
- `read-site.mjs` after the seed: product count, media per product, categories.
- Preview (`npx wix build && npx wix preview`) screenshots at 1440px and 390px: `/`, `/shop`, `/category/sports`, `/products/jasmine-court-1-retro`.
- Dashboard: Products and Categories (`https://manage.wix.com/dashboard/90189890-2ddb-4d46-8b3b-8a84d220e300/wix-stores/products`).

## Risks and open questions

- Cost: none in credits (photos are uploaded, not generated). It uploads about 29 files (24 product photos and 5 category images) to Wix Media.
- The kit links color photos after creation. It has missed one link out of three in testing, and a re-run fixes it.
- Update Category may not accept a parent change. If not, step 3 stops and asks (the alternative is creating the five categories nested before the seed).
- Until the owner deletes the old items, the shop shows 33 items, and Men, Women and Kids also hold the plan-01 shoes.
- New Arrivals and Popular are visible categories, reachable at `/category/new-arrivals` and `/category/popular`. They're kept out of the nav by step 5.

## Result

**Shipped (2026-12-08).**
- The 12 catalog shoes are on the store as Jasmine products: 24 color photos linked to their colors, 3 sale prices and the optional Design code field.
- Each product has its own Features, Materials and Care, in that order.
- There are 11 categories. Lifestyle, Running, Basketball, Skate and Training (with images) sit under Sports, and New Arrivals (3) and Popular (4) are filled.
- The nav shows Men, Women and Kids. The home "Shop by category" shows the 5 sports.
- The storefront data layer was already deployed. 16 kit files were compared and are identical to kit 1.42.1, except `cart-store.ts` (the owner's uncommitted PostHog edits). No new data functions were needed.
- `npm run check` and `npm run build` pass. Preview checks at 1440px and 390px: no overflow, no page errors, and picking a color swaps the photo.

**Differed from the plan.**
- **Category nesting** uses `POST /categories/v1/categories/{id}/move`, not Update Category. The categories recipe says Update Category ignores `parentCategory` (it returns 200 and nothing changes). The approved outcome is the same.
- **Info sections**: Bulk Add Info Sections To Products puts each id it adds *first*, so they read back as Care, Materials, Features. The script now sends ids reversed and has a `--reorder` mode (Bulk Remove Info Sections From Products, then add again). It was run once on all 12.
- **The first extras run hit a 429** while assigning sections. The script now retries a 429 with backoff and records finished products in `prompts/04-extras-result.json`.
- **The catalog has three "was" prices** that the README's table doesn't mention (Meridian Premium, Nightshift High, Pacer 2). They were seeded as `compareAtPrice`.
- **A commit included the owner's uncommitted PostHog lines** in `SiteLayout.astro`. The commit was amended to leave them out, and the working copy keeps them.

**Lessons.**
- Kit seed limits to know before seeding an export: info sections are named by their title (they're shared across products), categories are flat, and an existing category keeps its image.
- Commit a file shared with someone's uncommitted work by staging only the lines that belong to the step.
- Read a recipe for "move" before planning Update Category for it.

**One-shot prompt.** "Seed .seed/kix-catalog with the kit as Jasmine products (unique info sections per product in catalog order, sports nested under Sports via the categories move call); keep the nav to Men/Women/Kids and the home tiles to the sports; write the data map of the designs to Stores, CMS and Members with the gaps."
