// Customize (plans 10 and 12): a design is a starting colorway plus one swatch per zone (Upper, Sole,
// Laces, Accent: the parts the screenshot shows). Swatch 0 is the zone's own color in that
// colorway ("Original"); 1–16 are the shared palette. The design code describes it by itself, so it
// fits the product's 20-character Design code field and anyone can read it back:
//   JS<colorway number>-<one character per zone, in Upper/Sole/Laces/Accent order>
//   e.g. JS1-0A30 → colorway 1; Upper original, Sole color 10 (Blue), Laces color 3 (Gray), Accent original.
// Pure and dependency-free (no three), shared by the product page, the panel, the cart and My designs.
import { presetFor, type ShoeModel } from "./shoe-model";

export const ZONE_ORDER = ["upper", "sole", "laces", "accent"] as const;
export const ZONE_LABEL: Record<string, string> = { upper: "Upper", sole: "Sole", laces: "Laces", accent: "Accent" };

/** The 16 shared colors, in the screenshot's order (design system values where it has them). */
export const PALETTE: { name: string; hex: string }[] = [
  { name: "Off-white", hex: "#F2EFE6" },
  { name: "Sand", hex: "#E3D6BF" },
  { name: "Gray", hex: "#9B9B9B" },
  { name: "Black", hex: "#111111" },
  { name: "Red", hex: "#E10600" },
  { name: "Orange", hex: "#F26B1D" },
  { name: "Lime", hex: "#D4E635" },
  { name: "Green", hex: "#2F6B3A" },
  { name: "Teal", hex: "#14918A" },
  { name: "Blue", hex: "#2563EB" },
  { name: "Navy", hex: "#1E2A5A" },
  { name: "Purple", hex: "#6B3FA0" },
  { name: "Pink", hex: "#F2A7C3" },
  { name: "Coral", hex: "#FF6B6B" },
  { name: "Tan", hex: "#D4B483" },
  { name: "Brown", hex: "#A0622D" },
];
const CODE_CHARS = "0123456789ABCDEFG"; // index 0 = Original, 1–16 = PALETTE[i - 1]

/** A design: the colorway it starts from and the swatch index per zone (missing = 0, Original). */
export interface Design {
  baseChoiceId: string | null;
  picks: Record<string, number>;
}

/** The zones this model has, in the fixed order (2 to 4). */
export function modelZones(model: ShoeModel): string[] {
  const have = new Set(model.parts.map((p) => p.zone));
  return [...ZONE_ORDER.filter((z) => have.has(z)), ...[...have].filter((z) => !(ZONE_ORDER as readonly string[]).includes(z))];
}

/** The 1-based number of a colorway in the model's presets (the code's first digit). */
export function colorwayNumber(model: ShoeModel, choiceId: string | null | undefined): number {
  return model.presets.indexOf(presetFor(model, choiceId)) + 1;
}

/** Zone → hex for a design (Original = the zone's color in the starting colorway). */
export function zoneColors(model: ShoeModel, design: Design): Record<string, string> {
  const base = presetFor(model, design.baseChoiceId).zones;
  const out: Record<string, string> = {};
  for (const z of modelZones(model)) {
    const i = design.picks[z] ?? 0;
    const hex = i > 0 ? PALETTE[i - 1]?.hex : base[z];
    if (hex) out[z] = hex.toUpperCase();
  }
  return out;
}

/** A design → mesh node colors for the viewer. */
export function designNodeColors(model: ShoeModel, design: Design): Record<string, string> {
  const zc = zoneColors(model, design);
  const out: Record<string, string> = {};
  for (const p of model.parts) if (zc[p.zone]) out[p.node] = zc[p.zone];
  return out;
}

export const swatchName = (i: number) => (i > 0 ? PALETTE[i - 1]?.name ?? "" : "Original");
export const isChanged = (design: Design) => Object.values(design.picks).some((i) => i > 0);

export function encodeDesign(model: ShoeModel, design: Design): string {
  const zones = modelZones(model).map((z) => CODE_CHARS[design.picks[z] ?? 0] ?? "0").join("");
  return `JS${colorwayNumber(model, design.baseChoiceId)}-${zones}`;
}

/** A design code → Design for this model, or null when it doesn't fit the model. */
export function decodeDesign(model: ShoeModel, code: string): Design | null {
  const m = /^JS(\d+)-([0-9A-G]+)$/i.exec(code.trim());
  if (!m) return null;
  const preset = model.presets[Number(m[1]) - 1];
  const zones = modelZones(model);
  const chars = m[2].toUpperCase();
  if (!preset || chars.length !== zones.length) return null;
  const picks: Record<string, number> = {};
  zones.forEach((z, i) => {
    const n = CODE_CHARS.indexOf(chars[i]);
    if (n > 0) picks[z] = n;
  });
  return { baseChoiceId: preset.choiceId, picks };
}

/** What SavedDesigns stores beside the code: readable zone colors for the dashboard. */
export const toStored = (model: ShoeModel, design: Design) =>
  Object.entries(zoneColors(model, design)).map(([part, color]) => ({ part: ZONE_LABEL[part] ?? part, color }));

/** Swatch hexes of a stored design (for lists that have no model at hand). */
export function storedSwatches(colors: unknown): string[] {
  return (Array.isArray(colors) ? colors : [])
    .map((c) => (c as { color?: unknown })?.color)
    .filter((c): c is string => typeof c === "string" && /^#[0-9a-f]{6}$/i.test(c));
}

/** The product's free-text field that carries a design code to the cart and the order (plan 11). */
export const DESIGN_CODE_FIELD = "Design code";

/** The design code in a line's free-text fields, else its "Label: value" description lines, or null. */
export function designCodeIn(lines: string[], customText?: Record<string, unknown> | null): string | null {
  const own = customText?.[DESIGN_CODE_FIELD];
  if (typeof own === "string" && own.trim()) return own.trim().toUpperCase();
  for (const l of lines) {
    const m = /^design code:\s*(\S+)/i.exec(l.trim());
    if (m) return m[1].toUpperCase();
  }
  return null;
}
