import Link from "next/link";
import { Button } from "@/components/ui/button";
import { ProductCard, ProductGrid } from "@/components/store/ProductCard";
import { categoryIcon } from "@/components/ProductImage";
import { db } from "@/lib/db";
import { cardSelect, getCategories } from "@/lib/catalog";

export default async function HomePage() {
  const [featured, newest, categories] = await Promise.all([
    db.product.findMany({ where: { active: true, featured: true }, select: cardSelect, orderBy: { createdAt: "asc" }, take: 4 }),
    db.product.findMany({ where: { active: true }, select: cardSelect, orderBy: { createdAt: "desc" }, take: 4 }),
    getCategories(),
  ]);

  return (
    <>
      <section className="border-b border-border">
        <div className="container-page py-20 md:py-28">
          <h1 className="max-w-2xl text-3xl heading-tight leading-tight md:text-5xl md:leading-[1.1]">Keyboards, built properly.</h1>
          <p className="mt-4 max-w-xl text-base text-muted md:text-lg">
            Mechanical keyboards, keycaps and switches chosen for how they feel and sound. Hot-swappable boards, PBT keycaps, factory-lubed switches.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Button asChild size="lg">
              <Link href="/products?category=keyboards">Shop keyboards</Link>
            </Button>
            <Button asChild size="lg" variant="secondary">
              <Link href="/products">Browse all</Link>
            </Button>
          </div>
        </div>
      </section>

      <section className="container-page py-16 md:py-20" aria-labelledby="featured-heading">
        <div className="mb-8 flex items-baseline justify-between gap-4">
          <h2 id="featured-heading" className="text-2xl heading-tight">
            Featured
          </h2>
          <Link href="/products" className="text-sm text-muted transition-colors duration-150 hover:text-accent">
            View all
          </Link>
        </div>
        <ProductGrid>
          {featured.map((p) => (
            <ProductCard key={p.id} product={p} />
          ))}
        </ProductGrid>
      </section>

      <section className="border-y border-border bg-subtle" aria-labelledby="categories-heading">
        <div className="container-page py-16 md:py-20">
          <h2 id="categories-heading" className="mb-8 text-2xl heading-tight">
            Shop by category
          </h2>
          <ul className="grid grid-cols-2 gap-4 sm:gap-6 lg:grid-cols-4">
            {categories.map((c) => {
              const Icon = categoryIcon(c.slug);
              return (
                <li key={c.id}>
                  <Link
                    href={`/products?category=${c.slug}`}
                    className="flex h-full flex-col gap-6 rounded-md border border-border bg-white p-5 transition-colors duration-150 hover:border-muted"
                  >
                    <Icon className="size-5" strokeWidth={1.5} aria-hidden />
                    <span>
                      <span className="block text-base font-medium">{c.name}</span>
                      <span className="block text-sm text-muted">
                        {c._count.products} {c._count.products === 1 ? "product" : "products"}
                      </span>
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      </section>

      <section className="container-page py-16 md:py-20" aria-labelledby="new-heading">
        <div className="mb-8 flex items-baseline justify-between gap-4">
          <h2 id="new-heading" className="text-2xl heading-tight">
            New arrivals
          </h2>
          <Link href="/products?sort=newest" className="text-sm text-muted transition-colors duration-150 hover:text-accent">
            View all
          </Link>
        </div>
        <ProductGrid>
          {newest.map((p) => (
            <ProductCard key={p.id} product={p} isNew />
          ))}
        </ProductGrid>
      </section>
    </>
  );
}
