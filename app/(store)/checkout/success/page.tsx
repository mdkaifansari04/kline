import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import { OrderItems } from "@/components/OrderItems";
import { ClearCart } from "@/components/store/CheckoutClient";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { getPaymentProvider } from "@/lib/payments";

export const metadata: Metadata = { title: "Payment received" };

export default async function SuccessPage({
  searchParams,
}: {
  searchParams: Promise<{ order?: string; session_id?: string }>;
}) {
  const { order: orderId, session_id: sessionId } = await searchParams;
  const session = await auth();
  if (!session?.user) redirect("/login");
  if (!orderId) notFound();

  let order = await db.order.findFirst({ where: { id: orderId, userId: session.user.id }, include: { items: true } });
  if (!order) notFound();

  // Back from a hosted checkout (Stripe): confirm with the provider on the server. The query string alone proves nothing.
  if (order.status === "PENDING_PAYMENT" && sessionId) {
    const provider = getPaymentProvider();
    if (provider.confirmReturn && (await provider.confirmReturn({ orderId: order.id, sessionId }))) {
      order = await db.order.findFirst({ where: { id: order.id }, include: { items: true } });
      if (!order) notFound();
    }
  }
  // Only a really paid order sees this page.
  if (order.status !== "PAID") redirect(`/account/orders/${order.id}`);

  return (
    <div className="container-page py-12 md:py-20">
      <ClearCart />
      <div className="mx-auto max-w-xl">
        <span className="inline-flex size-10 items-center justify-center rounded-full border border-success-line bg-success-tint text-success">
          <Check className="size-5" strokeWidth={1.5} aria-hidden />
        </span>
        <h1 className="mt-4 text-2xl heading-tight md:text-3xl">Payment received</h1>
        <p className="mt-2 text-base text-muted">
          Order <span className="font-mono text-text">{order.number}</span> is confirmed. This is a demo store, so nothing will be shipped.
        </p>
        <div className="mt-8">
          <OrderItems items={order.items} subtotalPaise={order.subtotalPaise} shippingPaise={order.shippingPaise} totalPaise={order.totalPaise} />
        </div>
        <div className="mt-8 flex flex-wrap gap-3">
          <Button asChild>
            <Link href={`/account/orders/${order.id}`}>View order</Link>
          </Button>
          <Button asChild variant="secondary">
            <Link href="/products">Continue shopping</Link>
          </Button>
        </div>
      </div>
    </div>
  );
}
