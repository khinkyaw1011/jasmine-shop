// Plan 11: make sure every customizable shoe (the 12 with a ProductModels row) has the optional
// free-text "Design code" field (max 20 characters) that carries a saved design's code into the cart.
//   node scripts/seed/design-code-field.mjs <wix-headless-templates dir>          read and report
//   node scripts/seed/design-code-field.mjs <wix-headless-templates dir> --fix    add where missing
// Calls copied from wix-manage stores/update-product-with-options.md (Get Product; Update Product
// PATCH with id + revision; `modifiers` is a full-array overwrite, so the existing ones are carried).
// The modifier shape is the kit seed's buildModifiers (FREE_TEXT + freeTextSettings). Auth: makeCtx().
import { readFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { pathToFileURL } from "node:url";

const args = process.argv.slice(2);
const [templatesDir] = args.filter((a) => !a.startsWith("--"));
const fix = args.includes("--fix");
if (!templatesDir) throw new Error("usage: node scripts/seed/design-code-field.mjs <templates dir> [--fix]");
const { makeCtx } = await import(pathToFileURL(join(resolve(templatesDir), "storefront", "seed", "seed-storefront.mjs")).href);

const NAME = "Design code";
const ctx = makeCtx();
async function req(path, { method = "GET", body } = {}) {
  const res = await fetch(`https://www.wixapis.com${path}`, {
    method,
    headers: { Authorization: `Bearer ${ctx.token}`, "wix-site-id": ctx.siteId, "Content-Type": "application/json" },
    body: body ? JSON.stringify(body) : undefined,
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(`${method} ${path} -> ${res.status}: ${JSON.stringify(json).slice(0, 400)}`);
  return json;
}

// The 12 customizable shoes: the ProductModels rows written in plan 08.
const models = JSON.parse(readFileSync(resolve("prompts/08-models-result.json"), "utf8")).models;
const seed = JSON.parse(readFileSync(resolve("prompts/04-seed-result.json"), "utf8")).products;
const products = Object.keys(models).map((slug) => {
  const p = seed.find((x) => x.slug === slug);
  if (!p) throw new Error(`${slug} missing from prompts/04-seed-result.json`);
  return { slug, id: p.id };
});

const out = [];
for (const p of products) {
  const { product } = await req(`/stores/v3/products/${p.id}`);
  const mods = product.modifiers ?? [];
  const field = mods.find((m) => m.name === NAME);
  const row = { slug: p.slug, has: !!field, type: field?.modifierRenderType, mandatory: field?.mandatory, maxChars: field?.freeTextSettings?.maxCharCount, key: field?.freeTextSettings?.key };
  if (!field && fix) {
    const added = { name: NAME, mandatory: false, modifierRenderType: "FREE_TEXT", freeTextSettings: { title: NAME, maxCharCount: 20 } };
    const res = await req(`/stores/v3/products/${p.id}`, { method: "PATCH", body: { product: { id: p.id, revision: product.revision, modifiers: [...mods, added] } } });
    row.added = (res.product?.modifiers ?? []).some((m) => m.name === NAME);
  }
  out.push(row);
}
console.log(JSON.stringify(out, null, 1));
