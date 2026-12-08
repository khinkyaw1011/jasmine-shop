# 09 · 3D view on the product page (React Three Fiber), with viewer tracking and error reporting

Status: done

Request: "Turn on the 3D view on the product page, using the attached design. The 3D button and the 3D View thumbnail should open a React Three Fiber viewer that loads the shoe's model from Wix in the color the shopper picked, and show the photos if 3D can't load. Track viewer use with the PostHog instrument product analytics skill and report 3D errors with the instrument error tracking skill."

Design: no image came with the request. As you chose, the design is `wix-details.png`: the 3D button on the photo and the 3D thumbnail, with the viewer in the main photo's box.

## Goal

On a product page, the 3D button and the 3D thumbnail (disabled since plan 07) now work. Either one turns the main photo box into a 3D view of the shoe:
- the model comes from Wix Media, read through the `ProductModels` CMS row (plan 08);
- it's recolored to the colorway the shopper picked;
- it follows a color change live, and the shopper can drag to turn it and pinch or scroll to zoom.

"Photos" returns to the gallery. If 3D can't load (no WebGL, a network or parse error, or a timeout), the box goes back to the photos with a short note. The error goes to PostHog error tracking, and viewer use goes to PostHog product analytics.

## Out of scope

- Customize (the header item) and per-zone color picking: a later plan.
- New or changed models (Tripo Studio work from `models/raw/` is yours).
- AR and any 3D on the home or explore pages.

## Decisions

- Decision: **the viewer sits in the main photo's box** (your choice):
  - the 3D thumbnail shows as selected;
  - the arrows and the full-screen button hide in 3D mode;
  - a "Photos" button (bottom-center, where the 3D button was) returns to the gallery;
  - a photo thumbnail also returns to it.

  On phones the box keeps its `32vh` band, so the buy button stays in the first screen (plan 07).
- Decision: **3D only where a model exists**. `[slug].astro` reads the product's `ProductModels` row on the server (`getItemById` from the kit's `src/wix/cms/items.ts`, row id = product id), guarded. With a row, the 3D controls are enabled. Without one (the 9 older shoes and the samples), they stay disabled with "Coming soon", as now.
- Decision: **packages**: `three`, `@react-three/fiber@8` and `@react-three/drei@9`. Fiber 9 needs React 19, and the project is on React 18.3.1.
  - The viewer is a `React.lazy` chunk, loaded on the first 3D click, so photo-only visits download no 3D code.
  - The 3D packages go into `vite.optimizeDeps.include` (Known gotchas).
- Decision: **loading**: drei's `useGLTF` with `MeshoptDecoder` (the catalog GLBs use `EXT_meshopt_compression`, Known gotchas, plan 08).
- Decision: **framing**:
  - apply the row's `rotateYDegrees`;
  - fit the camera to the model's bounding box myself (drei `Bounds` misframes, Known gotchas);
  - `OrbitControls` for drag to rotate and zoom within limits, with no pan and no auto-rotate.
- Decision: **color**:
  - each mesh's `node` maps to its `zone` (row `parts`), and the zone's hex comes from the preset whose `choiceId` is the picked Color choice;
  - with no color picked yet, it uses the preset of the model's `madeFromColor`;
  - each mesh gets its own cloned material, so recoloring one product never touches the cached original.

  The README says the neutral shading is baked in, so the hex is set straight on `material.color`. I check the result against the product photo, and if two-tone parts turn gray, I normalize the texture locally (Known gotchas).
- Decision: **the fallback goes to the photos**: an error boundary around the canvas, the loader's error, a WebGL support check before mounting, and a 20-second timeout. Any of them returns to the photo gallery with the note "3D view isn't available right now — showing photos." Each failure is reported once per open.
- Decision: **tracking with the project's PostHog setup**. As before, the "instrument product analytics" and "instrument error tracking" skills aren't installed here. I follow the in-project wizard skill (`.posthog/…/integration-astro-hybrid`) and its existing helpers: `track()` for events and `captureError()` for exceptions (PostHog `captureException`). Guarded, no PII.
  - `viewer_opened`: `product_id`, `product_slug`, `trigger` (`button` | `thumbnail`), `color` (the choice name).
  - `viewer_loaded`: `load_ms`, `model_bytes`.
  - `viewer_interacted`: once per open, on the first rotate or zoom.
  - `viewer_color_changed`: `color`, sent while the viewer is open.
  - `viewer_closed`: `duration_ms`, `interacted`.
  - `viewer_failed`: `reason` (`no_webgl` | `load_error` | `timeout` | `render_error`).
  - Errors go to `captureError(error, { product_slug, model_url, stage })`, with the real `Error` and its stack. All six events are added to `.posthog-events.json`.

## Context

