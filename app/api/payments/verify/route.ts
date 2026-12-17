import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { markOrderPaid } from "@/lib/orders";
import { getPaymentProvider, paymentsConfigured, paymentsNotConfiguredMessage } from "@/lib/payments";
import { verifySchema } from "@/lib/validators";

export async function POST(req: Request) {
  const session = await auth();
  if (!session?.user) return NextResponse.json({ error: "Sign in to continue." }, { status: 401 });
  if (!paymentsConfigured()) return NextResponse.json({ error: paymentsNotConfiguredMessage() }, { status: 503 });

  const parsed = verifySchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  const { orderId, razorpay_payment_id, razorpay_signature } = parsed.data;

  const order = await db.order.findFirst({ where: { id: orderId, userId: session.user.id } });
  if (!order || !order.razorpayOrderId) return NextResponse.json({ error: "Order not found." }, { status: 404 });

  const provider = getPaymentProvider();
  // The signature is checked against the Razorpay order id stored in our database, not the one the browser sent.
  const valid = provider.verifyClientPayment({
    providerOrderId: order.razorpayOrderId,
    paymentId: razorpay_payment_id,
    signature: razorpay_signature,
  });

  if (!valid) {
    // The payment id is unverified, so it goes in `raw` rather than the unique payment id column.
    await db.payment.create({
      data: {
        orderId: order.id,
        status: "FAILED",
        amountPaise: order.totalPaise,
        errorReason: "signature mismatch",
        raw: JSON.stringify({ razorpay_payment_id }),
      },
    });
    return NextResponse.json({ error: "The payment could not be verified." }, { status: 400 });
  }

  const payment = await provider.fetchPayment(razorpay_payment_id);
  const result = await markOrderPaid({
    orderId: order.id,
    paymentId: razorpay_payment_id,
    method: payment?.method ?? null,
    raw: JSON.stringify({ razorpay_payment_id, status: payment?.status ?? null, method: payment?.method ?? null }),
    actor: "system",
  });

  if (!result.ok) {
    return NextResponse.json({ error: "This order can no longer be paid. Contact support with your payment id." }, { status: 409 });
  }
  return NextResponse.json({ ok: true, orderId: order.id, already: result.already });
}
