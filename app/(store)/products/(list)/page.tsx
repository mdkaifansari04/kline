import type { Metadata } from "next";
import Link from "next/link";
import type { Prisma } from "@prisma/client";
import { Button } from "@/components/ui/button";
import { ProductCard, ProductGrid } from "@/components/store/ProductCard";
import { ProductFilters } from "@/components/store/ProductFilters";
import { SORTS } from "@/lib/sorts";
import { Pagination } from "@/components/store/Pagination";
import { db } from "@/lib/db";
import { cardSelect, getCategories } from "@/lib/catalog";

export const metadata: Metadata = { title: "Products" };

const PAGE_SIZE = 12;

type Search = Promise<Record<string, string | string[] | undefined>>;
const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? "";

const orderBy: Record<string, Prisma.ProductOrderByWithRelationInput[]> = {
  featured: [{ featured: "desc" }, { createdAt: "desc" }],
  newest: [{ createdAt: "desc" }],
  "price-asc": [{ pricePaise: "asc" }, { name: "asc" }],
  "price-desc": [{ pricePaise: "desc" }, { name: "asc" }],
};

export default async function ProductsPage({ searchParams }: { searchParams: Search }) {
  const sp = await searchParams;
  const category = one(sp.category);
  const q = one(sp.q).trim().slice(0, 80);
  const inStock = one(sp.stock) === "in";
  const sort = SORTS.some((s) => s.value === one(sp.sort)) ? one(sp.sort) : "featured";
  const requestedPage = Math.max(1, Number.parseInt(one(sp.page) || "1", 10) || 1);

  const categories = await getCategories();
  const activeCategory = categories.find((c) => c.slug === category);

  const where: Prisma.ProductWhereInput = {
    active: true,
    ...(activeCategory ? { categoryId: activeCategory.id } : {}),
    ...(inStock ? { stock: { gt: 0 } } : {}),
    ...(q ? { OR: [{ name: { contains: q, mode: "insensitive" } }, { description: { contains: q, mode: "insensitive" } }] } : {}),
  };

  const total = await db.product.count({ where });
  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const page = Math.min(requestedPage, pages);
  const products = await db.product.findMany({
    where,
    select: cardSelect,
    orderBy: orderBy[sort],
    skip: (page - 1) * PAGE_SIZE,
    take: PAGE_SIZE,
  });

  const hrefFor = (n: number) => {
    const params = new URLSearchParams();
    if (activeCategory) params.set("category", activeCategory.slug);
    if (q) params.set("q", q);
    if (inStock) params.set("stock", "in");
    if (sort !== "featured") params.set("sort", sort);
    if (n > 1) params.set("page", String(n));
    const qs = params.toString();
    return qs ? `/products?${qs}` : "/products";
  };

  const title = q ? `Results for "${q}"` : activeCategory ? activeCategory.name : "All products";

  return (
    <div className="container-page py-10 md:py-14">
      <div className="mb-8">
        <h1 className="text-2xl heading-tight md:text-3xl">{title}</h1>
        <p className="mt-1 text-sm text-muted">
          {total} {total === 1 ? "product" : "products"}
          {q ? (
            <>
              {" · "}
              <Link href={activeCategory ? `/products?category=${activeCategory.slug}` : "/products"} className="underline underline-offset-4 hover:text-accent">
                Clear search
              </Link>
            </>
          ) : null}
        </p>
      </div>

      <div className="mb-8 border-y border-border py-4">
        <ProductFilters
          key={`${activeCategory?.slug ?? ""}|${sort}|${inStock}|${q}`}
          categories={categories.map((c) => ({ name: c.name, slug: c.slug }))}
          current={{ category: activeCategory?.slug ?? "", sort, inStock, q }}
        />
      </div>

      {products.length === 0 ? (
        <div className="flex flex-col items-center gap-4 py-20 text-center">
          <p className="text-sm text-muted">No products match these filters.</p>
          <Button asChild variant="secondary">
            <Link href="/products">Clear filters</Link>
          </Button>
        </div>
      ) : (
        <ProductGrid>
          {products.map((p) => (
            <ProductCard key={p.id} product={p} />
          ))}
        </ProductGrid>
      )}

      <Pagination page={page} pages={pages} hrefFor={hrefFor} />
    </div>
  );
}
