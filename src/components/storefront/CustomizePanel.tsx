// The Customize card (plan 12, matched to the screenshot of the earlier site): it sits under the Color
// row in the buy column. A chip per zone the model has (Upper, Sole, Laces, Accent) with a dot of its
// color, one grid of 17 swatches for the picked zone (its Original color first, then the palette),
// the live design code with Reset, and saving. Built from the design system classes (tokens,
// .btn-secondary, .field-input, .icon-btn). Lazy-loaded with the 3D view; the design lives in
// ProductDetailView, so the 3D shoe follows every pick.
import { PALETTE, ZONE_LABEL, swatchName, zoneColors, type Design } from "./customize-parts";
import { presetFor, type ShoeModel } from "./shoe-model";

export type SwatchKind = "original" | "palette";

/** The save area: signed in → name + Save (+ Save as new once saved); signed out → Sign in to save. */
export interface SaveProps {
  loggedIn: boolean;
  title: string;
  onTitle: (t: string) => void;
  /** The design being edited is already saved (Save updates it). */
  savedId: string | null;
  status: "idle" | "saving" | "saved" | "error";
  error?: string | null;
  onSave: (asNew: boolean) => void;
  onSignIn: () => void;
}

function SaveBox({ s, placeholder }: { s: SaveProps; placeholder: string }) {
  if (!s.loggedIn) {
    return (
      <div className="flex flex-col gap-2">
        <button type="button" onClick={s.onSignIn} className="btn-secondary min-h-11 w-full text-base">Sign in to save</button>
        <p className="text-xs text-muted-foreground">Saved designs live in your Jasmine account.</p>
      </div>
    );
  }
  const busy = s.status === "saving";
  return (
    <form className="flex flex-col gap-3" onSubmit={(e) => { e.preventDefault(); s.onSave(false); }}>
      <div>
        <label htmlFor="design-name" className="field-label">Design name</label>
        <input id="design-name" className="field-input" value={s.title} maxLength={60} placeholder={placeholder} onChange={(e) => s.onTitle(e.target.value)} />
      </div>
      <button type="submit" disabled={busy} className="btn-secondary min-h-11 w-full text-base disabled:opacity-60">
        <BookmarkIcon /> {busy ? "Saving…" : s.savedId ? "Save changes" : "Save design"}
      </button>
      {s.savedId && (
        <button type="button" disabled={busy} onClick={() => s.onSave(true)} className="self-start text-sm font-medium underline underline-offset-4 disabled:opacity-40">Save as a new design</button>
      )}
      <p role="status" aria-live="polite" className={`text-xs ${s.status === "error" ? "text-destructive" : "text-muted-foreground"}`}>
        {s.status === "saved" ? <>Saved to <a href="/account#my-designs" className="underline underline-offset-4">My designs</a>.</> : s.status === "error" ? s.error ?? "Couldn't save the design. Try again." : "Saved designs live in your Jasmine account."}
      </p>
    </form>
  );
}

function BookmarkIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M6 3h12v18l-6-4-6 4z" />
    </svg>
  );
}

export default function CustomizePanel({
  model,
  zones,
  design,
  code,
  activeZone,
  onZone,
  onPick,
  onReset,
  onClose,
  changed,
  note,
  save,
  productName,
}: {
  model: ShoeModel;
  /** The zones the model has, in order. */
  zones: string[];
  design: Design;
  code: string;
  activeZone: string;
  onZone: (zone: string) => void;
  onPick: (zone: string, index: number, kind: SwatchKind) => void;
  onReset: () => void;
  onClose: () => void;
  changed: boolean;
  note?: string | null;
  save?: SaveProps;
  productName: string;
}) {
  const colors = zoneColors(model, design);
  const base = presetFor(model, design.baseChoiceId);
  const picked = design.picks[activeZone] ?? 0;
  const swatch = (on: boolean) =>
    `h-8 w-8 shrink-0 rounded-full border border-border ring-offset-2 ring-offset-card md:h-9 md:w-9 ${on ? "ring-2 ring-foreground" : ""}`;
  return (
    <section aria-labelledby="h-customize" className="mt-4 rounded-sm border border-border bg-card p-4 md:mt-5 md:p-5">
      <div className="flex items-start justify-between gap-3">
        <h2 id="h-customize" className="font-display text-xl font-bold uppercase leading-none">Customize</h2>
        <button type="button" onClick={onClose} aria-label="Close Customize" className="icon-btn h-8 w-8">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" /></svg>
        </button>
      </div>
      <p className="mt-2 text-sm text-muted-foreground">Starting from {base.color}. Pick a part, then its color.</p>
      {note && <p role="status" className="mt-3 rounded-sm bg-surface px-3 py-2 text-sm">{note}</p>}

      <div role="radiogroup" aria-label="Part" className="mt-4 flex flex-wrap gap-2">
        {zones.map((z) => {
          const on = z === activeZone;
          return (
            <button key={z} type="button" role="radio" aria-checked={on} onClick={() => onZone(z)}
              className={`flex items-center gap-2 rounded-full border px-3.5 py-1.5 text-sm font-medium ${on ? "border-foreground bg-foreground text-background" : "border-border bg-card hover:border-foreground"}`}>
              <span aria-hidden="true" className="h-2.5 w-2.5 rounded-full border border-border" style={{ background: colors[z] }} />
              {ZONE_LABEL[z] ?? z}
            </button>
          );
        })}
      </div>

      <fieldset className="mt-4">
        <legend className="mb-2.5 font-display text-base font-semibold">
          {ZONE_LABEL[activeZone] ?? activeZone}: <span className="font-sans text-sm font-normal text-muted-foreground">{swatchName(picked)}</span>
        </legend>
        <div className="flex flex-wrap gap-2.5">
          <button type="button" aria-label={`${ZONE_LABEL[activeZone]}: Original (${base.color})`} aria-pressed={picked === 0} title="Original"
            onClick={() => onPick(activeZone, 0, "original")} className={swatch(picked === 0)} style={{ background: base.zones[activeZone] }} />
          {PALETTE.map((p, i) => (
            <button key={p.hex} type="button" aria-label={`${ZONE_LABEL[activeZone]}: ${p.name}`} aria-pressed={picked === i + 1} title={p.name}
              onClick={() => onPick(activeZone, i + 1, "palette")} className={swatch(picked === i + 1)} style={{ background: p.hex }} />
          ))}
        </div>
      </fieldset>

      <div className="mt-4 flex items-center justify-between gap-3 border-t border-border pt-3.5">
        <p className="text-sm text-muted-foreground">Design code <span className="font-semibold text-foreground">{code}</span></p>
        <button type="button" onClick={onReset} disabled={!changed}
          className="flex items-center gap-1.5 rounded-control border border-border px-2.5 py-1 text-xs font-medium hover:border-foreground disabled:opacity-40">
          <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M3 12a9 9 0 1 0 3-6.7L3 8" /><path d="M3 3v5h5" /></svg>
          Reset
        </button>
      </div>
      {save && <div className="mt-3.5 border-t border-border pt-3.5"><SaveBox s={save} placeholder={`${productName} design`} /></div>}
    </section>
  );
}
