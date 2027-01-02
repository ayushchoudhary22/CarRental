import "server-only";
import crypto from "node:crypto";
import {
  BookingPaymentStatus,
  BookingStatus,
  CancellationStatus,
  PaymentStatus,
  Prisma,
  RefundStatus,
} from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { checkVehicleAvailability, expireStaleReservations } from "@/lib/availability";
import { calculateCancellationRefund, calculateFinalTripTotalPaise } from "@/lib/pricing";
import { getDefaultRentalPolicy } from "@/lib/settings";
import { createRazorpayClient } from "@/lib/razorpay";
import { getRazorpayConfig } from "@/lib/env";
import { writeAuditLog } from "@/lib/audit";

export class BookingConflictError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "BookingConflictError";
  }
}

function generateBookingReference(): string {
  const now = new Date();
  const ist = new Date(now.getTime() + 5.5 * 60 * 60 * 1000);
  const yy = String(ist.getUTCFullYear()).slice(-2);
  const mm = String(ist.getUTCMonth() + 1).padStart(2, "0");
  const dd = String(ist.getUTCDate()).padStart(2, "0");
  const rand = crypto.randomBytes(3).toString("hex").toUpperCase();
  return `YM-${yy}${mm}${dd}-${rand}`;
}

export async function createTransactionalBooking(params: {
  adminActorId?: string;
  customerId: string;
  vehicleId: string;
  pickupAt: Date;
  returnAt: Date;
  pickupLocation: string;
  destination: string;
  estimatedKm: number;
  customerName: string;
  customerPhone: string;
  customerEmail: string;
  customerNotes?: string | null;
  idempotencyKey: string;
}) {
  // Check idempotency key upfront before acquiring vehicle lock
  const existingByKey = await prisma.booking.findUnique({
    where: { idempotencyKey: params.idempotencyKey },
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
    },
  });

  if (existingByKey) {
    if (existingByKey.customerId !== params.customerId || existingByKey.vehicle.id !== params.vehicleId) {
      throw new BookingConflictError("Reservation request conflicts with an existing booking.");
    }
    return { booking: existingByKey, created: false };
  }

  const policy = await getDefaultRentalPolicy();

  const createdBooking = await prisma.$transaction(
    async (tx) => {
      // Lock the specific vehicle row so concurrent bookings serialize cleanly at PostgreSQL level
      const lockedRows = await tx.$queryRaw<Array<{ id: string }>>`
        SELECT "id" FROM "Vehicle" WHERE "id" = ${params.vehicleId} FOR UPDATE
      `;

      if (lockedRows.length === 0) {
        throw new BookingConflictError("Selected vehicle was not found.");
      }

      // Re-check idempotency inside the lock
      const duplicateInsideTx = await tx.booking.findUnique({
        where: { idempotencyKey: params.idempotencyKey },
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
        },
      });
      if (duplicateInsideTx) {
        if (duplicateInsideTx.customerId !== params.customerId || duplicateInsideTx.vehicle.id !== params.vehicleId) {
          throw new BookingConflictError("Reservation request conflicts with an existing booking.");
        }
        return { booking: duplicateInsideTx, created: false };
      }

      await expireStaleReservations(tx, params.vehicleId);

      const availability = await checkVehicleAvailability({
        db: tx,
        vehicleId: params.vehicleId,
        pickupAt: params.pickupAt,
        returnAt: params.returnAt,
        estimatedKm: params.estimatedKm,
      });

      if (!availability.available || !availability.pricing) {
        throw new BookingConflictError(
          availability.reason || "Vehicle is not available for the chosen schedule."
        );
      }

      const pricing = availability.pricing;
      const reservationExpiresAt = new Date(
        Date.now() + policy.reservationHoldMinutes * 60 * 1000
      );

      const booking = await tx.booking.create({
        data: {
          bookingReference: generateBookingReference(),
          idempotencyKey: params.idempotencyKey,
          customerId: params.customerId,
          vehicleId: params.vehicleId,
          pickupAt: params.pickupAt,
          returnAt: params.returnAt,
          pickupLocation: params.pickupLocation,
          destination: params.destination,
          estimatedKm: params.estimatedKm,
          billedDays: pricing.billedDays,
          customerName: params.customerName,
          customerPhone: params.customerPhone,
          customerEmail: params.customerEmail,
          customerNotes: params.customerNotes || null,
          bookingStatus: BookingStatus.PENDING_PAYMENT,
          paymentStatus: BookingPaymentStatus.PENDING,
          reservationExpiresAt,
          pricingSnapshot: {
            create: {
              perKmRatePaise: pricing.perKmRatePaise,
              dailyRentalRatePaise: pricing.dailyRentalRatePaise,
              minRentalDays: pricing.minRentalDays,
              minDailyKm: pricing.minDailyKm,
              extraKmRatePaise: pricing.extraKmRatePaise,
              driverAllowancePerDayPaise: pricing.driverAllowancePerDayPaise,
              securityDepositPaise: pricing.securityDepositPaise,
              taxRateBps: pricing.taxRateBps,
              advancePaymentPercent: pricing.advancePaymentPercent,
              bufferMinutesApplied: pricing.bufferMinutesApplied,
              tollPolicy: pricing.tollPolicy,
              parkingPolicy: pricing.parkingPolicy,
              estimatedKm: pricing.estimatedKm,
              billedDays: pricing.billedDays,
              chargeableKm: pricing.chargeableKm,
              kmBaseFarePaise: pricing.kmBaseFarePaise,
              dailyFloorFarePaise: pricing.dailyFloorFarePaise,
              baseFarePaise: pricing.baseFarePaise,
              driverAllowanceTotalPaise: pricing.driverAllowanceTotalPaise,
              estimatedTollPaise: pricing.estimatedTollPaise,
              estimatedParkingPaise: pricing.estimatedParkingPaise,
              subtotalPaise: pricing.subtotalPaise,
              taxPaise: pricing.taxPaise,
              totalEstimatedPaise: pricing.totalEstimatedPaise,
              payableNowPaise: pricing.payableNowPaise,
              remainingBalancePaise: pricing.remainingBalancePaise,
              currency: "INR",
            },
          },
        },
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
        },
      });

      return { booking, created: true };
    },
    {
      isolationLevel: Prisma.TransactionIsolationLevel.ReadCommitted,
      maxWait: 5000,
      timeout: 10000,
    }
  );

  if (createdBooking.created) {
    await writeAuditLog({
      actorId: params.adminActorId ?? params.customerId,
      actorRole: params.adminActorId ? "ADMIN" : "CUSTOMER",
      action: "BOOKING_CREATED",
      entityType: "Booking",
      entityId: createdBooking.booking.id,
      details: {
        bookingReference: createdBooking.booking.bookingReference,
        vehicleId: params.vehicleId,
        payableNowPaise: createdBooking.booking.pricingSnapshot?.payableNowPaise,
      },
    });
  }

  return createdBooking;
}

