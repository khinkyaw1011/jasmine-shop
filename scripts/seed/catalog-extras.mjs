// Plan 04 step 3: the two parts of the catalog README the kit seed can't express. Run from the
// project root AFTER seed-storefront.mjs:
//   node scripts/seed/catalog-extras.mjs <wix-headless-templates dir> [catalogDir] [--reorder]
// (the templates dir is what `node <wix-headless-kit>/install/templates.mjs` prints)
//
// 1. Info sections with product-unique names (README step 2: Wix shares sections by name, and the
//    kit names a section after its title). Creates `<slug>-features|materials|care` and adds each
//    product's three to it. Created ids are kept in prompts/04-extras-result.json, so a re-run
//    reuses them instead of creating duplicates.
// 2. Category tree: moves Lifestyle, Running, Basketball, Skate and Training under Sports, in the
//    home design's order. Moving again is harmless (same parent, same order).
//
// Auth is the kit's makeCtx() (token minted by the Wix CLI, never printed). Every request body is
// copied from the docs page named above its call.
import { readFileSync, writeFileSync, existsSync } from "node:fs";
import { join, resolve } from "node:path";
import { pathToFileURL } from "node:url";

const [templatesDir, catalogArg] = process.argv.slice(2).filter((a) => !a.startsWith("--"));
if (!templatesDir) throw new Error("usage: node scripts/seed/catalog-extras.mjs <wix-headless-templates dir> [catalogDir]");
const seedDir = join(resolve(templatesDir), "storefront", "seed");
const { makeCtx } = await import(pathToFileURL(join(seedDir, "seed-storefront.mjs")).href);
const { mkDesc } = await import(pathToFileURL(join(seedDir, "seed-storefront-plan.mjs")).href);

const catalogDir = resolve(catalogArg ?? ".seed/kix-catalog");
const resultFile = resolve("prompts/04-extras-result.json");
const rebrand = (s) => String(s).replace(/\bKix\b/g, "Jasmine");
const STORES = { appNamespace: "@wix/stores" };
const SPORT_ORDER = ["Lifestyle", "Running", "Basketball", "Skate", "Training"]; // home design order

const ctx = makeCtx();
// Retries a 429 (rate limit) with backoff; anything else throws at once.
async function req(path, { method = "POST", body } = {}, attempt = 0) {
  const res = await fetch(`https://www.wixapis.com${path}`, {
    method,
    headers: { Authorization: `Bearer ${ctx.token}`, "wix-site-id": ctx.siteId, "Content-Type": "application/json" },
    body: body ? JSON.stringify(body) : undefined,
  });
  const json = await res.json().catch(() => ({}));
  if (res.status === 429 && attempt < 6) {
    await new Promise((r) => setTimeout(r, 2000 * 2 ** attempt));
    return req(path, { method, body }, attempt + 1);
  }
  if (!res.ok) throw new Error(`${method} ${path} -> ${res.status}: ${JSON.stringify(json).slice(0, 400)}`);
  return json;
}

const prior = existsSync(resultFile) ? JSON.parse(readFileSync(resultFile, "utf8")) : {};
const sectionIds = { ...prior.sections }; // uniqueName -> id
const productsDone = new Set(prior.productsDone ?? []); // product names whose sections are assigned
const save = () => writeFileSync(resultFile, JSON.stringify({ sections: sectionIds, productsDone: [...productsDone] }, null, 2) + "\n");
const out = { sectionsCreated: 0, sectionsReused: 0, sectionFailures: [], productsUpdated: 0, productsSkipped: 0, productFailures: [], moved: [] };

// ---- 1. info sections ---------------------------------------------------------------------------
const catalog = JSON.parse(readFileSync(join(catalogDir, "catalog.json"), "utf8"));
const wanted = catalog.products.map(({ slug }) => {
  const p = JSON.parse(readFileSync(join(catalogDir, "products", slug, "product.json"), "utf8"));
  const newSlug = slug.replace(/^kix-/, "jasmine-");
  return {
    name: rebrand(p.name),
    sections: p.infoSections.map((s) => ({
      uniqueName: `${newSlug}-${s.title.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`,
      title: s.title,
      description: mkDesc(rebrand(s.html), `${newSlug}-${s.title.toLowerCase()}`),
    })),
  };
});

