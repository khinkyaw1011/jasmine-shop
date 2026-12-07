import ProductCard from "./ProductCard";
import type { ProductSummary } from "../../wix/storefront/types";

/** A plain grid of tiles for server-fetched products (home page rows). */
export default function ProductGrid({ products }: { products: ProductSummary[] }) {
  return (
    <div className="grid grid-cols-2 gap-x-4 gap-y-8 lg:grid-cols-4">
      {products.map((p, i) => <ProductCard key={p.id} product={p} index={i} />)}
    </div>
  );
}
