import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ChevronLeft } from "lucide-react";
import { StatusControl } from "@/components/admin/StatusControl";
import { Address, OrderItems } from "@/components/OrderItems";
import { PaymentBadge, StatusBadge } from "@/components/StatusBadge";
import { EmptyRow, Table, TBody, Td, Th, THead, Tr } from "@/components/ui/table";
import { requireAdmin } from "@/lib/auth";
import { db } from "@/lib/db";
import { formatINR } from "@/lib/money";
import { STATUS_LABEL } from "@/lib/orders";
import { formatDateTime } from "@/lib/utils";

export const metadata: Metadata = { title: "Order" };

export default async function AdminOrderPage({ params }: { params: Promise<{ id: string }> }) {
  await requireAdmin();
  const { id } = await params;
  const order = await db.order.findUnique({
    where: { id },
    include: {
      user: { select: { name: true, email: true } },
      items: true,
      payments: { orderBy: { createdAt: "desc" } },
      events: { orderBy: { createdAt: "desc" } },
    },
  });
  if (!order) notFound();
  const captured = order.payments.find((p) => p.status === "CAPTURED");

  return (
    <>
      <Link href="/admin/orders" className="mb-4 inline-flex items-center gap-1 rounded-md text-muted hover:text-accent">
        <ChevronLeft className="size-4" strokeWidth={1.5} aria-hidden />
        Orders
      </Link>
      <div className="mb-6 flex flex-wrap items-center gap-3">
        <h1 className="font-mono text-2xl heading-tight">{order.number}</h1>
        <StatusBadge status={order.status} />
        <p className="w-full text-muted">
          Placed {formatDateTime(order.createdAt)} by {order.user.name} ({order.user.email})
        </p>
      </div>

      <div className="grid grid-cols-1 gap-8 xl:grid-cols-[minmax(0,1fr)_360px]">
        <div className="min-w-0 space-y-8">
          <section aria-labelledby="items-heading">
            <h2 id="items-heading" className="mb-3 text-base font-semibold">
              Items
            </h2>
            <OrderItems items={order.items} subtotalPaise={order.subtotalPaise} shippingPaise={order.shippingPaise} totalPaise={order.totalPaise} />
          </section>

          <section aria-labelledby="payment-heading">
            <h2 id="payment-heading" className="mb-3 text-base font-semibold">
              Payment
            </h2>
            <dl className="grid grid-cols-1 gap-x-8 gap-y-3 rounded-md border border-border p-4 sm:grid-cols-2">
              <div>
                <dt className="text-xs text-muted">Provider order id</dt>
                <dd className="break-all font-mono">{order.razorpayOrderId ?? "Not created"}</dd>
              </div>
              <div>
                <dt className="text-xs text-muted">Payment id</dt>
                <dd className="break-all font-mono">{captured?.razorpayPaymentId ?? "None"}</dd>
              </div>
              <div>
                <dt className="text-xs text-muted">Method</dt>
                <dd className="capitalize">{captured?.method ?? "Unknown"}</dd>
              </div>
              <div>
                <dt className="text-xs text-muted">Captured at</dt>
                <dd>{order.paidAt ? formatDateTime(order.paidAt) : "Not captured"}</dd>
              </div>
            </dl>
            {order.payments.length > 0 ? (
              <div className="mt-3">
                <Table>
                  <THead>
                    <Tr>
                      <Th>Attempt</Th>
                      <Th>Status</Th>
                      <Th>Method</Th>
                      <Th numeric>Amount</Th>
                      <Th>Reason</Th>
                    </Tr>
                  </THead>
                  <TBody>
                    {order.payments.map((p) => (
                      <Tr key={p.id}>
                        <Td className="whitespace-nowrap text-muted">{formatDateTime(p.createdAt)}</Td>
                        <Td>
                          <PaymentBadge status={p.status} />
                        </Td>
                        <Td className="capitalize">{p.method ?? ""}</Td>
                        <Td numeric>{formatINR(p.amountPaise)}</Td>
                        <Td className="text-muted">{p.errorReason ?? ""}</Td>
                      </Tr>
                    ))}
                  </TBody>
                </Table>
              </div>
            ) : null}
          </section>

          <section aria-labelledby="history-heading">
            <h2 id="history-heading" className="mb-3 text-base font-semibold">
              History
            </h2>
            <Table>
              <THead>
                <Tr>
                  <Th>When</Th>
                  <Th>Change</Th>
                  <Th>By</Th>
                  <Th>Note</Th>
                </Tr>
              </THead>
              <TBody>
                {order.events.length === 0 ? <EmptyRow colSpan={4}>No changes yet.</EmptyRow> : null}
                {order.events.map((e) => (
                  <Tr key={e.id}>
                    <Td className="whitespace-nowrap text-muted">{formatDateTime(e.createdAt)}</Td>
                    <Td className="whitespace-nowrap">
                      {e.fromStatus && e.fromStatus !== e.toStatus ? `${STATUS_LABEL[e.fromStatus]} → ${STATUS_LABEL[e.toStatus]}` : STATUS_LABEL[e.toStatus]}
                    </Td>
                    <Td>{e.actor}</Td>
                    <Td className="text-muted">{e.note ?? ""}</Td>
                  </Tr>
                ))}
              </TBody>
            </Table>
          </section>
        </div>

        <aside className="space-y-8">
          <section className="rounded-md border border-border p-4" aria-labelledby="status-heading">
            <h2 id="status-heading" className="mb-3 text-base font-semibold">
              Change status
            </h2>
            <StatusControl orderId={order.id} status={order.status} />
          </section>
          <section aria-labelledby="ship-heading">
            <h2 id="ship-heading" className="mb-3 text-base font-semibold">
              Shipping address
            </h2>
            <Address o={order} />
          </section>
        </aside>
      </div>
    </>
  );
}
