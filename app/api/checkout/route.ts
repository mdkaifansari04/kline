import { NextResponse } from "next/server";
import { Prisma } from "@prisma/client";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { buildCheckoutPayload } from "@/lib/checkout";
import { paymentsConfigured, paymentsNotConfiguredMessage } from "@/lib/payments";
import { checkoutSchema } from "@/lib/validators";

export async function POST(req: Request) {
  const session = await auth();
  if (!session?.user) return NextResponse.json({ error: "Sign in to check out." }, { status: 401 });
  if (!paymentsConfigured()) return NextResponse.json({ error: paymentsNotConfiguredMessage() }, { status: 503 });

  const parsed = checkoutSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    const fieldErrors: Record<string, string> = {};
    for (const issue of parsed.error.issues) {
      if (issue.path[0] === "address" && typeof issue.path[1] === "string" && !fieldErrors[issue.path[1]]) {
        fieldErrors[issue.path[1]] = issue.message;
      }
    }
    return NextResponse.json({ error: "Check the details and try again.", fieldErrors }, { status: 400 });
  }
  const { address } = parsed.data;

  // Merge repeated lines. Client prices are never read: only product ids and quantities.
  const wanted = new Map<string, number>();
  for (const line of parsed.data.items) wanted.set(line.productId, (wanted.get(line.productId) || 0) + line.quantity);

  const user = await db.user.findUnique({ where: { id: session.user.id } });
  if (!user) return NextResponse.json({ error: "Sign in to check out." }, { status: 401 });

  const products = await db.product.findMany({ where: { id: { in: [...wanted.keys()] } } });
  const items: Prisma.OrderItemCreateWithoutOrderInput[] = [];
  for (const [productId, quantity] of wanted) {
    const product = products.find((p) => p.id === productId);
    if (!product || !product.active) {
      return NextResponse.json({ error: "An item in your cart is no longer available. Remove it and try again." }, { status: 409 });
    }
    if (quantity > 10) {
      return NextResponse.json({ error: `You can order up to 10 of ${product.name}.` }, { status: 409 });
    }
    if (product.stock < quantity) {
      const msg = product.stock <= 0 ? `${product.name} is sold out.` : `Only ${product.stock} of ${product.name} left in stock.`;
      return NextResponse.json({ error: msg }, { status: 409 });
    }
    items.push({
      product: { connect: { id: product.id } },
      name: product.name,
      sku: product.sku,
      unitPaise: product.pricePaise,
      quantity,
      linePaise: product.pricePaise * quantity,
    });
  }
  const subtotalPaise = items.reduce((sum, i) => sum + i.linePaise, 0);

  const createOrder = () =>
    db.$transaction(async (tx) => {
      const count = await tx.order.count();
      return tx.order.create({
        data: {
          number: `KL-${count + 1001}`,
          userId: user.id,
          status: "PENDING_PAYMENT",
          subtotalPaise,
          shippingPaise: 0,
          totalPaise: subtotalPaise,
          currency: "INR",
          shipName: address.shipName,
          shipPhone: address.shipPhone,
          shipLine1: address.shipLine1,
          shipLine2: address.shipLine2 || null,
          shipCity: address.shipCity,
          shipState: address.shipState,
          shipPincode: address.shipPincode,
          items: { create: items },
        },
      });
    });

  let order;
  try {
    order = await createOrder();
  } catch (err) {
    // Two checkouts raced for the same number: retry once.
    if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === "P2002") order = await createOrder();
    else throw err;
  }

  try {
    return NextResponse.json(await buildCheckoutPayload(order, user, new URL(req.url).origin));
  } catch (err) {
    // Provider errors carry a type, code and message, never the key itself.
    const e = err as { type?: string; code?: string; message?: string; statusCode?: number };
    console.error(`[checkout] could not create a provider order for ${order.number}:`, e.statusCode ?? "", e.type ?? "", e.code ?? "", e.message ?? String(err));
    await db.$transaction([
      db.order.update({ where: { id: order.id }, data: { status: "CANCELLED" } }),
      db.orderEvent.create({
        data: {
          orderId: order.id,
          fromStatus: "PENDING_PAYMENT",
          toStatus: "CANCELLED",
          note: "Payment could not be started",
          actor: "system",
        },
      }),
    ]);
    return NextResponse.json(
      { error: "The payment could not be started. Check the payment provider's test keys and try again." },
      { status: 502 },
    );
  }
}
