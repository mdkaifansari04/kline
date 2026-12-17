"use client";

import { useCallback, useState } from "react";
import { useRouter } from "next/navigation";
import Script from "next/script";
import { toast } from "sonner";
import { useCart } from "@/lib/cart-store";
import type { CheckoutPayload } from "@/lib/checkout";

type RazorpaySuccess = { razorpay_payment_id: string; razorpay_order_id: string; razorpay_signature: string };
type RazorpayInstance = {
  open: () => void;
  close: () => void;
  on: (event: "payment.failed", cb: (res: { error?: { description?: string; reason?: string } }) => void) => void;
};
declare global {
  interface Window {
    Razorpay?: new (options: Record<string, unknown>) => RazorpayInstance;
  }
}

export function RazorpayScript() {
  return <Script id="razorpay-checkout" src="https://checkout.razorpay.com/v1/checkout.js" strategy="afterInteractive" />;
}

/**
 * Starts payment for a server-created order. Razorpay opens its modal here; redirect providers
 * (Stripe Checkout) send the browser to the hosted page, which returns to /checkout/success or /checkout/failed.
 */
export function useRazorpay() {
  const router = useRouter();
  const clear = useCart((s) => s.clear);
  const [busy, setBusy] = useState(false);

  const pay = useCallback(
    (payload: CheckoutPayload) => {
      if (payload.provider === "stripe") {
        setBusy(true);
        window.location.assign(payload.redirectUrl);
        return;
      }
      if (!window.Razorpay) {
        toast("The payment window is still loading. Try again in a moment.");
        setBusy(false);
        return;
      }
      setBusy(true);
      let settled = false;
      const fail = (reason?: string) => {
        if (settled) return;
        settled = true;
        const qs = new URLSearchParams({ order: payload.orderId });
        if (reason) qs.set("reason", reason.slice(0, 200));
        router.push(`/checkout/failed?${qs.toString()}`);
      };

      const rzp = new window.Razorpay({
        key: payload.keyId,
        order_id: payload.razorpayOrderId,
        amount: payload.amount,
        currency: payload.currency,
        name: "Keyline",
        description: `Order ${payload.orderNumber}`,
        prefill: payload.prefill,
        theme: { color: "#0A0A0A" },
        handler: async (res: RazorpaySuccess) => {
          if (settled) return;
          settled = true;
          try {
            const r = await fetch("/api/payments/verify", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ orderId: payload.orderId, ...res }),
            });
            if (!r.ok) {
              const data = (await r.json().catch(() => ({}))) as { error?: string };
              settled = false;
              fail(data.error || "The payment could not be verified.");
              return;
            }
            clear();
            router.push(`/checkout/success?order=${payload.orderId}`);
          } catch {
            // The webhook may still confirm the payment: the order page shows the real status.
            router.push(`/account/orders/${payload.orderId}`);
          }
        },
        modal: { ondismiss: () => fail() },
      });
      rzp.on("payment.failed", (res) => {
        const reason = res.error?.description || res.error?.reason || "The payment failed.";
        try {
          rzp.close();
        } catch {
          // already closed
        }
        fail(reason);
      });
      rzp.open();
    },
    [clear, router],
  );

  return { pay, busy, setBusy };
}
