import type { Metadata } from "next";
import Link from "next/link";
import type { Prisma } from "@prisma/client";
import { Plus } from "lucide-react";
import { PageHeader } from "@/components/admin/PageHeader";
import { ProductImage } from "@/components/ProductImage";
import { Button } from "@/components/ui/button";
import { Input, Select } from "@/components/ui/input";
import { EmptyRow, Table, TBody, Td, Th, THead, Tr } from "@/components/ui/table";
import { toggleProductActiveAction } from "@/app/admin/actions";
import { requireAdmin } from "@/lib/auth";
import { db } from "@/lib/db";
import { formatINR } from "@/lib/money";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Products" };

export default async function AdminProductsPage({ searchParams }: { searchParams: Promise<{ q?: string; category?: string }> }) {
  await requireAdmin();
  const sp = await searchParams;
  const q = (sp.q ?? "").trim().slice(0, 80);
  const category = sp.category ?? "";

  const categories = await db.category.findMany({ orderBy: { name: "asc" } });
  const where: Prisma.ProductWhereInput = {
    ...(categories.some((c) => c.id === category) ? { categoryId: category } : {}),
    ...(q ? { OR: [{ name: { contains: q, mode: "insensitive" } }, { sku: { contains: q, mode: "insensitive" } }] } : {}),
  };
  const products = await db.product.findMany({ where, include: { category: true }, orderBy: [{ category: { name: "asc" } }, { name: "asc" }] });
  const filtered = Boolean(q || where.categoryId);

  return (
    <>
      <PageHeader title="Products" description={`${products.length} ${products.length === 1 ? "product" : "products"}`}>
        <Button asChild>
          <Link href="/admin/products/new">
            <Plus strokeWidth={1.5} aria-hidden />
            New product
          </Link>
        </Button>
      </PageHeader>

      <form method="get" className="mb-4 grid grid-cols-1 items-end gap-3 sm:grid-cols-[minmax(0,1fr)_200px_auto]">
        <div className="space-y-1.5">
          <label htmlFor="q" className="block text-xs text-muted">
            Search
          </label>
          <Input id="q" name="q" type="search" placeholder="Name or SKU" defaultValue={q} />
        </div>
        <div className="space-y-1.5">
          <label htmlFor="category" className="block text-xs text-muted">
            Category
          </label>
          <Select id="category" name="category" defaultValue={category}>
            <option value="">All categories</option>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </Select>
        </div>
        <div className="flex gap-2">
          <Button type="submit">Filter</Button>
          {filtered ? (
            <Button asChild variant="ghost">
              <Link href="/admin/products">Clear</Link>
            </Button>
          ) : null}
        </div>
      </form>

      <Table>
        <THead>
          <Tr>
            <Th className="w-16">Image</Th>
            <Th>Name</Th>
            <Th>SKU</Th>
            <Th>Category</Th>
            <Th numeric>Price</Th>
            <Th numeric>Stock</Th>
            <Th>Active</Th>
          </Tr>
        </THead>
        <TBody>
          {products.length === 0 ? <EmptyRow colSpan={7}>{filtered ? "No products match these filters." : "No products yet."}</EmptyRow> : null}
          {products.map((p) => (
            <Tr key={p.id}>
              <Td>
                <div className="w-9">
                  <ProductImage name={p.name} imageUrl={p.imageUrl} categorySlug={p.category.slug} compact sizes="36px" className="rounded-md border border-border" />
                </div>
              </Td>
              <Td>
                <Link href={`/admin/products/${p.id}`} className="rounded-md font-medium underline-offset-4 hover:text-accent hover:underline">
                  {p.name}
                </Link>
                {p.featured ? <span className="ml-2 text-xs text-muted">Featured</span> : null}
              </Td>
              <Td className="font-mono text-muted">{p.sku}</Td>
              <Td>{p.category.name}</Td>
              <Td numeric>{formatINR(p.pricePaise)}</Td>
              <Td numeric className={p.stock === 0 ? "text-danger" : p.stock <= p.lowStockThreshold ? "text-accent" : undefined}>
                {p.stock}
              </Td>
              <Td>
                <form action={toggleProductActiveAction.bind(null, p.id)}>
                  <button
                    type="submit"
                    role="switch"
                    aria-checked={p.active}
                    aria-label={`${p.name} is ${p.active ? "active" : "inactive"}. Toggle`}
                    className={cn(
                      "relative inline-flex h-6 w-10 items-center rounded-full border transition-colors duration-150 ease-out",
                      p.active ? "border-primary bg-primary" : "border-border bg-subtle",
                    )}
                  >
                    <span
                      className={cn(
                        "inline-block size-4 rounded-full transition-transform duration-150 ease-out",
                        p.active ? "translate-x-5 bg-white" : "translate-x-1 bg-muted",
                      )}
                    />
                  </button>
                </form>
              </Td>
            </Tr>
          ))}
        </TBody>
      </Table>
    </>
  );
}
