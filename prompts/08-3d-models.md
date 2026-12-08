# 08 · 3D models in Wix Media and the ProductModels CMS collection

Status: done

Request:
- "The kix catalogs in the seed folder has an optimized 3D model and color data for every product. upload each model to wix Media and save it in a ProductModel CMS collection with its product, its parts and its color presets, following the catalogs's README and using the wix manage skill."
- "load the first model from its wix link in a browser before doing the rest."

## Goal

Each of the 12 shoes' optimized `model.glb` is in the site's Wix Media. One CMS row per product (row id = the Wix Stores product id) holds:
- the model's Media URL;
- its parts (mesh node → zone, with a readable label);
- its color presets, keyed by the product's real Color `choiceId`.

A later 3D viewer (the disabled 3D button and thumbnail from plan 07, and Customize) can then load a shoe and recolor it to match the picked color from Wix data alone. The first model is proven to load from its Wix link in a browser before the other 11 are uploaded.

## Out of scope

- The 3D viewer itself, and turning on the 3D button, thumbnail or Customize: a later plan.
- Changing the models (no re-optimizing, no Draco). The README says they're ready as they are.
- Showing the collection anywhere on the site yet.

## Decisions

- Decision: **follow README steps 4–5**:
  - upload each `model.glb` to Wix Media and keep its file URL;
  - one row per product with `modelUrl`, `parts` (keeping `node` from `mesh`, and `zone`) and `presets` (each `color` name replaced by that color choice's new `choiceId`).
- Decision: **how the upload is done**: with the wix-manage recipe "Upload Media to Wix", path "Upload a File That Is Not at a URL":
  - `POST /site-media/v1/files/generate-upload-url` with `mimeType: "model/gltf-binary"` and `fileName: "<jasmine-slug>.glb"`;
  - then `PUT` the raw bytes. Every model is under 10 MB, so no resumable upload is needed.
  - I check the stored file's type and URL, as the recipe says, before using it.
- Decision: **the first model gates the rest**, as you asked:
  - upload Circuit Trainer only, the first in the catalog;
  - load it from its Wix URL in a real browser (Chrome through Playwright) with three.js's `GLTFLoader`;
  - check the CORS headers, the mesh names against `parts`, and a rendered screenshot.

  Only then are the other 11 uploaded.
- Decision: **the collection** is created with the wix-manage recipe "CMS Schema Management" (`POST /wix-data/v2/collections`). It has public read (`read: ANYONE`, the rest `ADMIN`), because the storefront's visitor client reads it. Its fields:
  - `title` (TEXT, the product name, display field);
  - `productSlug` (TEXT);
  - `modelUrl` (URL), `modelFileId` (TEXT), `modelBytes` (NUMBER);
  - `madeFromColor` (TEXT), `rotateYDegrees` (NUMBER), `zones` (ARRAY_STRING);
  - `parts` (ARRAY of `{ node, zone, label }`);
  - `presets` (ARRAY of `{ choiceId, color, zones: { upper, sole, laces?, accent? } }`). The color name is kept beside its id, for people reading the dashboard.

  `ARRAY` is a documented Wix Data type (Create Data Collection reference).
- Decision: **"with its product"**: the row's `_id` is the Stores product id (README step 5), plus `productSlug` and `title`. A CMS `REFERENCE` can't point at Stores catalog v3 products, so the id is the link.
- Decision: **rows are written with Save Data Item** (`POST /wix-data/v2/items/save`, upsert by the custom `dataItem.id`). A rerun updates rows instead of failing or duplicating. Choice ids come from Get Product (`GET /stores/v3/products/{id}`, `options[].choicesSettings.choices[]`). Product ids come from `prompts/04-seed-result.json`.
- Decision: **a companion script** `scripts/seed/catalog-models.mjs`, as in plan 04. The kit's CMS seed has no `ARRAY` or `OBJECT` type and no custom ids.
  - Auth is the kit's `makeCtx()` (the token is never printed), with retry on 429.
  - Progress goes to `prompts/08-models-result.json`, so an uploaded model is never uploaded twice.
  - Modes: `--only <slug>` (upload one), `--upload` (the rest), `--collection` (schema plus rows).
- Default: files go to the Media root with a readable name (`jasmine-pacer-2.glb`).

- Decision: **the collection id is `ProductModels`**, as you chose. It matches the README, so a viewer built for the old site reads it unchanged.

## Context

- `.seed/kix-catalog/README.md` (steps 4–5, model fields, known limits) and `products/*/product.json` (`model` blocks).
- wix-manage: `references/media/upload-media-to-wix.md`, `references/cms/cms-schema-management.md`, `references/cms/cms-data-items-crud.md`.
- Docs read: Insert Data Item (custom `dataItem.id`), Save Data Item (`/wix-data/v2/items/save`), Create Data Collection (field types incl. `ARRAY`), Get Product v3 (`/stores/v3/products/{productId}`).
- Plan 04 (product ids, `makeCtx` pattern), plan 07 (the disabled 3D controls this feeds).

## Steps

1. [x] **Script and first upload**: `catalog-models.mjs --only jasmine-circuit-trainer`. (check: the response's `mediaType` and URL are a stored model, not text; `operationStatus` is READY.) Commit.
2. [x] **Load it in a browser**: Playwright and Chrome, three.js `GLTFLoader` from its Wix URL. (check: a 200 with CORS allowing the site's origin; the loaded mesh names equal the README parts; a screenshot of the rendered shoe.) **Stop here if it fails.**
3. [x] **Upload the other 11** (`--upload`). (check: 12 entries in the result file, each READY with its URL.) Commit.
4. [ ] **Collection and rows** (`--collection`). (check: the collection exists with public read; a query returns 12 rows; each row's preset `choiceId`s are exactly the product's Color choice ids; each `parts` count matches the README.) Commit.
5. [ ] **Verify the read path**: query the collection anonymously through the site's visitor client on the preview, as the viewer will. (check: 12 rows.)
6. [ ] **Close out**: Result, Status done, readme.

## Files

- Create: `scripts/seed/catalog-models.mjs`, `prompts/08-models-result.json`.
- Change: `prompts/readme.md`.

## Acceptance criteria

- WHEN the first model's Wix URL is loaded in a browser THE three.js loader SHALL parse it, showing the README's parts, before any other model is uploaded.
- THE site's Wix Media SHALL hold the 12 models.
- `ProductModels` SHALL have 12 rows, one per Jasmine product id, each with `modelUrl`, `parts` and `presets` keyed by the product's real Color choice ids, readable by anyone.

## Verification

- Script output (JSON) after each mode, the browser load result and its screenshot, and the anonymous read count.
- Dashboard: Media Manager (12 `.glb` files) and CMS › ProductModels.

## Risks and open questions

- Wix Media may store a `.glb` as a document with a different host or type. Step 2 exists to catch that before the other 11 uploads.
- Pacer 2 is 4.53 MB, near the old site's 5 MB limit (README), but within the 10 MB direct upload.
- The known limits carry over: some models have fewer zones, and 3 colorways lose their accent in 3D.
- No credits or money are spent (Media storage only).

## Result

Done on 2026-12-08.

- **Wix Media**: all 12 `model.glb` files are stored as `MODEL3D` at `https://static.wixstatic.com/3d/<id>.glb`, READY and byte-identical to the catalog files (URLs in `prompts/08-models-result.json`). They're served as `model/gltf-binary` with `Access-Control-Allow-Origin: *`.
- **The gate**: Circuit Trainer was uploaded alone first and loaded from its Wix URL in Chrome on the site's origin with three.js `GLTFLoader`. It loaded in about 1 second, with 9 meshes `tripo_part_0`–`8` matching the README's parts, and it rendered as the Cloud White shoe. Only then were the other 11 uploaded.
- **`ProductModels`**: created with public read (`read: ANYONE`, the rest `ADMIN`). It has 12 rows, each with `_id` set to the Stores product id, plus `title`, `productSlug`, `modelUrl`, `modelFileId`, `modelBytes`, `madeFromColor`, `rotateYDegrees`, `zones`, `parts` (`{ node, zone, label }`) and `presets` (`{ choiceId, color, zones }`).
  - Every preset's `choiceId` was looked up by name in the product's live Color choices (the script fails if any is missing).
  - Part counts match the README (3 to 9 per shoe).
- **Read path**: an anonymous visitor client (the site's public OAuth client, as the storefront uses) read all 12 rows with their URLs, parts and presets.
- Findings:
  - **The models use meshopt compression** (`EXT_meshopt_compression`). `GLTFLoader` needs `setMeshoptDecoder(MeshoptDecoder)` (`three/examples/jsm/libs/meshopt_decoder.module.js`). The README's "no Draco decoder" is true, but meshopt still needs a decoder. The first load failed without it, and the viewer plan must include it.
  - `PATCH displayField: "title"` answered "no changes" (WDE0075), so the collection already used `title`. The script records this as a warning, not a failure.
  - A CMS `REFERENCE` can't target Stores catalog v3 products, so the row id is the link to the product (README step 5).
- Lesson: before writing data for a viewer, load one real asset from its final URL with the real loader. Here that caught the decoder requirement before anything depended on it.
