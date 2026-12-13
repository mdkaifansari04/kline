"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { useCart } from "@/lib/cart-store";
import type { CheckoutPayload } from "@/lib/checkout";
import { RazorpayScript, useRazorpay } from "./useRazorpay";

/** Empties the cart once the success page is showing a paid order. */
export function ClearCart() {
  const clear = useCart((s) => s.clear);
  useEffect(() => {
    clear();
  }, [clear]);
  return null;
}

/** Re-opens Razorpay for the same pending order. */
export function TryAgainButton({ orderId }: { orderId: string }) {
  const router = useRouter();
  const { pay, busy, setBusy } = useRazorpay();

  async function retry() {
    setBusy(true);
    try {
      const res = await fetch("/api/checkout/retry", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ orderId }),
      });
      const data = (await res.json().catch(() => ({}))) as Partial<CheckoutPayload> & { error?: string; status?: string };
      if (!res.ok) {
        if (data.status === "PAID") {
          router.push(`/checkout/success?order=${orderId}`);
          return;
        }
        toast(data.error || "Something went wrong. Try again.");
        setBusy(false);
        return;
      }
      pay(data as CheckoutPayload);
    } catch {
      toast("Network error. Check your connection and try again.");
      setBusy(false);
    }
  }

  return (
    <>
      <RazorpayScript />
      <Button size="lg" onClick={retry} disabled={busy}>
        {busy ? "Opening payment" : "Try again"}
      </Button>
    </>
  );
}
