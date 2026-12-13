import { formatINR } from "@/lib/money";

type Item = { id: string; name: string; sku: string; unitPaise: number; quantity: number; linePaise: number };

/** Items and totals of an order, from the price snapshots stored on the order. */
export function OrderItems({
  items,
  subtotalPaise,
  shippingPaise,
  totalPaise,
}: {
  items: Item[];
  subtotalPaise: number;
  shippingPaise: number;
  totalPaise: number;
}) {
  return (
    <div className="rounded-md border border-border">
      <ul className="divide-y divide-border">
        {items.map((i) => (
          <li key={i.id} className="flex items-start justify-between gap-4 px-4 py-3">
            <div className="min-w-0">
              <p className="text-sm font-medium">{i.name}</p>
              <p className="text-xs text-muted">
                <span className="font-mono">{i.sku}</span> · {i.quantity} × {formatINR(i.unitPaise)}
              </p>
            </div>
            <p className="shrink-0 font-mono text-sm font-medium tabular-nums">{formatINR(i.linePaise)}</p>
          </li>
        ))}
      </ul>
      <dl className="space-y-2 border-t border-border bg-subtle px-4 py-3 text-sm">
        <div className="flex justify-between">
          <dt className="text-muted">Subtotal</dt>
          <dd className="font-mono tabular-nums">{formatINR(subtotalPaise)}</dd>
        </div>
        <div className="flex justify-between">
          <dt className="text-muted">
            Shipping <span className="text-xs">(Demo, no shipping)</span>
          </dt>
          <dd className="font-mono tabular-nums">{formatINR(shippingPaise)}</dd>
        </div>
        <div className="flex justify-between border-t border-border pt-2 font-medium">
          <dt>Total</dt>
          <dd className="font-mono tabular-nums">{formatINR(totalPaise)}</dd>
        </div>
      </dl>
    </div>
  );
}

export function Address({ o }: { o: { shipName: string; shipPhone: string; shipLine1: string; shipLine2: string | null; shipCity: string; shipState: string; shipPincode: string } }) {
  return (
    <address className="text-sm not-italic leading-relaxed">
      {o.shipName}
      <br />
      {o.shipLine1}
      {o.shipLine2 ? (
        <>
          <br />
          {o.shipLine2}
        </>
      ) : null}
      <br />
      {o.shipCity}, {o.shipState} {o.shipPincode}
      <br />
      <span className="text-muted">{o.shipPhone}</span>
    </address>
  );
}
