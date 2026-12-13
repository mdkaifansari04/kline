"use client";

import { useEffect, useState } from "react";
import { create } from "zustand";
import { persist } from "zustand/middleware";

export const MAX_PER_LINE = 10;

export type CartLine = {
  productId: string;
  slug: string;
  name: string;
  tagline: string;
  pricePaise: number; // display only: the server recomputes every price at checkout
  imageUrl: string | null;
  categorySlug: string;
  stock: number;
  quantity: number;
};

type CartState = {
  lines: CartLine[];
  drawerOpen: boolean;
  add: (line: Omit<CartLine, "quantity">, quantity: number) => void;
  setQuantity: (productId: string, quantity: number) => void;
  remove: (productId: string) => void;
  clear: () => void;
  setDrawerOpen: (open: boolean) => void;
};

const cap = (qty: number, stock: number) => Math.max(1, Math.min(qty, MAX_PER_LINE, Math.max(stock, 1)));

export const useCart = create<CartState>()(
  persist(
    (set) => ({
      lines: [],
      drawerOpen: false,
      add: (line, quantity) =>
        set((s) => {
          const existing = s.lines.find((l) => l.productId === line.productId);
          if (existing) {
            return {
              lines: s.lines.map((l) =>
                l.productId === line.productId ? { ...l, ...line, quantity: cap(l.quantity + quantity, line.stock) } : l,
              ),
            };
          }
          return { lines: [...s.lines, { ...line, quantity: cap(quantity, line.stock) }] };
        }),
      setQuantity: (productId, quantity) =>
        set((s) => ({
          lines: s.lines.map((l) => (l.productId === productId ? { ...l, quantity: cap(quantity, l.stock) } : l)),
        })),
      remove: (productId) => set((s) => ({ lines: s.lines.filter((l) => l.productId !== productId) })),
      clear: () => set({ lines: [] }),
      setDrawerOpen: (drawerOpen) => set({ drawerOpen }),
    }),
    { name: "keyline-cart", partialize: (s) => ({ lines: s.lines }) },
  ),
);

export const cartCount = (lines: CartLine[]) => lines.reduce((n, l) => n + l.quantity, 0);
export const cartSubtotal = (lines: CartLine[]) => lines.reduce((n, l) => n + l.pricePaise * l.quantity, 0);

/** True after the first client render, so persisted cart state never mismatches the server HTML. */
export function useHydrated() {
  const [hydrated, setHydrated] = useState(false);
  useEffect(() => setHydrated(true), []);
  return hydrated;
}
