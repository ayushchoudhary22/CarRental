import { NextRequest, NextResponse } from "next/server";
import { requireApiUser } from "@/lib/auth";
import { recordCheckoutFailure } from "@/lib/payment-service";
import { z } from "zod";

const failSchema = z.object({
  bookingId: z.string().trim().min(1),
  razorpayOrderId: z.string().trim().optional().nullable(),
  code: z.string().trim().optional().nullable(),
  description: z.string().trim().optional().nullable(),
});

export async function POST(request: NextRequest) {
  const user = await requireApiUser();
  if (!user) {
    return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  }

  try {
    const body = await request.json();
    const parsed = failSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid payload." }, { status: 400 });
    }

    await recordCheckoutFailure({
      bookingId: parsed.data.bookingId,
      customerId: user.id,
      razorpayOrderId: parsed.data.razorpayOrderId,
      code: parsed.data.code,
      description: parsed.data.description,
    });

    return NextResponse.json({ ok: true });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to record payment failure.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
