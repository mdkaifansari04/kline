import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ChevronRight } from "lucide-react";
import { ProductImage } from "@/components/ProductImage";
import { Price } from "@/components/Price";
import { AddToCart } from "@/components/store/AddToCart";
import { ProductCard, ProductGrid } from "@/components/store/ProductCard";
import { db } from "@/lib/db";
import { cardSelect } from "@/lib/catalog";
import { stockState } from "@/lib/stock";
import { parseSpecs } from "@/lib/utils";

type Params = Promise<{ slug: string }>;

async function getProduct(slug: string) {
  return db.product.findFirst({ where: { slug, active: true }, include: { category: true } });
}

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { slug } = await params;
  const product = await getProduct(slug);
  return product ? { title: product.name, description: product.tagline } : { title: "Not found" };
}

export default async function ProductPage({ params }: { params: Params }) {
  const { slug } = await params;
  const product = await getProduct(slug);
  if (!product) notFound();

  const related = await db.product.findMany({
    where: { active: true, categoryId: product.categoryId, id: { not: product.id } },
    select: cardSelect,
    orderBy: [{ featured: "desc" }, { createdAt: "desc" }],
    take: 4,
  });

  const specs = parseSpecs(product.specs);
  const state = stockState(product);

  return (
    <div className="container-page py-8 md:py-12">
      <nav aria-label="Breadcrumb" className="mb-6">
        <ol className="flex flex-wrap items-center gap-1.5 text-sm text-muted">
          <li>
            <Link href="/products" className="hover:text-accent">
              Products
            </Link>
          </li>
          <ChevronRight className="size-4" strokeWidth={1.5} aria-hidden />
          <li>
            <Link href={`/products?category=${product.category.slug}`} className="hover:text-accent">
              {product.category.name}
            </Link>
          </li>
          <ChevronRight className="size-4" strokeWidth={1.5} aria-hidden />
          <li aria-current="page" className="text-text">
            {product.name}
          </li>
        </ol>
      </nav>

      <div className="grid grid-cols-1 gap-8 md:grid-cols-2 md:gap-12">
        <ProductImage
          name={product.name}
          imageUrl={product.imageUrl}
          categorySlug={product.category.slug}
          sizes="(min-width: 768px) 50vw, 100vw"
          className="border border-border"
          priority
        />
        <div className="md:py-4">
          <h1 className="text-2xl heading-tight md:text-3xl">{product.name}</h1>
          <p className="mt-2 text-base text-muted">{product.tagline}</p>
          <p className="mt-6 text-2xl heading-tight">
            <Price paise={product.pricePaise} compareAtPaise={product.compareAtPaise} />
          </p>
          <p className="mt-3 text-sm" role="status">
            {state === "sold-out" ? (
              <span className="text-muted">Sold out</span>
            ) : state === "low" ? (
              <span className="font-medium text-accent">Low stock, {product.stock} left</span>
            ) : (
              <span className="text-success">In stock</span>
            )}
          </p>
          <div className="mt-8">
            <AddToCart
              product={{
                productId: product.id,
                slug: product.slug,
                name: product.name,
                tagline: product.tagline,
                pricePaise: product.pricePaise,
                imageUrl: product.imageUrl,
                categorySlug: product.category.slug,
                stock: product.stock,
              }}
            />
          </div>
          <p className="mt-6 border-t border-border pt-6 text-sm text-muted">
            Demo store. Payments run in test mode and no orders are shipped.
          </p>
        </div>
      </div>

      <div className="mt-16 grid gap-12 md:grid-cols-2">
        <section aria-labelledby="description-heading">
          <h2 id="description-heading" className="text-lg font-semibold">
            Description
          </h2>
          <p className="mt-3 whitespace-pre-line text-base text-muted">{product.description}</p>
        </section>
        {specs.length > 0 ? (
          <section aria-labelledby="specs-heading">
            <h2 id="specs-heading" className="text-lg font-semibold">
              Specifications
            </h2>
            <table className="mt-3 w-full text-sm">
              <tbody>
                {specs.map(([key, value]) => (
                  <tr key={key} className="border-b border-border">
                    <th scope="row" className="w-2/5 py-3 pr-4 text-left align-top font-normal text-muted">
                      {key}
                    </th>
                    <td className="py-3">{value}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </section>
        ) : null}
      </div>

      {related.length > 0 ? (
        <section className="mt-20" aria-labelledby="related-heading">
          <h2 id="related-heading" className="mb-8 text-2xl heading-tight">
            You may also like
          </h2>
          <ProductGrid>
            {related.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </ProductGrid>
        </section>
      ) : null}
    </div>
  );
}
