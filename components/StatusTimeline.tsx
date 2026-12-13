import type { OrderStatus } from "@prisma/client";
import { Check } from "lucide-react";
import { ORDER_FLOW } from "@/lib/orders";
import { cn, formatDateTime } from "@/lib/utils";

const LABEL: Record<string, string> = {
  PENDING_PAYMENT: "Placed",
  PAID: "Paid",
  PACKED: "Packed",
  SHIPPED: "Shipped",
  DELIVERED: "Delivered",
};

/** Placed → Paid → Packed → Shipped → Delivered, with the time each step was reached. */
export function StatusTimeline({
  status,
  createdAt,
  events,
}: {
  status: OrderStatus;
  createdAt: Date;
  events: { toStatus: OrderStatus; fromStatus: OrderStatus | null; createdAt: Date }[];
}) {
  const reachedAt = new Map<OrderStatus, Date>([["PENDING_PAYMENT", createdAt]]);
  for (const e of events) if (e.fromStatus !== e.toStatus && !reachedAt.has(e.toStatus)) reachedAt.set(e.toStatus, e.createdAt);

  const cancelled = status === "CANCELLED";
  const currentIndex = cancelled ? -1 : ORDER_FLOW.indexOf(status);

  return (
    <ol className="space-y-0">
      {ORDER_FLOW.map((step, i) => {
        const done = cancelled ? reachedAt.has(step) : i <= currentIndex;
        const at = reachedAt.get(step);
        const last = i === ORDER_FLOW.length - 1 && !cancelled;
        return (
          <li key={step} className="relative flex gap-3 pb-5 last:pb-0">
            {!last ? <span className="absolute left-[9px] top-5 h-full w-px bg-border" aria-hidden /> : null}
            <span
              className={cn(
                "relative z-10 mt-0.5 inline-flex size-[19px] shrink-0 items-center justify-center rounded-full border",
                done ? "border-primary bg-primary text-white" : "border-border bg-white",
              )}
              aria-hidden
            >
              {done ? <Check className="size-3" strokeWidth={2} /> : null}
            </span>
            <div className="min-w-0">
              <p className={cn("text-sm", done ? "font-medium" : "text-muted")}>
                {LABEL[step]}
                <span className="sr-only">{done ? ", done" : ", not yet"}</span>
              </p>
              {done && at ? <p className="text-xs text-muted">{formatDateTime(at)}</p> : null}
            </div>
          </li>
        );
      })}
      {cancelled ? (
        <li className="relative flex gap-3">
          <span className="relative z-10 mt-0.5 inline-flex size-[19px] shrink-0 rounded-full border border-danger bg-danger" aria-hidden />
          <div>
            <p className="text-sm font-medium text-danger">Cancelled</p>
            {reachedAt.get("CANCELLED") ? <p className="text-xs text-muted">{formatDateTime(reachedAt.get("CANCELLED")!)}</p> : null}
          </div>
        </li>
      ) : null}
    </ol>
  );
}
