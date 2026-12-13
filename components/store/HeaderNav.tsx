"use client";

import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { cn } from "@/lib/utils";

export function HeaderNav({ categories, className }: { categories: { name: string; slug: string }[]; className?: string }) {
  const pathname = usePathname();
  const params = useSearchParams();
  const active = pathname === "/products" ? params.get("category") : null;
  return (
    <nav aria-label="Categories" className={className}>
      <ul className="flex h-full items-stretch gap-4 md:gap-6">
        {categories.map((c) => (
          <li key={c.slug} className="flex">
            <Link
              href={`/products?category=${c.slug}`}
              aria-current={active === c.slug ? "page" : undefined}
              className={cn(
                "inline-flex items-center whitespace-nowrap border-b-2 border-transparent text-sm text-muted transition-colors duration-150 hover:text-text",
                active === c.slug && "border-accent text-text",
              )}
            >
              {c.name}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
