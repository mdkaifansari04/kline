import type { Metadata } from "next";
import Link from "next/link";
import { Download } from "lucide-react";
import { PageHeader } from "@/components/admin/PageHeader";
import { OrdersTable, orderRowInclude } from "@/components/admin/OrdersTable";
import { Button } from "@/components/ui/button";
import { Input, Select } from "@/components/ui/input";
import { requireAdmin } from "@/lib/auth";
import { db } from "@/lib/db";
import { ALL_STATUSES, orderFilterQuery, orderWhere, readOrderFilters } from "@/lib/admin-queries";
import { STATUS_LABEL } from "@/lib/orders";

export const metadata: Metadata = { title: "Orders" };

export default async function AdminOrdersPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  await requireAdmin();
  const sp = await searchParams;
  const filters = readOrderFilters((k) => sp[k]);
  const orders = await db.order.findMany({
    where: orderWhere(filters),
    orderBy: { createdAt: "desc" },
    take: 200,
    include: orderRowInclude,
  });
  const qs = orderFilterQuery(filters);
  const filtered = Boolean(qs);

  return (
    <>
      <PageHeader title="Orders" description={`${orders.length} ${orders.length === 1 ? "order" : "orders"}${filtered ? " match the filters" : ""}`}>
        <Button asChild variant="secondary">
          {/* A plain link so the browser downloads the file. */}
          <a href={`/api/admin/orders/export${qs ? `?${qs}` : ""}`} download>
            <Download strokeWidth={1.5} aria-hidden />
            Export CSV
          </a>
        </Button>
      </PageHeader>

      <form method="get" className="mb-4 grid grid-cols-2 items-end gap-3 md:grid-cols-[minmax(0,1fr)_160px_150px_150px_auto]">
        <div className="col-span-2 space-y-1.5 md:col-span-1">
          <label htmlFor="q" className="block text-xs text-muted">
            Search
          </label>
          <Input id="q" name="q" type="search" placeholder="Order number or customer email" defaultValue={filters.q} />
        </div>
        <div className="col-span-2 space-y-1.5 md:col-span-1">
          <label htmlFor="status" className="block text-xs text-muted">
            Status
          </label>
          <Select id="status" name="status" defaultValue={filters.status}>
            <option value="">All statuses</option>
            {ALL_STATUSES.map((s) => (
              <option key={s} value={s}>
                {STATUS_LABEL[s]}
              </option>
            ))}
          </Select>
        </div>
        <div className="space-y-1.5">
          <label htmlFor="from" className="block text-xs text-muted">
            From
          </label>
          <Input id="from" name="from" type="date" defaultValue={filters.from} />
        </div>
        <div className="space-y-1.5">
          <label htmlFor="to" className="block text-xs text-muted">
            To
          </label>
          <Input id="to" name="to" type="date" defaultValue={filters.to} />
        </div>
        <div className="col-span-2 flex gap-2 md:col-span-1">
          <Button type="submit">Filter</Button>
          {filtered ? (
            <Button asChild variant="ghost">
              <Link href="/admin/orders">Clear</Link>
            </Button>
          ) : null}
        </div>
      </form>

      <OrdersTable orders={orders} empty={filtered ? "No orders match these filters." : "No orders yet."} />
    </>
  );
}
