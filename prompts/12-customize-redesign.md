# 12 · Customize redesign to match the screenshot

Status: done

Request: "i hav't customize color" with a screenshot of the old site's Customize. You chose "Match the screenshot". Plan 11 is paused at step 1 until this is done.

Design (the screenshot, from the earlier KIX site):
- The buy column stays: name, price and Color.
- The Color row gains a third swatch, **Your design** (a pie of the design's colors), and its legend reads "Color: Your design (JS1-0A30)".
- Below it sits a **Customize card**:
  - the title and a close X;
  - "Starting from Team Red / White. Pick a part, then its color.";
  - chips for the parts: Upper, Sole, Laces, Accent, each with a dot of its current color;
  - "Laces: Original";
  - one grid of 17 swatches, the first being the colorway's own color;
  - "Design code JS1-0A30" with Reset;
  - "Sign in to save", and "Saved designs live in your Jasmine account."

## Goal

Customize looks and works like the screenshot. Since plan 10, the panel replaced the buy column with one row of swatches per labelled part. Now it's a compact card under Color, with one chip per part and one shared swatch grid. The **Your design** swatch opens 3D and Customize in one click, so Customize is easy to find. The design code shows live and describes the design by itself.

## Decisions

- Decision: **parts are the model's zones** (Upper, Sole, Laces, Accent; each shoe shows only the zones it has: 2 to 4), as in the screenshot. This replaces plan 10's per-label rows (3 to 7). Each zone recolors all its meshes.
- Decision: **one grid of 17 swatches**: first the zone's own color in the picked colorway ("Original"), then 16 named colors in the screenshot's order (off-white, sand, gray, black, red, orange, lime, green, teal, blue, navy, purple, pink, coral, tan, brown; the dark red in the screenshot is that shoe's Original), with the design system's values where it has them. The custom color picker goes, since the screenshot has none and a code can't describe it.
- Decision: **the design code describes the design by itself**: `JS` + the colorway's number + `-` + one character per zone (Upper, Sole, Laces, Accent order; `0` = Original, `1`–`G` = the 16 colors). For example, `JS1-0A30` means: colorway 1, Upper original, Sole color 10, Laces color 3, Accent original. It fits the 20-character Design code field.
  - Anyone can add a design to the cart, signed in or not, with no save needed.
  - The owner can read any code back (the cart, the thank-you page and My orders will show its swatches; plan 11).
  - `SavedDesigns` keeps storing named designs for signed-in shoppers, now with the code.
- Decision: **Your design swatch**: shown on shoes with a model.
  - Clicking it opens 3D and Customize.
  - While customizing it's selected, and it shows the design's colors as a pie. Picking a stock color starts the design again from that colorway, keeping the parts already changed.
  - The close X (and Photos) ends customizing, and the shoe shows the picked colorway again. The draft is kept, so the swatch resumes it.
  - The Customize button by Photos stays as a second way in.
- Decision: **save and open again** behave as in plan 10 (name, Save, Save as new, the sign-in round trip, My designs, `?design=`), now inside the card. The breadcrumb's "/ Customize" stays.
- Decision: **tracking** stays (`customize_opened` gains `source: swatch`; `part_color_changed` sends `part` as the zone and `swatch` as `original` or `palette`).

## Steps

1. [x] **Model**: zones, the 17-color palette, and code encode/decode in `customize-parts.ts` (plus stored designs). (check: a node script over the 12 models round-trips codes.) Commit.
2. [x] **Card and swatch**: the new Customize card under Color, the Your design swatch in the color row, and the buy column kept. (check: `npm run check`, `npm run build`.) Commit.
3. [x] **Verify** on the preview at 1440px and 390px against the screenshot: chips, swatches, live code, Reset, close, the Your design swatch opening 3D, the signed-out save round trip, and the events.
4. [x] **Close out**: Result, Status done, readme. Update plan 11's design code decisions (deterministic code, no save needed), then resume plan 11.

## Files

- Change: `customize-parts.ts`, `CustomizePanel.tsx`, `ProductDetailView.tsx`, `OptionPicker.tsx` (a slot for the extra swatch and the legend), `saved-designs.ts`, `MyDesigns.tsx`, `prompts/10-customize.md` (pointer), `prompts/11-cart-checkout-orders.md`, `prompts/readme.md`.

## Acceptance criteria

- WHEN a shopper clicks Your design THE product page SHALL show the shoe in 3D, with the Customize card under Color and the buy column still visible.
- WHEN they pick a part chip and a swatch THE shoe SHALL recolor that part, and the design code SHALL update.
- THE design code SHALL decode back to the same colors.
- `npm run check` and `npm run build` pass.

## Risks and open questions

- Saved designs from plan 10 used part labels. None exist yet, since no member could sign in to save, so the stored format changes with no migration.
- Signed-in save is still untested (plan 10).

## Result

Done on 2026-12-08. Verified in Chrome on the local dev server (`npm run dev`), with the same code as the preview build. `npm run check` and `npm run build` pass.

- **Your design swatch**: the third swatch in the Color row opens 3D and the Customize card in one click. The legend reads "Color: Your design (JS1-04A0)", and the swatch shows the design's colors as a pie.
- **The card** sits under Color, with the buy column (Size, Add to Cart) still visible:
  - chips for the zones the shoe has (Court 1 Retro: Upper, Sole, Laces, Accent; 2 to 4 per shoe);
  - 17 swatches (Original first);
  - the live design code with Reset;
  - Sign in to save.
  - Picking Laces → Blue and Sole → Black recolored the 3D shoe and gave `JS1-04A0`.
  - Switching to the Black / Sail colorway kept the picks (`JS2-04A0`). Reset and the close X work.
- **Codes**: on all 12 shoes, 720 random designs round-trip through the code with the same colors. The longest code is 8 characters.
- **Phones**: at 390px the 3D band stays pinned under the header while customizing (the thumbnails hide), so the shoe stays in view beside the swatches. No overflow.
- **Signed out**: Sign in to save keeps the design across sign-in (`JS2-0060` came back, with its colorway selected).
- **Saving**: `SavedDesigns` gained a `designCode` field (script, "Add a Field to Existing Collection"). Signed-in save is still untested (no member account).
- **Events**: `customize_opened {source: swatch}`, `viewer_opened {trigger: swatch}`, and `part_color_changed {part: laces, swatch: palette}`.
- Lesson: a code that describes the design by itself needs no database lookup. Anyone can buy a design without saving it, and the owner can read any order.
- One-pass prompt: "On the product page, add a Your design swatch after the colors that opens 3D with a Customize card under Color: zone chips, 17 swatches (Original first), a live design code that encodes the design, Reset, and Sign in to save."
