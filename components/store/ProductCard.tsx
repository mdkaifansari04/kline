import Link from "next/link";
import { ProductImage } from "@/components/ProductImage";
import { Price } from "@/components/Price";
import { stockState } from "@/lib/stock";

export type CardProduct = {
  slug: string;
  name: string;
  tagline: string;
  pricePaise: number;
  compareAtPaise: number | null;
  imageUrl: string | null;
  stock: number;
  lowStockThreshold: number;
  category: { slug: string };
};

export function ProductCard({ product, isNew }: { product: CardProduct; isNew?: boolean }) {
  const state = stockState(product);
  const badge = state === "sold-out" ? "Sold out" : state === "low" ? "Low stock" : isNew ? "New" : null;
  return (
    <Link href={`/products/${product.slug}`} className="group block rounded-xl">
      <div className="relative overflow-hidden rounded-xl border border-border transition-colors duration-200 ease-out group-hover:border-muted">
        <ProductImage
          name={product.name}
          imageUrl={product.imageUrl}
          categorySlug={product.category.slug}
          className="rounded-none transition-transform duration-200 ease-out group-hover:scale-[1.02]"
        />
        {badge ? (
          <span
            className={
              "absolute left-3 top-3 rounded-md border border-border bg-white px-2 py-0.5 text-xs font-medium " +
              (state === "sold-out" ? "text-muted" : "text-accent")
            }
          >
            {badge}
          </span>
        ) : null}
      </div>
      <div className="pt-3">
        <h3 className="text-base font-medium leading-snug">{product.name}</h3>
        <p className="mt-0.5 truncate text-sm text-muted">{product.tagline}</p>
        <p className="mt-1.5 text-sm">
          <Price paise={product.pricePaise} compareAtPaise={product.compareAtPaise} />
        </p>
      </div>
    </Link>
  );
}

export function ProductGrid({ children }: { children: React.ReactNode }) {
  return <div className="grid grid-cols-2 gap-x-4 gap-y-8 sm:gap-x-6 md:grid-cols-3 lg:grid-cols-4">{children}</div>;
}
