// Customize (plan 10): one row of swatches per labelled part of the 3D model. No design was drawn for
// it, so it's built from the design system sheet (prompt-assets/wix-design-system.png): the color
// Selectors (round swatches, ring when picked), the display-font group titles, the secondary button and
// the form field. Lazy-loaded with the 3D view; the colors live in ProductDetailView, so the 3D shoe
// follows every pick.
import type { ReactNode } from "react";
import { PALETTE, ownColors, partControls, type PartColors } from "./customize-parts";
import type { ShoeModel } from "./shoe-model";

export type SwatchKind = "own" | "palette" | "custom";

const swatchCls = (selected: boolean) =>
  `h-9 w-9 shrink-0 rounded-full border border-border ring-offset-2 ring-offset-background md:h-10 md:w-10 ${selected ? "ring-2 ring-foreground" : ""}`;

function colorName(hex: string | undefined) {
  if (!hex) return "";
  return PALETTE.find((p) => p.hex.toUpperCase() === hex.toUpperCase())?.name ?? hex.toUpperCase();
}

export default function CustomizePanel({
  model,
  productName,
  colors,
  changed,
  onPick,
  onReset,
  onDone,
  note,
  saveArea,
}: {
  model: ShoeModel;
  productName: string;
  colors: PartColors;
  /** Any part differs from the start colorway (enables Reset). */
  changed: boolean;
  onPick: (part: string, hex: string, kind: SwatchKind) => void;
  onReset: () => void;
  onDone: () => void;
  /** A one-line notice (e.g. a saved design opened without some parts). */
  note?: string | null;
  saveArea?: ReactNode;
}) {
  const parts = partControls(model);
  const own = ownColors(model);
  return (
    <section aria-labelledby="h-customize" className="flex flex-col">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h2 id="h-customize" className="font-display text-[2rem] font-bold uppercase leading-[1.05] md:text-[2.75rem]">Customize</h2>
          <p className="mt-1 text-sm text-muted-foreground">{productName} — pick a color for each part. Drag the shoe to see every side.</p>
        </div>
        <button type="button" onClick={onDone} className="btn-secondary shrink-0">Done</button>
      </div>
      {note && <p role="status" className="mt-4 rounded-sm bg-surface px-3 py-2 text-sm">{note}</p>}

      <div className="mt-5 flex flex-col gap-5 md:mt-7 md:gap-6">
        {parts.map((part) => {
          const current = colors[part.label]?.toUpperCase();
          const known = own.includes(current ?? "") || PALETTE.some((p) => p.hex.toUpperCase() === current);
          const id = `part-${part.label.replace(/\W+/g, "-").toLowerCase()}`;
          return (
            <fieldset key={part.label} aria-describedby={`${id}-current`}>
              <legend className="mb-2 flex w-full items-baseline justify-between gap-3 font-display text-lg font-semibold">
                <span>{part.label}</span>
                <span id={`${id}-current`} className="font-sans text-sm font-normal text-muted-foreground">{colorName(current)}</span>
              </legend>
              <div className="flex flex-wrap items-center gap-2.5">
                {own.map((hex) => (
                  <button key={hex} type="button" title={hex} aria-label={`${part.label}: ${hex} (this shoe's color)`} aria-pressed={current === hex}
                    onClick={() => onPick(part.label, hex, "own")} className={swatchCls(current === hex)} style={{ background: hex }} />
                ))}
                <span aria-hidden="true" className="mx-0.5 h-6 w-px bg-border" />
                {PALETTE.map((p) => {
                  const hex = p.hex.toUpperCase();
                  return (
                    <button key={hex} type="button" title={p.name} aria-label={`${part.label}: ${p.name}`} aria-pressed={current === hex}
                      onClick={() => onPick(part.label, hex, "palette")} className={swatchCls(current === hex)} style={{ background: hex }} />
                  );
                })}
                <label title="Custom color" className={`${swatchCls(!known && !!current)} relative cursor-pointer overflow-hidden`}
                  style={{ background: !known && current ? current : "conic-gradient(#E10600, #F6A21A, #2F6B3A, #2563EB, #FF6B6B, #E10600)" }}>
                  <span className="sr-only">{part.label}: custom color</span>
                  <input type="color" value={(current ?? "#ffffff").toLowerCase()} onChange={(e) => onPick(part.label, e.target.value.toUpperCase(), "custom")}
                    className="absolute inset-0 h-full w-full cursor-pointer opacity-0" />
                </label>
              </div>
            </fieldset>
          );
        })}
      </div>

      <div className="mt-6 flex flex-wrap items-center gap-3 border-t border-border pt-5 md:mt-8">
        <button type="button" onClick={onReset} disabled={!changed} className="text-sm font-medium underline underline-offset-4 disabled:no-underline disabled:opacity-40">
          Reset to the picked color
        </button>
      </div>
      {saveArea && <div className="mt-5">{saveArea}</div>}
    </section>
  );
}
