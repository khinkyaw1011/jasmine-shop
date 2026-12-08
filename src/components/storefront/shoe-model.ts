// The 3D data for one shoe (plan 09): its ProductModels CMS row (plan 08), trimmed to what the
// viewer needs. Type-only and dependency-free, so the product page imports it without pulling in
// any 3D code (the viewer itself is a lazy chunk).
export interface ShoeModel {
  /** The GLB in Wix Media (static.wixstatic.com/3d/…). */
  url: string;
  bytes: number;
  rotateYDegrees: number;
  /** The colorway the model's own textures were made from (its fallback preset). */
  madeFromColor: string;
  /** Mesh node → recolorable zone, with its readable label (Customize, plan 10). */
  parts: { node: string; zone: string; label: string }[];
  /** Per Color choice: zone → hex. */
  presets: { choiceId: string; color: string; zones: Record<string, string> }[];
}

/** A ProductModels row → ShoeModel, or null when the row is missing or malformed. */
export function toShoeModel(row: Record<string, unknown> | null): ShoeModel | null {
  if (!row || typeof row.modelUrl !== "string" || !Array.isArray(row.parts) || !Array.isArray(row.presets)) return null;
  const parts = (row.parts as { node?: unknown; zone?: unknown; label?: unknown }[])
    .filter((p) => typeof p?.node === "string" && typeof p?.zone === "string")
    .map((p) => ({ node: p.node as string, zone: p.zone as string, label: typeof p.label === "string" && p.label ? p.label : (p.zone as string) }));
  const presets = (row.presets as { choiceId?: unknown; color?: unknown; zones?: unknown }[])
    .filter((p) => typeof p?.choiceId === "string" && p.zones && typeof p.zones === "object")
    .map((p) => ({ choiceId: p.choiceId as string, color: String(p.color ?? ""), zones: p.zones as Record<string, string> }));
  if (!parts.length || !presets.length) return null;
  return {
    url: row.modelUrl,
    bytes: typeof row.modelBytes === "number" ? row.modelBytes : 0,
    rotateYDegrees: typeof row.rotateYDegrees === "number" ? row.rotateYDegrees : 0,
    madeFromColor: typeof row.madeFromColor === "string" ? row.madeFromColor : "",
    parts,
    presets,
  };
}

/** The preset for a Color choice id, else the model's own colorway, else the first preset. */
export function presetFor(model: ShoeModel, choiceId?: string | null) {
  return (
    model.presets.find((p) => p.choiceId === choiceId) ??
    model.presets.find((p) => p.color === model.madeFromColor) ??
    model.presets[0]
  );
}

/** Mesh node → hex for a preset (a zone the preset doesn't color keeps the model's own color). */
export function nodeColors(model: ShoeModel, choiceId?: string | null): Record<string, string> {
  const zones = presetFor(model, choiceId).zones;
  const out: Record<string, string> = {};
  for (const p of model.parts) if (zones[p.zone]) out[p.node] = zones[p.zone];
  return out;
}
