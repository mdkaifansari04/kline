"use client";

import { useRef } from "react";
import { Checkbox, Select } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { SORTS } from "@/lib/sorts";

/** A plain GET form: works without JavaScript, and submits on change when JavaScript is on. */
export function ProductFilters({
  categories,
  current,
}: {
  categories: { name: string; slug: string }[];
  current: { category: string; sort: string; inStock: boolean; q: string };
}) {
  const formRef = useRef<HTMLFormElement>(null);
  const submit = () => formRef.current?.requestSubmit();

  return (
    <form ref={formRef} action="/products" method="get" className="flex flex-wrap items-end gap-x-4 gap-y-3">
      {current.q ? <input type="hidden" name="q" value={current.q} /> : null}
      <div className="w-full space-y-1.5 sm:w-48">
        <label htmlFor="filter-category" className="block text-xs text-muted">
          Category
        </label>
        <Select id="filter-category" name="category" defaultValue={current.category} onChange={submit}>
          <option value="">All products</option>
          {categories.map((c) => (
            <option key={c.slug} value={c.slug}>
              {c.name}
            </option>
          ))}
        </Select>
      </div>
      <div className="w-full space-y-1.5 sm:w-48">
        <label htmlFor="filter-sort" className="block text-xs text-muted">
          Sort
        </label>
        <Select id="filter-sort" name="sort" defaultValue={current.sort} onChange={submit}>
          {SORTS.map((s) => (
            <option key={s.value} value={s.value}>
              {s.label}
            </option>
          ))}
        </Select>
      </div>
      <label className="flex h-10 items-center gap-2 text-sm">
        <Checkbox name="stock" value="in" defaultChecked={current.inStock} onChange={submit} />
        In stock only
      </label>
      <noscript>
        <Button type="submit" variant="secondary">
          Apply
        </Button>
      </noscript>
    </form>
  );
}
