// Saved Customize designs (plan 10) in the `SavedDesigns` CMS collection, through the kit's CMS layer
// with the shopper's own session. The collection lets members insert and only the author read,
// update or remove (scripts/seed/saved-designs.mjs), so every query returns the caller's designs only.
// Loaded with a dynamic import, so @wix/data stays out of the product page chunk until it's needed.
import { getItemById, insertItem, patchItemFields, queryItems, removeItem } from "../wix/cms/items";
import type { CmsItem } from "../wix/cms/types";

export const COLLECTION = "SavedDesigns";

export interface SavedDesign {
  id: string;
  title: string;
  productId: string;
  productSlug: string;
  productName: string;
  baseChoiceId: string;
  baseColor: string;
  /** The self-describing design code (plan 12); decodeDesign(model, code) reads it back. */
  designCode: string;
  /** Readable `{ part, color }[]` for the dashboard and swatch lists. */
  colors: unknown;
  updated: string | null;
}

const toDesign = (i: CmsItem): SavedDesign => ({
  id: i._id,
  title: String(i.title ?? "Untitled design"),
  productId: String(i.productId ?? ""),
  productSlug: String(i.productSlug ?? ""),
  productName: String(i.productName ?? ""),
  baseChoiceId: String(i.baseChoiceId ?? ""),
  baseColor: String(i.baseColor ?? ""),
  designCode: String(i.designCode ?? ""),
  colors: i.colors,
  updated: (i._updatedDate as string | undefined) ?? null,
});

export async function listMyDesigns(): Promise<SavedDesign[]> {
  const page = await queryItems(COLLECTION, { sort: [{ field: "_updatedDate", direction: "desc" }], limit: 100 });
  return page.items.map(toDesign);
}

export async function getMyDesign(id: string): Promise<SavedDesign | null> {
  const item = await getItemById(COLLECTION, id);
  return item ? toDesign(item) : null;
}

export interface DesignInput {
  title: string;
  productId: string;
  productSlug: string;
  productName: string;
  baseChoiceId: string;
  baseColor: string;
  designCode: string;
  colors: { part: string; color: string }[];
}

/** Insert (no id) or update the named fields of an existing design. Returns its id. */
export async function saveDesign(input: DesignInput, id?: string | null): Promise<string> {
  const data = { ...input, title: input.title.trim() || `${input.productName} design` };
  if (id) return (await patchItemFields(COLLECTION, id, data))._id;
  return (await insertItem(COLLECTION, data))._id;
}

export async function deleteDesign(id: string): Promise<void> {
  await removeItem(COLLECTION, id);
}

// ---- the signed-out draft: kept across the sign-in round trip (this tab only) -------------------
export interface DesignDraft {
  slug: string;
  title: string;
  /** The design code (plan 12). */
  code: string;
  savedId: string | null;
}
const DRAFT_KEY = "jasmine:design-draft";

export function stashDraft(draft: DesignDraft): void {
  try {
    sessionStorage.setItem(DRAFT_KEY, JSON.stringify(draft));
  } catch {
    /* storage full or blocked: the shopper re-picks after sign-in */
  }
}

export function takeDraft(slug: string): DesignDraft | null {
  try {
    const raw = sessionStorage.getItem(DRAFT_KEY);
    if (!raw) return null;
    const d = JSON.parse(raw) as DesignDraft;
    if (d?.slug !== slug) return null;
    sessionStorage.removeItem(DRAFT_KEY);
    return d;
  } catch {
    return null;
  }
}
