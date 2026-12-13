import Image from "next/image";
import { Grid3x3, Keyboard, Mouse, Package, ToggleRight, type LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

const icons: Record<string, LucideIcon> = {
  keyboards: Keyboard,
  keycaps: Grid3x3,
  switches: ToggleRight,
  accessories: Mouse,
};

export function categoryIcon(slug: string | null | undefined): LucideIcon {
  return (slug && icons[slug]) || Package;
}

/** Square product tile: the photo if there is one, otherwise a quiet category placeholder. */
export function ProductImage({
  name,
  imageUrl,
  categorySlug,
  className,
  sizes = "(min-width: 1024px) 25vw, (min-width: 768px) 33vw, 50vw",
  compact,
  priority,
}: {
  name: string;
  imageUrl?: string | null;
  categorySlug?: string | null;
  className?: string;
  sizes?: string;
  /** Small thumbnails: icon only, no caption. */
  compact?: boolean;
  priority?: boolean;
}) {
  const Icon = categoryIcon(categorySlug);
  return (
    <div className={cn("relative aspect-square w-full overflow-hidden rounded-xl bg-subtle", className)}>
      {imageUrl ? (
        <Image src={imageUrl} alt={name} fill sizes={sizes} className="object-cover" priority={priority} />
      ) : (
        <div
          className="flex h-full w-full flex-col items-center justify-center gap-3 p-3 text-center"
          role="img"
          aria-label={`${name}, no photo yet`}
        >
          <Icon className={cn("text-muted opacity-40", compact ? "size-5" : "size-10")} strokeWidth={1.5} aria-hidden />
          {compact ? null : <span className="line-clamp-2 text-xs text-muted">{name}</span>}
        </div>
      )}
    </div>
  );
}
