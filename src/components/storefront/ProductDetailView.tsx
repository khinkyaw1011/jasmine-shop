// The product page (plan 07, design `wix-details.png`). Selection, variant resolution and the add
// live in the kit's useProductDetail; this file is layout. Everything shown comes from Wix Stores
// (product, gallery, options, info sections, recommendations) or Wix CMS (the perk rows), except the
// "Secure Checkout" perk (true of Wix checkout) and the 3D controls (plan 09: enabled when the shoe has a ProductModels row).
import { lazy, Suspense, useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useProductDetail } from "../../hooks/storefront/useProductDetail";
import { useMember } from "../../hooks/members/useMember";
import OptionPicker from "./OptionPicker";
import ProductTile from "./ProductTile";
import { Ribbon } from "./ProductCard";
import { imgAttrs } from "../../wix/media";
import type { ProductDetail, ProductSummary } from "../../wix/storefront/types";
import { captureError, track } from "../../lib/analytics";
import { nodeColors, type ShoeModel } from "./shoe-model";
import type { ViewerFailure } from "./ShoeViewer";
import { decodeDesign, designNodeColors, encodeDesign, isChanged, modelZones, toStored, zoneColors, type Design } from "./customize-parts";
import type { DesignInput } from "../../lib/saved-designs";
import type { SwatchKind } from "./CustomizePanel";

// Plan 09: the 3D viewer is its own chunk, fetched on the first 3D click.
const ShoeViewer = lazy(() => import("./ShoeViewer"));
// Plan 10: the Customize panel, fetched on the first Customize click.
const CustomizePanel = lazy(() => import("./CustomizePanel"));
export const NOTE_3D_FAILED = "3D view isn't available right now — showing photos.";

export interface Perk {
  title: string;
  text: string;
  icon: string;
}

/** An info section's paragraphs / list items as plain lines (the Features bullets). */
function lines(html: string): string[] {
  const decode = (t: string) =>
    t.replace(/&nbsp;/g, " ").replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&#39;/g, "'");
  const parts = html.match(/<(p|li)\b[^>]*>[\s\S]*?<\/\1>/gi) ?? [html];
  return parts.map((p) => decode(p.replace(/<[^>]+>/g, "")).trim()).filter(Boolean);
}
const text = (html: string) => lines(html).join(" ");

function Icon({ name, size = 28 }: { name: string; size?: number }) {
  const common = { width: size, height: size, viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 1.5, strokeLinecap: "round" as const, strokeLinejoin: "round" as const, "aria-hidden": true };
  switch (name) {
    case "shipping":
      return <svg {...common}><path d="M2 6h11v10H2z" /><path d="M13 9h4l4 4v3h-8" /><circle cx="6" cy="17.5" r="1.8" /><circle cx="17" cy="17.5" r="1.8" /></svg>;
    case "returns":
      return <svg {...common}><path d="M3 12a9 9 0 0 1 15.5-6.2L21 8" /><path d="M21 3v5h-5" /><path d="M21 12a9 9 0 0 1-15.5 6.2L3 16" /><path d="M3 21v-5h5" /></svg>;
    case "lock":
      return <svg {...common}><rect x="4" y="10" width="16" height="11" rx="2" /><path d="M8 10V7a4 4 0 0 1 8 0v3" /><path d="M12 14v3" /></svg>;
    case "check":
      return <svg {...common}><circle cx="12" cy="12" r="9" /><path d="M8 12.5l2.5 2.5L16 9.5" /></svg>;
    case "expand":
      return <svg {...common}><path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5" /></svg>;
    case "cube":
      return <svg {...common}><path d="M12 3l8 4.5v9L12 21l-8-4.5v-9z" /><path d="M12 12l8-4.5M12 12v9M12 12L4 7.5" /></svg>;
    case "brush":
      return <svg {...common}><path d="M14.5 4.5l5 5L10 19l-5-5z" /><path d="M5 14l-1.5 5.5L9 18" /><path d="M13 6l5 5" /></svg>;
    case "photo":
      return <svg {...common}><rect x="3" y="5" width="18" height="14" rx="2" /><circle cx="8.5" cy="10" r="1.5" /><path d="M21 16l-5-5-8 8" /></svg>;
    case "prev":
      return <svg {...common}><path d="M15 6l-6 6 6 6" /></svg>;
    case "next":
      return <svg {...common}><path d="M9 6l6 6-6 6" /></svg>;
    default:
      return <svg {...common}><path d="M20 12l-8 8-8-8 8-8z" /></svg>;
  }
}

