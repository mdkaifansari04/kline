import type { Metadata } from "next";
import Link from "next/link";
import { PageHeader } from "@/components/admin/PageHeader";
import { AdjustStock } from "@/components/admin/AdjustStock";
import { Button } from "@/components/ui/button";
import { Select } from "@/components/ui/input";
import { EmptyRow, Table, TBody, Td, Th, THead, Tr } from "@/components/ui/table";
import { requireAdmin } from "@/lib/auth";
import { db } from "@/lib/db";
import { formatDateTime } from "@/lib/utils";

export const metadata: Metadata = { title: "Inventory" };

const REASON_LABEL: Record<string, string> = {
  INITIAL: "Opening stock",
  SALE: "Sale",
  RESTOCK: "Restock",
  CORRECTION: "Correction",
  DAMAGED: "Damaged",
  CANCELLATION: "Cancellation",
};

export default async function InventoryPage({ searchParams }: { searchParams: Promise<{ product?: string }> }) {
  await requireAdmin();
  const { product: productParam } = await searchParams;

  const products = await db.product.findMany({
    orderBy: [{ category: { name: "asc" } }, { name: "asc" }],
    select: { id: true, name: true, sku: true, stock: true, lowStockThreshold: true, active: true, category: { select: { name: true } } },
  });
  const selected = products.find((p) => p.id === productParam);
  const movements = await db.stockMovement.findMany({
    where: selected ? { productId: selected.id } : {},
    orderBy: { createdAt: "desc" },
    take: 100,
    include: { product: { select: { name: true } } },
  });
  const orderIds = new Map(
    (
      await db.order.findMany({
        where: { number: { in: movements.map((m) => m.reference).filter((r): r is string => Boolean(r)) } },
        select: { id: true, number: true },
      })
    ).map((o) => [o.number, o.id]),
  );

  return (
    <>
      <PageHeader title="Inventory" description="Stock changes only here, or through sales and cancellations. Every change is logged below." />

      <Table>
        <THead>
          <Tr>
            <Th>Product</Th>
            <Th>SKU</Th>
            <Th>Category</Th>
            <Th numeric>Stock</Th>
            <Th numeric>Threshold</Th>
            <Th>State</Th>
            <Th>
              <span className="sr-only">Actions</span>
            </Th>
          </Tr>
        </THead>
        <TBody>
          {products.length === 0 ? <EmptyRow colSpan={7}>No products yet.</EmptyRow> : null}
          {products.map((p) => (
            <Tr key={p.id}>
              <Td className="font-medium">
                {p.name}
                {!p.active ? <span className="ml-2 text-xs font-normal text-muted">Inactive</span> : null}
              </Td>
              <Td className="font-mono text-muted">{p.sku}</Td>
              <Td>{p.category.name}</Td>
              <Td numeric>{p.stock}</Td>
              <Td numeric>{p.lowStockThreshold}</Td>
              <Td className={p.stock === 0 ? "text-danger" : p.stock <= p.lowStockThreshold ? "font-medium text-accent" : "text-muted"}>
                {p.stock === 0 ? "Sold out" : p.stock <= p.lowStockThreshold ? "Low stock" : "In stock"}
              </Td>
              <Td className="text-right">
                <AdjustStock productId={p.id} name={p.name} stock={p.stock} />
              </Td>
            </Tr>
          ))}
        </TBody>
      </Table>

      <section className="mt-10" aria-labelledby="log-heading">
        <div className="mb-3 flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 id="log-heading" className="text-base font-semibold">
              Stock movement log
            </h2>
            <p className="text-xs text-muted">The latest 100 movements{selected ? ` for ${selected.name}` : ""}.</p>
          </div>
          <form method="get" className="flex items-end gap-2">
            <div className="space-y-1.5">
              <label htmlFor="product" className="block text-xs text-muted">
                Product
              </label>
              <Select id="product" name="product" defaultValue={selected?.id ?? ""} className="w-56">
                <option value="">All products</option>
                {products.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </Select>
            </div>
            <Button type="submit" variant="secondary">
              Filter
            </Button>
          </form>
        </div>
        <Table>
          <THead>
            <Tr>
              <Th>Date</Th>
              <Th>Product</Th>
              <Th numeric>Change</Th>
              <Th>Reason</Th>
              <Th>Reference</Th>
              <Th>By</Th>
              <Th>Note</Th>
            </Tr>
          </THead>
          <TBody>
            {movements.length === 0 ? <EmptyRow colSpan={7}>No stock movements yet.</EmptyRow> : null}
            {movements.map((m) => (
              <Tr key={m.id}>
                <Td className="whitespace-nowrap text-muted">{formatDateTime(m.createdAt)}</Td>
                <Td>{m.product.name}</Td>
                <Td numeric className={m.change < 0 ? "text-danger" : m.change > 0 ? "text-success" : undefined}>
                  {m.change > 0 ? `+${m.change}` : m.change}
                </Td>
                <Td>{REASON_LABEL[m.reason] ?? m.reason}</Td>
                <Td className="font-mono">
                  {m.reference && orderIds.has(m.reference) ? (
                    <Link href={`/admin/orders/${orderIds.get(m.reference)}`} className="rounded-md underline-offset-4 hover:text-accent hover:underline">
                      {m.reference}
                    </Link>
                  ) : (
                    (m.reference ?? "")
                  )}
                </Td>
                <Td>{m.actor}</Td>
                <Td className="max-w-64 text-muted">{m.note ?? ""}</Td>
              </Tr>
            ))}
          </TBody>
        </Table>
      </section>
    </>
  );
}
