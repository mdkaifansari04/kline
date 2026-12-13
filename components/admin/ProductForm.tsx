"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Checkbox, Field, Input, Label, Select, Textarea } from "@/components/ui/input";
import { saveProductAction, type ProductFormValues } from "@/app/admin/actions";
import { slugify } from "@/lib/utils";

export function ProductForm({
  id,
  initial,
  categories,
  currentStock,
}: {
  id: string | null;
  initial: ProductFormValues;
  categories: { id: string; name: string }[];
  currentStock?: number;
}) {
  const router = useRouter();
  const [v, setV] = useState<ProductFormValues>(initial);
  const [slugTouched, setSlugTouched] = useState(Boolean(id));
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [pending, startTransition] = useTransition();

  const set = <K extends keyof ProductFormValues>(key: K, value: ProductFormValues[K]) => setV((prev) => ({ ...prev, [key]: value }));
  const setSpec = (i: number, col: 0 | 1, value: string) =>
    setV((prev) => ({ ...prev, specs: prev.specs.map((row, j) => (j === i ? (col === 0 ? [value, row[1]] : [row[0], value]) : row)) }));

  function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    startTransition(async () => {
      const res = await saveProductAction(id, v);
      if (res.ok) {
        setErrors({});
        toast(id ? "Product saved" : "Product created");
        router.push("/admin/products");
        router.refresh();
      } else {
        setErrors(res.fieldErrors ?? {});
        toast(res.error);
      }
    });
  }

  const text = (name: keyof ProductFormValues, label: string, opts: { hint?: string; mono?: boolean; inputMode?: "decimal" | "numeric"; placeholder?: string } = {}) => (
    <Field label={label} htmlFor={name} error={errors[name]} hint={opts.hint}>
      <Input
        id={name}
        value={v[name] as string}
        onChange={(e) => set(name, e.target.value as never)}
        aria-invalid={Boolean(errors[name])}
        inputMode={opts.inputMode}
        placeholder={opts.placeholder}
        className={opts.mono ? "font-mono" : undefined}
      />
    </Field>
  );

  return (
    <form onSubmit={onSubmit} noValidate className="grid grid-cols-1 gap-8 xl:grid-cols-[minmax(0,1fr)_320px]">
      <div className="space-y-8">
        <fieldset className="space-y-4 rounded-md border border-border p-5">
          <legend className="px-1 text-base font-semibold">Details</legend>
          <Field label="Name" htmlFor="name" error={errors.name}>
            <Input
              id="name"
              value={v.name}
              aria-invalid={Boolean(errors.name)}
              onChange={(e) => {
                const name = e.target.value;
                setV((prev) => ({ ...prev, name, slug: slugTouched ? prev.slug : slugify(name) }));
              }}
            />
          </Field>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Slug" htmlFor="slug" error={errors.slug} hint="Used in the product URL">
              <Input
                id="slug"
                value={v.slug}
                className="font-mono"
                aria-invalid={Boolean(errors.slug)}
                onChange={(e) => {
                  setSlugTouched(true);
                  set("slug", e.target.value);
                }}
              />
            </Field>
            {text("sku", "SKU", { mono: true })}
          </div>
          <Field label="Category" htmlFor="categoryId" error={errors.categoryId}>
            <Select id="categoryId" value={v.categoryId} onChange={(e) => set("categoryId", e.target.value)} aria-invalid={Boolean(errors.categoryId)}>
              <option value="">Choose a category</option>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </Select>
          </Field>
          {text("tagline", "Short spec line", { placeholder: "75% · Gasket mount · Hot-swap" })}
          <Field label="Description" htmlFor="description" error={errors.description}>
            <Textarea id="description" value={v.description} onChange={(e) => set("description", e.target.value)} aria-invalid={Boolean(errors.description)} className="min-h-32" />
          </Field>
          {text("imageUrl", "Image URL", { hint: "Optional. An https image link, or a photo in public/products such as /products/my-board.jpg. A placeholder is shown without one.", placeholder: "https://" })}
        </fieldset>

        <fieldset className="space-y-3 rounded-md border border-border p-5">
          <legend className="px-1 text-base font-semibold">Specifications</legend>
          {v.specs.length === 0 ? <p className="text-muted">No specs yet.</p> : null}
          {v.specs.map((row, i) => (
            <div key={i} className="flex items-center gap-2">
              <Input aria-label={`Spec ${i + 1} name`} placeholder="Name" value={row[0]} onChange={(e) => setSpec(i, 0, e.target.value)} className="w-2/5" />
              <Input aria-label={`Spec ${i + 1} value`} placeholder="Value" value={row[1]} onChange={(e) => setSpec(i, 1, e.target.value)} />
              <Button type="button" variant="ghost" size="icon" aria-label={`Remove spec ${i + 1}`} onClick={() => set("specs", v.specs.filter((_, j) => j !== i))} className="shrink-0">
                <Trash2 strokeWidth={1.5} />
              </Button>
            </div>
          ))}
          {errors.specs ? (
            <p className="text-sm text-danger" role="alert">
              {errors.specs}
            </p>
          ) : null}
          <Button type="button" variant="secondary" size="sm" onClick={() => set("specs", [...v.specs, ["", ""]])} disabled={v.specs.length >= 20}>
            <Plus strokeWidth={1.5} />
            Add spec
          </Button>
        </fieldset>
      </div>

      <div className="space-y-8">
        <fieldset className="space-y-4 rounded-md border border-border p-5">
          <legend className="px-1 text-base font-semibold">Pricing</legend>
          {text("price", "Price (₹)", { mono: true, inputMode: "decimal", placeholder: "8499" })}
          {text("compareAt", "Compare-at price (₹)", { mono: true, inputMode: "decimal", hint: "Optional. Shown struck through on the storefront." })}
        </fieldset>

        <fieldset className="space-y-4 rounded-md border border-border p-5">
          <legend className="px-1 text-base font-semibold">Stock</legend>
          {id ? (
            <div>
              <Label>Current stock</Label>
              <p className="mt-1.5 font-mono text-lg font-medium tabular-nums">{currentStock ?? 0}</p>
              <p className="mt-1 text-xs text-muted">
                Stock changes only through{" "}
                <Link href={`/admin/inventory?product=${id}`} className="text-text underline underline-offset-4 hover:text-accent">
                  Inventory
                </Link>
                , so every change is logged.
              </p>
            </div>
          ) : (
            text("initialStock", "Initial stock", { mono: true, inputMode: "numeric", hint: "Recorded as the opening stock movement." })
          )}
          {text("lowStockThreshold", "Low-stock threshold", { mono: true, inputMode: "numeric", hint: "At or below this, the product counts as low on stock." })}
        </fieldset>

        <fieldset className="space-y-3 rounded-md border border-border p-5">
          <legend className="px-1 text-base font-semibold">Visibility</legend>
          <label className="flex items-start gap-3">
            <Checkbox checked={v.active} onChange={(e) => set("active", e.target.checked)} className="mt-0.5" />
            <span>
              <span className="block font-medium">Active</span>
              <span className="block text-xs text-muted">Inactive products are hidden from the storefront.</span>
            </span>
          </label>
          <label className="flex items-start gap-3">
            <Checkbox checked={v.featured} onChange={(e) => set("featured", e.target.checked)} className="mt-0.5" />
            <span>
              <span className="block font-medium">Featured</span>
              <span className="block text-xs text-muted">Shown in the Featured row on the home page.</span>
            </span>
          </label>
        </fieldset>

        <div className="flex gap-2">
          <Button type="submit" disabled={pending} className="flex-1">
            {pending ? "Saving" : id ? "Save changes" : "Create product"}
          </Button>
          <Button asChild variant="secondary">
            <Link href="/admin/products">Cancel</Link>
          </Button>
        </div>
      </div>
    </form>
  );
}
