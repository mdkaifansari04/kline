import type { Order } from "@prisma/client";
import { db } from "./db";
import { getPaymentProvider } from "./payments";

export type CheckoutPayload = {
  orderId: string;
  orderNumber: string;
  razorpayOrderId: string;
  amount: number;
  currency: string;
  keyId: string;
  prefill: { name: string; email: string; contact: string };
};

/** Makes sure a pending order has a provider order (reusing the stored one) and builds the browser payload. */
export async function buildCheckoutPayload(
  order: Order,
  user: { name?: string | null; email?: string | null },
): Promise<CheckoutPayload> {
  const provider = getPaymentProvider();
  let razorpayOrderId = order.razorpayOrderId;
  if (!razorpayOrderId) {
    const created = await provider.createProviderOrder({
      amountPaise: order.totalPaise,
      currency: order.currency,
      receipt: order.number,
      notes: { orderId: order.id },
    });
    razorpayOrderId = created.providerOrderId;
    await db.order.update({ where: { id: order.id }, data: { razorpayOrderId } });
  }
  return {
    orderId: order.id,
    orderNumber: order.number,
    razorpayOrderId,
    amount: order.totalPaise,
    currency: order.currency,
    keyId: provider.publicKey(),
    prefill: { name: order.shipName || user.name || "", email: user.email || "", contact: order.shipPhone },
  };
}
