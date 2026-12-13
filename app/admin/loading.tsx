import { Skeleton } from "@/components/ui/skeleton";

export default function Loading() {
  return (
    <div aria-busy="true" aria-label="Loading">
      <Skeleton className="mb-6 h-8 w-40" />
      <Skeleton className="mb-4 h-10 w-full" />
      <Skeleton className="h-96 w-full" />
    </div>
  );
}
