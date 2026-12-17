import { NextResponse } from "next/server";
import { getPaymentProvider } from "@/lib/payments";

// Public endpoint: no session. Trust comes only from the Stripe-Signature header over the raw body.
export async function POST(req: Request) {
  const rawBody = await req.text();
  const result = await getPaymentProvider("stripe").handleWebhook(rawBody, req.headers);
  return NextResponse.json(result.body, { status: result.status });
}
