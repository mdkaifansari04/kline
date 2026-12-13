"use client";

import Link from "next/link";
import { ShoppingBag } from "lucide-react";
import { Dialog, SheetContent } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { cartCount, cartSubtotal, useCart, useHydrated } from "@/lib/cart-store";
import { CartLines, CartTotals } from "./CartLines";

export function CartButton() {
  const hydrated = useHydrated();
  const lines = useCart((s) => s.lines);
  const open = useCart((s) => s.drawerOpen);
  const setOpen = useCart((s) => s.setDrawerOpen);
  const count = hydrated ? cartCount(lines) : 0;
  const close = () => setOpen(false);

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label={count > 0 ? `Cart, ${count} ${count === 1 ? "item" : "items"}` : "Cart"}
        className="relative inline-flex size-10 items-center justify-center rounded-md transition-colors duration-150 hover:bg-subtle"
      >
        <ShoppingBag className="size-5" strokeWidth={1.5} />
        {count > 0 ? (
          <span className="absolute right-0 top-0 inline-flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-primary px-1 text-xs font-medium leading-none text-white">
            {count}
          </span>
        ) : null}
      </button>
      <SheetContent title="Cart">
        {count === 0 ? (
          <div className="flex flex-1 flex-col items-center justify-center gap-4 px-6 text-center">
            <p className="text-sm text-muted">Your cart is empty.</p>
            <Button asChild variant="secondary" onClick={close}>
              <Link href="/products">Browse products</Link>
            </Button>
          </div>
        ) : (
          <>
            <div className="flex-1 overflow-y-auto px-6">
              <CartLines onNavigate={close} />
            </div>
            <div className="space-y-4 border-t border-border p-6">
              <CartTotals subtotalPaise={cartSubtotal(lines)} />
              <div className="grid grid-cols-2 gap-3">
                <Button asChild variant="secondary" onClick={close}>
                  <Link href="/cart">View cart</Link>
                </Button>
                <Button asChild onClick={close}>
                  <Link href="/checkout">Checkout</Link>
                </Button>
              </div>
            </div>
          </>
        )}
      </SheetContent>
    </Dialog>
  );
}
