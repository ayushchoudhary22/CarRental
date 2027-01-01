import { NextRequest, NextResponse } from "next/server";
import { BookingStatus } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { requireApiAdmin } from "@/lib/auth";
import { cancelBookingWithPolicy, completeBookingByAdmin } from "@/lib/booking-service";
import { writeAuditLog } from "@/lib/audit";
import { z } from "zod";

const actionSchema = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("MARK_IN_PROGRESS"),
  }),
  z.object({
    action: z.literal("COMPLETE"),
    actualKm: z.coerce.number().int().min(1).max(100000),
    finalExtraChargesPaise: z.coerce.number().int().min(0).max(50000000).default(0),
    finalAdjustmentNote: z.string().trim().max(500).optional().nullable(),
  }),
  z.object({
    action: z.literal("CANCEL"),
    reason: z.string().trim().min(3).max(300),
  }),
]);

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const admin = await requireApiAdmin();
  if (!admin) {
    return NextResponse.json({ error: "Administrator access required." }, { status: 403 });
  }

  const { id } = await context.params;
  try {
    const body = await request.json();
    const parsed = actionSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid booking action." },
        { status: 400 }
      );
    }

    const data = parsed.data;
    if (data.action === "MARK_IN_PROGRESS") {
      const booking = await prisma.booking.findUnique({ where: { id } });
      if (!booking) {
        return NextResponse.json({ error: "Booking not found." }, { status: 404 });
      }
      if (booking.bookingStatus !== BookingStatus.CONFIRMED) {
        return NextResponse.json(
          { error: "Only confirmed bookings can be moved to In Progress." },
          { status: 400 }
        );
      }
      const updated = await prisma.booking.update({
        where: { id },
        data: { bookingStatus: BookingStatus.IN_PROGRESS },
      });
      await writeAuditLog({
        actorId: admin.id,
        actorRole: "ADMIN",
        action: "BOOKING_MARKED_IN_PROGRESS",
        entityType: "Booking",
        entityId: id,
      });
      return NextResponse.json({ booking: updated });
    }

    if (data.action === "COMPLETE") {
      const result = await completeBookingByAdmin({
        bookingId: id,
        adminId: admin.id,
        actualKm: data.actualKm,
        finalExtraChargesPaise: data.finalExtraChargesPaise,
        finalAdjustmentNote: data.finalAdjustmentNote,
      });
      return NextResponse.json(result);
    }

    const result = await cancelBookingWithPolicy({
      bookingId: id,
      actorId: admin.id,
      isAdmin: true,
      reason: data.reason,
    });
    return NextResponse.json(result);
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Booking update failed.";
    return NextResponse.json({ error: msg }, { status: 400 });
  }
}
