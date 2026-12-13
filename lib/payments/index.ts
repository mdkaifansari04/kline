import { razorpayProvider } from "./razorpay";

export type ProviderOrder = { providerOrderId: string };

export type WebhookResult = { status: number; body: Record<string, unknown> };

/**
 * The seam between the shop and a payment provider.
 * Only Razorpay is implemented. A stripe.ts with the same shape can be selected with PAYMENT_PROVIDER=stripe.
 */
export interface PaymentProvider {
  name: string;
  /** True when every secret the provider needs is present. */
  isConfigured(): boolean;
  /** Public key that is safe to send to the browser. */
  publicKey(): string;
  createProviderOrder(args: {
    amountPaise: number;
    currency: string;
    receipt: string;
    notes: Record<string, string>;
  }): Promise<ProviderOrder>;
  /** Checks the signature the browser received after a successful payment. */
  verifyClientPayment(args: { providerOrderId: string; paymentId: string; signature: string }): boolean;
  /** Reads the payment from the provider. Returns null if it can't be read. */
  fetchPayment(paymentId: string): Promise<{ method: string | null; status: string | null } | null>;
  handleWebhook(rawBody: string, headers: Headers): Promise<WebhookResult>;
}

export function getPaymentProvider(): PaymentProvider {
  const name = (process.env.PAYMENT_PROVIDER || "razorpay").toLowerCase();
  switch (name) {
    case "razorpay":
      return razorpayProvider;
    default:
      throw new Error(`Payment provider "${name}" is not implemented`);
  }
}

export function paymentsConfigured(): boolean {
  try {
    return getPaymentProvider().isConfigured();
  } catch {
    return false;
  }
}

export const PAYMENTS_NOT_CONFIGURED = "Payments aren't configured. Add Razorpay test keys to .env.";
