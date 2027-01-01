import { NextRequest, NextResponse } from "next/server";
import { handleRazorpayWebhook } from "@/lib/payment-service";

export async function POST(request: NextRequest) {
  try {
    const rawBody = await request.text();
    const signatureHeader = request.headers.get("x-razorpay-signature");
    const eventIdHeader = request.headers.get("x-razorpay-event-id");

    const result = await handleRazorpayWebhook({
      rawBody,
      signatureHeader,
      eventIdHeader,
    });

    return NextResponse.json(result.body, { status: result.status });
  } catch (err) {
    console.error("Webhook handler error:", err instanceof Error ? err.message : "unknown");
    return NextResponse.json({ error: "Webhook processing failed." }, { status: 500 });
  }
}
