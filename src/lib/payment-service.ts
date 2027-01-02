import "server-only";
import {
  BookingPaymentStatus,
  BookingStatus,
  PaymentStatus,
  Prisma,
  RefundStatus,
} from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { getRazorpayConfig } from "@/lib/env";
import {
  computeWebhookEventId,
  createRazorpayClient,
  verifyRazorpayPaymentSignature,
  verifyRazorpayWebhookSignature,
} from "@/lib/razorpay";
import { checkVehicleAvailability } from "@/lib/availability";
import { getDefaultRentalPolicy } from "@/lib/settings";
import { writeAuditLog } from "@/lib/audit";
import { sendBookingConfirmationEmail } from "@/lib/email";

export async function createRazorpayOrderForBooking(params: {
  bookingId: string;
  customerId: string;
}) {
  const config = getRazorpayConfig();
  if (!config.configured) {
    throw new Error(
      "Online payment gateway is not configured yet. Set RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET in environment variables."
    );
  }

  const policy = await getDefaultRentalPolicy();

  const booking = await prisma.booking.findUnique({
    where: { id: params.bookingId, customerId: params.customerId },
    include: {
      pricingSnapshot: true,
      vehicle: {
        select: { id: true, name: true },
      },
      payments: {
        where: { status: PaymentStatus.CREATED },
        orderBy: { createdAt: "desc" },
        take: 1,
      },
    },
  });

  if (!booking || !booking.pricingSnapshot) {
    throw new Error("Booking not found.");
  }
  if (booking.customerId !== params.customerId) {
    throw new Error("You are not authorized to pay for this booking.");
  }
  if (booking.bookingStatus === BookingStatus.CONFIRMED) {
    throw new Error("This booking is already confirmed and paid.");
  }
  if (booking.bookingStatus !== BookingStatus.PENDING_PAYMENT &&
      booking.bookingStatus !== BookingStatus.PAYMENT_FAILED && booking.bookingStatus !== BookingStatus.EXPIRED) {
    throw new Error("This booking cannot accept payments in its current state.");
  }

  const now = new Date();
  const isExpiredOrFailed =
    booking.bookingStatus === BookingStatus.EXPIRED ||
    booking.bookingStatus === BookingStatus.PAYMENT_FAILED ||
    (booking.reservationExpiresAt !== null && booking.reservationExpiresAt <= now);

  // If expired or failed, allow retry ONLY if vehicle is still free for the same window
  if (isExpiredOrFailed) {
    const retryCheck = await prisma.$transaction(async (tx) => {
      await tx.$queryRaw`SELECT "id" FROM "Vehicle" WHERE "id" = ${booking.vehicleId} FOR UPDATE`;
      const check = await checkVehicleAvailability({
        db: tx,
        vehicleId: booking.vehicleId,
        pickupAt: booking.pickupAt,
        returnAt: booking.returnAt,
        estimatedKm: booking.estimatedKm,
        excludeBookingId: booking.id,
      });

      if (!check.available) {
        return { allowed: false, reason: check.reason };
      }

      const nextHold = new Date(Date.now() + policy.reservationHoldMinutes * 60 * 1000);
      await tx.booking.update({
        where: { id: booking.id, bookingStatus: { in: [BookingStatus.EXPIRED, BookingStatus.PAYMENT_FAILED] } },
        data: {
          bookingStatus: BookingStatus.PENDING_PAYMENT,
          paymentStatus: BookingPaymentStatus.PENDING,
          reservationExpiresAt: nextHold,
        },
      });
      return { allowed: true };
    });

    if (!retryCheck.allowed) {
      throw new Error(
        retryCheck.reason ||
          "Your reservation hold expired and this vehicle is no longer free for those dates."
      );
    }
  }

  const amountPaise = booking.pricingSnapshot.payableNowPaise;

  // Reuse an active CREATED order for the exact same amount if still valid
  const existingOrder = booking.payments[0];
  if (
    existingOrder &&
    existingOrder.amountPaise === amountPaise &&
    existingOrder.status === PaymentStatus.CREATED
  ) {
    return {
      orderId: existingOrder.razorpayOrderId,
      amountPaise: existingOrder.amountPaise,
      currency: "INR" as const,
      keyId: config.keyId,
      mode: config.mode,
      bookingReference: booking.bookingReference,
      vehicleName: booking.vehicle.name,
      customerName: booking.customerName,
      customerEmail: booking.customerEmail,
      customerPhone: booking.customerPhone,
    };
  }

  const rzp = createRazorpayClient();
  const order = await rzp.orders.create({
    amount: amountPaise,
    currency: "INR",
    receipt: booking.bookingReference,
    notes: {
      bookingId: booking.id,
      bookingReference: booking.bookingReference,
      vehicleId: booking.vehicleId,
    },
  });

  await prisma.payment.create({
    data: {
      bookingId: booking.id,
      provider: "RAZORPAY",
      mode: config.mode,
      razorpayOrderId: order.id,
      amountPaise,
      currency: "INR",
      status: PaymentStatus.CREATED,
      rawOrderPayload: order as unknown as Prisma.InputJsonValue,
    },
  });

  await writeAuditLog({
    actorId: params.customerId,
    actorRole: "CUSTOMER",
    action: "RAZORPAY_ORDER_CREATED",
    entityType: "Payment",
    entityId: order.id,
    details: {
      bookingId: booking.id,
      bookingReference: booking.bookingReference,
      amountPaise,
      mode: config.mode,
    },
  });

  return {
    orderId: order.id,
    amountPaise,
    currency: "INR" as const,
    keyId: config.keyId,
    mode: config.mode,
    bookingReference: booking.bookingReference,
    vehicleName: booking.vehicle.name,
    customerName: booking.customerName,
    customerEmail: booking.customerEmail,
    customerPhone: booking.customerPhone,
  };
}

