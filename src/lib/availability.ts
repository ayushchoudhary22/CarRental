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
  vehicleId?: string,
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

function blockingAt(now: Date): Prisma.BookingWhereInput {
  return {
    bookingStatus: { in: BLOCKING_BOOKING_STATUSES },
    OR: [
      { bookingStatus: { in: [BookingStatus.CONFIRMED, BookingStatus.IN_PROGRESS] } },
      {
        bookingStatus: BookingStatus.PENDING_PAYMENT,
        reservationExpiresAt: { gt: now },
      },
    ],
  };
}

function validAmounts(pricing: PricingBreakdown) {
  return [pricing.totalEstimatedPaise, pricing.payableNowPaise].every(
    (amount) => Number.isSafeInteger(amount) && amount >= 1 && amount <= 2147483647,
  );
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
    return {
      available: false,
      reason: "This vehicle is temporarily marked unavailable by the operator.",
    };
  }

  const pricing = calculateRentalQuote({
    vehicle,
    policy,
    pickupAt: params.pickupAt,
    returnAt: params.returnAt,
    estimatedKm: params.estimatedKm,
  });

  if (!validAmounts(pricing)) return { available: false, reason: "This trip requires a custom quote." };

  const bufferMs = Math.max(0, policy.bufferMinutesBetweenBookings) * 60 * 1000;
  const queryStart = new Date(params.pickupAt.getTime() - bufferMs);
  const queryEnd = new Date(params.returnAt.getTime() + bufferMs);

  const [conflictingBookings, conflictingBlocks] = await Promise.all([
    db.booking.findMany({
      where: {
        vehicleId: params.vehicleId,
        ...(params.excludeBookingId ? { id: { not: params.excludeBookingId } } : {}),
        ...blockingAt(now),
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
  const alternativeSlots: Array<{ pickupAt: string; returnAt: string }> = [];
  const now = new Date();
  const { vehicleId, pickupAt, returnAt, estimatedKm } = params;
  const duration = +returnAt - +pickupAt;
  const day = 86400000;
  if (!Number.isFinite(duration) || duration <= 0 || duration > 365 * day) {
    return { alternativeCars: [], alternativeSlots };
  }

  // Read one bounded calendar for the fleet. Final reservations still recheck under lock.
  const policy = await getDefaultRentalPolicy();
  const bufferMinutes = policy.bufferMinutesBetweenBookings;
  const start = new Date(+pickupAt - bufferMinutes * 60000);
  const end = new Date(+returnAt + 3 * day + bufferMinutes * 60000);
  const cars = await prisma.vehicle.findMany({
    where: { isActive: true, isAvailable: true },
    orderBy: [{ isFeatured: "desc" }, { perKmRatePaise: "asc" }, { slug: "asc" }],
    select: {
      id: true,
      slug: true,
      name: true,
      category: true,
      seatingCapacity: true,
      luggageCapacity: true,
      mainImageUrl: true,
      mainImageAlt: true,
      perKmRatePaise: true,
      dailyRentalRatePaise: true,
      minRentalDays: true,
      minDailyKm: true,
      extraKmRatePaise: true,
      driverAllowancePaise: true,
      estimatedTollPerDayPaise: true,
      estimatedParkingPerDayPaise: true,
      securityDepositPaise: true,
      tollPolicy: true,
      parkingPolicy: true,
      bookings: {
        where: {
          ...blockingAt(now),
          pickupAt: { lt: end },
          returnAt: { gt: start },
        },
        select: { pickupAt: true, returnAt: true },
      },
      availabilityBlocks: {
        where: { startAt: { lt: end }, endAt: { gt: start } },
        select: { startAt: true, endAt: true },
      },
    },
  });

  const alternativeCars = cars.flatMap((car) => {
    function open(from: Date, to: Date) {
      if (+from < +now - 5 * 60000) return false;
      const overlaps = (startB: Date, endB: Date) =>
        intervalsOverlapWithBuffer({ startA: from, endA: to, startB, endB, bufferMinutes });
      return (
        !car.bookings.some((b) => overlaps(b.pickupAt, b.returnAt)) &&
        !car.availabilityBlocks.some((b) => overlaps(b.startAt, b.endAt))
      );
    }

    if (car.id === vehicleId) {
      for (const shift of [day, 2 * day, 3 * day]) {
        const from = new Date(+pickupAt + shift);
        const to = new Date(+returnAt + shift);
        if (open(from, to))
          alternativeSlots.push({ pickupAt: from.toISOString(), returnAt: to.toISOString() });
        if (alternativeSlots.length === 2) break;
      }
      return [];
    }
    if (!open(pickupAt, returnAt)) return [];
    const quote = calculateRentalQuote({ vehicle: car, policy, pickupAt, returnAt, estimatedKm });
    if (!validAmounts(quote)) return [];
    const {
      id,
      slug,
      name,
      category,
      seatingCapacity,
      luggageCapacity,
      perKmRatePaise,
      mainImageUrl,
      mainImageAlt,
    } = car;
    return [
      {
        id,
        slug,
        name,
        category,
        seatingCapacity,
        luggageCapacity,
        perKmRatePaise,
        mainImageUrl,
        mainImageAlt,
        totalEstimatedPaise: quote.totalEstimatedPaise,
      },
    ];
  });
  return { alternativeCars, alternativeSlots };
}
