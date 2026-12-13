import { formatINR } from "@/lib/money";
import { cn } from "@/lib/utils";

export function Price({
  paise,
  compareAtPaise,
  className,
  mono,
}: {
  paise: number;
  compareAtPaise?: number | null;
  className?: string;
  mono?: boolean;
}) {
  return (
    <span className={cn("font-medium tabular-nums", mono && "font-mono", className)}>
      {formatINR(paise)}
      {compareAtPaise && compareAtPaise > paise ? (
        <>
          {" "}
          <s className="font-normal text-muted">
            <span className="sr-only">Was </span>
            {formatINR(compareAtPaise)}
          </s>
        </>
      ) : null}
    </span>
  );
}
