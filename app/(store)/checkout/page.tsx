import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { CheckoutForm } from "@/components/store/CheckoutForm";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { paymentsConfigured, paymentsNotConfiguredMessage } from "@/lib/payments";

export const metadata: Metadata = { title: "Checkout" };

export default async function CheckoutPage() {
  const session = await auth();
  if (!session?.user) redirect("/login?next=/checkout");

  const last = await db.order.findFirst({ where: { userId: session.user.id }, orderBy: { createdAt: "desc" } });
  const prefill = last
    ? {
        shipName: last.shipName,
        shipPhone: last.shipPhone,
        shipLine1: last.shipLine1,
        shipLine2: last.shipLine2 ?? "",
        shipCity: last.shipCity,
        shipState: last.shipState,
        shipPincode: last.shipPincode,
      }
    : { shipName: session.user.name ?? "" };

  return (
    <div className="container-page py-10 md:py-14">
      <h1 className="mb-8 text-2xl heading-tight md:text-3xl">Checkout</h1>
      <CheckoutForm prefill={prefill} configured={paymentsConfigured()} notConfiguredMessage={paymentsNotConfiguredMessage()} />
    </div>
  );
}
