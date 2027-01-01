import { NextRequest, NextResponse } from "next/server";
import { UserRole } from "@prisma/client";
import { requireApiUser } from "@/lib/auth";
import { cancelBookingWithPolicy } from "@/lib/booking-service";
import { z } from "zod";

const cancelSchema = z.object({
  reason: z.string().trim().min(3, "Please provide a brief cancellation reason.").max(300),
});

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const user = await requireApiUser();
  if (!user) {
    return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  }

  const { id } = await context.params;
  try {
    const body = await request.json();
    const parsed = cancelSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Cancellation reason is required." },
        { status: 400 }
      );
    }

    const result = await cancelBookingWithPolicy({
      bookingId: id,
      actorId: user.id,
      isAdmin: user.role === UserRole.ADMIN,
      reason: parsed.data.reason,
    });

    return NextResponse.json(result);
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Unable to cancel booking.";
    const status = msg.includes("authorized") ? 403 : msg.includes("not found") ? 404 : 400;
    return NextResponse.json({ error: msg }, { status });
  }
}
