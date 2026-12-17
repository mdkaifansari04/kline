import { NextResponse } from "next/server";
import { getPaymentProvider } from "@/lib/payments";

// Public endpoint: no session. Trust comes only from the signature over the raw body.
export async function POST(req: Request) {
  const rawBody = await req.text();
  const result = await getPaymentProvider("razorpay").handleWebhook(rawBody, req.headers);
  return NextResponse.json(result.body, { status: result.status });
}
