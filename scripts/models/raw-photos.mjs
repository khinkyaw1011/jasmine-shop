// Saves one photo per catalog shoe into models/raw/ (git-ignored) for making its 3D model in Tripo
// Studio: the photo of the product's LIGHTEST colorway, downloaded at full size from Wix Media, named after the product
// (jasmine-pacer-2.png). "Lightest" = the highest mean relative luminance over the colorway's 3D
// zone colors (its ProductModels preset: upper, sole, laces, accent), because a swatch is one color
// and judges a two-tone colorway ("Black / White") by its dark half; the swatch is the fallback
// for a product without a ProductModels row. Run from the project root:
//   node scripts/models/raw-photos.mjs <wix-headless-templates dir>
// Reads products with Get Product + PRODUCT_CHOICES_MEDIA_REFERENCES (wix-manage
// stores/find-products-query-and-search-catalog-v3.md). Auth is the kit's makeCtx() (never printed).
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { join, resolve } from "node:path";
import { pathToFileURL } from "node:url";

const [templatesDir] = process.argv.slice(2);
if (!templatesDir) throw new Error("usage: node scripts/models/raw-photos.mjs <wix-headless-templates dir>");
const { makeCtx } = await import(pathToFileURL(join(resolve(templatesDir), "storefront", "seed", "seed-storefront.mjs")).href);
const ctx = makeCtx();

const outDir = resolve("models/raw");
mkdirSync(outDir, { recursive: true });
const { products } = JSON.parse(readFileSync(resolve("prompts/04-seed-result.json"), "utf8")); // the 12 catalog shoes

// WCAG relative luminance of a #rrggbb swatch.
function luminance(hex) {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

async function presetsOf(productId) {
  // wix-manage cms/cms-data-items-crud.md: GET /wix-data/v2/items/{id}?dataCollectionId=…
  const r = await fetch(`https://www.wixapis.com/wix-data/v2/items/${productId}?dataCollectionId=ProductModels`, {
    headers: { Authorization: `Bearer ${ctx.token}`, "wix-site-id": ctx.siteId },
  });
  if (r.status === 404) return [];
  if (!r.ok) throw new Error(`ProductModels ${productId} -> ${r.status}`);
  return (await r.json()).dataItem?.data?.presets ?? [];
}

const out = [];
for (const p of products) {
  const res = await fetch(`https://www.wixapis.com/stores/v3/products/${p.id}?fields=PRODUCT_CHOICES_MEDIA_REFERENCES`, {
    headers: { Authorization: `Bearer ${ctx.token}`, "wix-site-id": ctx.siteId },
  });
  if (!res.ok) throw new Error(`GET product ${p.slug} -> ${res.status}`);
  const { product } = await res.json();
  const choices = (product.options ?? []).find((o) => /^colou?r$/i.test(o.name ?? ""))?.choicesSettings?.choices ?? [];
  const withPhoto = choices.filter((c) => /^#[0-9a-f]{6}$/i.test(c.colorCode ?? "") && c.media?.items?.[0]?.mediaId);
  if (!withPhoto.length) throw new Error(`${p.slug}: no color choice with a swatch and a photo`);
  const presets = await presetsOf(p.id);
  const score = (c) => {
    const zones = Object.values(presets.find((x) => x.choiceId === c.choiceId)?.zones ?? {});
    return zones.length ? { by: "3d-zones", v: zones.reduce((a, h) => a + luminance(h), 0) / zones.length } : { by: "swatch", v: luminance(c.colorCode) };
  };
  const lightest = withPhoto.reduce((a, b) => (score(b).v > score(a).v ? b : a));
  const mediaId = lightest.media.items[0].mediaId;
  const img = await fetch(`https://static.wixstatic.com/media/${mediaId}`);
  if (!img.ok) throw new Error(`${p.slug}: photo ${mediaId} -> ${img.status}`);
  const ext = (mediaId.match(/\.(png|jpe?g|webp)$/i)?.[1] ?? "png").toLowerCase();
  const file = `${product.slug}.${ext}`;
  const bytes = Buffer.from(await img.arrayBuffer());
  writeFileSync(join(outDir, file), bytes);
  out.push({ product: product.name, file, colorway: lightest.name, measuredBy: score(lightest).by, luminance: +score(lightest).v.toFixed(3), bytes: bytes.length });
}
console.log(JSON.stringify(out, null, 1));
