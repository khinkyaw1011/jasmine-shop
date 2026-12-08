// Customize (plan 10): the model's parts as the shopper sees them, and a design as mesh colors.
// Pure and dependency-free (no three), shared by the panel, the product page and My designs.
import { presetFor, type ShoeModel } from "./shoe-model";

/** One control in the panel: a labelled part (meshes sharing a label are one part). */
export interface PartControl {
  label: string;
  zone: string;
  nodes: string[];
}

/** Part label → hex. What a design is, and what SavedDesigns stores (as `{ part, color }[]`). */
export type PartColors = Record<string, string>;

/** The design system's palette (prompt-assets/wix-design-system.png, Brand Colors). */
export const PALETTE: { name: string; hex: string }[] = [
  { name: "Black", hex: "#111111" },
  { name: "White", hex: "#FFFFFF" },
  { name: "Surface", hex: "#EDE3DB" },
  { name: "Gray", hex: "#6B7280" },
  { name: "Red", hex: "#E10600" },
  { name: "Green", hex: "#2F6B3A" },
  { name: "Orange", hex: "#F6A21A" },
  { name: "Blue", hex: "#2563EB" },
  { name: "Pink", hex: "#FF6B6B" },
];

const norm = (hex: string) => hex.trim().toUpperCase();

export function partControls(model: ShoeModel): PartControl[] {
  const byLabel = new Map<string, PartControl>();
  for (const p of model.parts) {
    const c = byLabel.get(p.label);
    if (c) c.nodes.push(p.node);
    else byLabel.set(p.label, { label: p.label, zone: p.zone, nodes: [p.node] });
  }
  return [...byLabel.values()];
}

/** The picked colorway (else the model's own) as part colors: Customize's start and Reset. */
export function startColors(model: ShoeModel, choiceId?: string | null): PartColors {
  const zones = presetFor(model, choiceId).zones;
  const out: PartColors = {};
  for (const c of partControls(model)) if (zones[c.zone]) out[c.label] = norm(zones[c.zone]);
  return out;
}

/** Part colors → mesh node colors for the viewer. */
export function designNodeColors(model: ShoeModel, colors: PartColors): Record<string, string> {
  const out: Record<string, string> = {};
  for (const c of partControls(model)) if (colors[c.label]) for (const n of c.nodes) out[n] = colors[c.label];
  return out;
}

/** The shoe's own colors (every preset hex, first seen first), without the palette's. */
export function ownColors(model: ShoeModel): string[] {
  const seen = new Set(PALETTE.map((p) => norm(p.hex)));
  const out: string[] = [];
  for (const p of model.presets) for (const hex of Object.values(p.zones)) {
    const h = norm(hex);
    if (!seen.has(h)) { seen.add(h); out.push(h); }
  }
  return out;
}

/** A readable name for one of the shoe's own colors: the colorway and zone it comes from. */
export function ownColorName(model: ShoeModel, hex: string): string | null {
  const h = norm(hex);
  for (const p of model.presets) for (const [zone, z] of Object.entries(p.zones)) if (norm(z) === h) return `${p.color} ${zone}`;
  return null;
}

/** A stored design's colors, keeping only parts the model still has (and valid hexes). */
export function fromStored(model: ShoeModel, stored: unknown): { colors: PartColors; dropped: number } {
  const labels = new Set(partControls(model).map((c) => c.label));
  const colors: PartColors = {};
  let dropped = 0;
  for (const row of Array.isArray(stored) ? stored : []) {
    const part = (row as { part?: unknown })?.part, color = (row as { color?: unknown })?.color;
    if (typeof part === "string" && typeof color === "string" && /^#[0-9a-f]{6}$/i.test(color) && labels.has(part)) colors[part] = norm(color);
    else dropped++;
  }
  return { colors, dropped };
}

export const toStored = (colors: PartColors) => Object.entries(colors).map(([part, color]) => ({ part, color }));