/** Full-screen photo view: root-level, scroll lock, Escape, arrow keys, focus in and back. */
function Lightbox({ urls, index, alt, onIndex, onClose }: { urls: string[]; index: number; alt: string; onIndex: (i: number) => void; onClose: () => void }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const opener = document.activeElement;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    ref.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      if (e.key === "ArrowLeft") onIndex(index - 1);
      if (e.key === "ArrowRight") onIndex(index + 1);
    };
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
      if (opener instanceof HTMLElement) opener.focus();
    };
  }, [index, onClose, onIndex]);
  const img = imgAttrs(urls[index] ?? "", "100vw");
  return createPortal(
    <div ref={ref} tabIndex={-1} role="dialog" aria-modal="true" aria-label={`${alt}, photo ${index + 1} of ${urls.length}`}
      className="fixed inset-0 z-50 flex items-center justify-center bg-background outline-none" onClick={onClose}>
      {"src" in img && <img {...img} loading="eager" alt={alt} className="max-h-[90vh] max-w-[92vw] object-contain" onClick={(e) => e.stopPropagation()} />}
      <button type="button" onClick={onClose} aria-label="Close full screen" className="absolute right-4 top-4 flex h-11 w-11 items-center justify-center rounded-full bg-card text-2xl shadow-sm">×</button>
      {urls.length > 1 && (
        <>
          <button type="button" onClick={(e) => { e.stopPropagation(); onIndex(index - 1); }} aria-label="Previous photo" className="absolute left-4 top-1/2 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full bg-card shadow-sm"><Icon name="prev" size={20} /></button>
          <button type="button" onClick={(e) => { e.stopPropagation(); onIndex(index + 1); }} aria-label="Next photo" className="absolute right-4 top-1/2 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full bg-card shadow-sm"><Icon name="next" size={20} /></button>
        </>
      )}
    </div>,
    document.body,
  );
}

