// Plan 04 step 1: turn the owner's catalog export (.seed/kix-catalog) into a plan for the kit's
// storefront seed (wix-headless-templates/storefront/seed/SEED.md). Deterministic; re-run freely.
//   node scripts/seed/catalog-to-plan.mjs [catalogDir] [outFile]
// Names say Jasmine, not Kix (plan 04 decision). Info sections are left out on purpose: the kit
// names a section by its title, so 12 "Features" would share one; catalog-extras.mjs adds them with
// product-unique names. Each colour's photo is a choice image; the colour holding the `main` photo
// is listed first, so the gallery starts with it (no separate product image, no duplicate upload).
import { readFileSync, writeFileSync, existsSync } from "node:fs";
import { resolve, join, relative } from "node:path";

// Paths in the plan are relative to the project root (where the seed runs), with forward slashes.
const rel = (p) => relative(process.cwd(), p).split("\\").join("/");

const dir = resolve(process.argv[2] ?? ".seed/kix-catalog");
const out = resolve(process.argv[3] ?? "prompts/04-seed-plan.json");
const rebrand = (s) => String(s).replace(/\bKix\b/g, "Jasmine");

const catalog = JSON.parse(readFileSync(join(dir, "catalog.json"), "utf8"));
const nameBySlug = new Map(catalog.products.map((p) => [p.slug, rebrand(p.name)]));

const products = catalog.products.map(({ slug }) => {
  const p = JSON.parse(readFileSync(join(dir, "products", slug, "product.json"), "utf8"));
  const main = p.photos.find((ph) => ph.main)?.color;
  const colors = [...p.options.colors].sort((a, b) => (b.name === main) - (a.name === main));
  const prices = new Set(p.variants.map((v) => v.price));
  const was = new Set(p.variants.map((v) => v.compareAtPrice));
  if (prices.size !== 1 || was.size !== 1) throw new Error(`${slug}: variants differ in price; the plan format needs variantPrices`);
  const compareAt = [...was][0];
  return {
    name: rebrand(p.name),
    description: rebrand(p.descriptionHtml),
    price: Number([...prices][0]),
    ...(compareAt ? { compareAtPrice: Number(compareAt) } : {}),
    inStock: true, // README: stock untracked
    options: [
      {
        name: "Color",
        type: "color",
        choices: colors.map((c) => {
          const photo = p.photos.find((ph) => ph.color === c.name);
          const path = join(dir, "products", slug, c.photos[0]);
          if (!existsSync(path)) throw new Error(`missing photo ${path}`);
          return { name: c.name, colorCode: c.hex, imagePath: rel(path), altText: rebrand(photo?.alt ?? `${p.name} in ${c.name}`) };
        }),
      },
      { name: p.options.sizeOptionName, choices: p.options.sizes },
    ],
    modifiers: p.customTextFields.map((f) => ({ name: f.title, type: "text", mandatory: !!f.required, maxChars: f.maxLength })),
  };
});

const categories = {};
const categoryDetails = {};
for (const c of catalog.categories) {
  categories[c.name] = c.products.map((s) => nameBySlug.get(s));
  if (c.image) categoryDetails[c.name] = { imagePath: rel(join(dir, c.image)) };
}

writeFileSync(out, JSON.stringify({ products, categories, categoryDetails }, null, 2) + "\n");

const text = JSON.stringify({ products, categories });
console.log(JSON.stringify({
  out,
  products: products.length,
  kixLeft: (text.match(/\bKix\b/g) ?? []).length,
  colorPhotos: products.flatMap((p) => p.options[0].choices).length,
  onSale: products.filter((p) => p.compareAtPrice).map((p) => `${p.name} ${p.price} (was ${p.compareAtPrice})`),
  categories: Object.fromEntries(Object.entries(categories).map(([k, v]) => [k, v.length])),
  categoryImages: Object.keys(categoryDetails),
}, null, 1));
