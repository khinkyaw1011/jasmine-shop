// Plan 08: catalog README steps 4–5 — the optimized 3D models into Wix Media and the
// `ProductModels` CMS collection. Run from the project root:
//   node scripts/seed/catalog-models.mjs <wix-headless-templates dir> --only <jasmine-slug>   upload one model
//   node scripts/seed/catalog-models.mjs <wix-headless-templates dir> --upload                upload the rest
//   node scripts/seed/catalog-models.mjs <wix-headless-templates dir> --collection            schema + rows
//
// Calls (copied from the wix-manage recipes and the docs pages named above each one):
//   Media upload  — wix-manage media/upload-media-to-wix.md, "Upload a File That Is Not at a URL"
//   Collection    — wix-manage cms/cms-schema-management.md (create, get, patch displayField)
//   Rows          — docs: cms/data-items/save-data-item (upsert by dataItem.id)
//   Choice ids    — docs: stores/catalog-v3/products-v3/get-product (options[].choicesSettings.choices[])
// Auth is the kit's makeCtx() (token minted by the Wix CLI, never printed). Progress is kept in
// prompts/08-models-result.json, so a model is never uploaded twice and a rerun only fills gaps.
import { readFileSync, writeFileSync, existsSync } from "node:fs";
import { join, resolve } from "node:path";
import { pathToFileURL } from "node:url";

const args = process.argv.slice(2);
const flag = (n) => args.includes(n);
const only = flag("--only") ? args[args.indexOf("--only") + 1] : null;
const [templatesDir] = args.filter((a, i) => !a.startsWith("--") && args[i - 1] !== "--only");
if (!templatesDir || !(only || flag("--upload") || flag("--collection"))) {
  throw new Error("usage: node scripts/seed/catalog-models.mjs <templates dir> (--only <slug> | --upload | --collection)");
}
const { makeCtx } = await import(pathToFileURL(join(resolve(templatesDir), "storefront", "seed", "seed-storefront.mjs")).href);

const COLLECTION = "ProductModels";
const catalogDir = resolve(".seed/kix-catalog");
const resultFile = resolve("prompts/08-models-result.json");
const seedResult = JSON.parse(readFileSync(resolve("prompts/04-seed-result.json"), "utf8"));
const rebrand = (s) => String(s).replace(/\bKix\b/g, "Jasmine");

const ctx = makeCtx();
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
  if (!res.ok) {
    const err = new Error(`${method} ${path} -> ${res.status}: ${JSON.stringify(json).slice(0, 400)}`);
    err.status = res.status;
    throw err;
  }
  return json;
}

const result = existsSync(resultFile) ? JSON.parse(readFileSync(resultFile, "utf8")) : { models: {} };
const save = () => writeFileSync(resultFile, JSON.stringify(result, null, 2) + "\n");

// The 12 catalog products with their new slug, Stores id and model block.
const catalog = JSON.parse(readFileSync(join(catalogDir, "catalog.json"), "utf8"));
const products = catalog.products.map(({ slug }) => {
  const p = JSON.parse(readFileSync(join(catalogDir, "products", slug, "product.json"), "utf8"));
  const newSlug = slug.replace(/^kix-/, "jasmine-");
  const stored = seedResult.products.find((x) => x.slug === newSlug);
  if (!stored) throw new Error(`${newSlug} is not in prompts/04-seed-result.json`);
  return { dir: join(catalogDir, "products", slug), slug: newSlug, name: rebrand(p.name), id: stored.id, model: p.model };
});

async function upload(p) {
  if (result.models[p.slug]?.url) return { slug: p.slug, skipped: true, ...result.models[p.slug] };
  const fileName = `${p.slug}.glb`;
  const mimeType = "model/gltf-binary";
  const bytes = readFileSync(join(p.dir, p.model.file));
  const { uploadUrl } = await req("/site-media/v1/files/generate-upload-url", { body: { mimeType, fileName } });
  const res = await fetch(`${uploadUrl}?filename=${encodeURIComponent(fileName)}`, { method: "PUT", headers: { "Content-Type": mimeType }, body: bytes });
  const json = await res.json().catch(() => ({}));
  if (!res.ok || !json.file?.url) throw new Error(`upload ${fileName} -> ${res.status}: ${JSON.stringify(json).slice(0, 400)}`);
  const f = json.file;
  // The recipe's check: a stored text file (wrong body) would come back as .txt or another media type.
  if (/\.txt($|\?)/.test(f.url)) throw new Error(`upload ${fileName} stored as text: ${f.url}`);
  // Wait for READY (docs: Get File by ID).
  let status = f.operationStatus;
  for (let i = 0; i < 15 && status !== "READY" && status !== "FAILED"; i++) {
    await new Promise((r) => setTimeout(r, 2000));
    status = (await req(`/site-media/v1/files/get-file-by-id?fileId=${encodeURIComponent(f.id)}`, { method: "GET" })).file?.operationStatus;
  }
  if (status !== "READY") throw new Error(`upload ${fileName}: operationStatus ${status}`);
  result.models[p.slug] = { fileId: f.id, url: f.url, mediaType: f.mediaType, sizeInBytes: Number(f.sizeInBytes ?? bytes.length), localBytes: bytes.length };
  save();
  return { slug: p.slug, ...result.models[p.slug] };
}

