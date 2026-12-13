import Link from "next/link";
import { cn } from "@/lib/utils";

export function Pagination({ page, pages, hrefFor }: { page: number; pages: number; hrefFor: (page: number) => string }) {
  if (pages <= 1) return null;
  const link = "inline-flex h-10 min-w-10 items-center justify-center rounded-md border border-border px-3 text-sm transition-colors duration-150 hover:border-muted";
  const off = "inline-flex h-10 items-center justify-center rounded-md border border-border px-3 text-sm text-muted opacity-50";
  return (
    <nav aria-label="Pagination" className="mt-12 flex flex-wrap items-center justify-center gap-2">
      {page > 1 ? (
        <Link href={hrefFor(page - 1)} className={link} rel="prev">
          Previous
        </Link>
      ) : (
        <span className={off}>Previous</span>
      )}
      {Array.from({ length: pages }, (_, i) => i + 1).map((n) => (
        <Link
          key={n}
          href={hrefFor(n)}
          aria-current={n === page ? "page" : undefined}
          aria-label={`Page ${n}`}
          className={cn(link, n === page && "border-text bg-primary text-white hover:border-text")}
        >
          {n}
        </Link>
      ))}
      {page < pages ? (
        <Link href={hrefFor(page + 1)} className={link} rel="next">
          Next
        </Link>
      ) : (
        <span className={off}>Next</span>
      )}
    </nav>
  );
}
