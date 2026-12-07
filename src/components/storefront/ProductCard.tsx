import QuickAdd from "./QuickAdd";
import { imgAttrs } from "../../wix/media";
import type { ProductSummary } from "../../wix/storefront/types";

// The design's pastel tile colors, rotated by position so a row never repeats a color.
const TILE_BG = ["bg-tile-1", "bg-tile-2", "bg-tile-3", "bg-tile-4"];

/** Ribbons come only from the merchant. "New…" ribbons use the board's solid red badge; others the tinted one. */
export function Ribbon({ label }: { label: string }) {
  return <span className={/^new\b/i.test(label) ? "badge badge-solid" : "badge"}>{label}</span>;
}

/** Price block per the ProductSummary contract: "From", a range, or the price with a labelled "was". */
export function SummaryPrice({ p }: { p: ProductSummary }) {
  if (p.fromPrice) return <p className="text-base font-semibold">From {p.price}</p>;
  if (p.price !== p.maxPrice) return <p className="text-base font-semibold">{p.price} – {p.maxPrice}</p>;
  if (p.compareAtPrice) {
    return (
      <p className="flex flex-wrap items-baseline gap-x-2 text-base font-semibold">
        <span className="text-brand-text">{p.price}</span>
        <span className="text-sm font-normal text-muted-foreground line-through">
          <span className="sr-only">Was </span>{p.compareAtPrice}
        </span>
      </p>
    );
  }
  return <p className="text-base font-semibold">{p.price}</p>;
}

export default function ProductCard({ product: p, index = 0, sizes = "(min-width: 1024px) 25vw, 50vw" }: {
  product: ProductSummary;
  index?: number;
  sizes?: string;
}) {
  const img = imgAttrs(p.imageUrl, sizes);
  const hover = p.hoverImageUrl ? imgAttrs(p.hoverImageUrl, sizes) : null;
  const soldOut = p.availability === "OUT_OF_STOCK" && !p.preorder;

  return (
    <div className="group relative flex flex-col">
      <a href={`/products/${p.slug}`} className="flex flex-col text-foreground no-underline">
        <div className={`relative aspect-square overflow-hidden rounded-md ${TILE_BG[index % TILE_BG.length]}`}>
          {"src" in img ? (
            <>
              <img {...img} alt={p.name} className="h-full w-full object-cover transition-opacity duration-300" />
              {hover && "src" in hover && (
                <img {...hover} alt="" aria-hidden="true" className="absolute inset-0 h-full w-full object-cover opacity-0 transition-opacity duration-300 group-hover:opacity-100" />
              )}
            </>
          ) : (
            <div className="flex h-full w-full items-center justify-center px-4 text-center text-sm text-muted-foreground">{p.name}</div>
          )}
          {(p.ribbons.length > 0 || soldOut) && (
            <div className="absolute left-2.5 top-2.5 flex flex-wrap gap-1.5">
              {p.ribbons.map((r) => <Ribbon key={r} label={r} />)}
              {soldOut && <span className="badge bg-card text-muted-foreground">Sold out</span>}
            </div>
          )}
        </div>
        <div className="mt-3 flex min-w-0 flex-col gap-1">
          <h3 className="break-words text-sm font-bold uppercase leading-5 tracking-tight">{p.name}</h3>
          <SummaryPrice p={p} />
          {p.pricePerUnit && <p className="text-xs text-muted-foreground">{p.pricePerUnit}</p>}
          {p.discountNames.length > 0 && <p className="text-xs font-medium text-brand-text">{p.discountNames.join(" · ")}</p>}
          {p.swatches.length > 0 ? (
            <div className="mt-1 flex items-center gap-1.5" aria-label={p.optionsSummary || undefined}>
              {p.swatches.slice(0, 5).map((c) => (
                <span key={c} className="h-3.5 w-3.5 rounded-full border border-foreground/15" style={{ backgroundColor: c }} />
              ))}
              {p.swatches.length > 5 && <span className="text-xs text-muted-foreground">+{p.swatches.length - 5}</span>}
            </div>
          ) : (
            p.optionsSummary && <p className="text-xs text-muted-foreground">{p.optionsSummary}</p>
          )}
        </div>
      </a>
      {/* Direct child of the relative tile root: the picker anchors to the tile and takes its width; it pins itself to the bottom (mt-auto). */}
      <div className="h-3 shrink-0" aria-hidden="true" />
      <QuickAdd product={p} />
    </div>
  );
}

/** Same footprint as a tile, for the first load. */
export function ProductCardSkeleton({ index = 0 }: { index?: number }) {
  return (
    <div className="flex flex-col" aria-hidden="true">
      <div className={`aspect-square animate-pulse rounded-md ${TILE_BG[index % TILE_BG.length]}`} />
      <div className="mt-3 h-4 w-3/4 animate-pulse rounded-sm bg-secondary" />
      <div className="mt-2 h-4 w-1/3 animate-pulse rounded-sm bg-secondary" />
      <div className="mt-3 h-10 animate-pulse rounded-sm bg-secondary" />
    </div>
  );
}
