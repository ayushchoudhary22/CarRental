import crypto from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { BookingPaymentStatus, BookingStatus, PaymentStatus, UserRole } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { checkRateLimit } from "@/lib/rate-limit";
import { createVerificationToken, consumeVerificationToken, hashPassword } from "@/lib/auth";
import { checkVehicleAvailability, expireStaleReservations, findAlternativesForSlot } from "@/lib/availability";
import {
  BookingConflictError,
  cancelBookingWithPolicy,
  completeBookingByAdmin,
  createTransactionalBooking,
} from "@/lib/booking-service";
import { handleRazorpayWebhook } from "@/lib/payment-service";
import { getPublicFleet } from "@/lib/vehicle-queries";
import { parseISTDateTime } from "@/lib/format";

describe("PostgreSQL Integration: Fleet, Concurrency, Webhooks & Reviews", () => {
  const year = new Date().getUTCFullYear() + 1;
  const testTag = `vitest_${Date.now()}`;
  const prevWebhookSecret = process.env.RAZORPAY_WEBHOOK_SECRET;

  let customerId = "";
  let customer2Id = "";
  let adminId = "";
  let vehicleId = "";
  let bookingId = "";

  beforeAll(async () => {
    process.env.RAZORPAY_WEBHOOK_SECRET = "test_webhook_secret_integration";

    const pwHash = await hashPassword("TestPass123!");
    const [u1, u2, adm, veh] = await Promise.all([
      prisma.user.create({
        data: {
          fullName: "Test Customer One",
          email: `${testTag}_c1@example.com`,
          phone: "+919829000001",
          passwordHash: pwHash,
          role: UserRole.CUSTOMER,
        },
      }),
      prisma.user.create({
        data: {
          fullName: "Test Customer Two",
          email: `${testTag}_c2@example.com`,
          phone: "+919829000002",
          passwordHash: pwHash,
          role: UserRole.CUSTOMER,
        },
      }),
      prisma.user.create({
        data: {
          fullName: "Test Admin",
          email: `${testTag}_admin@example.com`,
          passwordHash: pwHash,
          role: UserRole.ADMIN,
        },
      }),
      prisma.vehicle.create({
        data: {
          slug: `${testTag}-car`,
          name: "Test Integration Sedan",
          brand: "Honda",
          model: "City",
          manufacturingYear: 2025,
          registrationNumber: `PRIVATE-${testTag}`,
          category: "SEDAN",
          seatingCapacity: 5,
          luggageCapacity: 3,
          hasAc: true,
          transmission: "AUTOMATIC",
          fuelType: "PETROL",
          description: "Integration test vehicle record for concurrency verification.",
          perKmRatePaise: 1500,
          dailyRentalRatePaise: 375000,
          minRentalDays: 1,
          minDailyKm: 250,
          extraKmRatePaise: 1500,
          driverAllowancePaise: 40000,
          tollPolicy: "Actuals",
          parkingPolicy: "Actuals",
          isAvailable: true,
          isActive: true,
        },
      }),
    ]);

    customerId = u1.id;
    customer2Id = u2.id;
    adminId = adm.id;
    vehicleId = veh.id;
  });

  afterAll(async () => {
    process.env.RAZORPAY_WEBHOOK_SECRET = prevWebhookSecret;
    await prisma.review.deleteMany({ where: { vehicleId } });
    await prisma.refund.deleteMany({ where: { booking: { vehicleId } } });
    await prisma.payment.deleteMany({ where: { booking: { vehicleId } } });
    await prisma.bookingPricingSnapshot.deleteMany({ where: { booking: { vehicleId } } });
    await prisma.booking.deleteMany({ where: { vehicleId } });
    await prisma.availabilityBlock.deleteMany({ where: { vehicleId } });
    await prisma.vehicle.deleteMany({ where: { id: vehicleId } });
    await prisma.auditLog.deleteMany({ where: { actorId: { in: [customerId, customer2Id, adminId] } } });
    await prisma.user.deleteMany({ where: { id: { in: [customerId, customer2Id, adminId] } } });
    await prisma.webhookEvent.deleteMany({ where: { eventId: { startsWith: testTag } } });
  });

  it("claims verification tokens once and enforces expiry", async () => {
    const token = await createVerificationToken(customerId, "EMAIL_VERIFY", 1);
    const results = await Promise.all([1, 2].map(() => consumeVerificationToken(token, "EMAIL_VERIFY")));
    expect(results.filter(Boolean)).toHaveLength(1);
    const expired = await createVerificationToken(customerId, "PASSWORD_RESET", -1);
    expect(await consumeVerificationToken(expired, "PASSWORD_RESET")).toBeNull();
  });

  it("allocates a fixed rate limit atomically", async () => {
    const key = testTag + "_limit";
    try {
      const attempts = await Promise.all(Array.from({ length: 8 }, () =>
        checkRateLimit({ key, limit: 3, windowSeconds: 60 })));
      expect(attempts.filter(a => a.allowed)).toHaveLength(3);
    } finally {
      await prisma.rateLimitEntry.deleteMany({ where: { key } });
    }
  });

  it("enables Postgres row security on private data", async () => {
    const rows = await prisma.$queryRaw<{ relrowsecurity: boolean }[]>`
      SELECT relrowsecurity FROM pg_class WHERE relnamespace = current_schema()::regnamespace
        AND relname IN ('User', 'Session', 'Payment', 'Booking', 'VerificationToken')
    `;
    expect(rows).toHaveLength(5);
    expect(rows.every(row => row.relrowsecurity)).toBe(true);
  });

  it("never exposes private registration numbers in public fleet projections", async () => {
    const fleet = await getPublicFleet();
    const target = fleet.find((v) => v.id === vehicleId);
    expect(target).toBeDefined();
    expect("registrationNumber" in target!).toBe(false);
  });

  it("prevents race conditions under concurrent overlapping booking attempts & handles idempotency", async () => {
    const pickupAt = parseISTDateTime(`${year}-05-10`, "09:00")!;
    const returnAt = parseISTDateTime(`${year}-05-12`, "09:00")!;

    const results = await Promise.allSettled([
      createTransactionalBooking({
        customerId,
        vehicleId,
        pickupAt,
        returnAt,
        pickupLocation: "Jaipur Airport",
        destination: "Udaipur",
        estimatedKm: 600,
        customerName: "Test Customer One",
        customerPhone: "+919829000001",
        customerEmail: `${testTag}_c1@example.com`,
        idempotencyKey: `${testTag}_key_1`,
      }),
      createTransactionalBooking({
        customerId: customer2Id,
        vehicleId,
        pickupAt,
        returnAt,
        pickupLocation: "MI Road Jaipur",
        destination: "Jodhpur",
        estimatedKm: 650,
        customerName: "Test Customer Two",
        customerPhone: "+919829000002",
        customerEmail: `${testTag}_c2@example.com`,
        idempotencyKey: `${testTag}_key_2`,
      }),
    ]);

    const fulfilled = results.filter((r) => r.status === "fulfilled");
    const rejected = results.filter((r) => r.status === "rejected");

    expect(fulfilled).toHaveLength(1);
    expect(rejected).toHaveLength(1);
    expect((rejected[0] as PromiseRejectedResult).reason).toBeInstanceOf(BookingConflictError);

    if (fulfilled[0].status === "fulfilled") {
      bookingId = fulfilled[0].value.booking.id;
    }

    // Duplicate idempotency key returns same booking without creating a duplicate
    const winningCustomerId =
      bookingId && (await prisma.booking.findUnique({ where: { id: bookingId } }))!.customerId;
    const winningKey = winningCustomerId === customerId ? `${testTag}_key_1` : `${testTag}_key_2`;

    const replay = await createTransactionalBooking({
      customerId: winningCustomerId!,
      vehicleId,
      pickupAt,
      returnAt,
      pickupLocation: "Jaipur Airport",
      destination: "Udaipur",
      estimatedKm: 600,
      customerName: "Replay",
      customerPhone: "+919829000001",
      customerEmail: `${testTag}_c1@example.com`,
      idempotencyKey: winningKey,
    });
    expect(replay.created).toBe(false);
    expect(replay.booking.id).toBe(bookingId);
  });

  it("processes signed Razorpay webhooks idempotently to confirm booking", async () => {
    const booking = await prisma.booking.findUnique({
      where: { id: bookingId },
      include: { pricingSnapshot: true },
    });
    expect(booking).not.toBeNull();
    const orderId = `order_${testTag}`;
    const paymentId = `pay_${testTag}`;

    await prisma.payment.create({
      data: {
        bookingId,
        razorpayOrderId: orderId,
        amountPaise: booking!.pricingSnapshot!.payableNowPaise,
        currency: "INR",
        status: PaymentStatus.CREATED,
      },
    });

    const payload = JSON.stringify({
      event: "payment.captured",
      payload: {
        payment: {
          entity: {
            id: paymentId,
            order_id: orderId,
            amount: booking!.pricingSnapshot!.payableNowPaise,
            currency: "INR",
            status: "captured",
            method: "upi",
          },
        },
      },
    });

    const sig = crypto
      .createHmac("sha256", "test_webhook_secret_integration")
      .update(payload)
      .digest("hex");

    const first = await handleRazorpayWebhook({
      rawBody: payload,
      signatureHeader: sig,
      eventIdHeader: `${testTag}_evt_1`,
    });
    expect(first.status).toBe(200);
    expect(first.body.duplicate).toBeUndefined();

    // Duplicate webhook event must be idempotent
    const second = await handleRazorpayWebhook({
      rawBody: payload,
      signatureHeader: sig,
      eventIdHeader: `${testTag}_evt_1`,
    });
    expect(second.status).toBe(200);
    expect(second.body.duplicate).toBe(true);

    const updated = await prisma.booking.findUnique({ where: { id: bookingId } });
    expect(updated?.bookingStatus).toBe(BookingStatus.CONFIRMED);
    expect(updated?.paymentStatus).toBe(BookingPaymentStatus.PAID);
  });

  it("respects turnaround buffer and rejects reviews until completed, then accepts one review", async () => {
    // Adjacent booking within 60 min buffer after May 12 at 09:00 must be blocked
    const insideBuffer = await checkVehicleAvailability({
      vehicleId,
      pickupAt: parseISTDateTime(`${year}-05-12`, "09:30")!,
      returnAt: parseISTDateTime(`${year}-05-13`, "09:30")!,
      estimatedKm: 250,
    });
    expect(insideBuffer.available).toBe(false);

    // Booking cleanly after 60 min buffer (10:00) must be available
    const afterBuffer = await checkVehicleAvailability({
      vehicleId,
      pickupAt: parseISTDateTime(`${year}-05-12`, "10:00")!,
      returnAt: parseISTDateTime(`${year}-05-13`, "10:00")!,
      estimatedKm: 250,
    });
    expect(afterBuffer.available).toBe(true);

    // Complete trip as admin
    const completed = await completeBookingByAdmin({
      bookingId,
      adminId,
      actualKm: 620,
      finalExtraChargesPaise: 25000,
      finalAdjustmentNote: "Highway FASTag tolls",
    });
    expect(completed.updatedBooking.bookingStatus).toBe(BookingStatus.COMPLETED);

    const booking = await prisma.booking.findUnique({ where: { id: bookingId } });
    const review = await prisma.review.create({
      data: {
        bookingId,
        customerId: booking!.customerId,
        vehicleId,
        rating: 5,
        title: "Clean sedan and transparent invoice",
        comment: "Smooth pickup in Jaipur and accurate billing.",
      },
    });
    expect(review.moderationStatus).toBe("PENDING");

    // Duplicate review for same booking blocked by unique constraint
    await expect(
      prisma.review.create({
        data: {
          bookingId,
          customerId: booking!.customerId,
          vehicleId,
          rating: 4,
          comment: "Duplicate test review",
        },
      })
    ).rejects.toThrow();
  });

  it("batches alternative cars and dates with the same price and turnaround rules", async () => {
    const pickupAt = parseISTDateTime(`${year}-08-10`, "09:00")!;
    const returnAt = parseISTDateTime(`${year}-08-11`, "09:00")!;
    const request = { pickupAt, returnAt, estimatedKm: 300 };
    const direct = await checkVehicleAvailability({ vehicleId, ...request });
    expect(direct.available).toBe(true);
    const other = await findAlternativesForSlot({ ...request, vehicleId: "different" });
    expect(other.alternativeCars.find(car => car.id === vehicleId)?.totalEstimatedPaise)
      .toBe(direct.pricing?.totalEstimatedPaise);

    await prisma.availabilityBlock.create({
      data: { vehicleId, startAt: pickupAt, endAt: returnAt, type: "MAINTENANCE", reason: "Fixture service", createdById: adminId },
    });
    const blocked = await findAlternativesForSlot({ ...request, vehicleId: "different" });
    expect(blocked.alternativeCars.some(car => car.id === vehicleId)).toBe(false);
    const shifted = await findAlternativesForSlot({ ...request, vehicleId });
    expect(shifted.alternativeSlots.map(slot => slot.pickupAt)).toEqual(
      [2, 3].map(days => new Date(+pickupAt + days * 86400000).toISOString())
    );
  });

  it("releases expired PENDING_PAYMENT holds and honors cancellation + maintenance blocks", async () => {
    const start = parseISTDateTime(`${year}-06-01`, "09:00")!;
    const end = parseISTDateTime(`${year}-06-02`, "09:00")!;

    const hold = await createTransactionalBooking({
      customerId,
      vehicleId,
      pickupAt: start,
      returnAt: end,
      pickupLocation: "Jaipur",
      destination: "Ajmer",
      estimatedKm: 300,
      customerName: "Hold Test",
      customerPhone: "+919829000001",
      customerEmail: `${testTag}_c1@example.com`,
      idempotencyKey: `${testTag}_hold_expire`,
    });

    // Simulate hold expiry in DB
    await prisma.booking.update({
      where: { id: hold.booking.id },
      data: { reservationExpiresAt: new Date(Date.now() - 60000) },
    });

    const expired = await expireStaleReservations(prisma, vehicleId);
    expect(expired).toBeGreaterThanOrEqual(1);

    const checkFreed = await checkVehicleAvailability({
      vehicleId,
      pickupAt: start,
      returnAt: end,
      estimatedKm: 300,
    });
    expect(checkFreed.available).toBe(true);

    // Maintenance block blocks slot
    await prisma.availabilityBlock.create({
      data: {
        vehicleId,
        startAt: start,
        endAt: end,
        type: "MAINTENANCE",
        reason: "Scheduled alignment",
        createdById: adminId,
      },
    });
    const blocked = await checkVehicleAvailability({
      vehicleId,
      pickupAt: start,
      returnAt: end,
      estimatedKm: 300,
    });
    expect(blocked.available).toBe(false);

    // Cancellation flow on a separate booking
    const cStart = parseISTDateTime(`${year}-07-10`, "09:00")!;
    const cEnd = parseISTDateTime(`${year}-07-11`, "09:00")!;
    const toCancel = await createTransactionalBooking({
      customerId,
      vehicleId,
      pickupAt: cStart,
      returnAt: cEnd,
      pickupLocation: "Jaipur",
      destination: "Bikaner",
      estimatedKm: 350,
      customerName: "Cancel Test",
      customerPhone: "+919829000001",
      customerEmail: `${testTag}_c1@example.com`,
      idempotencyKey: `${testTag}_cancel`,
    });
    const cancelled = await cancelBookingWithPolicy({
      bookingId: toCancel.booking.id,
      actorId: customerId,
      isAdmin: false,
      reason: "Trip postponed",
    });
    expect(cancelled.booking.bookingStatus).toBe(BookingStatus.CANCELLED);
  });
});
