// A home product row (plan 05): the shared ProductTile in 3 or 4 columns. Products are Wix Stores
// DTOs fetched by the page; each tile sends `product_clicked` with its list and position.
import ProductTile from "../storefront/ProductTile";
import type { ProductSummary } from "../../wix/storefront/types";

export type HomeList = "new_arrivals" | "popular";

export default function HomeProductRow({ products, list, columns }: { products: ProductSummary[]; list: HomeList; columns: 3 | 4 }) {
  const grid = columns === 3 ? "md:grid-cols-3" : "md:grid-cols-4";
  const sizes = columns === 3 ? "(min-width: 768px) 30vw, 50vw" : "(min-width: 768px) 23vw, 50vw";
  return (
    <div className={`grid grid-cols-2 gap-x-4 gap-y-8 md:gap-x-6 ${grid}`}>
      {products.map((p, i) => (
        <ProductTile key={p.id} product={p} index={i} list={list} page="home" sizes={sizes} />
      ))}
    </div>
  );
}
