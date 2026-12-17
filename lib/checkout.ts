import type { Order } from "@prisma/client";
import { db } from "./db";
import { getPaymentProvider } from "./payments";

export type RazorpayCheckoutPayload = {
  provider: "razorpay";
  orderId: string;
  orderNumber: string;
  razorpayOrderId: string;
  amount: number;
  currency: string;
  keyId: string;
  prefill: { name: string; email: string; contact: string };
};

export type RedirectCheckoutPayload = {
  provider: "stripe";
  orderId: string;
  orderNumber: string;
  redirectUrl: string;
};

export type CheckoutPayload = RazorpayCheckoutPayload | RedirectCheckoutPayload;

/**
 * Makes sure a pending order has a provider order (reusing the stored one when it can still be paid)
 * and builds the browser payload. The column razorpayOrderId holds whichever provider's order/session id.
 */
export async function buildCheckoutPayload(
  order: Order,
  user: { name?: string | null; email?: string | null },
  origin: string,
): Promise<CheckoutPayload> {
  const provider = getPaymentProvider();

  const create = async () => {
    const created = await provider.createProviderOrder({
      amountPaise: order.totalPaise,
      currency: order.currency,
      receipt: order.number,
      notes: { orderId: order.id },
      orderId: order.id,
      customerEmail: user.email || undefined,
      origin,
    });
    await db.order.update({ where: { id: order.id }, data: { razorpayOrderId: created.providerOrderId } });
    return created;
  };

  if (provider.flow === "redirect") {
    // A stored id from another provider, or an expired session, is replaced by a fresh one.
    const resumed =
      order.razorpayOrderId && provider.resumeProviderOrder ? await provider.resumeProviderOrder(order.razorpayOrderId) : null;
    const redirectUrl = resumed?.redirectUrl ?? (await create()).redirectUrl;
    if (!redirectUrl) throw new Error("The payment provider returned no redirect URL");
    return { provider: "stripe", orderId: order.id, orderNumber: order.number, redirectUrl };
  }

  // Razorpay order ids start with "order_"; anything else was made by another provider.
  const stored = order.razorpayOrderId?.startsWith("order_") ? order.razorpayOrderId : null;
  const razorpayOrderId = stored || (await create()).providerOrderId;
  return {
    provider: "razorpay",
    orderId: order.id,
    orderNumber: order.number,
    razorpayOrderId,
    amount: order.totalPaise,
    currency: order.currency,
    keyId: provider.publicKey(),
    prefill: { name: order.shipName || user.name || "", email: user.email || "", contact: order.shipPhone },
  };
}
