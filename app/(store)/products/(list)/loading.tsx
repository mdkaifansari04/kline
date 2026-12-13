import { Skeleton } from "@/components/ui/skeleton";
import { ProductGrid } from "@/components/store/ProductCard";

export default function Loading() {
  return (
    <div className="container-page py-10 md:py-14" aria-busy="true" aria-label="Loading products">
      <Skeleton className="mb-8 h-9 w-48" />
      <Skeleton className="mb-8 h-[72px] w-full" />
      <ProductGrid>
        {Array.from({ length: 8 }, (_, i) => (
          <div key={i} className="space-y-3">
            <Skeleton className="aspect-square w-full rounded-xl" />
            <Skeleton className="h-4 w-3/4" />
            <Skeleton className="h-4 w-1/3" />
          </div>
        ))}
      </ProductGrid>
    </div>
  );
}
