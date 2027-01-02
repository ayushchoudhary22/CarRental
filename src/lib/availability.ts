import "server-only";
import { BookingStatus, Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { getDefaultRentalPolicy } from "@/lib/settings";
import { calculateRentalQuote, type PricingBreakdown } from "@/lib/pricing";

export const BLOCKING_BOOKING_STATUSES: BookingStatus[] = [
  BookingStatus.CONFIRMED,
  BookingStatus.IN_PROGRESS,
  BookingStatus.PENDING_PAYMENT,
];

type DbClient = Prisma.TransactionClient | typeof prisma;

/**
 * Expires stale PENDING_PAYMENT reservations whose hold deadline has passed
 * so abandoned checkouts never permanently block a vehicle.
 */
export async function expireStaleReservations(
  db: DbClient = prisma,
  vehicleId?: string
): Promise<number> {
  const now = new Date();
  const result = await db.booking.updateMany({
    where: {
      ...(vehicleId ? { vehicleId } : {}),
      bookingStatus: BookingStatus.PENDING_PAYMENT,
      reservationExpiresAt: { lt: now },
    },
    data: {
      bookingStatus: BookingStatus.EXPIRED,
      paymentStatus: "FAILED",
    },
  });
  return result.count;
}

export function intervalsOverlapWithBuffer(params: {
  startA: Date;
  endA: Date;
  startB: Date;
  endB: Date;
  bufferMinutes: number;
}): boolean {
  const bufferMs = Math.max(0, params.bufferMinutes) * 60 * 1000;
  const aStart = params.startA.getTime();
  const aEndWithBuffer = params.endA.getTime() + bufferMs;
  const bStart = params.startB.getTime();
  const bEndWithBuffer = params.endB.getTime() + bufferMs;

  return aStart < bEndWithBuffer && bStart < aEndWithBuffer;
}

export async function checkVehicleAvailability(params: {
  db?: DbClient;
  vehicleId: string;
  pickupAt: Date;
  returnAt: Date;
  estimatedKm: number;
  excludeBookingId?: string;
}): Promise<{
  available: boolean;
  reason?: string;
  pricing?: PricingBreakdown;
  conflictWindow?: { startAt: Date; endAt: Date; kind: string };
}> {
  const db = params.db ?? prisma;
  const now = new Date();

  const duration = params.returnAt.getTime() - params.pickupAt.getTime();
  if (!Number.isFinite(duration) || duration > 365 * 86400000) {
    return { available: false, reason: "Enter a valid rental period of up to 365 days." };
  }
  if (params.pickupAt >= params.returnAt) {
    return { available: false, reason: "Return date and time must be after pickup." };
  }

  if (params.pickupAt.getTime() < now.getTime() - 5 * 60 * 1000) {
    return { available: false, reason: "Pickup date and time cannot be in the past." };
  }

  await expireStaleReservations(db, params.vehicleId);

  const [vehicle, policy] = await Promise.all([
    db.vehicle.findUnique({ where: { id: params.vehicleId } }),
    getDefaultRentalPolicy(),
  ]);

  if (!vehicle || !vehicle.isActive) {
    return { available: false, reason: "This vehicle is currently not active in the fleet." };
  }

  if (!vehicle.isAvailable) {
    return { available: false, reason: "This vehicle is temporarily marked unavailable by the operator." };
  }

  const pricing = calculateRentalQuote({
    vehicle,
    policy,
    pickupAt: params.pickupAt,
    returnAt: params.returnAt,
    estimatedKm: params.estimatedKm,
  });

  if ([pricing.totalEstimatedPaise, pricing.payableNowPaise].some(
    amount => !Number.isSafeInteger(amount) || amount < 1 || amount > 2147483647
  )) return { available: false, reason: "This trip requires a custom quote." };

  const bufferMs = Math.max(0, policy.bufferMinutesBetweenBookings) * 60 * 1000;
  const queryStart = new Date(params.pickupAt.getTime() - bufferMs);
  const queryEnd = new Date(params.returnAt.getTime() + bufferMs);

  const [conflictingBookings, conflictingBlocks] = await Promise.all([
    db.booking.findMany({
      where: {
        vehicleId: params.vehicleId,
        ...(params.excludeBookingId ? { id: { not: params.excludeBookingId } } : {}),
        bookingStatus: { in: BLOCKING_BOOKING_STATUSES },
        OR: [
          { bookingStatus: { in: [BookingStatus.CONFIRMED, BookingStatus.IN_PROGRESS] } },
          {
            bookingStatus: BookingStatus.PENDING_PAYMENT,
            reservationExpiresAt: { gt: now },
          },
        ],
        pickupAt: { lt: queryEnd },
        returnAt: { gt: queryStart },
      },
      orderBy: { pickupAt: "asc" },
      select: {
        id: true,
        pickupAt: true,
        returnAt: true,
        bookingStatus: true,
      },
    }),
    db.availabilityBlock.findMany({
      where: {
        vehicleId: params.vehicleId,
        startAt: { lt: queryEnd },
        endAt: { gt: queryStart },
      },
      orderBy: { startAt: "asc" },
      select: {
        id: true,
        startAt: true,
        endAt: true,
        type: true,
      },
    }),
  ]);

  for (const b of conflictingBookings) {
    if (
      intervalsOverlapWithBuffer({
        startA: params.pickupAt,
        endA: params.returnAt,
        startB: b.pickupAt,
        endB: b.returnAt,
        bufferMinutes: policy.bufferMinutesBetweenBookings,
      })
    ) {
      return {
        available: false,
        reason:
          b.bookingStatus === BookingStatus.PENDING_PAYMENT
            ? "Another customer is currently completing checkout for this time slot. Try again in a few minutes or select another car."
            : "This vehicle is already booked during the selected dates (including turnaround buffer).",
        pricing,
        conflictWindow: {
          startAt: b.pickupAt,
          endAt: b.returnAt,
          kind: b.bookingStatus === BookingStatus.PENDING_PAYMENT ? "ACTIVE_HOLD" : "BOOKING",
        },
      };
    }
  }

  for (const blk of conflictingBlocks) {
    if (
      intervalsOverlapWithBuffer({
        startA: params.pickupAt,
        endA: params.returnAt,
        startB: blk.startAt,
        endB: blk.endAt,
        bufferMinutes: policy.bufferMinutesBetweenBookings,
      })
    ) {
      return {
        available: false,
        reason: "This vehicle has a scheduled maintenance or operator hold during these dates.",
        pricing,
        conflictWindow: {
          startAt: blk.startAt,
          endAt: blk.endAt,
          kind: blk.type,
        },
      };
    }
  }

  return {
    available: true,
    pricing,
  };
}

export async function findAlternativesForSlot(params: {
  vehicleId: string;
  pickupAt: Date;
  returnAt: Date;
  estimatedKm: number;
}) {
  const otherVehicles = await prisma.vehicle.findMany({
    where: {
      id: { not: params.vehicleId },
      isActive: true,
      isAvailable: true,
    },
    orderBy: [{ isFeatured: "desc" }, { perKmRatePaise: "asc" }],
    select: {
      id: true,
      slug: true,
      name: true,
      brand: true,
      model: true,
      category: true,
      seatingCapacity: true,
      luggageCapacity: true,
      perKmRatePaise: true,
      mainImageUrl: true,
      mainImageAlt: true,
    },
  });

  const alternativeCars: Array<{
    id: string;
    slug: string;
    name: string;
    category: string;
    seatingCapacity: number;
    luggageCapacity: number;
    perKmRatePaise: number;
    mainImageUrl: string | null;
    mainImageAlt: string | null;
    totalEstimatedPaise: number;
  }> = [];

  for (const car of otherVehicles) {
    const res = await checkVehicleAvailability({
      vehicleId: car.id,
      pickupAt: params.pickupAt,
      returnAt: params.returnAt,
      estimatedKm: params.estimatedKm,
    });
    if (res.available && res.pricing) {
      alternativeCars.push({
        id: car.id,
        slug: car.slug,
        name: car.name,
        category: car.category,
        seatingCapacity: car.seatingCapacity,
        luggageCapacity: car.luggageCapacity,
        perKmRatePaise: car.perKmRatePaise,
        mainImageUrl: car.mainImageUrl,
        mainImageAlt: car.mainImageAlt,
        totalEstimatedPaise: res.pricing.totalEstimatedPaise,
      });
    }
  }

  // Also suggest up to 2 nearby alternative dates for the selected vehicle
  const durationMs = params.returnAt.getTime() - params.pickupAt.getTime();
  const alternativeSlots: Array<{ pickupAt: string; returnAt: string }> = [];

  for (const shiftHours of [24, 48, 72]) {
    if (alternativeSlots.length >= 2) break;
    const shiftedPickup = new Date(params.pickupAt.getTime() + shiftHours * 60 * 60 * 1000);
    const shiftedReturn = new Date(shiftedPickup.getTime() + durationMs);
    const check = await checkVehicleAvailability({
      vehicleId: params.vehicleId,
      pickupAt: shiftedPickup,
      returnAt: shiftedReturn,
      estimatedKm: params.estimatedKm,
    });
    if (check.available) {
      alternativeSlots.push({
        pickupAt: shiftedPickup.toISOString(),
        returnAt: shiftedReturn.toISOString(),
      });
    }
  }

  return { alternativeCars, alternativeSlots };
}
