import type { OrderStatus, Prisma } from "@prisma/client";
import { db } from "./db";
import { applyStockChange, byProductId } from "./stock";

export const ORDER_FLOW: OrderStatus[] = ["PENDING_PAYMENT", "PAID", "PACKED", "SHIPPED", "DELIVERED"];

export const STATUS_LABEL: Record<OrderStatus, string> = {
  PENDING_PAYMENT: "Pending payment",
  PAID: "Paid",
  PACKED: "Packed",
  SHIPPED: "Shipped",
  DELIVERED: "Delivered",
  CANCELLED: "Cancelled",
};

/** Statuses that count as a completed sale in reports. */
export const SALE_STATUSES: OrderStatus[] = ["PAID", "PACKED", "SHIPPED", "DELIVERED"];

const FORWARD: Partial<Record<OrderStatus, OrderStatus>> = {
  PENDING_PAYMENT: "PAID",
  PAID: "PACKED",
  PACKED: "SHIPPED",
  SHIPPED: "DELIVERED",
};
const CANCELLABLE: OrderStatus[] = ["PENDING_PAYMENT", "PAID", "PACKED"];

/** The single source of truth for the order workflow, used by the UI and the server. */
export function canTransition(from: OrderStatus, to: OrderStatus): boolean {
  if (to === "CANCELLED") return CANCELLABLE.includes(from);
  return FORWARD[from] === to;
}

/** Steps an admin may take by hand. PENDING_PAYMENT → PAID only happens through payment confirmation. */
export function manualNextStatuses(from: OrderStatus): OrderStatus[] {
  const out: OrderStatus[] = [];
  const next = FORWARD[from];
  if (next && next !== "PAID") out.push(next);
  if (canTransition(from, "CANCELLED")) out.push("CANCELLED");
  return out;
}

type Tx = Prisma.TransactionClient;

export type MarkPaidResult =
  | { ok: true; already: boolean; orderId: string }
  | { ok: false; reason: "not_found" | "not_payable" };

/**
 * Idempotent "mark paid". Used by the verify endpoint and the webhook.
 * In one transaction: order → PAID, Payment recorded, OrderEvent written, stock decremented with SALE movements.
 * If the order is already past PENDING_PAYMENT nothing is done again.
 */
export async function markOrderPaid(args: {
  orderId?: string;
  razorpayOrderId?: string;
  paymentId: string;
  method?: string | null;
  provider?: string;
  raw?: string | null;
  actor: string;
}): Promise<MarkPaidResult> {
  return db.$transaction(async (tx: Tx) => {
    const order = await tx.order.findFirst({
      where: args.orderId ? { id: args.orderId } : { razorpayOrderId: args.razorpayOrderId ?? "__none__" },
      include: { items: true },
    });
    if (!order) return { ok: false, reason: "not_found" } as const;

    if (order.status !== "PENDING_PAYMENT") {
      // Already paid (or further along): never move an order backwards, never decrement twice.
      if (order.status === "CANCELLED") return { ok: false, reason: "not_payable" } as const;
      return { ok: true, already: true, orderId: order.id } as const;
    }

    // Guarded update: only one caller can win the PENDING_PAYMENT → PAID switch.
    const claimed = await tx.order.updateMany({
      where: { id: order.id, status: "PENDING_PAYMENT" },
      data: { status: "PAID", paidAt: new Date() },
    });
    if (claimed.count !== 1) return { ok: true, already: true, orderId: order.id } as const;

    await tx.payment.upsert({
      where: { razorpayPaymentId: args.paymentId },
      create: {
        orderId: order.id,
        provider: args.provider ?? "razorpay",
        razorpayPaymentId: args.paymentId,
        status: "CAPTURED",
        method: args.method ?? null,
        amountPaise: order.totalPaise,
        raw: args.raw ?? null,
      },
      update: { status: "CAPTURED", method: args.method ?? undefined, errorReason: null, raw: args.raw ?? undefined },
    });

    await tx.orderEvent.create({
      data: { orderId: order.id, fromStatus: "PENDING_PAYMENT", toStatus: "PAID", actor: args.actor },
    });

    let short = false;
    for (const item of byProductId(order.items)) {
      const res = await applyStockChange(tx, {
        productId: item.productId,
        change: -item.quantity,
        reason: "SALE",
        reference: order.number,
        actor: args.actor,
      });
      if (res.short) short = true;
    }
    if (short) {
      await tx.orderEvent.create({
        data: {
          orderId: order.id,
          fromStatus: "PAID",
          toStatus: "PAID",
          note: "Stock short at payment, review",
          actor: "system",
        },
      });
    }
    return { ok: true, already: false, orderId: order.id } as const;
  });
}

/** Admin status change. Validates the workflow and restores stock when a paid order is cancelled. */
export async function changeOrderStatus(args: {
  orderId: string;
  toStatus: OrderStatus;
  note?: string;
  actor: string;
}): Promise<{ ok: true } | { ok: false; error: string }> {
  return db.$transaction(async (tx: Tx) => {
    const order = await tx.order.findUnique({ where: { id: args.orderId }, include: { items: true } });
    if (!order) return { ok: false, error: "Order not found" } as const;
    if (!manualNextStatuses(order.status).includes(args.toStatus)) {
      return {
        ok: false,
        error: `An order that is ${STATUS_LABEL[order.status].toLowerCase()} can't be moved to ${STATUS_LABEL[args.toStatus].toLowerCase()}`,
      } as const;
    }

    const updated = await tx.order.updateMany({
      where: { id: order.id, status: order.status },
      data: { status: args.toStatus },
    });
    if (updated.count !== 1) return { ok: false, error: "The order changed, reload and try again" } as const;

    await tx.orderEvent.create({
      data: {
        orderId: order.id,
        fromStatus: order.status,
        toStatus: args.toStatus,
        note: args.note || null,
        actor: args.actor,
      },
    });

    // Stock was only taken once the order was paid, so only paid or packed orders give it back.
    if (args.toStatus === "CANCELLED" && (order.status === "PAID" || order.status === "PACKED")) {
      for (const item of byProductId(order.items)) {
        await applyStockChange(tx, {
          productId: item.productId,
          change: item.quantity,
          reason: "CANCELLATION",
          reference: order.number,
          actor: args.actor,
        });
      }
    }
    return { ok: true } as const;
  });
}
