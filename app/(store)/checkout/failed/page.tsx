import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { Button } from "@/components/ui/button";
import { TryAgainButton } from "@/components/store/CheckoutClient";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { formatINR } from "@/lib/money";
import { paymentsConfigured, paymentsNotConfiguredMessage } from "@/lib/payments";

export const metadata: Metadata = { title: "Payment didn't go through" };

export default async function FailedPage({ searchParams }: { searchParams: Promise<{ order?: string; reason?: string }> }) {
  const { order: orderId, reason: reasonParam } = await searchParams;
  const session = await auth();
  if (!session?.user) redirect("/login");
  if (!orderId) notFound();

  const order = await db.order.findFirst({
    where: { id: orderId, userId: session.user.id },
    include: { payments: { where: { status: "FAILED" }, orderBy: { createdAt: "desc" }, take: 1 } },
  });
  if (!order) notFound();
  if (order.status === "PAID") redirect(`/checkout/success?order=${order.id}`);
  if (order.status !== "PENDING_PAYMENT") redirect(`/account/orders/${order.id}`);

  const reason = (reasonParam || order.payments[0]?.errorReason || "").slice(0, 200);
  const configured = paymentsConfigured();

  return (
    <div className="container-page py-12 md:py-20">
      <div className="mx-auto max-w-xl">
        <h1 className="text-2xl heading-tight md:text-3xl">Payment didn&apos;t go through</h1>
        <p className="mt-2 text-base text-muted">
          Order <span className="font-mono text-text">{order.number}</span> for {formatINR(order.totalPaise)} is still waiting for payment. You have not been charged.
        </p>
        {reason ? (
          <p className="mt-4 rounded-md border border-danger-line bg-danger-tint px-3 py-2 text-sm text-danger">Reason: {reason}</p>
        ) : null}
        {!configured ? (
          <p role="alert" className="mt-4 rounded-md border border-warning-line bg-warning-tint px-3 py-2 text-sm text-warning">
            {paymentsNotConfiguredMessage()}
          </p>
        ) : null}
        <div className="mt-8 flex flex-wrap gap-3">
          {configured ? <TryAgainButton orderId={order.id} /> : null}
          <Button asChild variant="secondary" size="lg">
            <Link href="/cart">Back to cart</Link>
          </Button>
        </div>
      </div>
    </div>
  );
}
