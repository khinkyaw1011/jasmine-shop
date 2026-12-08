// Explore-page filter tracking (plan 06), on the project's guarded `track()` helper. No PII: filter
// values, choice names, the search term (trimmed, ≤100 chars) and counts only.
import { track } from "./analytics";
import type { UseShop } from "../hooks/storefront/useShop";

export type FilterType = "price" | "color" | "size" | "search" | "clear";

/** Which kind of facet a choice belongs to: a color facet, else "size" (the store's other facet). */
export function choiceType(shop: UseShop, choiceId: string): FilterType {
  const facet = shop.facets.find((f) => f.choices.some((c) => c.id === choiceId));
  return facet?.isColor ? "color" : "size";
}

/**
 * The result count to show. The kit's count (`countProducts` with the filter) leaves out the name
 * search, so while a search is active the loaded results are the count when they're all on screen,
 * else unknown (null) — never the unsearched total.
 */
export function resultCount(shop: Pick<UseShop, "total" | "filters" | "products" | "hasMore">): number | null {
  if (!(shop.filters.search ?? "").trim()) return shop.total;
  if (shop.total === null || shop.products === null || shop.hasMore) return null;
  return shop.products.length;
}

/** Sent once the results for a shopper's filter change have loaded. */
export function trackProductsFiltered(shop: UseShop, filterType: FilterType, categorySlug: string): void {
  const picked = shop.facets.flatMap((f) => f.choices.filter((c) => shop.selectedChoiceIds.includes(c.id)).map((c) => ({ c, color: f.isColor })));
  const search = (shop.filters.search ?? "").trim().slice(0, 100);
  const num = (v: unknown) => (v === undefined || v === "" || v === null ? undefined : Number(v));
  track("products_filtered", {
    filter_type: filterType,
    price_min: num(shop.filters.minPrice),
    price_max: num(shop.filters.maxPrice),
    colors: picked.filter((x) => x.color).map((x) => x.c.name),
    sizes: picked.filter((x) => !x.color).map((x) => x.c.name),
    search_term: search || undefined,
    category_slug: categorySlug,
    result_count: resultCount(shop),
    page: "explore",
  });
}

/** A category link in the explore sidebar or mobile row; the click navigates, so it goes by beacon. */
export function trackCategorySelected(category: { slug: string; name: string }, position: number, fromCategory: string): void {
  track("category_selected", { category_slug: category.slug, category_name: category.name, position, from_category: fromCategory }, true);
}
