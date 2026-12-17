import Stripe from "stripe";
import { db } from "../db";
import { markOrderPaid } from "../orders";
import type { PaymentProvider, WebhookResult } from "./index";

// Order columns are named after Razorpay but hold the provider's ids:
// Order.razorpayOrderId = Checkout Session id (cs_test_…), Payment.razorpayPaymentId = PaymentIntent id (pi_…).

function secretKey() {
  return (process.env.STRIPE_SECRET_KEY || "").trim();
}
function webhookSecret() {
  return (process.env.STRIPE_WEBHOOK_SECRET || "").trim();
}

/** This demo only runs in test mode: live keys are refused. */
function isTestKey(key: string) {
  return key.startsWith("sk_test_") || key.startsWith("rk_test_");
}

let cached: Stripe | null = null;
function client() {
  if (!cached) cached = new Stripe(secretKey());
  return cached;
}

function paymentIntentId(session: Stripe.Checkout.Session): string | null {
  const pi = session.payment_intent;
  if (!pi) return null;
  return typeof pi === "string" ? pi : pi.id;
}

/** Marks the order paid when a Checkout Session is paid and matches the order on amount, currency and id. */
async function fulfilSession(session: Stripe.Checkout.Session, actor: string) {
  const orderId = session.client_reference_id || session.metadata?.orderId;
  if (!orderId) return { ok: false as const, reason: "no order reference" };
  if (session.payment_status === "unpaid") return { ok: false as const, reason: "unpaid" };

  const order = await db.order.findUnique({ where: { id: orderId } });
  if (!order) return { ok: false as const, reason: "order not found" };
  // Only the session this order created can pay it, and only for the full amount.
  if (order.razorpayOrderId !== session.id) return { ok: false as const, reason: "session mismatch" };
  if (session.amount_total !== order.totalPaise || (session.currency || "").toUpperCase() !== order.currency.toUpperCase()) {
    return { ok: false as const, reason: "amount mismatch" };
  }

  const result = await markOrderPaid({
    orderId: order.id,
    paymentId: paymentIntentId(session) || session.id,
    method: "stripe",
    provider: "stripe",
    raw: JSON.stringify({ session: session.id, payment_intent: paymentIntentId(session), payment_status: session.payment_status }),
    actor,
  });
  return result.ok ? { ok: true as const, orderId: order.id } : { ok: false as const, reason: result.reason };
}

export const stripeProvider: PaymentProvider = {
  name: "stripe",
  flow: "redirect",

  isConfigured() {
    const key = secretKey();
    if (key && !isTestKey(key)) {
      console.error("[stripe] STRIPE_SECRET_KEY is not a test key. This demo only runs in Stripe test mode.");
      return false;
    }
    return key.length > 0;
  },

  publicKey() {
    // Hosted Checkout is a redirect: the browser never needs a publishable key.
    return "";
  },

  async createProviderOrder({ amountPaise, currency, receipt, notes, orderId, origin, customerEmail }) {
    const session = await client().checkout.sessions.create({
      mode: "payment",
      // Managed Payments (Stripe as merchant of record) covers digital goods only; this store sells physical products.
      managed_payments: { enabled: false },
      client_reference_id: orderId,
      ...(customerEmail ? { customer_email: customerEmail } : {}),
      metadata: { ...notes, orderId, orderNumber: receipt },
      payment_intent_data: { metadata: { orderId, orderNumber: receipt } },
      line_items: [
        {
          quantity: 1,
          price_data: {
            currency: currency.toLowerCase(),
            unit_amount: amountPaise,
            product_data: { name: `Keyline order ${receipt}` },
          },
        },
      ],
      success_url: `${origin}/checkout/success?order=${orderId}&session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${origin}/checkout/failed?order=${orderId}`,
    });
    if (!session.url) throw new Error("Stripe did not return a Checkout URL");
    return { providerOrderId: session.id, redirectUrl: session.url };
  },

  async resumeProviderOrder(providerOrderId) {
    try {
      const session = await client().checkout.sessions.retrieve(providerOrderId);
      // An expired or completed session can't be reused: the caller creates a new one.
      return session.status === "open" && session.url ? { redirectUrl: session.url } : null;
    } catch {
      return null;
    }
  },

  verifyClientPayment() {
    // Not used: Stripe payments are confirmed by retrieving the Checkout Session on the server.
    return false;
  },

  async fetchPayment() {
    return null;
  },

  async confirmReturn({ orderId, sessionId }) {
    if (!sessionId.startsWith("cs_")) return false;
    try {
      const session = await client().checkout.sessions.retrieve(sessionId);
      if ((session.client_reference_id || session.metadata?.orderId) !== orderId) return false;
      const res = await fulfilSession(session, "system");
      return res.ok;
    } catch {
      return false;
    }
  },

  async handleWebhook(rawBody, headers): Promise<WebhookResult> {
    const secret = webhookSecret();
    const signature = headers.get("stripe-signature") || "";
    if (!secret || !signature) return { status: 400, body: { error: "invalid signature" } };

    let event: Stripe.Event;
    try {
      event = client().webhooks.constructEvent(rawBody, signature, secret);
    } catch {
      return { status: 400, body: { error: "invalid signature" } };
    }

    try {
      await db.webhookEvent.create({ data: { id: event.id, type: event.type } });
    } catch {
      return { status: 200, body: { ok: true, duplicate: true } };
    }

    try {
      if (event.type === "checkout.session.completed" || event.type === "checkout.session.async_payment_succeeded") {
        const session = event.data.object;
        if (session.payment_status !== "unpaid") await fulfilSession(session, "webhook");
      } else if (event.type === "checkout.session.async_payment_failed") {
        const session = event.data.object;
        const order = await db.order.findFirst({ where: { razorpayOrderId: session.id } });
        const pi = paymentIntentId(session);
        if (order && order.status === "PENDING_PAYMENT") {
          const existing = pi ? await db.payment.findUnique({ where: { razorpayPaymentId: pi } }) : null;
          if (!existing) {
            await db.payment.create({
              data: {
                orderId: order.id,
                provider: "stripe",
                razorpayPaymentId: pi,
                status: "FAILED",
                amountPaise: order.totalPaise,
                errorReason: "Payment failed",
                raw: JSON.stringify({ session: session.id, payment_intent: pi }),
              },
            });
          }
        }
      }
    } catch {
      await db.webhookEvent.delete({ where: { id: event.id } }).catch(() => {});
      console.error(`[stripe webhook] failed to process ${event.type}`);
      return { status: 500, body: { error: "processing failed" } };
    }

    return { status: 200, body: { ok: true } };
  },
};
