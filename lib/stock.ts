import type { Prisma, StockReason } from "@prisma/client";

type Tx = Prisma.TransactionClient;

/**
 * The only place Product.stock is written after creation.
 * Always call inside a transaction: the stock change and its StockMovement row are written together.
 * Stock is clamped at 0; the movement records the change that was actually applied.
 */
export async function applyStockChange(
  tx: Tx,
  args: {
    productId: string;
    change: number;
    reason: StockReason;
    actor: string;
    reference?: string | null;
    note?: string | null;
  },
) {
  // Lock the product row until the transaction ends, so two concurrent changes to the same
  // product can't both read the old stock and overwrite each other (Postgres runs writes concurrently).
  const rows = await tx.$queryRaw<{ stock: number }[]>`
    SELECT "stock" FROM "Product" WHERE "id" = ${args.productId} FOR UPDATE`;
  const product = rows[0];
  if (!product) throw new Error(`Product ${args.productId} not found`);
  const next = Math.max(0, product.stock + args.change);
  const applied = next - product.stock;
  const short = applied !== args.change;

  await tx.product.update({ where: { id: args.productId }, data: { stock: next } });
  await tx.stockMovement.create({
    data: {
      productId: args.productId,
      change: applied,
      reason: args.reason,
      reference: args.reference ?? null,
      note: short
        ? [args.note, `Requested ${args.change}, stock clamped at 0`].filter(Boolean).join(". ")
        : args.note || null,
      actor: args.actor,
    },
  });
  return { applied, short, stock: next };
}

/** Lock rows in a fixed order (by product id) so two transactions can't deadlock on each other. */
export function byProductId<T extends { productId: string }>(items: T[]): T[] {
  return [...items].sort((a, b) => (a.productId < b.productId ? -1 : a.productId > b.productId ? 1 : 0));
}

export function stockState(p: { stock: number; lowStockThreshold: number }) {
  if (p.stock <= 0) return "sold-out" as const;
  if (p.stock <= p.lowStockThreshold) return "low" as const;
  return "in-stock" as const;
}
