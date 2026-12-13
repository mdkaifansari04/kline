import type { OrderStatus, PaymentStatus } from "@prisma/client";
import { STATUS_LABEL } from "@/lib/orders";
import { cn } from "@/lib/utils";

const tone = {
  success: "bg-success-tint text-success border-success-line",
  danger: "bg-danger-tint text-danger border-danger-line",
  warning: "bg-warning-tint text-warning border-warning-line",
  neutral: "bg-subtle text-text border-border",
} as const;

const orderTone: Record<OrderStatus, keyof typeof tone> = {
  PENDING_PAYMENT: "warning",
  PAID: "success",
  PACKED: "neutral",
  SHIPPED: "neutral",
  DELIVERED: "success",
  CANCELLED: "danger",
};

const paymentLabel: Record<PaymentStatus, string> = { CREATED: "Created", CAPTURED: "Captured", FAILED: "Failed" };
const paymentTone: Record<PaymentStatus, keyof typeof tone> = { CREATED: "neutral", CAPTURED: "success", FAILED: "danger" };

function Badge({ t, children }: { t: keyof typeof tone; children: React.ReactNode }) {
  return (
    <span className={cn("inline-flex h-6 items-center whitespace-nowrap rounded-md border px-2 text-xs font-medium", tone[t])}>
      {children}
    </span>
  );
}

export function StatusBadge({ status }: { status: OrderStatus }) {
  return <Badge t={orderTone[status]}>{STATUS_LABEL[status]}</Badge>;
}

export function PaymentBadge({ status }: { status: PaymentStatus | null | undefined }) {
  if (!status) return <Badge t="neutral">None</Badge>;
  return <Badge t={paymentTone[status]}>{paymentLabel[status]}</Badge>;
}
