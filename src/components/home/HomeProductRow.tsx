// A home product row in the home design's tile (plan 05): pastel square photo with the bag button
// on it, then the name (uppercase, condensed) with the price at its right. Products are Wix Stores
// DTOs fetched by the page; clicks on a tile's link send `product_clicked` to PostHog.
import QuickAdd from "../storefront/QuickAdd";
import { imgAttrs } from "../../wix/media";
import { track } from "../../lib/analytics";
import type { ProductSummary } from "../../wix/storefront/types";

const TILE_BG = ["bg-tile-1", "bg-tile-2", "bg-tile-3", "bg-tile-4"];

export type HomeList = "new_arrivals" | "popular";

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

export default function HomeProductRow({ products, list, columns }: { products: ProductSummary[]; list: HomeList; columns: 3 | 4 }) {
  const grid = columns === 3 ? "md:grid-cols-3" : "md:grid-cols-4";
  const sizes = columns === 3 ? "(min-width: 768px) 30vw, 50vw" : "(min-width: 768px) 23vw, 50vw";
  return (
    <div className={`grid grid-cols-2 gap-x-4 gap-y-8 md:gap-x-6 ${grid}`}>
      {products.map((p, i) => {
        const img = imgAttrs(p.imageUrl, sizes);
        const href = `/products/${p.slug}`;
        return (
          <div key={p.id} className="relative flex flex-col">
            <a
              href={href}
              className="flex flex-col text-foreground no-underline"
              onClick={() =>
                track(
                  "product_clicked",
                  { product_id: p.id, product_slug: p.slug, product_name: p.name, price: p.price, list, position: i + 1, page: "home" },
                  true,
                )
              }
            >
              <div className={`relative aspect-square overflow-hidden rounded-sm ${TILE_BG[i % TILE_BG.length]}`}>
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
      })}
    </div>
  );
}
