// Plan 11: a cart or order line's design code → its zone swatches, for the cart page, the
// thank-you page and My orders. The code describes the design by itself (plan 12), so all it
// needs is the shoe's ProductModels row (row id = product id), read once per product and cached.
import { useEffect, useState } from "react";
import { getItemById } from "../../wix/cms/items";
import { toShoeModel, type ShoeModel } from "./shoe-model";
import { ZONE_LABEL, decodeDesign, zoneColors } from "./customize-parts";

export interface LineSwatch {
  zone: string;
  label: string;
  hex: string;
}

const models = new Map<string, Promise<ShoeModel | null>>();
function modelFor(productId: string): Promise<ShoeModel | null> {
  let p = models.get(productId);
  if (!p) {
    p = getItemById("ProductModels", productId)
      .then((row) => toShoeModel(row as Record<string, unknown> | null))
      .catch(() => null);
    models.set(productId, p);
  }
  return p;
}

/** The swatches of a design code on a product, or null when the code doesn't fit its model. */
export async function designSwatches(productId: string, code: string): Promise<LineSwatch[] | null> {
  if (!productId || !code) return null;
  const model = await modelFor(productId);
  const design = model && decodeDesign(model, code);
  if (!model || !design) return null;
  return Object.entries(zoneColors(model, design)).map(([zone, hex]) => ({ zone, label: ZONE_LABEL[zone] ?? zone, hex }));
}

/** key → swatches for every item with a code; items without one are skipped. */
export function useDesignSwatches(items: { key: string; productId: string; code: string | null }[]): Record<string, LineSwatch[]> {
  const [out, setOut] = useState<Record<string, LineSwatch[]>>({});
  const sig = items.map((i) => `${i.key}:${i.productId}:${i.code ?? ""}`).join("|");
  useEffect(() => {
    let live = true;
    const want = items.filter((i) => i.code);
    if (!want.length) return;
    Promise.all(want.map(async (i) => [i.key, await designSwatches(i.productId, i.code!)] as const)).then((pairs) => {
      if (!live) return;
      const next: Record<string, LineSwatch[]> = {};
      for (const [k, s] of pairs) if (s) next[k] = s;
      setOut(next);
    });
    return () => { live = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sig]);
  return out;
}
