import crypto from "node:crypto";
import Razorpay from "razorpay";
import { db } from "../db";
import { markOrderPaid } from "../orders";
import type { PaymentProvider, WebhookResult } from "./index";

function keyId() {
  return (process.env.RAZORPAY_KEY_ID || "").trim();
}
function keySecret() {
  return (process.env.RAZORPAY_KEY_SECRET || "").trim();
}
function webhookSecret() {
  return (process.env.RAZORPAY_WEBHOOK_SECRET || "").trim();
}

function client() {
  return new Razorpay({ key_id: keyId(), key_secret: keySecret() });
}

function safeEqualHex(a: string, b: string) {
  return a.length === b.length && crypto.timingSafeEqual(Buffer.from(a), Buffer.from(b));
}

type RzpPaymentEntity = {
  id?: string;
  order_id?: string;
  method?: string;
  status?: string;
  amount?: number;
  error_description?: string;
  error_reason?: string;
};

export const razorpayProvider: PaymentProvider = {
  name: "razorpay",
  flow: "modal",

  isConfigured() {
    // The webhook secret is optional: checkout works without webhooks.
    return keyId().length > 0 && !keyId().includes("xxxxxxxx") && keySecret().length > 0;
  },

  publicKey() {
    return keyId();
  },

  async createProviderOrder({ amountPaise, currency, receipt, notes }) {
    const order = await client().orders.create({ amount: amountPaise, currency, receipt, notes });
    return { providerOrderId: order.id };
  },

  verifyClientPayment({ providerOrderId, paymentId, signature }) {
    if (!keySecret()) return false;
    const expected = crypto
      .createHmac("sha256", keySecret())
      .update(`${providerOrderId}|${paymentId}`)
      .digest("hex");
    return safeEqualHex(expected, signature);
  },

  async fetchPayment(paymentId) {
    try {
      const p = await client().payments.fetch(paymentId);
      return { method: p.method ?? null, status: p.status ?? null };
    } catch {
      return null;
    }
  },

  async handleWebhook(rawBody, headers): Promise<WebhookResult> {
    const secret = webhookSecret();
    const signature = headers.get("x-razorpay-signature") || "";
    if (!secret || !signature) return { status: 400, body: { error: "invalid signature" } };

    const expected = crypto.createHmac("sha256", secret).update(rawBody).digest("hex");
    if (!safeEqualHex(expected, signature)) return { status: 400, body: { error: "invalid signature" } };

    let event: { event?: string; payload?: { payment?: { entity?: RzpPaymentEntity }; order?: { entity?: { id?: string } } } };
    try {
      event = JSON.parse(rawBody);
    } catch {
      return { status: 200, body: { ok: true, ignored: "unparseable body" } };
    }
    const type = event.event || "unknown";

    // Dedupe is a safety net only: markOrderPaid is idempotent anyway.
    const eventId = headers.get("x-razorpay-event-id") || crypto.createHash("sha256").update(rawBody).digest("hex");
    try {
      await db.webhookEvent.create({ data: { id: eventId, type } });
    } catch {
      return { status: 200, body: { ok: true, duplicate: true } };
    }

    const payment = event.payload?.payment?.entity;
    const razorpayOrderId = payment?.order_id || event.payload?.order?.entity?.id;

    try {
      if (type === "order.paid" || type === "payment.captured") {
        if (razorpayOrderId && payment?.id) {
          await markOrderPaid({
            razorpayOrderId,
            paymentId: payment.id,
            method: payment.method ?? null,
            raw: JSON.stringify(payment),
            actor: "webhook",
          });
        }
      } else if (type === "payment.failed") {
        if (razorpayOrderId && payment?.id) {
          const order = await db.order.findUnique({ where: { razorpayOrderId } });
          if (order) {
            const existing = await db.payment.findUnique({ where: { razorpayPaymentId: payment.id } });
            // Events can arrive in any order: a captured payment is never turned back into a failed one.
            if (!existing) {
              await db.payment.create({
                data: {
                  orderId: order.id,
                  razorpayPaymentId: payment.id,
                  status: "FAILED",
                  method: payment.method ?? null,
                  amountPaise: order.totalPaise,
                  errorReason: payment.error_description || payment.error_reason || "Payment failed",
                  raw: JSON.stringify(payment),
                },
              });
            }
          }
        }
      }
    } catch {
      // Let Razorpay retry: forget this event id so the retry isn't treated as a duplicate.
      await db.webhookEvent.delete({ where: { id: eventId } }).catch(() => {});
      console.error(`[webhook] failed to process ${type}`);
      return { status: 500, body: { error: "processing failed" } };
    }

    return { status: 200, body: { ok: true } };
  },
};