export async function cancelBookingWithPolicy(params: {
  bookingId: string;
  actorId: string;
  isAdmin: boolean;
  reason: string;
}) {
  const policy = await getDefaultRentalPolicy();
  const razorpayConfig = getRazorpayConfig();

  const booking = await prisma.booking.findUnique({
    where: { id: params.bookingId, ...(params.isAdmin ? {} : { customerId: params.actorId }) },
    include: {
      pricingSnapshot: true,
      payments: {
        where: { status: PaymentStatus.CAPTURED },
        orderBy: { createdAt: "desc" },
      },
    },
  });

  if (!booking) {
    throw new Error("Booking not found.");
  }
  if (!params.isAdmin && booking.customerId !== params.actorId) {
    throw new Error("You are not authorized to cancel this booking.");
  }
  if (
    booking.bookingStatus === BookingStatus.COMPLETED ||
    booking.bookingStatus === BookingStatus.CANCELLED
  ) {
    throw new Error("This booking can no longer be cancelled.");
  }
  if (!params.isAdmin && booking.bookingStatus === BookingStatus.IN_PROGRESS) {
    throw new Error("Active journeys cannot be cancelled online. Contact YatraMarg support.");
  }

  const now = new Date();
  const capturedPayment = booking.payments[0] ?? null;
  const paidAmountPaise = capturedPayment?.amountPaise ?? 0;

  const refundCalc = calculateCancellationRefund({
    paidAmountPaise,
    pickupAt: booking.pickupAt,
    cancelledAt: now,
    cancelledByAdmin: params.isAdmin,
    policy,
  });

  const nextCancellationStatus = params.isAdmin
    ? CancellationStatus.CANCELLED_BY_ADMIN
    : CancellationStatus.CANCELLED_BY_CUSTOMER;

  let nextPaymentStatus = booking.paymentStatus;
  let refundRecordId: string | null = null;

  if (capturedPayment && refundCalc.refundEligiblePaise > 0) {
    nextPaymentStatus = BookingPaymentStatus.REFUND_PENDING;

    if (razorpayConfig.configured && capturedPayment.razorpayPaymentId) {
      const rzp = createRazorpayClient();
      const rzpRefund = await rzp.payments.refund(capturedPayment.razorpayPaymentId, {
        amount: refundCalc.refundEligiblePaise,
        notes: {
          bookingReference: booking.bookingReference,
          reason: params.reason.slice(0, 120),
        },
      });

      const refundStatus =
        rzpRefund.status === "processed" ? RefundStatus.PROCESSED : RefundStatus.INITIATED;

      const createdRefund = await prisma.refund.create({
        data: {
          bookingId: booking.id,
          paymentId: capturedPayment.id,
          razorpayRefundId: rzpRefund.id,
          amountPaise: refundCalc.refundEligiblePaise,
          reason: params.reason,
          status: refundStatus,
          processedById: params.actorId,
          rawPayload: rzpRefund as unknown as Prisma.InputJsonValue,
        },
      });
      refundRecordId = createdRefund.id;

      if (refundStatus === RefundStatus.PROCESSED) {
        nextPaymentStatus =
          refundCalc.refundEligiblePaise >= paidAmountPaise
            ? BookingPaymentStatus.REFUNDED
            : BookingPaymentStatus.PARTIALLY_REFUNDED;

        await prisma.payment.update({
          where: { id: capturedPayment.id },
          data: {
            status:
              refundCalc.refundEligiblePaise >= paidAmountPaise
                ? PaymentStatus.REFUNDED
                : PaymentStatus.PARTIALLY_REFUNDED,
          },
        });
      }
    } else {
      const createdRefund = await prisma.refund.create({
        data: {
          bookingId: booking.id,
          paymentId: capturedPayment.id,
          amountPaise: refundCalc.refundEligiblePaise,
          reason: params.reason,
          status: RefundStatus.INITIATED,
          processedById: params.actorId,
        },
      });
      refundRecordId = createdRefund.id;
    }
  } else if (
    booking.bookingStatus === BookingStatus.PENDING_PAYMENT ||
    booking.paymentStatus === BookingPaymentStatus.PENDING
  ) {
    nextPaymentStatus = BookingPaymentStatus.FAILED;
  }

  const updatedBooking = await prisma.booking.update({
    where: { id: booking.id },
    data: {
      bookingStatus: BookingStatus.CANCELLED,
      cancellationStatus: nextCancellationStatus,
      cancellationReason: params.reason,
      cancelledAt: now,
      cancelledById: params.actorId,
      refundEligiblePaise: refundCalc.refundEligiblePaise,
      paymentStatus: nextPaymentStatus,
    },
  });

  await writeAuditLog({
    actorId: params.actorId,
    actorRole: params.isAdmin ? "ADMIN" : "CUSTOMER",
    action: "BOOKING_CANCELLED",
    entityType: "Booking",
    entityId: booking.id,
    details: {
      bookingReference: booking.bookingReference,
      refundEligiblePaise: refundCalc.refundEligiblePaise,
      tierLabel: refundCalc.tierLabel,
      refundRecordId,
    },
  });

  return {
    booking: updatedBooking,
    refundCalc,
    refundRecordId,
  };
}

