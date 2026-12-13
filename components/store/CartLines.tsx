"use client";

import Link from "next/link";
import { Trash2 } from "lucide-react";
import { ProductImage } from "@/components/ProductImage";
import { formatINR } from "@/lib/money";
import { MAX_PER_LINE, useCart } from "@/lib/cart-store";
import { QuantityStepper } from "./QuantityStepper";

/** The cart's line items. Used by both the drawer and the cart page, so they always match. */
export function CartLines({ onNavigate }: { onNavigate?: () => void }) {
  const lines = useCart((s) => s.lines);
  const setQuantity = useCart((s) => s.setQuantity);
  const remove = useCart((s) => s.remove);

  return (
    <ul className="divide-y divide-border">
      {lines.map((line) => (
        <li key={line.productId} className="flex gap-4 py-4">
          <Link href={`/products/${line.slug}`} onClick={onNavigate} className="block w-20 shrink-0 rounded-md" aria-label={line.name}>
            <ProductImage name={line.name} imageUrl={line.imageUrl} categorySlug={line.categorySlug} compact sizes="80px" className="rounded-md border border-border" />
          </Link>
          <div className="flex min-w-0 flex-1 flex-col gap-2">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <Link href={`/products/${line.slug}`} onClick={onNavigate} className="block text-sm font-medium leading-snug hover:text-accent">
                  {line.name}
                </Link>
                <p className="truncate text-xs text-muted">{line.tagline}</p>
              </div>
              <p className="shrink-0 text-sm font-medium tabular-nums">{formatINR(line.pricePaise * line.quantity)}</p>
            </div>
            <div className="flex items-center justify-between">
              <QuantityStepper
                size="sm"
                label={`Quantity for ${line.name}`}
                value={line.quantity}
                max={Math.min(MAX_PER_LINE, line.stock)}
                onChange={(q) => setQuantity(line.productId, q)}
              />
              <button
                type="button"
                onClick={() => remove(line.productId)}
                className="inline-flex h-8 items-center gap-1.5 rounded-md px-2 text-xs text-muted transition-colors duration-150 hover:text-danger"
                aria-label={`Remove ${line.name}`}
              >
                <Trash2 className="size-4" strokeWidth={1.5} />
                Remove
              </button>
            </div>
          </div>
        </li>
      ))}
    </ul>
  );
}

export function CartTotals({ subtotalPaise }: { subtotalPaise: number }) {
  return (
    <dl className="space-y-2 text-sm">
      <div className="flex justify-between">
        <dt className="text-muted">Subtotal</dt>
        <dd className="font-medium tabular-nums">{formatINR(subtotalPaise)}</dd>
      </div>
      <div className="flex justify-between">
        <dt className="text-muted">
          Shipping <span className="text-xs">(Demo, no shipping)</span>
        </dt>
        <dd className="font-medium tabular-nums">{formatINR(0)}</dd>
      </div>
      <div className="flex justify-between border-t border-border pt-3 text-base">
        <dt className="font-medium">Total</dt>
        <dd className="font-medium tabular-nums">{formatINR(subtotalPaise)}</dd>
      </div>
    </dl>
  );
}
