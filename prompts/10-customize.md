# 10 · Customize: recolor each part in 3D, and save designs to the shopper's account

Status: done (signed-in checks pending)

> Superseded in part by plan 12: the panel is now a card under Color with zone chips, one 17-swatch grid and a self-describing design code.

Request: "When a shoe is shown in 3D on the product page, add a Customize option there where shoppers change the color of each part the model has, starting from the color they picked. Signed in shoppers can save the design to their account and open it again later. Use our design system, since there is no design for this panel."

Design: no panel design exists, so it's built from the design system sheet (`prompt-assets/wix-design-system.png`) and the site's tokens and classes (`global.css`):
- color **Selectors** (round swatches with a ring when picked);
- the secondary **Save Design** button with the bookmark icon;
- the **Customizable** badge;
- **Input Fields** for the design name;
- the breadcrumb ending in "/ Customize".

## Goal

While the shoe is in 3D (plan 09), a **Customize** button opens a panel listing every part the model has. Each part has its own color swatches, and the 3D shoe updates as the shopper picks. It starts from the colorway they picked, and **Reset** goes back to it.

A signed-in shopper can name and **save** the design to their account. Their saved designs are listed on **My account**, and each opens back on its product page in 3D with Customize open and the saved colors applied. A signed-out shopper who presses Save is sent to sign in, and comes back to the same design.

## Out of scope

- Buying the custom colors (your choice). Add to Cart still adds the stock colorway the shopper picked.
- New zones or re-split models (the known limits from plan 08 stay).
- Sharing designs with other people, or public design pages.
- Customize for shoes without a 3D model (the 9 older shoes).

## Decisions

- Decision: **"each part" is each labelled part of the model**, from the `parts` in its `ProductModels` row. Parts with the same label are one control: 4 "Lace loop" meshes, 2 "Strap tab", 2 "Strap end". That gives 3 to 7 controls per shoe, for example Circuit Trainer: Midsole and outsole, Knit upper, Laces, Heel pull tab, Lace loop, Heel stripe.
- Decision: **colors**: each part offers a row of swatches:
  - the shoe's own colors (every hex in its presets, deduplicated);
  - then a fixed set from the design system (black, white, surface, gray, primary red, success green, warning orange, info blue, sale pink);
  - then a "Custom" swatch that opens the browser's color picker.

  Picking a swatch recolors the part's meshes live, with the same per-mesh material clone as plan 09.
