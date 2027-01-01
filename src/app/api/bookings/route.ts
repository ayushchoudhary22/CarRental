import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireApiUser } from "@/lib/auth";
import { checkRateLimit } from "@/lib/rate-limit";
import { getRequestIp } from "@/lib/audit";
import { parseISTDateTime } from "@/lib/format";
import {
  BookingConflictError,
  createTransactionalBooking,
} from "@/lib/booking-service";
import { createBookingSchema, getZodErrorMessage } from "@/lib/validation";
import { expireStaleReservations } from "@/lib/availability";

export async function GET() {
  const user = await requireApiUser();
  if (!user) {
    return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  }

  await expireStaleReservations();

  const bookings = await prisma.booking.findMany({
    where: { customerId: user.id },
    orderBy: { createdAt: "desc" },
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
          mainImageUrl: true,
        },
      },
      review: {
        select: { id: true, rating: true, moderationStatus: true },
      },
    },
  });

  return NextResponse.json({ bookings });
}

export async function POST(request: NextRequest) {
  const user = await requireApiUser();
  if (!user) {
    return NextResponse.json(
      { error: "Please sign in or create an account to confirm your booking." },
      { status: 401 }
    );
  }

  try {
    const ip = await getRequestIp();
    const rate = await checkRateLimit({
      key: `create-booking:${user.id}:${ip}`,
      limit: 20,
      windowSeconds: 600,
    });
    if (!rate.allowed) {
      return NextResponse.json(
        { error: "Too many booking requests. Please wait a few minutes." },
        { status: 429 }
      );
    }

    const body = await request.json();
    const parsed = createBookingSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: getZodErrorMessage(parsed.error) }, { status: 400 });
    }

    const {
      vehicleId,
      pickupDate,
      pickupTime,
      returnDate,
      returnTime,
      estimatedKm,
      pickupLocation,
      destination,
      customerName,
      customerPhone,
      customerEmail,
      customerNotes,
      idempotencyKey,
    } = parsed.data;

    const pickupAt = parseISTDateTime(pickupDate, pickupTime);
    const returnAt = parseISTDateTime(returnDate, returnTime);

    if (!pickupAt || !returnAt) {
      return NextResponse.json(
        { error: "Invalid pickup or return date/time." },
        { status: 400 }
      );
    }

    const result = await createTransactionalBooking({
      customerId: user.id,
      vehicleId,
      pickupAt,
      returnAt,
      pickupLocation,
      destination,
      estimatedKm,
      customerName,
      customerPhone,
      customerEmail,
      customerNotes,
      idempotencyKey,
    });

    return NextResponse.json(
      { booking: result.booking, created: result.created },
      { status: result.created ? 201 : 200 }
    );
  } catch (err) {
    if (err instanceof BookingConflictError) {
      return NextResponse.json({ error: err.message }, { status: 409 });
    }
    console.error("Booking creation error:", err instanceof Error ? err.message : "unknown");
    return NextResponse.json({ error: "Unable to create booking." }, { status: 500 });
  }
}
