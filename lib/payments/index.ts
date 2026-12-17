import { razorpayProvider } from "./razorpay";
import { stripeProvider } from "./stripe";

export type ProviderOrder = { providerOrderId: string; redirectUrl?: string };

export type WebhookResult = { status: number; body: Record<string, unknown> };

/**
 * The seam between the shop and a payment provider.
 * Razorpay (modal in the page) and Stripe (hosted Checkout, redirect) are implemented; PAYMENT_PROVIDER picks one.
 */
export interface PaymentProvider {
  name: string;
  /** "modal": the browser opens the provider's widget. "redirect": the browser goes to a hosted page. */
  flow: "modal" | "redirect";
  /** True when every secret the provider needs is present. */
  isConfigured(): boolean;
  /** Public key that is safe to send to the browser. */
  publicKey(): string;
  createProviderOrder(args: {
    amountPaise: number;
    currency: string;
    receipt: string;
    notes: Record<string, string>;
    orderId: string;
    customerEmail?: string;
    /** Origin of the incoming request, for return URLs. */
    origin: string;
  }): Promise<ProviderOrder>;
  /** Redirect providers: reuse a stored provider order if it can still be paid, else null. */
  resumeProviderOrder?(providerOrderId: string): Promise<{ redirectUrl: string } | null>;
  /** Redirect providers: confirm a payment on return from the hosted page. True when the order is now paid. */
  confirmReturn?(args: { orderId: string; sessionId: string }): Promise<boolean>;
  /** Checks the signature the browser received after a successful payment. */
  verifyClientPayment(args: { providerOrderId: string; paymentId: string; signature: string }): boolean;
  /** Reads the payment from the provider. Returns null if it can't be read. */
  fetchPayment(paymentId: string): Promise<{ method: string | null; status: string | null } | null>;
  handleWebhook(rawBody: string, headers: Headers): Promise<WebhookResult>;
}

export function getPaymentProvider(name = process.env.PAYMENT_PROVIDER || "razorpay"): PaymentProvider {
  switch (name.trim().toLowerCase()) {
    case "razorpay":
      return razorpayProvider;
    case "stripe":
      return stripeProvider;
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

export function paymentsNotConfiguredMessage(): string {
  let name = "razorpay";
  try {
    name = getPaymentProvider().name;
  } catch {
    // unknown provider: fall back to the default message
  }
  return name === "stripe"
    ? "Payments aren't configured. Add a Stripe test secret key (STRIPE_SECRET_KEY)."
    : "Payments aren't configured. Add Razorpay test keys to .env.";
}
