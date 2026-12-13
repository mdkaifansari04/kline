"use client";

import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { cartSubtotal, useCart, useHydrated } from "@/lib/cart-store";
import { CartLines, CartTotals } from "./CartLines";

export function CartPageContent() {
  const hydrated = useHydrated();
  const lines = useCart((s) => s.lines);

  if (!hydrated) {
    return (
      <div className="grid grid-cols-1 gap-10 lg:grid-cols-[minmax(0,1fr)_360px]" aria-busy="true">
        <div className="space-y-4">
          <Skeleton className="h-24 w-full" />
          <Skeleton className="h-24 w-full" />
        </div>
        <Skeleton className="h-56 w-full" />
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

  return (
    <div className="grid grid-cols-1 gap-10 lg:grid-cols-[minmax(0,1fr)_360px]">
      <div className="border-y border-border">
        <CartLines />
      </div>
      <aside className="h-fit rounded-md border border-border p-6" aria-label="Order summary">
        <h2 className="mb-4 text-lg font-semibold">Summary</h2>
        <CartTotals subtotalPaise={cartSubtotal(lines)} />
        <Button asChild size="lg" className="mt-6 w-full">
          <Link href="/checkout">Checkout</Link>
        </Button>
        <Button asChild variant="ghost" className="mt-2 w-full">
          <Link href="/products">Continue shopping</Link>
        </Button>
      </aside>
    </div>
  );
}
