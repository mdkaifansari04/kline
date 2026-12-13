"use client";

import { useState } from "react";
import Link from "next/link";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { ProductImage } from "@/components/ProductImage";
import { cartSubtotal, useCart, useHydrated } from "@/lib/cart-store";
import { formatINR } from "@/lib/money";
import { addressSchema, type AddressInput } from "@/lib/validators";
import type { CheckoutPayload } from "@/lib/checkout";
import { CartTotals } from "./CartLines";
import { RazorpayScript, useRazorpay } from "./useRazorpay";

type Prefill = Partial<Record<keyof AddressInput, string>>;

const fields: { name: keyof AddressInput; label: string; autoComplete: string; half?: boolean; inputMode?: "numeric" | "tel"; optional?: boolean }[] = [
  { name: "shipName", label: "Full name", autoComplete: "name" },
  { name: "shipPhone", label: "Phone", autoComplete: "tel", inputMode: "tel" },
  { name: "shipLine1", label: "Address line 1", autoComplete: "address-line1" },
  { name: "shipLine2", label: "Address line 2", autoComplete: "address-line2", optional: true },
  { name: "shipCity", label: "City", autoComplete: "address-level2", half: true },
  { name: "shipState", label: "State", autoComplete: "address-level1", half: true },
  { name: "shipPincode", label: "PIN code", autoComplete: "postal-code", half: true, inputMode: "numeric" },
];

export function CheckoutForm({ prefill, configured, notConfiguredMessage }: { prefill: Prefill; configured: boolean; notConfiguredMessage: string }) {
  const hydrated = useHydrated();
  const lines = useCart((s) => s.lines);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const { pay, busy, setBusy } = useRazorpay();

  if (!hydrated) {
    return (
      <div className="grid grid-cols-1 gap-10 lg:grid-cols-[minmax(0,1fr)_400px]" aria-busy="true">
        <Skeleton className="h-96 w-full" />
        <Skeleton className="h-72 w-full" />
      </div>
    );
  }

  if (lines.length === 0) {
    return (
      <div className="flex flex-col items-center gap-4 py-20 text-center">
        <p className="text-sm text-muted">Your cart is empty.</p>
        <Button asChild>
          <Link href="/products">Browse products</Link>
        </Button>
      </div>
    );
  }

  const subtotal = cartSubtotal(lines);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setFormError(null);
    const raw = Object.fromEntries(new FormData(e.currentTarget).entries());
    const parsed = addressSchema.safeParse(raw);
    if (!parsed.success) {
      const next: Record<string, string> = {};
      for (const issue of parsed.error.issues) {
        const key = String(issue.path[0]);
        if (!next[key]) next[key] = issue.message;
      }
      setErrors(next);
      const first = Object.keys(next)[0];
      if (first) document.getElementById(first)?.focus();
      return;
    }
    setErrors({});
    setBusy(true);
    try {
      const res = await fetch("/api/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          items: lines.map((l) => ({ productId: l.productId, quantity: l.quantity })),
          address: parsed.data,
        }),
      });
      const data = (await res.json().catch(() => ({}))) as Partial<CheckoutPayload> & { error?: string; fieldErrors?: Record<string, string> };
      if (!res.ok) {
        if (data.fieldErrors) setErrors(data.fieldErrors);
        setFormError(data.error || "Something went wrong. Try again.");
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
    <form onSubmit={onSubmit} noValidate className="grid grid-cols-1 gap-10 lg:grid-cols-[minmax(0,1fr)_400px]">
      <RazorpayScript />
      <section aria-labelledby="shipping-heading">
        <h2 id="shipping-heading" className="text-lg font-semibold">
          Shipping details
        </h2>
        <p className="mt-1 text-sm text-muted">Used on the order record only. Nothing is shipped.</p>
        <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-6">
          {fields.map((f) => (
            <Field
              key={f.name}
              label={f.optional ? `${f.label} (optional)` : f.label}
              htmlFor={f.name}
              error={errors[f.name]}
              className={f.half ? "sm:col-span-2" : "sm:col-span-6"}
            >
              <Input
                id={f.name}
                name={f.name}
                autoComplete={f.autoComplete}
                inputMode={f.inputMode}
                defaultValue={prefill[f.name] ?? ""}
                aria-invalid={Boolean(errors[f.name])}
                aria-describedby={errors[f.name] ? `${f.name}-error` : undefined}
                required={!f.optional}
              />
            </Field>
          ))}
        </div>
      </section>

      <aside className="h-fit rounded-md border border-border p-6" aria-label="Order summary">
        <h2 className="mb-4 text-lg font-semibold">Order summary</h2>
        <ul className="mb-4 divide-y divide-border border-y border-border">
          {lines.map((l) => (
            <li key={l.productId} className="flex items-center gap-3 py-3">
              <div className="w-12 shrink-0">
                <ProductImage name={l.name} imageUrl={l.imageUrl} categorySlug={l.categorySlug} compact sizes="48px" className="rounded-md border border-border" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium">{l.name}</p>
                <p className="text-xs text-muted">Qty {l.quantity}</p>
              </div>
              <p className="text-sm font-medium tabular-nums">{formatINR(l.pricePaise * l.quantity)}</p>
            </li>
          ))}
        </ul>
        <CartTotals subtotalPaise={subtotal} />

        {!configured ? (
          <p role="alert" className="mt-6 rounded-md border border-warning-line bg-warning-tint px-3 py-2 text-sm text-warning">
            {notConfiguredMessage}
          </p>
        ) : null}
        {formError ? (
          <p role="alert" className="mt-6 rounded-md border border-danger-line bg-danger-tint px-3 py-2 text-sm text-danger">
            {formError}
          </p>
        ) : null}

        <Button type="submit" size="lg" className="mt-6 w-full" disabled={busy || !configured}>
          {busy ? "Opening payment" : `Pay ${formatINR(subtotal)}`}
        </Button>
        <p className="mt-3 text-center text-xs text-muted">Test mode. No real money moves.</p>
      </aside>
    </form>
  );
}
