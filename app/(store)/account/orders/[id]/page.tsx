import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { ChevronLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Address, OrderItems } from "@/components/OrderItems";
import { StatusBadge } from "@/components/StatusBadge";
import { StatusTimeline } from "@/components/StatusTimeline";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { formatDateTime } from "@/lib/utils";

export const metadata: Metadata = { title: "Order" };

export default async function OrderPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const session = await auth();
  if (!session?.user) redirect(`/login?next=/account/orders/${id}`);

  const order = await db.order.findUnique({
    where: { id },
    include: {
      items: true,
      events: { orderBy: { createdAt: "asc" } },
      payments: { where: { status: "CAPTURED" }, orderBy: { createdAt: "desc" }, take: 1 },
    },
  });
  // Only the owner or an admin can see an order.
  if (!order || (order.userId !== session.user.id && session.user.role !== "ADMIN")) notFound();

  const payment = order.payments[0];

  return (
    <div className="container-page py-10 md:py-14">
      <Link href="/account/orders" className="mb-6 inline-flex items-center gap-1 rounded-md text-sm text-muted hover:text-accent">
        <ChevronLeft className="size-4" strokeWidth={1.5} aria-hidden />
        Your orders
      </Link>
      <div className="mb-8 flex flex-wrap items-center gap-3">
        <h1 className="font-mono text-2xl heading-tight">{order.number}</h1>
        <StatusBadge status={order.status} />
        <p className="w-full text-sm text-muted">Placed {formatDateTime(order.createdAt)}</p>
      </div>

      <div className="grid grid-cols-1 gap-10 lg:grid-cols-[minmax(0,1fr)_320px]">
        <div className="space-y-8">
          <section aria-labelledby="items-heading">
            <h2 id="items-heading" className="mb-3 text-lg font-semibold">
              Items
            </h2>
            <OrderItems items={order.items} subtotalPaise={order.subtotalPaise} shippingPaise={order.shippingPaise} totalPaise={order.totalPaise} />
          </section>
          {order.status === "PENDING_PAYMENT" ? (
            <div className="flex flex-wrap items-center gap-3 rounded-md border border-border p-4">
              <p className="flex-1 text-sm text-muted">This order is waiting for payment.</p>
              <Button asChild>
                <Link href={`/checkout/failed?order=${order.id}`}>Complete payment</Link>
              </Button>
            </div>
          ) : null}
        </div>

        <aside className="space-y-8">
          <section aria-labelledby="status-heading">
            <h2 id="status-heading" className="mb-3 text-lg font-semibold">
              Status
            </h2>
            <StatusTimeline status={order.status} createdAt={order.createdAt} events={order.events} />
          </section>
          <section aria-labelledby="ship-heading">
            <h2 id="ship-heading" className="mb-3 text-lg font-semibold">
              Shipping address
            </h2>
            <Address o={order} />
          </section>
          <section aria-labelledby="pay-heading">
            <h2 id="pay-heading" className="mb-3 text-lg font-semibold">
              Payment
            </h2>
            {payment ? (
              <dl className="space-y-1 text-sm">
                <div className="flex justify-between gap-4">
                  <dt className="text-muted">Reference</dt>
                  <dd className="break-all text-right font-mono">{payment.razorpayPaymentId}</dd>
                </div>
                {payment.method ? (
                  <div className="flex justify-between gap-4">
                    <dt className="text-muted">Method</dt>
                    <dd className="capitalize">{payment.method}</dd>
                  </div>
                ) : null}
              </dl>
            ) : (
              <p className="text-sm text-muted">No payment recorded.</p>
            )}
          </section>
        </aside>
      </div>
    </div>
  );
}
