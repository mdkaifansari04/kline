import type { Metadata } from "next";
import Link from "next/link";
import { PageHeader } from "@/components/admin/PageHeader";
import { OrdersTable, orderRowInclude } from "@/components/admin/OrdersTable";
import { RevenueChart, type RevenuePoint } from "@/components/admin/RevenueChart";
import { EmptyRow, Table, TBody, Td, Th, THead, Tr } from "@/components/ui/table";
import { requireAdmin } from "@/lib/auth";
import { db } from "@/lib/db";
import { formatINR } from "@/lib/money";
import { SALE_STATUSES } from "@/lib/orders";

export const metadata: Metadata = { title: "Dashboard" };

const dayKey = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
const shortDay = new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "short" });
const longDay = new Intl.DateTimeFormat("en-IN", { weekday: "short", day: "numeric", month: "short" });

export default async function DashboardPage() {
  await requireAdmin();

  const since30 = new Date();
  since30.setDate(since30.getDate() - 30);

  const [paid30, recent, products] = await Promise.all([
    // A sale is an order that was paid and not cancelled afterwards.
    db.order.findMany({
      where: { status: { in: SALE_STATUSES }, paidAt: { gte: since30 } },
      select: { totalPaise: true, paidAt: true },
    }),
    db.order.findMany({ orderBy: { createdAt: "desc" }, take: 8, include: orderRowInclude }),
    db.product.findMany({
      where: { active: true },
      select: { id: true, name: true, sku: true, stock: true, lowStockThreshold: true },
      orderBy: { stock: "asc" },
    }),
  ]);

  const revenue = paid30.reduce((n, o) => n + o.totalPaise, 0);
  const count = paid30.length;
  const average = count > 0 ? Math.round(revenue / count) : 0;
  const lowStock = products.filter((p) => p.stock <= p.lowStockThreshold);

  const byDay = new Map<string, number>();
  for (const o of paid30) if (o.paidAt) byDay.set(dayKey(o.paidAt), (byDay.get(dayKey(o.paidAt)) || 0) + o.totalPaise);
  const chart: RevenuePoint[] = [];
  for (let i = 13; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    chart.push({ day: longDay.format(d), label: shortDay.format(d), paise: byDay.get(dayKey(d)) || 0 });
  }

  const stats = [
    { label: "Revenue, last 30 days", value: formatINR(revenue) },
    { label: "Paid orders, last 30 days", value: String(count) },
    { label: "Average order value", value: formatINR(average) },
    { label: "Products low on stock", value: String(lowStock.length) },
  ];

  return (
    <>
      <PageHeader title="Dashboard" description="Sales and stock at a glance." />

      <dl className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {stats.map((s) => (
          <div key={s.label} className="rounded-md border border-border p-5">
            <dt className="text-xs text-muted">{s.label}</dt>
            <dd className="mt-2 font-mono text-2xl font-medium heading-tight tabular-nums">{s.value}</dd>
          </div>
        ))}
      </dl>

      <section className="mt-6 rounded-md border border-border p-5" aria-labelledby="chart-heading">
        <h2 id="chart-heading" className="mb-4 text-base font-semibold">
          Revenue per day, last 14 days
        </h2>
        <RevenueChart data={chart} />
      </section>

      <section className="mt-8" aria-labelledby="recent-heading">
        <div className="mb-3 flex items-baseline justify-between">
          <h2 id="recent-heading" className="text-base font-semibold">
            Recent orders
          </h2>
          <Link href="/admin/orders" className="rounded-md text-muted hover:text-accent">
            All orders
          </Link>
        </div>
        <OrdersTable orders={recent} empty="No orders yet." />
      </section>

      <section className="mt-8" aria-labelledby="low-heading">
        <div className="mb-3 flex items-baseline justify-between">
          <h2 id="low-heading" className="text-base font-semibold">
            Low stock
          </h2>
          <Link href="/admin/inventory" className="rounded-md text-muted hover:text-accent">
            Inventory
          </Link>
        </div>
        <Table>
          <THead>
            <Tr>
              <Th>Product</Th>
              <Th>SKU</Th>
              <Th numeric>Stock</Th>
              <Th numeric>Threshold</Th>
            </Tr>
          </THead>
          <TBody>
            {lowStock.length === 0 ? <EmptyRow colSpan={4}>Every product is above its threshold.</EmptyRow> : null}
            {lowStock.map((p) => (
              <Tr key={p.id}>
                <Td>
                  <Link href={`/admin/inventory?product=${p.id}`} className="rounded-md font-medium underline-offset-4 hover:text-accent hover:underline">
                    {p.name}
                  </Link>
                </Td>
                <Td className="font-mono text-muted">{p.sku}</Td>
                <Td numeric className={p.stock === 0 ? "text-danger" : "text-accent"}>
                  {p.stock}
                </Td>
                <Td numeric>{p.lowStockThreshold}</Td>
              </Tr>
            ))}
          </TBody>
        </Table>
      </section>
    </>
  );
}
