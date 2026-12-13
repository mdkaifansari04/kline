import type { Metadata } from "next";
import { PageHeader } from "@/components/admin/PageHeader";
import { CategoryRow, CreateCategoryForm } from "@/components/admin/CategoryForms";
import { requireAdmin } from "@/lib/auth";
import { db } from "@/lib/db";

export const metadata: Metadata = { title: "Categories" };

export default async function CategoriesPage() {
  await requireAdmin();
  const categories = await db.category.findMany({ orderBy: { name: "asc" }, include: { _count: { select: { products: true } } } });

  return (
    <>
      <PageHeader title="Categories" description="A category can be deleted only when it has no products." />
      <div className="mb-6">
        <CreateCategoryForm />
      </div>
      {categories.length === 0 ? (
        <p className="rounded-md border border-border px-4 py-10 text-center text-muted">No categories yet. Add the first one above.</p>
      ) : (
        <ul className="divide-y divide-border rounded-md border border-border">
          {categories.map((c) => (
            <CategoryRow key={c.id} id={c.id} name={c.name} slug={c.slug} productCount={c._count.products} />
          ))}
        </ul>
      )}
    </>
  );
}