const toCreate = wanted.flatMap((w) => w.sections).filter((s) => !sectionIds[s.uniqueName]);
out.sectionsReused = wanted.flatMap((w) => w.sections).length - toCreate.length;
// docs: https://dev.wix.com/docs/api-reference/business-solutions/stores/catalog-v3/info-sections-v3/bulk-create-info-sections
for (let i = 0; i < toCreate.length; i += 50) {
  const batch = toCreate.slice(i, i + 50);
  const r = await req("/stores/v3/bulk/info-sections/create", { body: { infoSections: batch, returnEntity: true } });
  for (const x of r.results ?? []) {
    const src = batch[x.itemMetadata?.originalIndex];
    const id = x.item?.id ?? x.itemMetadata?.id;
    if (x.itemMetadata?.success && id && src) {
      sectionIds[src.uniqueName] = id;
      out.sectionsCreated++;
    } else {
      out.sectionFailures.push({ uniqueName: src?.uniqueName, error: x.itemMetadata?.error?.description ?? x.itemMetadata?.error?.code ?? "unknown" });
    }
  }
}
save();

// Current ids and revisions (the seed's image attach moved the revisions on).
// docs: https://dev.wix.com/docs/api-reference/business-solutions/stores/skills/manage-store-categories-catalog-v3 (Query Products body)
async function productsByName() {
  const all = [];
  let cursor;
  do {
    const r = await req("/stores/v3/products/query", { body: { query: { cursorPaging: { limit: 100, ...(cursor ? { cursor } : {}) } } } });
    all.push(...(r.products ?? []));
    cursor = r.pagingMetadata?.cursors?.next;
  } while (cursor);
  return new Map(all.map((p) => [p.name, p]));
}
let byName = await productsByName();
const idsFor = (w) => w.sections.map((s) => sectionIds[s.uniqueName]).filter(Boolean);

// --reorder: take each product's sections off so they can go back on in order (a product that got
// them in the wrong order). docs: https://dev.wix.com/docs/api-reference/business-solutions/stores/catalog-v3/products-v3/bulk-remove-info-sections-from-products
if (process.argv.includes("--reorder")) {
  out.removed = 0;
  for (const w of wanted) {
    const p = byName.get(w.name);
    if (!p) continue;
    await req("/stores/v3/bulk/products/remove-info-sections", {
      body: { infoSectionIds: idsFor(w), products: [{ productId: p.id, revision: p.revision }], returnEntity: false },
    });
    out.removed++;
    productsDone.delete(w.name);
  }
  save();
  byName = await productsByName();
}

// One call per product: each product gets its own three sections. The call puts each id it adds
// FIRST (seen live: Features, Materials, Care read back as Care, Materials, Features), so the ids
// go in reversed to read in the catalog's order.
// docs: https://dev.wix.com/docs/api-reference/business-solutions/stores/catalog-v3/products-v3/bulk-add-info-sections-to-products
for (const w of wanted) {
  if (productsDone.has(w.name)) { out.productsSkipped++; continue; }
  const p = byName.get(w.name);
  const ids = idsFor(w);
  if (!p || ids.length !== w.sections.length) {
    out.productFailures.push({ name: w.name, error: !p ? "product not found" : "missing section ids" });
    continue;
  }
  const r = await req("/stores/v3/bulk/products/add-info-sections", {
    body: { infoSectionIds: [...ids].reverse(), products: [{ productId: p.id, revision: p.revision }], returnEntity: false },
  });
  if (r.bulkActionMetadata?.totalFailures) {
    out.productFailures.push({ name: w.name, error: JSON.stringify(r.results?.[0]?.itemMetadata?.error ?? r.results?.[0]).slice(0, 200) });
  } else {
    out.productsUpdated++;
    productsDone.add(w.name);
    save();
  }
}

// ---- 2. category tree ---------------------------------------------------------------------------
// docs: https://dev.wix.com/docs/api-reference/business-solutions/stores/skills/manage-store-categories-catalog-v3 (step 1, step 4 "Reorder or move")
const tree = await req("/categories/v1/categories/query", {
  body: { treeReference: STORES, returnNonVisibleCategories: true, fields: ["BREADCRUMBS_INFO"], query: { cursorPaging: { limit: 1000 } } },
});
const cats = tree.categories ?? [];
const sports = cats.filter((c) => c.name === "Sports" && !c.parentCategory?.id);
if (sports.length !== 1) throw new Error(`expected one top-level Sports category, found ${sports.length}`);
for (const name of SPORT_ORDER) {
  const matches = cats.filter((c) => c.name === name && (!c.parentCategory?.id || c.parentCategory.id === sports[0].id));
  if (matches.length !== 1) throw new Error(`expected one ${name} category at the top level or under Sports, found ${matches.length}`);
  const r = await req(`/categories/v1/categories/${matches[0].id}/move`, {
    body: { treeReference: STORES, parentCategoryId: sports[0].id, position: "LAST" },
  });
  out.moved.push({ name, siblingsAfterMove: r.categoriesAfterMove?.length ?? null });
}

console.log(JSON.stringify(out, null, 1));
