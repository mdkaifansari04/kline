import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Button } from "@/components/ui/button";
import { StatusBadge } from "@/components/StatusBadge";
import { logoutAction } from "@/app/(auth)/actions";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { formatINR } from "@/lib/money";
import { formatDate } from "@/lib/utils";

export const metadata: Metadata = { title: "Your orders" };

export default async function OrdersPage() {
  const session = await auth();
  if (!session?.user) redirect("/login?next=/account/orders");

  const orders = await db.order.findMany({
    where: { userId: session.user.id },
    orderBy: { createdAt: "desc" },
    include: { items: { select: { quantity: true } } },
  });

  return (
    <div className="container-page py-10 md:py-14">
      <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl heading-tight md:text-3xl">Your orders</h1>
          <p className="mt-1 text-sm text-muted">Signed in as {session.user.email}</p>
        </div>
        <form action={logoutAction}>
          <Button type="submit" variant="secondary">
            Sign out
          </Button>
        </form>
      </div>

      {orders.length === 0 ? (
        <div className="flex flex-col items-center gap-4 py-20 text-center">
          <p className="text-sm text-muted">You have no orders yet.</p>
          <Button asChild>
            <Link href="/products">Browse products</Link>
          </Button>
        </div>
      ) : (
        <ul className="divide-y divide-border rounded-md border border-border">
          {orders.map((o) => {
            const count = o.items.reduce((n, i) => n + i.quantity, 0);
            return (
              <li key={o.id}>
                <Link
                  href={`/account/orders/${o.id}`}
                  className="grid grid-cols-2 items-center gap-x-4 gap-y-1 px-4 py-4 transition-colors duration-150 hover:bg-subtle sm:grid-cols-[minmax(0,1fr)_1fr_1fr_1fr_auto]"
                >
                  <span className="font-mono text-sm font-medium">{o.number}</span>
                  <span className="text-right text-sm text-muted sm:text-left">{formatDate(o.createdAt)}</span>
                  <span className="text-sm text-muted">
                    {count} {count === 1 ? "item" : "items"}
                  </span>
                  <span className="text-right font-mono text-sm font-medium tabular-nums sm:text-left">{formatINR(o.totalPaise)}</span>
                  <span className="col-span-2 sm:col-span-1 sm:justify-self-end">
                    <StatusBadge status={o.status} />
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
