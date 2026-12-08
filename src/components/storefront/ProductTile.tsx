// The design's product tile (plans 05 and 06), shared by the home rows and the explore grid:
// pastel square photo with the bag button on it, then the name (uppercase, condensed) with the price
// at its right. The product is a Wix Stores DTO; a click on the link sends `product_clicked`.
import QuickAdd from "./QuickAdd";
import { imgAttrs } from "../../wix/media";
import { track } from "../../lib/analytics";
import type { ProductSummary } from "../../wix/storefront/types";

const TILE_BG = ["bg-tile-1", "bg-tile-2", "bg-tile-3", "bg-tile-4"];

export type TileList = "new_arrivals" | "popular" | "explore" | "recommendations";

/** "From", a range, or the price with its labelled "was" — straight from the DTO (kit contract). */
function Price({ p }: { p: ProductSummary }) {
  if (p.fromPrice) return <span>From {p.price}</span>;
  if (p.price !== p.maxPrice) return <span>{p.price} – {p.maxPrice}</span>;
  if (p.compareAtPrice) {
    return (
      <span className="flex flex-wrap items-baseline justify-end gap-x-1.5">
        <span className="text-brand-text">{p.price}</span>
        <span className="text-sm font-normal text-muted-foreground line-through">
          <span className="sr-only">Was </span>
          {p.compareAtPrice}
        </span>
      </span>
    );
  }
  return <span>{p.price}</span>;
}

export default function ProductTile({
  product: p,
  index,
  list,
  page,
  sizes,
  categorySlug,
}: {
  product: ProductSummary;
  index: number;
  list: TileList;
  page: "home" | "explore" | "product" | "cart";
  sizes: string;
  categorySlug?: string;
}) {
  const img = imgAttrs(p.imageUrl, sizes);
  return (
    <div className="relative flex flex-col">
      <a
        href={`/products/${p.slug}`}
        className="flex flex-col text-foreground no-underline"
        onClick={() =>
          track(
            "product_clicked",
            { product_id: p.id, product_slug: p.slug, product_name: p.name, price: p.price, list, position: index + 1, page, category_slug: categorySlug },
            true,
          )
        }
      >
        <div className={`relative aspect-square overflow-hidden rounded-sm ${TILE_BG[index % TILE_BG.length]}`}>
          {"src" in img ? (
            <img {...img} alt={p.name} className="h-full w-full object-cover transition-transform duration-500 hover:scale-[1.03]" />
          ) : (
            <div className="flex h-full w-full items-center justify-center px-4 text-center text-sm text-muted-foreground">{p.name}</div>
          )}
          {p.ribbons.length > 0 && (
            <div className="absolute left-2.5 top-2.5 flex flex-wrap gap-1.5">
              {p.ribbons.map((r) => <span key={r} className="badge">{r}</span>)}
            </div>
          )}
        </div>
        {/* Name and price share the row as drawn; the price wraps under a long name instead of being clipped. */}
        <div className="mt-3 flex min-w-0 flex-wrap items-baseline justify-between gap-x-3 gap-y-0.5 font-display text-base font-semibold uppercase md:text-lg">
          <h3 className="min-w-0 break-words font-semibold">{p.name}</h3>
          <p className="normal-case"><Price p={p} /></p>
        </div>
      </a>
      {/* The design's bag button: a photo-sized overlay box, outside the link (plan 05). */}
      <div className="pointer-events-none absolute inset-x-0 top-0 aspect-square">
        <QuickAdd product={p} appearance="icon" />
      </div>
    </div>
  );
}
