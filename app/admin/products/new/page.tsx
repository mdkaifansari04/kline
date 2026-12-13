import type { Metadata } from "next";
import Link from "next/link";
import { ChevronLeft } from "lucide-react";
import { PageHeader } from "@/components/admin/PageHeader";
import { ProductForm } from "@/components/admin/ProductForm";
import { requireAdmin } from "@/lib/auth";
import { db } from "@/lib/db";

export const metadata: Metadata = { title: "New product" };

export default async function NewProductPage() {
  await requireAdmin();
  const categories = await db.category.findMany({ orderBy: { name: "asc" }, select: { id: true, name: true } });
  return (
    <>
      <Link href="/admin/products" className="mb-4 inline-flex items-center gap-1 rounded-md text-muted hover:text-accent">
        <ChevronLeft className="size-4" strokeWidth={1.5} aria-hidden />
        Products
      </Link>
      <PageHeader title="New product" />
      <ProductForm
        id={null}
        categories={categories}
        initial={{
          name: "",
          slug: "",
          sku: "",
          categoryId: "",
          tagline: "",
          description: "",
          price: "",
          compareAt: "",
          imageUrl: "",
          specs: [["", ""]],
          featured: false,
          active: true,
          lowStockThreshold: "5",
          initialStock: "0",
        }}
      />
    </>
  );
}
