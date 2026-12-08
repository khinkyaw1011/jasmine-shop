import { useEffect, useState } from "react";
import { useProductDetail } from "../../hooks/storefront/useProductDetail";
import OptionPicker from "./OptionPicker";
import { Ribbon } from "./ProductCard";
import { imgAttrs } from "../../wix/media";
import type { ProductDetail } from "../../wix/storefront/types";
import { track } from "../../lib/analytics";

export default function ProductDetailView(props: { initial?: ProductDetail | null; slug?: string }) {
  // Hooks first, branches after.
  const d = useProductDetail(props);
  const [picked, setPicked] = useState<string | null>(null);
  // A color pick swaps the photo: a new selection image wins over a thumbnail clicked earlier.
  useEffect(() => setPicked(null), [d.imageUrl]);
  // Top of the purchase funnel: once per product shown (not per variant pick).
  const viewedId = d.product?.id;
  useEffect(() => {
    if (!viewedId || !d.product) return;
    track("product_viewed", { product_id: viewedId, product_slug: d.product.slug, product_name: d.product.name, price: d.product.price });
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
  const primaryImg = imgAttrs(primary, "(min-width: 768px) 50vw, 100vw");

  return (
    <div className="mx-auto max-w-[1440px] px-5 pt-5 md:px-10 md:pt-8">
      {p.breadcrumbs.length > 0 && (
        <nav aria-label="Breadcrumb" className="mb-5 inline-flex max-w-full flex-wrap items-center gap-x-2 gap-y-1 rounded-md border border-border bg-card px-3.5 py-2 text-sm">
          <a href="/" className="text-foreground no-underline hover:underline">Home</a>
          {p.breadcrumbs.map((c) => (
            <span key={c.id} className="contents">
              <span className="text-muted-foreground" aria-hidden="true">/</span>
              <a href={`/category/${c.slug}`} className="text-foreground no-underline hover:underline">{c.name}</a>
            </span>
          ))}
          <span className="text-muted-foreground" aria-hidden="true">/</span>
          <span className="text-muted-foreground" aria-current="page">{p.name}</span>
        </nav>
      )}

      <div className="md:grid md:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)] md:gap-12 lg:gap-16">
        {/* Gallery: one primary image, bounded on phones, and a thumbnail row under it. */}
        <div className="md:sticky md:top-24 md:self-start">
          <div className="flex max-h-[45vh] items-center justify-center overflow-hidden rounded-md bg-surface md:aspect-square md:max-h-none">
            {"src" in primaryImg ? (
              <img {...primaryImg} loading="eager" alt={p.name} className="h-full max-h-[45vh] w-full object-contain md:max-h-none" />
            ) : (
              <div className="flex aspect-square w-full items-center justify-center text-muted-foreground">{p.name}</div>
            )}
          </div>
          {gallery.length > 1 && (
            <div className="mt-3 flex gap-2 overflow-x-auto pb-1" role="list" aria-label="Product images">
              {gallery.map((url, i) => {
                const thumb = imgAttrs(url, "80px");
                const active = url === primary;
                return (
                  <button
                    key={url}
                    type="button"
                    role="listitem"
                    onClick={() => setPicked(url)}
                    aria-label={`Show image ${i + 1} of ${gallery.length}`}
                    aria-pressed={active}
                    className={`h-16 w-16 shrink-0 overflow-hidden rounded-sm border bg-surface md:h-20 md:w-20 ${active ? "border-foreground border-2" : "border-border"}`}
                  >
                    {"src" in thumb && <img {...thumb} alt="" className="h-full w-full object-cover" />}
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Buy column */}
        <div className="mt-6 md:mt-0">
          {p.ribbons.length > 0 && (
            <div className="mb-3 flex flex-wrap gap-1.5">
              {p.ribbons.map((r) => <Ribbon key={r} label={r} />)}
            </div>
          )}
          <h1 className="text-h3 font-bold uppercase md:text-h1">{p.name}</h1>
          <div className="mt-3 flex flex-wrap items-baseline gap-x-3">
            <span className={`text-h3 font-semibold ${d.compareAtPrice ? "text-brand-text" : ""}`}>{d.price}</span>
            {d.compareAtPrice && (
              <span className="text-base text-muted-foreground line-through">
                <span className="sr-only">Was </span>{d.compareAtPrice}
              </span>
            )}
            {d.pricePerUnit && <span className="text-sm text-muted-foreground">{d.pricePerUnit}</span>}
          </div>
          {p.discountNames.length > 0 && <p className="mt-1 text-sm font-medium text-brand-text">{p.discountNames.join(" · ")}</p>}

          <div className="mt-6">
            <OptionPicker detail={d} showQuantity />
          </div>

          {p.descriptionHtml && (
            <div
              className="mt-10 border-t border-border pt-6 text-base leading-7 text-foreground [&_p+p]:mt-3 [&_strong]:font-semibold"
              dangerouslySetInnerHTML={{ __html: p.descriptionHtml }}
            />
          )}
          {p.infoSections.length > 0 && (
            <div className="mt-6 border-t border-border">
              {p.infoSections.map((s) => (
                <details key={s.title} className="group border-b border-border">
                  <summary className="flex cursor-pointer list-none items-center justify-between py-4 font-semibold [&::-webkit-details-marker]:hidden">
                    {s.title}
                    <svg className="transition-transform group-open:rotate-180" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true"><path d="M6 9l6 6 6-6" /></svg>
                  </summary>
                  <div className="pb-5 text-sm leading-6 text-muted-foreground" dangerouslySetInnerHTML={{ __html: s.html }} />
                </details>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
