"use client";

import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { MAX_PER_LINE, useCart, useHydrated, type CartLine } from "@/lib/cart-store";
import { QuantityStepper } from "./QuantityStepper";

export function AddToCart({ product }: { product: Omit<CartLine, "quantity"> }) {
  const [quantity, setQuantity] = useState(1);
  const hydrated = useHydrated();
  const add = useCart((s) => s.add);
  const setDrawerOpen = useCart((s) => s.setDrawerOpen);
  const inCart = useCart((s) => s.lines.find((l) => l.productId === product.productId)?.quantity ?? 0);

  if (product.stock <= 0) {
    return (
      <Button size="lg" disabled className="w-full sm:w-auto sm:min-w-56">
        Sold out
      </Button>
    );
  }

  const limit = Math.min(MAX_PER_LINE, product.stock);
  const room = hydrated ? Math.max(0, limit - inCart) : limit;
  const max = Math.max(1, room);

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-3">
        <QuantityStepper label="Quantity" value={Math.min(quantity, max)} max={max} onChange={setQuantity} />
        <Button
          size="lg"
          className="min-w-0 flex-1 sm:max-w-64"
          disabled={room === 0}
          onClick={() => {
            add(product, Math.min(quantity, max));
            setQuantity(1);
            toast("Added to cart", { description: product.name });
            setDrawerOpen(true);
          }}
        >
          Add to cart
        </Button>
      </div>
      {room === 0 ? <p className="text-sm text-muted">You have the maximum quantity of this item in your cart.</p> : null}
    </div>
  );
}