async function markBookingPaidAndConfirmed(params: {
  bookingId: string;
  razorpayOrderId: string;
  razorpayPaymentId: string;
  razorpaySignature?: string | null;
  method?: string | null;
  rawPaymentPayload?: Prisma.InputJsonValue;
  actorId?: string | null;
}) {
  const result = await prisma.$transaction(async (tx) => {
    // Serialize callbacks and webhooks for the same reservation, including different orders.
    await tx.$queryRaw`SELECT id FROM "Booking" WHERE id = ${params.bookingId} FOR UPDATE`;
    const payment = await tx.payment.findUnique({
      where: { razorpayOrderId: params.razorpayOrderId },
      include: {
        booking: {
          include: {
            pricingSnapshot: true,
            vehicle: { select: { id: true, name: true } },
          },
        },
      },
    });

    if (!payment || payment.bookingId !== params.bookingId) {
      throw new Error("Payment order record not found for this booking.");
    }

    if (payment.status === PaymentStatus.CAPTURED && payment.razorpayPaymentId === params.razorpayPaymentId) {
      return { booking: payment.booking, payment, alreadyConfirmed: true };
    }

    if (payment.booking.bookingStatus !== BookingStatus.PENDING_PAYMENT ||
        !payment.booking.reservationExpiresAt || payment.booking.reservationExpiresAt <= new Date() ||
        payment.amountPaise !== payment.booking.pricingSnapshot?.payableNowPaise ||
        payment.currency !== "INR" || payment.amountPaise <= 0 ||
        (payment.status !== PaymentStatus.CREATED && payment.status !== PaymentStatus.AUTHORIZED)) {
      throw new Error("Payment requires reconciliation before confirmation.");
    }

    const updatedPayment = await tx.payment.update({
      where: { id: payment.id },
      data: {
        razorpayPaymentId: params.razorpayPaymentId,
        razorpaySignature: params.razorpaySignature ?? payment.razorpaySignature,
        status: PaymentStatus.CAPTURED,
        method: params.method ?? payment.method,
        rawPaymentPayload: params.rawPaymentPayload ?? payment.rawPaymentPayload ?? undefined,
        verifiedAt: new Date(),
      },
    });

    const isPartial = (payment.booking.pricingSnapshot?.remainingBalancePaise ?? 0) > 0;
    const updatedBooking = await tx.booking.update({
      where: { id: payment.bookingId },
      data: {
        bookingStatus: BookingStatus.CONFIRMED,
        paymentStatus: isPartial ? BookingPaymentStatus.PARTIALLY_PAID : BookingPaymentStatus.PAID,
        confirmedAt: payment.booking.confirmedAt ?? new Date(),
        reservationExpiresAt: null,
      },
      include: {
        pricingSnapshot: true,
        vehicle: { select: { id: true, name: true } },
      },
    });

    return { booking: updatedBooking, payment: updatedPayment, alreadyConfirmed: false };
  });

  if (!result.alreadyConfirmed) {
    await writeAuditLog({
      actorId: params.actorId ?? null,
      actorRole: params.actorId ? "CUSTOMER" : "SYSTEM",
      action: "PAYMENT_CAPTURED_AND_BOOKING_CONFIRMED",
      entityType: "Booking",
      entityId: result.booking.id,
      details: {
        bookingReference: result.booking.bookingReference,
        razorpayOrderId: params.razorpayOrderId,
        razorpayPaymentId: params.razorpayPaymentId,
        amountPaise: result.payment.amountPaise,
      },
    });

    await sendBookingConfirmationEmail({
      to: result.booking.customerEmail,
      customerName: result.booking.customerName,
      bookingReference: result.booking.bookingReference,
      vehicleName: result.booking.vehicle.name,
      pickupAt: result.booking.pickupAt,
      returnAt: result.booking.returnAt,
      pickupLocation: result.booking.pickupLocation,
      destination: result.booking.destination,
      paidPaise: result.payment.amountPaise,
      totalEstimatedPaise: result.booking.pricingSnapshot?.totalEstimatedPaise ?? result.payment.amountPaise,
    });
  }

  return result;
}

