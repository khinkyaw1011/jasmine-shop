// The explore page (plan 06, design `wix-explore.png`), shared by /shop and /category/[slug]:
// a sidebar with the category list (Wix product counts) and the kit's filter groups, a heading with
// the live result count and a search box, and a grid of the design's tiles. Everything runs through
// the kit's useShop: sort/filter/search/paging on Wix, the selection mirrored into the page address.
import { useEffect, useMemo, useRef, useState } from "react";
import { useShop } from "../../hooks/storefront/useShop";
import FilterPanel from "./FilterPanel";
import ProductTile from "./ProductTile";
import { ProductCardSkeleton } from "./ProductCard";
import { choiceType, resultCount, trackCategorySelected, trackProductsFiltered, type FilterType } from "../../lib/shop-tracking";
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

function SearchIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
      <circle cx="11" cy="11" r="7" />
      <path d="M20 20l-3.5-3.5" />
    </svg>
  );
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
  // Filter tracking (plan 06): each shopper action records its kind; products_filtered is sent once
  // the store has gone through loading and settled, so it carries the new result count.
  const pending = useRef<{ type: FilterType; sawLoading: boolean } | null>(null);
  const shop = useMemo(() => {
    const mark = <A extends unknown[], R>(fn: (...a: A) => R, kind?: (...a: A) => FilterType) => (...a: A) => {
      setTouched(true);
      if (kind) pending.current = { type: kind(...a), sawLoading: false };
      return fn(...a);
    };
    return {
      ...rawShop,
      setSort: mark(rawShop.setSort),
      setFilters: mark(rawShop.setFilters, (next) =>
        (next.search ?? "") !== (rawShop.filters.search ?? "") ? "search" : "price",
      ),
      toggleChoice: mark(rawShop.toggleChoice, (id) => choiceType(rawShop, id)),
      clearFilters: mark(rawShop.clearFilters, () => "clear"),
      setActiveCategoryId: mark(rawShop.setActiveCategoryId),
    };
  }, [rawShop]);
  const { products, categories, activeCategoryId, total, filters, loading, error, retry, hasActiveFilters, clearFilters, hasMore, loadMore, loadingMore } = shop;
  const dim = loading && touched;

  const scopeId = props.initialCategoryId ?? null;
  const scope = scopeId ? categories.find((c) => c.id === scopeId) ?? null : null;
  const links = categoryLinks(categories, scopeId);
  const scopeSlug = scope?.slug ?? "all";
  const count = resultCount(shop);

  // A refetch keeps `loading` false (the store marks the new selection current at once) and resets
  // `total` to null until the results land, so null → number is the "settled" signal.
  useEffect(() => {
    const p = pending.current;
    if (!p) return;
    if (loading || total === null) { p.sawLoading = true; return; }
    if (p.sawLoading) { pending.current = null; if (!error) trackProductsFiltered(shop, p.type, scopeSlug); }
  }, [loading, total, error, shop, scopeSlug]);

  // Heading: "N sneakers" on /shop, "N Lifestyle sneakers" for a sport (a child of Sports), else "N {name}".
  const sports = categories.find((c) => c.slug === "sports" && c.parentId === null);
  const label = !scope ? "sneakers" : sports && scope.parentId === sports.id ? `${scope.name} sneakers` : scope.name;

  // Search box: a local draft, synced when the store's search changes (a shared link, Clear all).
  const [term, setTerm] = useState(filters.search ?? "");
  useEffect(() => setTerm(filters.search ?? ""), [filters.search]);
  const submitSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const q = term.trim();
    if ((filters.search ?? "") !== q) shop.setFilters({ ...filters, search: q || undefined });
  };

  const hasChildren = (c: Category) => categories.some((x) => x.parentId === c.id);
  const countOf = (c: Category) => (c.productCount != null && !hasChildren(c) ? ` (${c.productCount})` : "");
  const isActive = (c: Category) => c.id === (activeCategoryId ?? scopeId);

  const heading = (
    <div className="flex min-w-0 flex-1 flex-wrap items-center justify-between gap-x-8 gap-y-4">
      <h1 className="min-w-0 font-display text-[2.25rem] font-bold uppercase leading-none md:text-[2.75rem] lg:text-[3.25rem]" aria-live="polite">
        {count != null && `${count} `}
        {label}
      </h1>
      <form role="search" onSubmit={submitSearch} className="flex w-full sm:w-80">
        <label htmlFor="shop-search" className="sr-only">Search sneakers</label>
        <input
          id="shop-search"
          type="search"
          value={term}
          onChange={(e) => setTerm(e.target.value)}
          placeholder="Search"
          className="h-12 min-w-0 flex-1 rounded-l-sm bg-secondary px-4 font-display text-lg font-semibold uppercase text-foreground placeholder:text-muted-foreground focus:outline-2 focus:outline-foreground"
        />
        <button type="submit" aria-label="Search" className="flex h-12 w-14 items-center justify-center rounded-r-sm bg-foreground text-background hover:bg-hover">
          <SearchIcon />
        </button>
      </form>
    </div>
  );

  const categoryList = links.length > 0 && (
    <nav aria-label="Categories" className="mb-12">
      <h2 className="font-display text-[1.75rem] font-bold uppercase leading-tight">Sneakers</h2>
      <ul className="mt-5 flex flex-col gap-4">
        {links.map((c, i) => (
          <li key={c.id}>
            <a
              href={`/category/${c.slug}`}
              onClick={() => trackCategorySelected(c, i + 1, scopeSlug)}
              aria-current={isActive(c) ? "page" : undefined}
              className={`block font-display text-lg font-semibold uppercase no-underline ${
                isActive(c) ? "border-l-2 border-foreground pl-4 text-foreground" : "text-muted-foreground hover:text-foreground"
              }`}
            >
              {c.name}
              {countOf(c)}
            </a>
          </li>
        ))}
      </ul>
    </nav>
  );

  // Under md the sidebar is the kit's bottom sheet; the categories become a row of links.
  const mobileCategories = links.length > 0 && (
    <nav aria-label="Categories" className="-mx-5 flex gap-2 overflow-x-auto px-5 pb-1 md:hidden">
      {links.map((c, i) => (
        <a
          key={c.id}
          href={`/category/${c.slug}`}
          onClick={() => trackCategorySelected(c, i + 1, scopeSlug)}
          aria-current={isActive(c) ? "page" : undefined}
          className={`shrink-0 rounded-sm border px-3.5 py-2 font-display text-base font-semibold uppercase no-underline ${
            isActive(c) ? "border-foreground bg-foreground text-background" : "border-border bg-card text-foreground"
          }`}
        >
          {c.name}
          {countOf(c)}
        </a>
      ))}
    </nav>
  );

  const grid = "grid grid-cols-2 gap-x-4 gap-y-8 lg:grid-cols-3 lg:gap-x-6 lg:gap-y-10";

  return (
    <FilterPanel shop={shop} heading={heading} sidebarTop={categoryList} filterTitle="Filter" showSort={false} showAvailability={false}>
      {mobileCategories}
      {error ? (
        <div role="alert" className="rounded-md border border-border bg-card p-8 text-center">
          <p className="font-semibold">We couldn't load the shoes</p>
          <p className="mt-1 text-sm text-muted-foreground">Check your connection and try again.</p>
          <button type="button" onClick={retry} className="btn-secondary mt-5">Try again</button>
        </div>
      ) : products === null ? (
        <div className={grid}>
          {Array.from({ length: 6 }, (_, i) => <ProductCardSkeleton key={i} index={i} />)}
        </div>
      ) : products.length === 0 ? (
        hasActiveFilters ? (
          <div className="rounded-md border border-border bg-card p-8 text-center">
            <p className="font-semibold">No shoes match these filters</p>
            <p className="mt-1 text-sm text-muted-foreground">Try removing a filter, widening the price range or another search.</p>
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
          <div aria-busy={dim} className={`${grid} transition-opacity ${dim ? "opacity-50" : ""}`}>
            {products.map((p, i) => (
              <ProductTile
                key={p.id}
                product={p}
                index={i}
                list="explore"
                page="explore"
                categorySlug={scopeSlug}
                sizes="(min-width: 1024px) 26vw, (min-width: 768px) 35vw, 50vw"
              />
            ))}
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
  );
}
