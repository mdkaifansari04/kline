import { cn } from "@/lib/utils";

/**
 * The keycap mark: an isometric keycap with a "K" legend on its top face.
 * Drawn in currentColor so it follows the surrounding text colour.
 */
export function LogoMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 100 100" className={cn("size-6 shrink-0", className)} aria-hidden focusable="false">
      {/* left face, filled */}
      <path d="M8 30 L50 54 L50 94 L8 70 Z" fill="currentColor" />
      {/* outline of the whole cap and the top face */}
      <path
        d="M50 6 L92 30 L92 70 L50 94 L8 70 L8 30 Z M8 30 L50 54 L92 30 M50 54 L50 94"
        fill="none"
        stroke="currentColor"
        strokeWidth="7"
        strokeLinejoin="round"
        strokeLinecap="round"
      />
      {/* "K" legend, drawn flat and projected onto the top face */}
      <g transform="matrix(0.42 -0.24 0.42 0.24 8 30)">
        <path d="M30 22 H44 V44 L64 22 H82 L58 48 L84 78 H66 L50 58 L44 64 V78 H30 Z" fill="currentColor" />
      </g>
    </svg>
  );
}

/** Mark plus wordmark, as used in the header. */
export function Logo({ name, className, markClassName }: { name: string; className?: string; markClassName?: string }) {
  return (
    <span className={cn("inline-flex items-center gap-2", className)}>
      <LogoMark className={markClassName} />
      <span className="text-lg font-semibold heading-tight">{name}</span>
    </span>
  );
}