- Plan 07 (the gallery and the disabled 3D controls), plan 08 (`ProductModels`, Wix Media URLs, the meshopt finding).
- Known gotchas: 3D models and materials, catalog GLBs, 3D tooling and framing.
- `src/lib/analytics.ts` (`track`, `captureError`) and the in-project PostHog skill.

## Steps

1. [x] **Packages**: `three`, `@react-three/fiber@8`, `@react-three/drei@9`, and `optimizeDeps`. (check: `npm run check`, `npm run build`.) Commit.
2. [x] **Model data**: the `ProductModels` row in `[slug].astro` as a `model` prop; 3D controls enabled only with a model. (check: `npm run check`.) Commit.
3. [x] **Viewer**: `src/components/storefront/ShoeViewer.tsx` (lazy) with loading, framing, recolor, controls and the fallback paths. (check: `npm run check`, `npm run build`; the viewer chunk is separate from the product page chunk.) Commit.
4. [x] **Wire-up**: the 3D button and thumbnail open it, Photos and a thumbnail close it, and the picked color syncs live. (check: `npm run check`.) Commit.
5. [x] **Tracking and errors**: the 6 events, `captureError`, and `.posthog-events.json`. (check: `npm run check`.) Commit.
6. [x] **Verify on the preview** (Playwright, Chrome with WebGL):
   - open by the button and by the thumbnail;
   - the shoe renders, compared with the photo in screenshots of both colorways;
   - picking the other color recolors it;
   - drag rotates;
   - Photos returns;
   - with the model request blocked, the photos come back with the note, plus `viewer_failed` and a `$exception`;
   - the event payloads and PostHog statuses;
   - no 3D chunk is requested before the click;
   - screenshots at 1440px and 390px.
7. [x] **Close out**: Result, Status done, readme.

## Files

- Create: `src/components/storefront/ShoeViewer.tsx`.
- Change: `package.json`/lock, `astro.config.mjs` (+ `astro.local.config.mjs`, `optimizeDeps`), `src/pages/products/[slug].astro`, `src/components/storefront/ProductDetailView.tsx`, `.posthog-events.json`, `prompts/readme.md`.

## Acceptance criteria

- WHEN a shopper clicks 3D or the 3D thumbnail on a shoe with a model THE photo box SHALL show the shoe in 3D, in the picked colorway (or the model's own colorway when none is picked), turnable by drag.
- WHEN they pick another color THE model SHALL recolor without reloading.
- WHEN 3D can't load THE box SHALL return to the photos with a short note, and the error SHALL reach PostHog error tracking.
- WHEN a product has no model THE 3D controls SHALL stay disabled.
- Viewer use SHALL send the 6 events (no PII). The 3D code SHALL load only after a 3D click. `npm run check` and `npm run build` pass.

## Verification

- Playwright evidence above, with screenshots of the 3D view in both colorways beside the photos.
- PostHog: the events in Activity, and the exception in Error tracking (you check these).

## Risks and open questions

- Headless Chrome renders WebGL in software (SwiftShader), which is slower than a real GPU. Load times in the test aren't what shoppers will see.
- Three colorways lose their accent in 3D (README known limits), so they'll look plainer than their photos.
- The bundle grows by about 250 KB gzip (three, fiber, drei), but only in the lazy chunk.
- No credits or money are spent.

## Result

Done on 2026-12-08.

- **The 3D view works** on the 12 shoes with a `ProductModels` row. The 3D button and the 3D thumbnail open a React Three Fiber viewer in the photo box. The 9 older shoes keep the controls disabled with "Coming soon".
  - While it's open, the arrows and the full-screen button hide, and the 3D thumbnail shows as selected. **Photos** or a photo thumbnail return to the gallery.
- **Color**: it opens in the picked colorway, or the model's own when none is picked, and recolors live on a color pick without reloading. Checked on Circuit Trainer: Cloud White and Coral Glow match their photos.
- **Code split**: `ShoeViewer` is its own chunk (924 KB before compression). It's requested only after the first 3D click, and no three.js code is in the page chunks.
- **Fallback**: with the model request blocked, the box goes back to the photos with "3D view isn't available right now — showing photos.", and `viewer_failed {reason: load_error}` and a `$exception` are sent (with `stage`, `product_slug` and `model_url`).
- **Tracking**: `viewer_opened` (`trigger` button or thumbnail), `viewer_loaded` (948 ms first load in software WebGL, 91 ms cached), `viewer_interacted` (once), `viewer_color_changed`, `viewer_closed` (`duration_ms`, `interacted`; a beacon on leaving the page) and `viewer_failed`. Every PostHog POST returned 200, with no page errors.
- **Phones**: at 390px the viewer keeps the 32vh band, and Add to Cart starts at y=781 of 844 with no overflow.
- Lesson: headless Chrome renders WebGL with `--use-angle=swiftshader --enable-unsafe-swiftshader`, which makes the 3D view testable in Playwright.
