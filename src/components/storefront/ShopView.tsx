import { useMemo, useState } from "react";
import { useShop } from "../../hooks/storefront/useShop";
import FilterPanel from "./FilterPanel";
import ProductCard, { ProductCardSkeleton } from "./ProductCard";
import type { Category, ProductSummary } from "../../wix/storefront/types";

const byOrder = (a: Category, b: Category) => a.index - b.index || a.name.localeCompare(b.name);

/** Category links: top-level on /shop; on a category page its children, else its siblings. */
function categoryLinks(categories: Category[], scopeId: string | null) {
  if (!scopeId) return categories.filter((c) => c.parentId === null).sort(byOrder);
  const scope = categories.find((c) => c.id === scopeId);
  const children = categories.filter((c) => c.parentId === scopeId).sort(byOrder);
  if (children.length) return children;
  return categories.filter((c) => c.parentId === (scope?.parentId ?? null)).sort(byOrder);
}

export default function ShopView(props: {
  initialProducts?: ProductSummary[];
  initialCategories?: Category[];
  initialCategoryId?: string | null;
}) {
  const rawShop = useShop(props);
  // The store reports loading during SSR and the first client fetch; dim only after the
  // shopper's own sort/filter change (prompts/agent_instructions.md, Known gotchas).
  const [touched, setTouched] = useState(false);
  const shop = useMemo(() => {
    const mark = <A extends unknown[], R>(fn: (...a: A) => R) => (...a: A) => { setTouched(true); return fn(...a); };
    return {
      ...rawShop,
      setSort: mark(rawShop.setSort),
      setFilters: mark(rawShop.setFilters),
      toggleChoice: mark(rawShop.toggleChoice),
      clearFilters: mark(rawShop.clearFilters),
      setActiveCategoryId: mark(rawShop.setActiveCategoryId),
    };
  }, [rawShop]);
  const { products, categories, activeCategoryId, loading, error, retry, hasActiveFilters, clearFilters, hasMore, loadMore, loadingMore } = shop;
  const dim = loading && touched;

  const scopeId = props.initialCategoryId ?? null;
  const links = categoryLinks(categories, scopeId);
  const scope = scopeId ? categories.find((c) => c.id === scopeId) : null;
  const allHref = scope?.parentId ? `/category/${categories.find((c) => c.id === scope.parentId)?.slug ?? ""}` : "/shop";

  return (
    <div>
      {links.length > 1 && (
        <nav aria-label="Categories" className="mb-6 flex gap-2 overflow-x-auto pb-1">
          <a
            href={scopeId && links.some((c) => c.parentId === scopeId) ? `/category/${scope?.slug}` : allHref}
            className={`shrink-0 rounded-control border px-4 py-2 text-sm font-semibold no-underline ${
              !activeCategoryId || (scopeId && links.every((c) => c.id !== activeCategoryId))
                ? "border-foreground bg-foreground text-background"
                : "border-border bg-card text-foreground hover:border-foreground"
            }`}
          >
            {scopeId && links.some((c) => c.parentId === scopeId) ? `All ${scope?.name ?? ""}` : "All"}
          </a>
          {links.map((c) => (
            <a
              key={c.id}
              href={`/category/${c.slug}`}
              aria-current={c.id === activeCategoryId ? "page" : undefined}
              className={`shrink-0 rounded-control border px-4 py-2 text-sm font-semibold no-underline ${
                c.id === activeCategoryId
                  ? "border-foreground bg-foreground text-background"
                  : "border-border bg-card text-foreground hover:border-foreground"
              }`}
            >
              {c.name}
            </a>
          ))}
        </nav>
      )}

      <FilterPanel shop={shop}>
        {error ? (
          <div role="alert" className="rounded-md border border-border bg-card p-8 text-center">
            <p className="font-semibold">We couldn't load the shoes</p>
            <p className="mt-1 text-sm text-muted-foreground">Check your connection and try again.</p>
            <button type="button" onClick={retry} className="btn-secondary mt-5">Try again</button>
          </div>
        ) : products === null ? (
          <div className="grid grid-cols-2 gap-x-4 gap-y-8 lg:grid-cols-3 xl:grid-cols-4">
            {Array.from({ length: 8 }, (_, i) => <ProductCardSkeleton key={i} index={i} />)}
          </div>
        ) : products.length === 0 ? (
          hasActiveFilters ? (
            <div className="rounded-md border border-border bg-card p-8 text-center">
              <p className="font-semibold">No shoes match these filters</p>
              <p className="mt-1 text-sm text-muted-foreground">Try removing a filter or widening the price range.</p>
              <button type="button" onClick={clearFilters} className="btn-secondary mt-5">Clear filters</button>
            </div>
          ) : (
            <div className="rounded-md border border-border bg-card p-8 text-center">
              <p className="font-semibold">No shoes here yet</p>
              <p className="mt-1 text-sm text-muted-foreground">New styles are on the way.</p>
              {scopeId && <a href="/shop" className="btn-secondary mt-5">Shop all shoes</a>}
            </div>
          )
        ) : (
          <>
            <div
              aria-busy={dim}
              className={`grid grid-cols-2 gap-x-4 gap-y-8 transition-opacity lg:grid-cols-3 xl:grid-cols-4 ${dim ? "opacity-50" : ""}`}
            >
              {products.map((p, i) => <ProductCard key={p.id} product={p} index={i} />)}
            </div>
            {hasMore && (
              <div className="mt-10 flex justify-center">
                <button type="button" onClick={loadMore} disabled={loadingMore} className="btn-secondary disabled:opacity-60">
                  {loadingMore ? "Loading…" : "Load more"}
                </button>
              </div>
            )}
          </>
        )}
      </FilterPanel>
    </div>
  );
}