export async function verifyCheckoutCallbackAndCapture(params: {
  bookingId: string;
  customerId: string;
  razorpayOrderId: string;
  razorpayPaymentId: string;
  razorpaySignature: string;
}) {
  const payment = await prisma.payment.findUnique({
    where: { razorpayOrderId: params.razorpayOrderId, bookingId: params.bookingId,
      booking: { customerId: params.customerId } },
    include: {
      booking: {
        include: { pricingSnapshot: true },
      },
    },
  });

  if (!payment || payment.bookingId !== params.bookingId) {
    throw new Error("Matching Razorpay order was not found.");
  }
  if (payment.booking.customerId !== params.customerId) {
    throw new Error("Unauthorized payment verification attempt.");
  }

  const signatureValid = verifyRazorpayPaymentSignature({
    razorpayOrderId: params.razorpayOrderId,
    razorpayPaymentId: params.razorpayPaymentId,
    razorpaySignature: params.razorpaySignature,
  });

  if (!signatureValid) {
    await writeAuditLog({
      actorId: params.customerId,
      actorRole: "CUSTOMER",
      action: "PAYMENT_SIGNATURE_INVALID",
      entityType: "Payment",
      entityId: payment.id,
      details: {
        bookingId: params.bookingId,
        razorpayOrderId: params.razorpayOrderId,
        razorpayPaymentId: params.razorpayPaymentId,
      },
    });
    throw new Error("Payment signature verification failed.");
  }

  // Server-to-server verification against Razorpay API
  const rzp = createRazorpayClient();
  let rzpPayment = await rzp.payments.fetch(params.razorpayPaymentId);

  if (rzpPayment.id !== params.razorpayPaymentId || rzpPayment.order_id !== params.razorpayOrderId) {
    throw new Error("Razorpay payment order mismatch.");
  }
  if (Number(rzpPayment.amount) !== payment.amountPaise || rzpPayment.currency !== "INR") {
    throw new Error("Razorpay payment amount or currency mismatch.");
  }

  if (rzpPayment.status === "authorized") {
    if (payment.booking.bookingStatus !== BookingStatus.PENDING_PAYMENT ||
        !payment.booking.reservationExpiresAt || payment.booking.reservationExpiresAt <= new Date() ||
        payment.booking.pricingSnapshot?.payableNowPaise !== payment.amountPaise) {
      throw new Error("Reservation is no longer awaiting this payment.");
    }
    rzpPayment = await rzp.payments.capture(params.razorpayPaymentId, payment.amountPaise, "INR");
  }

  if (rzpPayment.id !== params.razorpayPaymentId || rzpPayment.order_id !== params.razorpayOrderId ||
      Number(rzpPayment.amount) !== payment.amountPaise || rzpPayment.currency !== "INR") {
    throw new Error("Provider response does not match the payment order.");
  }
  if (rzpPayment.status === "failed") {
    await prisma.$transaction([
      prisma.payment.updateMany({
        where: { id: payment.id, status: { in: [PaymentStatus.CREATED, PaymentStatus.AUTHORIZED] } },
        data: {
          razorpayPaymentId: params.razorpayPaymentId,
          status: PaymentStatus.FAILED,
          failureCode: rzpPayment.error_code ?? null,
          failureDescription: rzpPayment.error_description ?? null,
          rawPaymentPayload: rzpPayment as unknown as Prisma.InputJsonValue,
        },
      }),
      prisma.booking.updateMany({
        where: { id: params.bookingId, bookingStatus: BookingStatus.PENDING_PAYMENT },
        data: {
          bookingStatus: BookingStatus.PAYMENT_FAILED,
          paymentStatus: BookingPaymentStatus.FAILED,
        },
      }),
    ]);
    throw new Error(rzpPayment.error_description || "Payment failed at gateway.");
  }

  if (rzpPayment.status !== "captured") {
    // Still pending (e.g. bank/UPI delay) - keep hold pending and let webhook finalize
    await prisma.payment.updateMany({
      where: { id: payment.id, status: PaymentStatus.CREATED },
      data: {
        razorpayPaymentId: params.razorpayPaymentId,
        razorpaySignature: params.razorpaySignature,
        status: PaymentStatus.AUTHORIZED,
        method: rzpPayment.method ?? null,
        rawPaymentPayload: rzpPayment as unknown as Prisma.InputJsonValue,
      },
    });
    return {
      status: "PENDING" as const,
      bookingId: params.bookingId,
    };
  }

  const confirmed = await markBookingPaidAndConfirmed({
    bookingId: params.bookingId,
    razorpayOrderId: params.razorpayOrderId,
    razorpayPaymentId: params.razorpayPaymentId,
    razorpaySignature: params.razorpaySignature,
    method: rzpPayment.method ?? null,
    rawPaymentPayload: rzpPayment as unknown as Prisma.InputJsonValue,
    actorId: params.customerId,
  });

  return {
    status: "CONFIRMED" as const,
    bookingId: confirmed.booking.id,
    bookingReference: confirmed.booking.bookingReference,
  };
}