- Decision: **start point**: the preset of the picked Color choice (else the model's `madeFromColor`), per part, through its zone. Changing the Color choice while customizing asks nothing; it re-bases the parts the shopper hasn't touched. **Reset** returns to the picked colorway's preset.
- Decision: **where the panel sits**:
  - On md and up, the panel takes the buy column's place while customizing, with a **Done** button back to the buy column. The viewer stays on the left.
  - On phones, it sits under the 3D band, so the shoe stays in view while picking.
  - The breadcrumb gains "/ Customize" while it's open.
  - The Customize button (secondary pill, next to Photos) shows only in 3D mode, and the product name gets the **Customizable** badge when a model exists.
- Decision: **saving**: a new CMS collection **`SavedDesigns`**, created with the wix-manage "CMS Schema Management" recipe in a companion script (`scripts/seed/saved-designs.mjs`, as in plan 08).
  - Permissions: insert `SITE_MEMBER`; read, update and remove `SITE_MEMBER_AUTHOR`, so each shopper sees and changes only their own designs.
  - Fields: `title` (the design name), `productId`, `productSlug`, `productName`, `baseChoiceId` and `baseColor` (the colorway it started from), and `colors` (ARRAY of `{ part, color }` keyed by part label).
  - Writes go through the kit's `insertItem` and `updateItem` (`src/wix/cms/items.ts`) with the shopper's own session. The name defaults to "<Shoe> design", and the shopper can edit it in a design-system input.
  - Saving an opened design updates it, and **Save as new** makes a copy.
- Decision: **signed out**: Save reads "Sign in to save". It keeps the draft in `sessionStorage` and goes to `/login?returnTo=/products/<slug>?customize=1`. Back on the page, the draft is restored, and Save works.
- Decision: **opening again**:
  - **My account** gets a "My designs" section: name, shoe, swatches of its colors, **Open** and **Delete** (with a confirm).
  - Open goes to `/products/<slug>?design=<id>`, which opens 3D and Customize with that design applied.
  - A design whose shoe or parts changed opens with the parts that still exist, and a note.
- Decision: **tracking** (as in plans 05–09, no PII, with `track()` and `captureError()`):
  - `customize_opened`: `product_id`, `source` (`button` | `saved_design`);
  - `part_color_changed`: `part`, `swatch` (`own` | `palette` | `custom`);
  - `design_saved`: `parts_changed`, `is_update`;
  - `design_opened`;
  - `design_deleted`;
  - `customize_sign_in_prompted`.

  Save, load and delete failures go to `captureError` with `stage`. The events are added to `.posthog-events.json`.

## Context

- Plan 09 (the viewer this extends: material clones, zone colors, the error paths), plan 08 (`ProductModels` parts and presets), plan 03 (sign in, `returnTo`), plan 07 (the buy column and the breadcrumb).
- The kit: `useMember` (`src/hooks/members/useMember.ts`), the CMS items layer (`insertItem`, `updateItem`, `removeItem`, `queryItems`), and the account page (`AccountPage`).
- wix-manage: `references/cms/cms-schema-management.md`.

## Steps

1. [x] **Collection**: `scripts/seed/saved-designs.mjs` creates `SavedDesigns` with the permissions above. (check: GET the collection: fields and permissions as planned.) Commit.
2. [x] **Parts model**: a pure helper that turns a `ShoeModel` into part controls (merged labels → nodes, start colors from a preset) and a design into node colors. (check: `npm run check`; a node script over the 12 rows prints 3–7 parts each.) Commit.
3. [x] **Panel**: `CustomizePanel.tsx` with part rows and swatches, Reset, Done and the custom color, driving the viewer's colors live. (check: `npm run check`, `npm run build`; the panel is in the lazy 3D chunk.) Commit.
4. [x] **Save and sign in**: name field, Save, Save as new, the signed-out draft and `returnTo`. (check: `npm run check`.) Commit.
5. [x] **Open again**: "My designs" on My account, `?design=<id>` and `?customize=1` on the product page, Delete. (check: `npm run check`.) Commit.
6. [x] **Tracking**: the 6 events, `captureError`, and `.posthog-events.json`. Commit.
7. [~] **Verify on the preview** (Playwright, Chrome with WebGL, a test member account you sign in with):
   - recolor two parts and see it in the screenshot;
   - Reset;
   - signed out, Save goes to sign in and comes back with the draft;
   - save, see it in My designs, open it, and the colors match;
   - a second member can't read the first member's design (anonymous query too);
   - delete;
   - the events;
   - screenshots at 1440px and 390px.
8. [x] **Close out**: Result, Status done, readme.

## Files

- Create: `scripts/seed/saved-designs.mjs`, `src/components/storefront/customize-parts.ts`, `src/components/storefront/CustomizePanel.tsx`, `src/components/members/MyDesigns.tsx`.
- Change: `ShoeViewer.tsx` (part colors in), `ProductDetailView.tsx`, `src/pages/products/[slug].astro`, `src/pages/account.astro` (or `AccountPage`), `.posthog-events.json`, `prompts/readme.md`.

## Acceptance criteria

- WHEN a shopper opens Customize in 3D THE panel SHALL list each labelled part of the model, starting from the picked colorway.
- WHEN they pick a swatch for a part THE 3D shoe SHALL recolor that part only, without reloading.
- WHEN a signed-in shopper saves THE design SHALL be stored in `SavedDesigns`, readable only by them.
- WHEN they open it from My account THE product page SHALL show it in 3D with Customize open and the saved colors.
- WHEN a signed-out shopper saves THEY SHALL be sent to sign in and come back to the same design.
- `npm run check` and `npm run build` pass.

## Verification

- Playwright evidence above, plus the screenshots.
- Dashboard: CMS › SavedDesigns shows the test design under the test member.

## Risks and open questions

1. **Buying a custom design: decided, not in this plan** (your answer). Add to Cart adds the stock colorway. The optional "Design code" field could later carry a saved design id, if custom shoes are ever made.
2. Kit CMS writes from the browser use the visitor or member session. If member-author writes aren't allowed from the headless client, saving needs a small validated server endpoint (`templates/shared/CUSTOM_OPERATIONS.md`). Step 4 checks this first.
3. A part labelled "Upper, cage and laces" (Drill TR, Pacer 2, Tempo Run, Nightshift High) recolors as one piece, because it is one mesh.
4. Testing needs a member account. I create a throwaway test member through sign-up on the preview and give you its details to delete afterwards.
5. No credits or money are spent.

## Result

Built on 2026-12-08. Everything that doesn't need a signed-in shopper was verified on the preview. The signed-in checks are pending, because sign-up now asks for an emailed code, so I couldn't create a test member (see below).

- **Customize**: in 3D, a **Customize** button (beside Photos) opens the panel in the buy column's place, with the breadcrumb "… / Jasmine Court 1 Retro / Customize". The product name shows the **Customizable** badge when the shoe has a model.
  - It lists each labelled part: 3 to 7 per shoe, with all 12 models checked (Court 1 Retro: Midsole and outsole, Side panels and collar, Laces, Heel overlay, Perforated toe box, Toe and eyestay overlay).
  - Each part offers the shoe's own colors (named by colorway and zone, e.g. "Team Red / White accent"), the design system palette, and a custom color picker.
  - Picks recolor the 3D shoe live: blue side panels and a red sole, checked in a screenshot.
  - **Reset** returns to the picked colorway. **Done** brings back the buy column, and reopening resumes the draft.
- **Code split**: `CustomizePanel` is its own chunk, requested only on the first Customize click. The CMS code loads only on save or open.
- **Signed out**: the panel shows "Sign in to save". It keeps the draft and goes to `/login?returnTo=/products/<slug>?customize=1`, and coming back reopens 3D and Customize with the draft (the orange laces were kept).
  - `?design=<id>` while signed out shows "Sign in to open your saved design."
  - My account shows the sign-in gate and no designs.
- **Privacy**: `SavedDesigns` lets members insert, and only the author read, update or remove. An anonymous read was refused by Wix (`WDE0027`).
- **Tracking**: `customize_opened` (source button, draft or saved_design), `part_color_changed` (part, swatch), `customize_sign_in_prompted` (beacon), `design_saved`, `design_opened`, `design_deleted`. The first three were seen with every PostHog POST returning 200. The others need sign-in.
- **Phones**: at 390px the panel sits under the 3D band, with no overflow.
- **Not verified yet** (needs a member that can sign in): save, Save as new, My designs listing, Open, Delete, and a second member not seeing the first member's designs. The code paths are built and type-checked.
- Findings:
  - Sign-up now stops at an email verification code. The plan 03 reCAPTCHA block is gone. A throwaway sign-up (`jasmine.preview.test+1796699318811@example.com`) is left pending verification. You may want to delete that contact.
  - The first fallback test showed a refused read reported as an error. It's now treated as a sign-in prompt and isn't sent to error tracking.
