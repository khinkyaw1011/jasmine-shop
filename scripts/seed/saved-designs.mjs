// Plan 10: the `SavedDesigns` CMS collection — shoppers' Customize designs, one row per design.
// Members insert; only the member who created a row can read, update or remove it.
//   node scripts/seed/saved-designs.mjs <wix-headless-templates dir>
// Calls copied from wix-manage cms/cms-schema-management.md ("Get a Collection", "Create a New
// Collection", "Add a Field to Existing Collection", the role table). Auth is the kit's makeCtx() (token never printed). Idempotent: an
// existing collection is reported, not recreated.
import { join, resolve } from "node:path";
import { pathToFileURL } from "node:url";

const [templatesDir] = process.argv.slice(2);
if (!templatesDir) throw new Error("usage: node scripts/seed/saved-designs.mjs <templates dir>");
const { makeCtx } = await import(pathToFileURL(join(resolve(templatesDir), "storefront", "seed", "seed-storefront.mjs")).href);

const COLLECTION = "SavedDesigns";
const ctx = makeCtx();
async function req(path, { method = "POST", body } = {}) {
  const res = await fetch(`https://www.wixapis.com${path}`, {
    method,
    headers: { Authorization: `Bearer ${ctx.token}`, "wix-site-id": ctx.siteId, "Content-Type": "application/json" },
    body: body ? JSON.stringify(body) : undefined,
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) {
    const err = new Error(`${method} ${path} -> ${res.status}: ${JSON.stringify(json).slice(0, 400)}`);
    err.status = res.status;
    throw err;
  }
  return json;
}

let created = false;
try {
  await req(`/wix-data/v2/collections/${COLLECTION}`, { method: "GET" });
} catch (e) {
  if (e.status !== 404) throw e;
  await req("/wix-data/v2/collections", {
    body: {
      collection: {
        id: COLLECTION,
        displayName: "Saved Designs",
        fields: [
          { key: "title", displayName: "Design name", type: "TEXT", required: true },
          { key: "productId", displayName: "Product id", type: "TEXT" },
          { key: "productSlug", displayName: "Product slug", type: "TEXT" },
          { key: "productName", displayName: "Product", type: "TEXT" },
          { key: "baseChoiceId", displayName: "Started from (choice id)", type: "TEXT" },
          { key: "baseColor", displayName: "Started from (color)", type: "TEXT" },
          { key: "designCode", displayName: "Design code", type: "TEXT" },
          { key: "colors", displayName: "Part colors", type: "ARRAY" },
        ],
        permissions: { insert: "SITE_MEMBER", update: "SITE_MEMBER_AUTHOR", remove: "SITE_MEMBER_AUTHOR", read: "SITE_MEMBER_AUTHOR" },
      },
    },
  });
  created = true;
}
// Plan 12: the self-describing design code. Added to a collection made before it ("Add a Field to
// Existing Collection" in the same recipe).
let { collection } = await req(`/wix-data/v2/collections/${COLLECTION}`, { method: "GET" });
if (!collection.fields.some((f) => f.key === "designCode")) {
  await req("/wix-data/v2/collections/create-field", {
    body: { dataCollectionId: COLLECTION, field: { key: "designCode", displayName: "Design code", type: "TEXT", description: "The design's self-describing code, e.g. JS1-0A30 (plan 12)" } },
  });
  ({ collection } = await req(`/wix-data/v2/collections/${COLLECTION}`, { method: "GET" }));
}
console.log(JSON.stringify({ created, id: collection.id, permissions: collection.permissions, fields: collection.fields.filter((f) => !f.key.startsWith("_")).map((f) => `${f.key}:${f.type}`) }, null, 2));
