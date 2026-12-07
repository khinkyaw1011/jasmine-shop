# 02 · Rebrand the storefront from KIX to Jasmine

Status: approved

Builds on plan 01 (`01-kix-storefront.md`): same pages, components and design tokens. Only the brand name changes.

## Goal

Every place a shopper sees the brand says Jasmine instead of KIX: the logo wordmark, nav, page titles, home and about copy, footer, and the product names in the Wix store.

## Out of scope

- Colors, type, layout and components stay exactly as plan 01 built them.
- The new home page from a design (waiting on the design image; it becomes plan 03).
- The project folder name (`jasmine`) and the Wix dashboard site name ("Jasmine"), which shoppers don't see.
- The 12 Wix sample products (owner removes them in the dashboard if wanted).

## Decisions

- **Spelling:** the name is written "Jasmine" (title case) everywhere: wordmark, copy, Wix business name (owner, 2026-12-07; replaces an earlier all-caps JASMINE).
- **Wordmark:** same heavy italic capitals as the KIX mark (`.wordmark`), reading `Jasmine`. Header size reduced so it fits next to the cart and menu buttons at 390px; footer and brand-strip sizes reduced to fit their columns.
- **Products:** the 9 store products are renamed `Kix …` → `Jasmine …` (for example "Jasmine Stride 1 Retro"), and their slugs follow (`/products/jasmine-stride-1-retro`). Old `/products/kix-…` links stop working; the site isn't released yet, so no shopper has them.
- **Copy:** "KIX" → "Jasmine" in UI copy; "KIX sneakers" → "Jasmine sneakers"; "The KIX lineup" → "The Jasmine lineup"; footer `© {year} Jasmine`. Tagline "Timeless style. Reimagined for today" is unchanged.
- **Wix category text:** the Kids description "KIX classics sized for kids…" → "Jasmine classics sized for kids…".
- **Seed plan** (`01-seed-plan.json`): product names and the Kids description updated too. The seed is idempotent **by name**, so a re-run with the old names would create 9 duplicate "Kix" products.
- **Code comments** that say KIX (layout header comment, `global.css` heading) are updated so the code doesn't contradict the brand.

## Context

- Brand mentions in code (19): `src/layouts/SiteLayout.astro` (6), `src/pages/index.astro` (5), `src/pages/about.astro` (4), `src/styles/global.css` (2), `src/pages/404.astro` (1), `src/pages/shop.astro` (1).
- Product renames go through Update Product (wix-manage `stores/update-product-with-options.md`): `PATCH /stores/v3/products/{id}` with the current `revision`; confirm the `name` and `slug` fields there and in Wix docs before writing the call.
- Category description goes through the categories recipe (wix-manage `stores/manage-store-categories-catalog-v3.md`).
- Local dev: `npm run dev` (astro.local.config.mjs). Preview: `npx wix build && npx wix preview`.

## Steps

1. [x] **Code rebrand:** replace KIX in the 6 files; resize the wordmark for the header, footer and brand strip. Check: `npm run check`, `npm run build`, and grep finds no `KIX`/`Kix` in `src/`. Commit.
2. [x] **Seed plan:** rename the 9 products and the Kids description in `prompts/01-seed-plan.json`; validate offline with `validateProducts`. Commit.
3. [x] **Store data:** rename the 9 products (name + slug) and update the Kids category description in Wix; read them back. Check: 9 products named `Jasmine …`, none named `Kix …`, product count still 21.
4. [x] **Visual check:** preview build; screenshots of home, shop, Men and a product page at 1440px and 390px; no sideways scroll; header wordmark fits at 390px; add-to-cart opens the drawer with the renamed product.
5. [ ] **Release** with everything else (one release at the end, as agreed), after plan 03 or when the owner asks.

## Files

- `src/layouts/SiteLayout.astro`, `src/pages/index.astro`, `src/pages/about.astro`, `src/pages/404.astro`, `src/pages/shop.astro`, `src/styles/global.css`
- `prompts/01-seed-plan.json`
- Wix store data: 9 products, 1 category (not files)

## Acceptance criteria

- No `KIX` or `Kix` in `src/` or in any shopper-visible page.
- The header shows `Jasmine` in the italic wordmark at 1440px and 390px without wrapping or overlapping the cart/menu buttons.
- Product pages live at `/products/jasmine-…`; product cards, the cart drawer and checkout show `Jasmine …` names.
- `npm run check` and `npm run build` pass.

## Verification

- `npm run check`, `npm run build` output.
- `grep -rn "KIX\|Kix" src/` returns nothing.
- Store read-back listing the 9 names and slugs.
- Screenshots at 1440px and 390px of home, shop, Men and a product page, plus the cart drawer.

## Risks and open questions

- A 7-letter heavy italic wordmark is much wider than KIX; on small phones it may need a smaller size than the design sheet's.
- Renaming slugs breaks any `/products/kix-…` link shared from the preview.

## Result

_To be filled in at close-out._