export async function recordCheckoutFailure(params: {
  bookingId: string;
  customerId: string;
  razorpayOrderId?: string | null;
  code?: string | null;
  description?: string | null;
}) {
  const booking = await prisma.booking.findUnique({
    where: { id: params.bookingId },
  });
  if (!booking || booking.customerId !== params.customerId) {
    throw new Error("Booking not found.");
  }
  if (booking.bookingStatus === BookingStatus.CONFIRMED) {
    return;
  }

  // The browser can report a dismissed checkout but only the provider controls payment state.
  await writeAuditLog({
    actorId: params.customerId,
    actorRole: "CUSTOMER",
    action: "PAYMENT_FAILED_CLIENT_REPORTED",
    entityType: "Booking",
    entityId: booking.id,
    details: {
      razorpayOrderId: params.razorpayOrderId,
      code: params.code,
    },
  });
}

export async function handleRazorpayWebhook(params: {
  rawBody: string;
  signatureHeader: string | null;
  eventIdHeader: string | null;
}): Promise<{ status: number; body: Record<string, unknown> }> {
  const signatureVerified = verifyRazorpayWebhookSignature({
    rawBody: params.rawBody,
    signatureHeader: params.signatureHeader,
  });

  if (!signatureVerified) {
    return {
      status: 401,
      body: { error: "Invalid Razorpay webhook signature." },
    };
  }

  const payload = JSON.parse(params.rawBody) as {
    event?: string;
    payload?: {
      payment?: { entity?: Record<string, unknown> };
      refund?: { entity?: Record<string, unknown> };
    };
  };

  const eventType = payload.event || "unknown";
  const eventId = computeWebhookEventId(params.rawBody, params.eventIdHeader);

  // Idempotent duplicate check
  try {
    await prisma.webhookEvent.create({
      data: {
        provider: "RAZORPAY",
        eventId,
        eventType,
        signatureVerified: true,
        payload: payload as unknown as Prisma.InputJsonValue,
      },
    });
  } catch (err) {
    if (
      err instanceof Prisma.PrismaClientKnownRequestError &&
      err.code === "P2002"
    ) {
      // Retry a previously failed capture with the identical signed payload.
      // Atomic claim prevents simultaneous redeliveries from both handling it.
      const retry = eventType === "payment.captured" && await prisma.webhookEvent.updateMany({
        where: { eventId, processedAt: null, processingError: { not: null },
          payload: { equals: payload as Prisma.InputJsonValue } },
        data: { processingError: null },
      });
      if (!retry || !retry.count) {
        return { status: 200, body: { ok: true, duplicate: true, eventId } };
      }
    } else {
      throw err;
    }
  }

  try {
    const paymentEntity = payload.payload?.payment?.entity;
    const refundEntity = payload.payload?.refund?.entity;

    if (eventType === "payment.captured" && paymentEntity) {
      const orderId = String(paymentEntity.order_id || "");
      const paymentId = String(paymentEntity.id || "");
      const amount = Number(paymentEntity.amount || 0);
      const paymentRecord = await prisma.payment.findUnique({
        where: { razorpayOrderId: orderId },
      });
      if (!paymentRecord || !paymentId || !orderId || paymentRecord.amountPaise !== amount ||
          paymentEntity.currency !== "INR" || paymentEntity.status !== "captured") {
        throw new Error("Capture does not match an INR order.");
      } else {
        await markBookingPaidAndConfirmed({
          bookingId: paymentRecord.bookingId,
          razorpayOrderId: orderId,
          razorpayPaymentId: paymentId,
          method: typeof paymentEntity.method === "string" ? paymentEntity.method : null,
          rawPaymentPayload: paymentEntity as unknown as Prisma.InputJsonValue,
        });
      }
    } else if (eventType === "payment.authorized" && paymentEntity) {
      const orderId = String(paymentEntity.order_id || "");
      const paymentId = String(paymentEntity.id || "");
      await prisma.payment.updateMany({
        where: { razorpayOrderId: orderId, status: PaymentStatus.CREATED },
        data: {
          razorpayPaymentId: paymentId,
          status: PaymentStatus.AUTHORIZED,
          rawPaymentPayload: paymentEntity as unknown as Prisma.InputJsonValue,
        },
      });
    } else if (eventType === "payment.failed" && paymentEntity) {
      const orderId = String(paymentEntity.order_id || "");
      const paymentId = String(paymentEntity.id || "");
      const paymentRecord = await prisma.payment.findUnique({
        where: { razorpayOrderId: orderId },
        include: { booking: true },
      });
      if (paymentRecord && paymentRecord.status !== PaymentStatus.CAPTURED) {
        await prisma.payment.updateMany({
          where: { id: paymentRecord.id, status: { in: [PaymentStatus.CREATED, PaymentStatus.AUTHORIZED] } },
          data: {
            razorpayPaymentId: paymentId || paymentRecord.razorpayPaymentId,
            status: PaymentStatus.FAILED,
            failureCode:
              typeof paymentEntity.error_code === "string" ? paymentEntity.error_code : null,
            failureDescription:
              typeof paymentEntity.error_description === "string"
                ? paymentEntity.error_description
                : null,
            rawPaymentPayload: paymentEntity as unknown as Prisma.InputJsonValue,
          },
        });
        if (paymentRecord.booking.bookingStatus === BookingStatus.PENDING_PAYMENT) {
          await prisma.booking.updateMany({
            where: { id: paymentRecord.bookingId, bookingStatus: BookingStatus.PENDING_PAYMENT },
            data: {
              bookingStatus: BookingStatus.PAYMENT_FAILED,
              paymentStatus: BookingPaymentStatus.FAILED,
            },
          });
        }
      }
    } else if (
      (eventType === "refund.processed" || eventType === "refund.failed") &&
      refundEntity
    ) {
      const rzpRefundId = String(refundEntity.id || "");
      const rzpPaymentId = String(refundEntity.payment_id || "");
      const refundAmount = Number(refundEntity.amount || 0);

      const refundRecord = await prisma.refund.findUnique({
        where: { razorpayRefundId: rzpRefundId },
        include: { payment: true },
      });

      if (refundRecord) {
        const nextStatus =
          eventType === "refund.processed" ? RefundStatus.PROCESSED : RefundStatus.FAILED;
        await prisma.refund.update({
          where: { id: refundRecord.id },
          data: {
            status: nextStatus,
            rawPayload: refundEntity as unknown as Prisma.InputJsonValue,
          },
        });

        if (eventType === "refund.processed") {
          const fullRefund = refundAmount >= refundRecord.payment.amountPaise;
          await prisma.$transaction([
            prisma.payment.update({
              where: { id: refundRecord.paymentId },
              data: {
                status: fullRefund
                  ? PaymentStatus.REFUNDED
                  : PaymentStatus.PARTIALLY_REFUNDED,
              },
            }),
            prisma.booking.update({
              where: { id: refundRecord.bookingId },
              data: {
                paymentStatus: fullRefund
                  ? BookingPaymentStatus.REFUNDED
                  : BookingPaymentStatus.PARTIALLY_REFUNDED,
              },
            }),
          ]);
        }
      } else if (rzpPaymentId) {
        const paymentRecord = await prisma.payment.findUnique({
          where: { razorpayPaymentId: rzpPaymentId },
        });
        if (paymentRecord && eventType === "refund.processed") {
          const fullRefund = refundAmount >= paymentRecord.amountPaise;
          await prisma.refund.create({
            data: {
              bookingId: paymentRecord.bookingId,
              paymentId: paymentRecord.id,
              razorpayRefundId: rzpRefundId || null,
              amountPaise: refundAmount,
              reason: "Processed via Razorpay Dashboard",
              status: RefundStatus.PROCESSED,
              rawPayload: refundEntity as unknown as Prisma.InputJsonValue,
            },
          });
          await prisma.booking.update({
            where: { id: paymentRecord.bookingId },
            data: {
              paymentStatus: fullRefund
                ? BookingPaymentStatus.REFUNDED
                : BookingPaymentStatus.PARTIALLY_REFUNDED,
            },
          });
        }
      }
    }

    await prisma.webhookEvent.update({
      where: { eventId },
      data: { processedAt: new Date() },
    });

    return { status: 200, body: { ok: true, eventId } };
  } catch (err) {
    const message = err instanceof Error ? err.message : "Webhook processing error";
    await prisma.webhookEvent.update({
      where: { eventId },
      data: { processingError: message },
    });
    return { status: 500, body: { error: "Webhook processing failed." } };
  }
}