export default function ProductDetailView(props: {
  initial?: ProductDetail | null;
  slug?: string;
  perks?: Perk[];
  recommendations?: ProductSummary[];
  mainCategory?: { slug: string; name: string } | null;
  /** The main category's path, top-level first (built by the page from the visible categories). */
  crumbs?: { slug: string; name: string }[];
  /** The shoe's 3D model (plan 09); null → the 3D controls stay disabled. */
  model?: ShoeModel | null;
}) {
  // Hooks first, branches after.
  const d = useProductDetail(props);
  const [picked, setPicked] = useState<string | null>(null);
  const [fullscreen, setFullscreen] = useState(false);
  // A color pick swaps the photo: a new selection image wins over a thumbnail or arrow step.
  useEffect(() => setPicked(null), [d.imageUrl]);
  // Plan 09: the photo box shows the 3D shoe while mode3d; a failure returns to photos with note3d.
  const [mode3d, setMode3d] = useState(false);
  const [note3d, setNote3d] = useState<string | null>(null);
  const colorChoiceId = d.optionGroups.find((g) => g.isColor)?.choices.find((c) => c.selected)?.choiceId ?? null;
  // Plans 10 + 12: Customize. `picks` is the swatch per zone (0/missing = the colorway's Original);
  // the design always starts from the picked Color choice, so a colorway change keeps the changed parts.
  // The picks survive closing the card, so Your design resumes them.
  const [customizing, setCustomizing] = useState(false);
  const [picks, setPicks] = useState<Record<string, number>>({});
  const zones = useMemo(() => (props.model ? modelZones(props.model) : []), [props.model]);
  const [activeZone, setActiveZone] = useState<string>("upper");
  useEffect(() => { if (zones.length && !zones.includes(activeZone)) setActiveZone(zones[0]); }, [zones]); // eslint-disable-line react-hooks/exhaustive-deps
  const design: Design = useMemo(() => ({ baseChoiceId: colorChoiceId, picks }), [colorChoiceId, picks]);
  const designCode = props.model ? encodeDesign(props.model, design) : "";
  const changed = isChanged(design);
  const colors3d = useMemo(() => {
    if (!props.model) return {};
    return customizing ? designNodeColors(props.model, design) : nodeColors(props.model, colorChoiceId);
  }, [props.model, colorChoiceId, customizing, design]);
  const colorGroupId = d.optionGroups.find((g) => g.isColor)?.id;
  /** Put a decoded design on the page: its colorway in the Color row, its picks in the card. */
  const applyDesign = (dsg: Design) => {
    if (colorGroupId && dsg.baseChoiceId && dsg.baseChoiceId !== colorChoiceId) d.selectOption(colorGroupId, dsg.baseChoiceId);
    setPicks(dsg.picks);
  };
  const pickZone = (zone: string, index: number, kind: SwatchKind) => {
    track("part_color_changed", { product_id: d.product?.id, product_slug: d.product?.slug, part: zone, swatch: kind });
    setPicks((cur) => {
      const next = { ...cur };
      if (index > 0) next[zone] = index; else delete next[zone];
      return next;
    });
  };
  const resetDesign = () => setPicks({});
  // Saving (plan 10): signed in → SavedDesigns; signed out → stash the design and sign in, back here.
  const member = useMember();
  const [designTitle, setDesignTitle] = useState("");
  const [savedId, setSavedId] = useState<string | null>(null);
  const [saveStatus, setSaveStatus] = useState<"idle" | "saving" | "saved" | "error">("idle");
  const [customizeNote, setCustomizeNote] = useState<string | null>(null);
  useEffect(() => setSaveStatus((st) => (st === "saved" ? "idle" : st)), [designCode, designTitle]);
  const saveDraft = async (asNew: boolean) => {
    if (!d.product || !props.model) return;
    setSaveStatus("saving");
    const colorChoice = d.optionGroups.find((g) => g.isColor)?.choices.find((c) => c.choiceId === colorChoiceId);
    const input: DesignInput = {
      title: designTitle, productId: d.product.id, productSlug: d.product.slug, productName: d.product.name,
      baseChoiceId: colorChoiceId ?? "", baseColor: colorChoice?.name ?? props.model.madeFromColor ?? "",
      designCode, colors: toStored(props.model, design),
    };
    try {
      const m = await import("../../lib/saved-designs");
      const id = await m.saveDesign(input, asNew ? null : savedId);
      track("design_saved", { product_id: d.product.id, product_slug: d.product.slug, parts_changed: Object.keys(picks).length, is_update: !asNew && !!savedId });
      setSavedId(id);
      if (!designTitle.trim()) setDesignTitle(`${d.product.name} design`);
      setSaveStatus("saved");
    } catch (e) {
      captureError(e, { stage: "design_save", product_slug: d.product.slug });
      setSaveStatus("error");
    }
  };
  const signInToSave = async () => {
    if (!d.product) return;
    const m = await import("../../lib/saved-designs");
    m.stashDraft({ slug: d.product.slug, title: designTitle, code: designCode, savedId });
    track("customize_sign_in_prompted", { product_id: d.product.id, product_slug: d.product.slug }, true);
    window.location.assign(`/login?returnTo=${encodeURIComponent(`/products/${d.product.slug}?customize=1`)}`);
  };
  // Back from sign-in (?customize=1) or My designs (?design=<id>): reopen 3D + Customize with the design.
  const restored = useRef(false);
  useEffect(() => {
    if (restored.current || !d.product || !props.model) return;
    const params = new URLSearchParams(window.location.search);
    const designId = params.get("design");
    if (!params.has("customize") && !designId) return;
    restored.current = true;
    const model = props.model;
    const clearParams = () => {
      params.delete("customize");
      params.delete("design");
      history.replaceState(null, "", `${location.pathname}${params.size ? `?${params}` : ""}${location.hash}`);
    };
    if (designId) {
      // A saved design: read it with the shopper's session (author-only).
      void import("../../lib/saved-designs").then(async (m) => {
        try {
          const saved = await m.getMyDesign(designId);
          const dsg = saved && saved.productId === d.product!.id ? decodeDesign(model, saved.designCode) : null;
          if (!saved || saved.productId !== d.product!.id) {
            setCustomizeNote(member.loggedIn || saved ? "That design isn't available for this shoe." : "Sign in to open your saved design.");
          } else if (!dsg) {
            setCustomizeNote("This design was made for an older version of the shoe, so it opens from the picked color.");
          } else {
            applyDesign(dsg);
            setDesignTitle(saved.title);
            setSavedId(saved.id);
            track("design_opened", { product_id: d.product!.id, product_slug: d.product!.slug });
          }
        } catch (e) {
          // Signed out (or someone else's design): Wix refuses the read (WDE0027) — a sign-in prompt, not an error.
          if (/WDE0027|permission/i.test(String((e as Error)?.message ?? e))) {
            setCustomizeNote("Sign in to open your saved design.");
          } else {
            captureError(e, { stage: "design_open", product_slug: d.product!.slug });
            setCustomizeNote("Your saved design couldn't be opened. Try again from My designs.");
          }
        }
        openCustomize("saved_design");
        clearParams();
      });
      return;
    }
    void import("../../lib/saved-designs").then((m) => {
      const stash = m.takeDraft(d.product!.slug);
      const dsg = stash ? decodeDesign(model, stash.code) : null;
      if (stash && dsg) {
        applyDesign(dsg);
        setDesignTitle(stash.title);
        setSavedId(stash.savedId);
      }
      openCustomize("draft");
      clearParams();
    });
  }, [d.product?.id]); // eslint-disable-line react-hooks/exhaustive-deps
  // One viewer session per open (tracking): when it opened, and whether the shopper turned or zoomed it.
  const session3d = useRef<{ openedAt: number; interacted: boolean } | null>(null);
  const colorName = d.optionGroups.find((g) => g.isColor)?.choices.find((c) => c.selected)?.name;
  const base3d = () => ({ product_id: d.product?.id, product_slug: d.product?.slug });
  const open3D = (trigger: "button" | "thumbnail") => {
    if (!props.model || mode3d) return;
    session3d.current = { openedAt: performance.now(), interacted: false };
    track("viewer_opened", { ...base3d(), trigger, color: colorName });
    setNote3d(null);
    setMode3d(true);
  };
  /** Open Customize (and 3D if it isn't open): the Customize button, the Your design swatch, or a link. */
  function openCustomize(source: "button" | "swatch" | "saved_design" | "draft") {
    if (!props.model) return;
    track("customize_opened", { product_id: d.product?.id, product_slug: d.product?.slug, source });
    if (!mode3d) {
      session3d.current = { openedAt: performance.now(), interacted: false };
      track("viewer_opened", { ...base3d(), trigger: source === "button" ? "button" : source === "swatch" ? "swatch" : "link", color: colorName });
      setNote3d(null);
      setMode3d(true);
    }
    setCustomizing(true);
  }
  const endSession3d = (beforeNavigation = false) => {
    const sess = session3d.current;
    if (!sess) return;
    session3d.current = null;
    track("viewer_closed", { ...base3d(), duration_ms: Math.round(performance.now() - sess.openedAt), interacted: sess.interacted }, beforeNavigation);
  };
  const close3D = () => {
    if (!mode3d) return;
    endSession3d();
    setCustomizing(false);
    setMode3d(false);
  };
  const loaded3D = () => {
    const sess = session3d.current;
    track("viewer_loaded", { ...base3d(), load_ms: sess ? Math.round(performance.now() - sess.openedAt) : undefined, model_bytes: props.model?.bytes });
  };
  const interacted3D = () => {
    const sess = session3d.current;
    if (!sess || sess.interacted) return;
    sess.interacted = true;
    track("viewer_interacted", base3d());
  };
  const failed3D = (reason: ViewerFailure, error: Error) => {
    session3d.current = null;
    track("viewer_failed", { ...base3d(), reason });
    captureError(error, { product_slug: d.product?.slug, model_url: props.model?.url, stage: reason });
    setCustomizing(false);
    setMode3d(false);
    setNote3d(NOTE_3D_FAILED);
  };
  // A color pick while the viewer is open (the model recolors through colors3d).
  const lastColor = useRef(colorChoiceId);
  useEffect(() => {
    if (lastColor.current === colorChoiceId) return;
    lastColor.current = colorChoiceId;
    if (mode3d) track("viewer_color_changed", { ...base3d(), color: colorName });
  }, [colorChoiceId]); // eslint-disable-line react-hooks/exhaustive-deps
  // Leaving the page with the viewer open still closes the session (beacon).
  useEffect(() => {
    if (!mode3d) return;
    const onHide = () => endSession3d(true);
    window.addEventListener("pagehide", onHide);
    return () => window.removeEventListener("pagehide", onHide);
  }, [mode3d]); // eslint-disable-line react-hooks/exhaustive-deps
  // Top of the purchase funnel: once per product shown (not per variant pick).
  const viewedId = d.product?.id;
  useEffect(() => {
    if (!viewedId || !d.product) return;
    track("product_viewed", {
      product_id: viewedId,
      product_slug: d.product.slug,
      product_name: d.product.name,
      price: d.product.price,
      compare_at_price: d.product.compareAtPrice ?? undefined,
      category_slug: props.mainCategory?.slug,
    });
  }, [viewedId]); // eslint-disable-line react-hooks/exhaustive-deps

  if (d.notFound) {
    return (
      <div className="mx-auto max-w-[1440px] px-5 py-24 text-center md:px-10">
        <h1 className="text-h2 font-bold">This shoe isn't available</h1>
        <p className="mt-2 text-muted-foreground">It may have sold out for good or moved.</p>
        <a href="/shop" className="btn-primary mt-8">Shop all sneakers</a>
      </div>
    );
  }

  if (!d.product) {
    return (
      <div className="mx-auto grid max-w-[1440px] gap-8 px-5 py-8 md:grid-cols-2 md:px-10" aria-hidden="true">
        <div className="aspect-square animate-pulse rounded-md bg-secondary" />
        <div className="space-y-4">
          <div className="h-10 w-2/3 animate-pulse rounded-sm bg-secondary" />
          <div className="h-6 w-1/4 animate-pulse rounded-sm bg-secondary" />
          <div className="h-12 animate-pulse rounded-sm bg-secondary" />
        </div>
      </div>
    );
  }

  const p = d.product;
  const gallery = p.gallery;
  const primary = picked ?? d.imageUrl ?? gallery[0] ?? "";
  const index = Math.max(0, gallery.indexOf(primary));
  const step = (i: number) => gallery.length && setPicked(gallery[((i % gallery.length) + gallery.length) % gallery.length]);
  const primaryImg = imgAttrs(primary, "(min-width: 768px) 45vw, 100vw");

  const section = (re: RegExp) => p.infoSections.find((s) => re.test(s.title));
  const features = section(/^features?$/i);
  const materials = section(/^materials?$/i);
  const care = section(/^care$/i);
  const others = p.infoSections.filter((s) => s !== features && s !== materials && s !== care);
  const colorGroup = d.optionGroups.find((g) => g.isColor);
  const colorway = colorGroup?.choices.find((c) => c.selected)?.name ?? colorGroup?.choices.map((c) => c.name).join(" / ") ?? "";
  const details: [string, string][] = [
    ["Colorway", colorway],
    ["Material", materials ? text(materials.html) : ""],
    ["Product Care", care ? text(care.html) : ""],
    ...others.map((s): [string, string] => [s.title, text(s.html)]),
    ["SKU", d.variant?.sku ?? ""],
  ].filter((r): r is [string, string] => !!r[1]);
  const perks: Perk[] = props.perks?.length ? [...props.perks, { title: "Secure Checkout", text: "Checkout secured by Wix", icon: "lock" }] : [];
  const recs = props.recommendations ?? [];
  const has3D = !!props.model;
  // Plan 12: the Your design swatch (a pie of the design's colors) and the Customize card under Color.
  const designPie = (() => {
    if (!props.model) return "";
    const cs = Object.values(zoneColors(props.model, design));
    if (!cs.length) return "";
    return `conic-gradient(${cs.map((c, i) => `${c} ${(i * 360) / cs.length}deg ${((i + 1) * 360) / cs.length}deg`).join(", ")})`;
  })();
  const yourDesign = props.model
    ? {
        active: customizing,
        legend: `Your design (${designCode})`,
        swatch: (
          <button type="button" aria-label="Your design: customize this shoe" aria-pressed={customizing} title="Your design"
            onClick={() => (customizing ? undefined : openCustomize("swatch"))}
            className={`h-9 w-9 rounded-full border border-border ring-offset-2 ring-offset-background md:h-10 md:w-10 ${customizing ? "ring-2 ring-foreground" : ""}`}
            style={{ background: designPie }} />
        ),
        below: customizing ? (
          <Suspense fallback={<div className="mt-4 h-72 animate-pulse rounded-sm bg-secondary" aria-hidden="true" />}>
            <CustomizePanel model={props.model} productName={p.name} zones={zones} design={design} code={designCode}
              activeZone={activeZone} onZone={setActiveZone} onPick={pickZone} onReset={resetDesign} onClose={() => setCustomizing(false)}
              changed={changed} note={customizeNote}
              save={{ loggedIn: member.loggedIn, title: designTitle, onTitle: setDesignTitle, savedId, status: saveStatus, onSave: (asNew) => void saveDraft(asNew), onSignIn: () => void signInToSave() }} />
          </Suspense>
        ) : null,
      }
    : undefined;
  const thumbBtn = "aspect-square w-12 shrink-0 overflow-hidden rounded-sm border bg-surface md:w-full";

  return (
    <div className="mx-auto max-w-[1440px] px-5 pb-16 pt-5 md:px-10 md:pb-24 md:pt-8">
      <div className="md:grid md:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)] md:gap-10 lg:gap-14">
        {/* Gallery: thumbnails left of the photo on md+, a row under a bounded band on phones. */}
        {/* Plan 12: while customizing on phones, the 3D band stays pinned under the header so the shoe
            stays in view beside the card (the thumbnails hide). */}
        <div className={`flex flex-col gap-3 md:flex-row-reverse md:items-start md:gap-6 ${customizing ? "max-md:sticky max-md:top-[var(--header-h,4rem)] max-md:z-20 max-md:-mx-5 max-md:bg-background max-md:px-5 max-md:pb-2" : ""}`}>
          <div className="relative flex max-h-[32vh] flex-1 items-center justify-center overflow-hidden rounded-sm bg-surface md:aspect-square md:max-h-none">
            {mode3d && props.model ? (
              <div className="aspect-square h-[32vh] max-w-full md:h-full md:w-full">
                <Suspense fallback={<span className="absolute inset-0 m-auto h-8 w-8 animate-spin rounded-full border-2 border-border border-t-foreground" aria-hidden="true" />}>
                  <ShoeViewer model={props.model} colors={colors3d} label={`${p.name} in 3D${colorway && colorGroup?.choices.some((c) => c.selected) ? `, ${colorway}` : ""}. Drag to turn, scroll or pinch to zoom.`}
                    onLoaded={loaded3D} onFailed={failed3D} onInteract={interacted3D} />
                </Suspense>
              </div>
            ) : "src" in primaryImg ? (
              <img {...primaryImg} loading="eager" alt={colorway && colorGroup?.choices.some((c) => c.selected) ? `${p.name} in ${colorway}` : p.name}
                className="h-full max-h-[32vh] w-full object-contain md:max-h-none" />
            ) : (
              <div className="flex aspect-square w-full items-center justify-center text-muted-foreground">{p.name}</div>
            )}
            {!mode3d && gallery.length > 0 && (
              <button type="button" onClick={() => setFullscreen(true)} aria-label="View photo full screen" className="absolute right-3 top-3 flex h-10 w-10 items-center justify-center rounded-sm bg-card/80 hover:bg-card">
                <Icon name="expand" size={20} />
              </button>
            )}
            {!mode3d && gallery.length > 1 && (
              <>
                <button type="button" onClick={() => step(index - 1)} aria-label="Previous photo" className="absolute left-3 top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-card shadow-sm hover:bg-secondary"><Icon name="prev" size={18} /></button>
                <button type="button" onClick={() => step(index + 1)} aria-label="Next photo" className="absolute right-3 top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-card shadow-sm hover:bg-secondary"><Icon name="next" size={18} /></button>
              </>
            )}
            {mode3d ? (
              <div className="absolute inset-x-0 bottom-3 flex justify-center gap-2">
                <button type="button" onClick={close3D} aria-label="Back to photos"
                  className="flex items-center gap-2 rounded-full bg-card px-4 py-2 font-display text-base font-semibold shadow-sm hover:bg-secondary">
                  <Icon name="photo" size={18} /> Photos
                </button>
                {!customizing && (
                  <button type="button" onClick={() => openCustomize("button")}
                    className="flex items-center gap-2 rounded-full bg-foreground px-4 py-2 font-display text-base font-semibold text-background shadow-sm hover:bg-hover">
                    <Icon name="brush" size={18} /> Customize
                  </button>
                )}
              </div>
            ) : (
              <button type="button" disabled={!has3D} onClick={() => open3D("button")} title={has3D ? undefined : "Coming soon"} aria-label={has3D ? "View in 3D" : "3D view — coming soon"}
                className={`absolute bottom-3 left-1/2 flex -translate-x-1/2 items-center gap-2 rounded-full bg-card px-4 py-2 font-display text-base font-semibold shadow-sm ${has3D ? "hover:bg-secondary" : "opacity-60"}`}>
                <Icon name="cube" size={18} /> 3D
              </button>
            )}
            {note3d && (
              <p role="status" className="absolute left-3 right-16 top-3 rounded-sm bg-card/95 px-3 py-2 text-sm shadow-sm">{note3d}</p>
            )}
          </div>
          <div className={`flex gap-2 overflow-x-auto pb-1 md:w-[88px] md:shrink-0 md:flex-col md:gap-3 md:overflow-visible md:pb-0 ${customizing ? "max-md:hidden" : ""}`} role="list" aria-label="Product images">
            {gallery.length > 1 &&
              gallery.map((url, i) => {
                const thumb = imgAttrs(url, "88px");
                const active = !mode3d && url === primary;
                return (
                  <button key={url} type="button" role="listitem" onClick={() => { close3D(); setPicked(url); }} aria-label={`Show photo ${i + 1} of ${gallery.length}`} aria-pressed={active}
                    className={`${thumbBtn} ${active ? "border-2 border-foreground" : "border-border"}`}>
                    {"src" in thumb && <img {...thumb} alt="" className="h-full w-full object-cover" />}
                  </button>
                );
              })}
            <button type="button" role="listitem" disabled={!has3D} onClick={() => open3D("thumbnail")} title={has3D ? undefined : "Coming soon"} aria-label={has3D ? "View in 3D" : "3D view — coming soon"}
              aria-pressed={has3D ? mode3d : undefined}
              className={`${thumbBtn} flex flex-col items-center justify-center gap-1 ${mode3d ? "border-2 border-foreground" : "border-border"} ${has3D ? "text-foreground hover:bg-secondary" : "text-muted-foreground opacity-60"}`}>
              <Icon name="cube" size={22} />
              <span className="font-display text-sm font-semibold">3D</span>
            </button>
          </div>
        </div>

        {/* Buy column */}
        <div className="mt-4 md:mt-0">
          {(props.crumbs?.length ?? 0) > 0 && (
            <nav aria-label="Breadcrumb" className="mb-2 flex flex-wrap items-center gap-x-1.5 text-sm text-muted-foreground md:mb-3">
              <a href="/" className="text-muted-foreground no-underline hover:text-foreground">Home</a>
              {props.crumbs!.map((c) => (
                <span key={c.slug} className="contents">
                  <span aria-hidden="true">/</span>
                  <a href={`/category/${c.slug}`} className="text-muted-foreground no-underline hover:text-foreground">{c.name}</a>
                </span>
              ))}
              {customizing && (
                <span className="contents">
                  <span aria-hidden="true">/</span>
                  <span className="text-muted-foreground">{p.name}</span>
                  <span aria-hidden="true">/</span>
                  <span aria-current="page" className="text-foreground">Customize</span>
                </span>
              )}
            </nav>
          )}
          {props.mainCategory && <p className="hidden text-sm text-muted-foreground md:block">{props.mainCategory.name} shoe</p>}
          {(p.ribbons.length > 0 || has3D) && (
            <div className="mt-2 flex flex-wrap gap-1.5">
              {p.ribbons.map((r) => <Ribbon key={r} label={r} />)}
              {has3D && <span className="badge bg-surface text-muted-foreground">Customizable</span>}
            </div>
          )}
          <h1 className="mt-1 font-display text-[2rem] font-bold uppercase leading-[1.05] md:text-[2.75rem]">{p.name}</h1>
          <div className="mt-3 flex flex-wrap items-baseline gap-x-3">
            <span className={`font-display text-[1.75rem] font-bold leading-none md:text-[2rem] ${d.compareAtPrice ? "text-brand-text" : ""}`}>{d.price}</span>
            {d.compareAtPrice && (
              <span className="font-display text-xl text-muted-foreground line-through">
                <span className="sr-only">Was </span>{d.compareAtPrice}
              </span>
            )}
            {d.pricePerUnit && <span className="text-sm text-muted-foreground">{d.pricePerUnit}</span>}
          </div>
          {p.discountNames.length > 0 && <p className="mt-1 text-sm font-medium text-brand-text">{p.discountNames.join(" · ")}</p>}

          <div className="mt-4 md:mt-7">
            <OptionPicker detail={d} appearance="design" colorExtra={yourDesign} />
          </div>
        </div>
      </div>

      {perks.length > 0 && (
        <ul className="mt-10 grid gap-3 md:mt-14 md:grid-cols-3 md:gap-4" aria-label="Shopping perks">
          {perks.map((k) => (
            <li key={k.title} className="flex items-center gap-5 rounded-sm bg-card/60 px-6 py-5">
              <Icon name={k.icon} />
              <span>
                <span className="block font-display text-lg font-semibold">{k.title}</span>
                {k.text && <span className="block text-sm text-muted-foreground">{k.text}</span>}
              </span>
            </li>
          ))}
        </ul>
      )}

      {(p.descriptionHtml || features) && (
        <section aria-labelledby="h-about" className="mt-12 grid gap-8 border-t border-border pt-10 md:grid-cols-2 md:gap-0">
          <div className="md:border-r md:border-border md:pr-12">
            <h2 id="h-about" className="text-[1.75rem] font-bold">About This Product</h2>
            {p.descriptionHtml && (
              <div className="mt-4 text-base leading-7 text-muted-foreground [&_p+p]:mt-3 [&_strong]:font-semibold" dangerouslySetInnerHTML={{ __html: p.descriptionHtml }} />
            )}
          </div>
          {features && (
            <ul className="flex flex-col justify-center gap-4 md:pl-12" aria-label={features.title}>
              {lines(features.html).map((l) => (
                <li key={l} className="flex items-center gap-4 text-base text-muted-foreground">
                  <span className="text-foreground"><Icon name="check" size={22} /></span>
                  {l}
                </li>
              ))}
            </ul>
          )}
        </section>
      )}

      {details.length > 0 && (
        <section aria-labelledby="h-details" className="mt-12 border-t border-border pt-10">
          <h2 id="h-details" className="text-[1.75rem] font-bold">Product Details</h2>
          <dl className="mt-4 max-w-2xl">
            {details.map(([k, v]) => (
              <div key={k} className="grid grid-cols-[9rem_1fr] gap-4 border-b border-border py-2.5 text-base md:grid-cols-[12rem_1fr]">
                <dt className="text-foreground">{k}</dt>
                <dd className="text-muted-foreground">{v}</dd>
              </div>
            ))}
          </dl>
        </section>
      )}

      {recs.length > 0 && (
        <section aria-labelledby="h-recs" className="mt-12 border-t border-border pt-10">
          <div className="flex items-end justify-between gap-4">
            <h2 id="h-recs" className="text-[1.75rem] font-bold md:text-[2rem]">You Might Also Like</h2>
            <a href={props.mainCategory ? `/category/${props.mainCategory.slug}` : "/shop"} className="font-display text-base font-semibold text-foreground no-underline hover:underline md:text-lg">View All</a>
          </div>
          <div className="mt-6 grid grid-cols-2 gap-x-4 gap-y-8 md:grid-cols-4 md:gap-x-6">
            {recs.map((r, i) => (
              <ProductTile key={r.id} product={r} index={i} list="recommendations" page="product" categorySlug={props.mainCategory?.slug} sizes="(min-width: 768px) 23vw, 50vw" />
            ))}
          </div>
        </section>
      )}

      {fullscreen && gallery.length > 0 && (
        <Lightbox urls={gallery} index={index} alt={p.name} onIndex={step} onClose={() => setFullscreen(false)} />
      )}
    </div>
  );
}
