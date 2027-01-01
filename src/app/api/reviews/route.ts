import { NextRequest, NextResponse } from "next/server";
import { BookingStatus, Prisma, ReviewModerationStatus } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { requireApiUser } from "@/lib/auth";
import { writeAuditLog } from "@/lib/audit";
import { getZodErrorMessage, reviewCreateSchema } from "@/lib/validation";

export async function POST(request: NextRequest) {
  const user = await requireApiUser();
  if (!user) {
    return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  }

  try {
    const body = await request.json();
    const parsed = reviewCreateSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: getZodErrorMessage(parsed.error) }, { status: 400 });
    }

    const booking = await prisma.booking.findUnique({
      where: { id: parsed.data.bookingId },
      include: { review: { select: { id: true } } },
    });

    if (!booking) {
      return NextResponse.json({ error: "Booking not found." }, { status: 404 });
    }
    if (booking.customerId !== user.id) {
      return NextResponse.json({ error: "You can only review your own completed bookings." }, { status: 403 });
    }
    if (booking.bookingStatus !== BookingStatus.COMPLETED) {
      return NextResponse.json(
        { error: "Reviews can only be submitted after your journey is marked completed." },
        { status: 400 }
      );
    }
    if (booking.review) {
      return NextResponse.json(
        { error: "A review has already been submitted for this booking." },
        { status: 409 }
      );
    }

    const review = await prisma.review.create({
      data: {
        bookingId: booking.id,
        customerId: user.id,
        vehicleId: booking.vehicleId,
        rating: parsed.data.rating,
        title: parsed.data.title || null,
        comment: parsed.data.comment,
        moderationStatus: ReviewModerationStatus.PENDING,
      },
    });

    await writeAuditLog({
      actorId: user.id,
      actorRole: "CUSTOMER",
      action: "REVIEW_SUBMITTED",
      entityType: "Review",
      entityId: review.id,
      details: { bookingId: booking.id, rating: review.rating },
    });

    return NextResponse.json({ review }, { status: 201 });
  } catch (err) {
    if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === "P2002") {
      return NextResponse.json(
        { error: "A review already exists for this booking." },
        { status: 409 }
      );
    }
    return NextResponse.json({ error: "Unable to submit review." }, { status: 500 });
  }
}