export async function completeBookingByAdmin(params: {
  bookingId: string;
  adminId: string;
  actualKm: number;
  finalExtraChargesPaise: number;
  finalAdjustmentNote?: string | null;
}) {
  const booking = await prisma.booking.findUnique({
    where: { id: params.bookingId },
    include: { pricingSnapshot: true },
  });

  if (!booking || !booking.pricingSnapshot) {
    throw new Error("Booking or pricing snapshot not found.");
  }

  if (
    booking.bookingStatus !== BookingStatus.CONFIRMED &&
    booking.bookingStatus !== BookingStatus.IN_PROGRESS
  ) {
    throw new Error("Only confirmed or in-progress bookings can be marked completed.");
  }

  const finalSummary = calculateFinalTripTotalPaise({
    snapshot: booking.pricingSnapshot,
    actualKm: params.actualKm,
    finalExtraChargesPaise: params.finalExtraChargesPaise,
  });

  const [updatedBooking] = await prisma.$transaction([
    prisma.booking.update({
      where: { id: booking.id },
      data: {
        bookingStatus: BookingStatus.COMPLETED,
        actualKm: params.actualKm,
        finalExtraChargesPaise: params.finalExtraChargesPaise,
        finalAdjustmentNote: params.finalAdjustmentNote || null,
        completedAt: new Date(),
      },
    }),
    prisma.bookingPricingSnapshot.update({
      where: { bookingId: booking.id },
      data: {
        finalTotalPaise: finalSummary.finalTotalPaise,
      },
    }),
  ]);

  await writeAuditLog({
    actorId: params.adminId,
    actorRole: "ADMIN",
    action: "BOOKING_COMPLETED",
    entityType: "Booking",
    entityId: booking.id,
    details: {
      bookingReference: booking.bookingReference,
      actualKm: params.actualKm,
      finalTotalPaise: finalSummary.finalTotalPaise,
    },
  });

  return { updatedBooking, finalSummary };
}
