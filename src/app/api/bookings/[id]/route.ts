import { NextRequest, NextResponse } from "next/server";
import { UserRole } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { requireApiUser } from "@/lib/auth";
import { expireStaleReservations } from "@/lib/availability";

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const user = await requireApiUser();
  if (!user) {
    return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  }

  const { id } = await context.params;
  await expireStaleReservations();

  const booking = await prisma.booking.findUnique({
    where: { id, ...(user.role === UserRole.ADMIN ? {} : { customerId: user.id }) },
    include: {
      pricingSnapshot: true,
      vehicle: {
        select: {
          id: true,
          slug: true,
          name: true,
          brand: true,
          model: true,
          category: true,
          seatingCapacity: true,
          luggageCapacity: true,
          mainImageUrl: true,
          mainImageAlt: true,
        },
      },
      payments: {
        orderBy: { createdAt: "desc" },
        select: {
          id: true,
          razorpayOrderId: true,
          razorpayPaymentId: true,
          amountPaise: true,
          currency: true,
          status: true,
          mode: true,
          method: true,
          failureDescription: true,
          verifiedAt: true,
          createdAt: true,
        },
      },
      refunds: {
        orderBy: { createdAt: "desc" },
        select: {
          id: true,
          razorpayRefundId: true,
          amountPaise: true,
          reason: true,
          status: true,
          createdAt: true,
        },
      },
      review: true,
    },
  });

  if (!booking) {
    return NextResponse.json({ error: "Booking not found." }, { status: 404 });
  }

  if (user.role !== UserRole.ADMIN && booking.customerId !== user.id) {
    return NextResponse.json({ error: "Access denied." }, { status: 403 });
  }

  return NextResponse.json({ booking });
}
