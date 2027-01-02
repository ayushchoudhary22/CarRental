import { NextRequest, NextResponse } from "next/server";
import { requireApiUser } from "@/lib/auth";
import { createRazorpayOrderForBooking } from "@/lib/payment-service";
import { z } from "zod";

const orderSchema = z.object({
  bookingId: z.string().trim().min(1),
});

export async function POST(request: NextRequest) {
  const user = await requireApiUser();
  if (!user) {
    return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  }

  try {
    const body = await request.json();
    const parsed = orderSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Booking ID is required." }, { status: 400 });
    }

    const orderData = await createRazorpayOrderForBooking({
      bookingId: parsed.data.bookingId,
      customerId: user.id,
    });

    return NextResponse.json(orderData);
  } catch (err) {
    const message = err instanceof Error ? err.message : "Unable to initialize Razorpay order.";
    const status = message.includes("authorized") ? 403 : message.includes("not found") ? 404 : 400;
    return NextResponse.json({ error: "Unable to start checkout. Check availability and try again." }, { status });
  }
}
