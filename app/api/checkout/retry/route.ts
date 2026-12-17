import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { buildCheckoutPayload } from "@/lib/checkout";
import { paymentsConfigured, paymentsNotConfiguredMessage } from "@/lib/payments";
import { retrySchema } from "@/lib/validators";

/** Returns the checkout payload for an existing pending order, reusing its Razorpay order. */
export async function POST(req: Request) {
  const session = await auth();
  if (!session?.user) return NextResponse.json({ error: "Sign in to continue." }, { status: 401 });
  if (!paymentsConfigured()) return NextResponse.json({ error: paymentsNotConfiguredMessage() }, { status: 503 });

  const parsed = retrySchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Invalid request." }, { status: 400 });

  const order = await db.order.findFirst({ where: { id: parsed.data.orderId, userId: session.user.id } });
  if (!order) return NextResponse.json({ error: "Order not found." }, { status: 404 });
  if (order.status !== "PENDING_PAYMENT") {
    return NextResponse.json({ error: "This order is no longer waiting for payment.", status: order.status }, { status: 409 });
  }

  try {
    return NextResponse.json(await buildCheckoutPayload(order, session.user, new URL(req.url).origin));
  } catch {
    return NextResponse.json({ error: "The payment could not be started. Try again." }, { status: 502 });
  }
}