const out = {};
if (only) {
  const p = products.find((x) => x.slug === only);
  if (!p) throw new Error(`unknown slug ${only}`);
  out.uploaded = [await upload(p)];
}
if (flag("--upload")) {
  out.uploaded = [];
  out.failures = [];
  for (const p of products) {
    try {
      out.uploaded.push(await upload(p));
    } catch (e) {
      out.failures.push({ slug: p.slug, error: e.message });
    }
  }
}

if (flag("--collection")) {
  const missing = products.filter((p) => !result.models[p.slug]?.url).map((p) => p.slug);
  if (missing.length) throw new Error(`models not uploaded yet: ${missing.join(", ")}`);
  let exists = true;
  try {
    await req(`/wix-data/v2/collections/${COLLECTION}`, { method: "GET" });
  } catch (e) {
    if (e.status !== 404) throw e;
    exists = false;
  }
  if (!exists) {
    await req("/wix-data/v2/collections", {
      body: {
        collection: {
          id: COLLECTION,
          displayName: "Product Models",
          fields: [
            { key: "title", displayName: "Product", type: "TEXT" },
            { key: "productSlug", displayName: "Product slug", type: "TEXT" },
            { key: "modelUrl", displayName: "Model URL", type: "URL" },
            { key: "modelFileId", displayName: "Model file id", type: "TEXT" },
            { key: "modelBytes", displayName: "Model size (bytes)", type: "NUMBER" },
            { key: "madeFromColor", displayName: "Made from color", type: "TEXT" },
            { key: "rotateYDegrees", displayName: "Rotate Y (degrees)", type: "NUMBER" },
            { key: "zones", displayName: "Zones", type: "ARRAY_STRING" },
            { key: "parts", displayName: "Parts", type: "ARRAY" },
            { key: "presets", displayName: "Color presets", type: "ARRAY" },
          ],
          permissions: { insert: "ADMIN", update: "ADMIN", remove: "ADMIN", read: "ANYONE" },
        },
      },
    });
    await req(`/wix-data/v2/collections/${COLLECTION}`, { method: "PATCH", body: { dataCollection: { id: COLLECTION, displayField: "title" } } }).catch((e) => {
      out.displayFieldWarning = e.message;
    });
  }
  out.collection = exists ? "existed" : "created";
  out.rows = [];
  for (const p of products) {
    const { product } = await req(`/stores/v3/products/${p.id}`, { method: "GET" });
    const color = (product.options ?? []).find((o) => /^colou?r$/i.test(o.name ?? ""));
    const choices = color?.choicesSettings?.choices ?? [];
    const choiceId = (name) => choices.find((c) => c.name === name)?.choiceId;
    const presets = p.model.colorPresets.map((c) => ({ choiceId: choiceId(c.color), color: c.color, zones: c.zones }));
    const unmatched = presets.filter((x) => !x.choiceId).map((x) => x.color);
    if (unmatched.length) throw new Error(`${p.slug}: no Color choice named ${unmatched.join(", ")}`);
    const m = result.models[p.slug];
    await req("/wix-data/v2/items/save", {
      body: {
        dataCollectionId: COLLECTION,
        dataItem: {
          id: p.id,
          data: {
            title: p.name,
            productSlug: p.slug,
            modelUrl: m.url,
            modelFileId: m.fileId,
            modelBytes: m.localBytes,
            madeFromColor: p.model.madeFromColor,
            rotateYDegrees: p.model.rotateYDegrees,
            zones: p.model.zones,
            parts: p.model.parts.map((x) => ({ node: x.mesh, zone: x.zone, label: x.label })),
            presets,
          },
        },
      },
    });
    out.rows.push({ slug: p.slug, id: p.id, parts: p.model.parts.length, presets: presets.map((x) => `${x.color}=${x.choiceId}`) });
  }
  result.collection = { id: COLLECTION, rows: out.rows.length };
  save();
}

console.log(JSON.stringify(out, null, 2));
