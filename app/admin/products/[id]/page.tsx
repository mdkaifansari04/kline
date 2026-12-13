import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ChevronLeft } from "lucide-react";
import { PageHeader } from "@/components/admin/PageHeader";
import { ProductForm } from "@/components/admin/ProductForm";
import { Button } from "@/components/ui/button";
import { requireAdmin } from "@/lib/auth";
import { db } from "@/lib/db";
import { paiseToRupeesString } from "@/lib/money";
import { parseSpecs } from "@/lib/utils";

export const metadata: Metadata = { title: "Edit product" };

export default async function EditProductPage({ params }: { params: Promise<{ id: string }> }) {
  await requireAdmin();
  const { id } = await params;
  const [product, categories] = await Promise.all([
    db.product.findUnique({ where: { id } }),
    db.category.findMany({ orderBy: { name: "asc" }, select: { id: true, name: true } }),
  ]);
  if (!product) notFound();

  return (
    <>
      <Link href="/admin/products" className="mb-4 inline-flex items-center gap-1 rounded-md text-muted hover:text-accent">
        <ChevronLeft className="size-4" strokeWidth={1.5} aria-hidden />
        Products
      </Link>
      <PageHeader title={product.name} description={product.active ? "Active on the storefront" : "Inactive, hidden from the storefront"}>
        {product.active ? (
          <Button asChild variant="secondary">
            <Link href={`/products/${product.slug}`}>View on store</Link>
          </Button>
        ) : null}
      </PageHeader>
      <ProductForm
        id={product.id}
        categories={categories}
        currentStock={product.stock}
        initial={{
          name: product.name,
          slug: product.slug,
          sku: product.sku,
          categoryId: product.categoryId,
          tagline: product.tagline,
          description: product.description,
          price: paiseToRupeesString(product.pricePaise),
          compareAt: product.compareAtPaise ? paiseToRupeesString(product.compareAtPaise) : "",
          imageUrl: product.imageUrl ?? "",
          specs: parseSpecs(product.specs),
          featured: product.featured,
          active: product.active,
          lowStockThreshold: String(product.lowStockThreshold),
          initialStock: "0",
        }}
      />
    </>
  );
}
