// Where the next add to cart comes from, for `product_added_to_cart` (plan 07). The product page's
// own Add to Cart marks "product_page" just before adding; every other add (a tile's bag, its
// picker) is "quick_add". Taking it resets it, so a mark never leaks into a later add.
export type AddSource = "product_page" | "quick_add";

let next: AddSource = "quick_add";

export function markAddSource(source: AddSource): void {
  next = source;
}

export function takeAddSource(): AddSource {
  const s = next;
  next = "quick_add";
  return s;
}
