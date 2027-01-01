import { describe, expect, it } from "vitest";
import {
  calculateCancellationRefund,
  calculateFinalTripTotalPaise,
  calculateRentalQuote,
} from "@/lib/pricing";
import { formatDateIST, formatINRPaise, parseISTDateTime } from "@/lib/format";

describe("Format & IST Timezone Helpers", () => {
  it("formats INR paise accurately without floating point drift", () => {
    expect(formatINRPaise(1500)).toBe("₹15");
    expect(formatINRPaise(1125000)).toBe("₹11,250");
    expect(formatINRPaise(1550)).toBe("₹15.50");
  });

  it("parses DD-MM-YYYY and YYYY-MM-DD in Asia/Kolkata and formats DD-MM-YYYY", () => {
    const dt1 = parseISTDateTime("15-01-2027", "09:30");
    const dt2 = parseISTDateTime("2027-01-15", "09:30");
    expect(dt1).not.toBeNull();
    expect(dt2).not.toBeNull();
    expect(dt1?.getTime()).toBe(dt2?.getTime());
    expect(formatDateIST(dt1!)).toBe("15-01-2027");
  });

  it("rejects impossible calendar dates like Feb 30", () => {
    expect(parseISTDateTime("2027-02-30", "10:00")).toBeNull();
  });
});

describe("Server-Side Pricing Engine", () => {
  const sampleVehicle = {
    perKmRatePaise: 1500, // ₹15/km
    dailyRentalRatePaise: 375000, // ₹3,750/day
    minRentalDays: 1,
    minDailyKm: 250,
    extraKmRatePaise: 1500,
    driverAllowancePaise: 40000, // ₹400/day
    estimatedTollPerDayPaise: 0,
    estimatedParkingPerDayPaise: 0,
    securityDepositPaise: 0,
    tollPolicy: "Actuals",
    parkingPolicy: "Actuals",
  };

  const samplePolicy = {
    taxRateBps: 500, // 5%
    advancePaymentPercent: 100,
    bufferMinutesBetweenBookings: 60,
    freeCancellationHours: 24,
    partialRefundHours: 6,
    partialRefundPercent: 50,
    noRefundWithinHours: 6,
  };

  it("matches the prompt calculation example: 600 km, 3 days, ₹15/km, 250 min km/day", () => {
    const pickupAt = parseISTDateTime("2027-02-10", "08:00")!;
    const returnAt = parseISTDateTime("2027-02-13", "08:00")!; // exactly 3 days

    const quote = calculateRentalQuote({
      vehicle: sampleVehicle,
      policy: samplePolicy,
      pickupAt,
      returnAt,
      estimatedKm: 600,
    });

    expect(quote.billedDays).toBe(3);
    expect(quote.chargeableKm).toBe(750); // max(600, 3 * 250)
    expect(quote.baseFarePaise).toBe(1125000); // 750 * ₹15 = ₹11,250
    expect(quote.driverAllowanceTotalPaise).toBe(120000); // 3 * ₹400 = ₹1,200
    expect(quote.subtotalPaise).toBe(1245000); // ₹12,450
    expect(quote.taxPaise).toBe(62250); // 5% of 12,450 = ₹622.50
    expect(quote.totalEstimatedPaise).toBe(1307250); // ₹13,072.50
    expect(quote.payableNowPaise).toBe(1307250);
  });

  it("uses actual estimated km when it exceeds daily minimum km", () => {
    const pickupAt = parseISTDateTime("2027-02-10", "08:00")!;
    const returnAt = parseISTDateTime("2027-02-12", "08:00")!; // 2 days -> min 500 km

    const quote = calculateRentalQuote({
      vehicle: sampleVehicle,
      policy: samplePolicy,
      pickupAt,
      returnAt,
      estimatedKm: 700,
    });

    expect(quote.chargeableKm).toBe(700);
    expect(quote.baseFarePaise).toBe(1050000);
  });

  it("computes extra km and extra charges at trip completion", () => {
    const final = calculateFinalTripTotalPaise({
      snapshot: {
        billedDays: 2,
        minDailyKm: 250,
        perKmRatePaise: 1500,
        dailyRentalRatePaise: 375000,
        extraKmRatePaise: 1800,
        driverAllowancePerDayPaise: 40000,
        taxRateBps: 500,
        chargeableKm: 500,
      },
      actualKm: 560, // 60 extra km
      finalExtraChargesPaise: 50000, // ₹500 toll/parking
    });

    // Base: 500*1500 = 750000 + 60*1800 = 108000 => 858000
    // Driver: 80000, Extras: 50000 => Subtotal = 988000, Tax 5% = 49400 => 1037400
    expect(final.extraKmCount).toBe(60);
    expect(final.extraKmChargePaise).toBe(108000);
    expect(final.finalTotalPaise).toBe(1037400);
  });

  it("applies configured cancellation refund tiers accurately", () => {
    const pickupAt = parseISTDateTime("2027-03-10", "10:00")!;
    const paid = 1000000;

    // 30 hours prior -> 100%
    const full = calculateCancellationRefund({
      paidAmountPaise: paid,
      pickupAt,
      cancelledAt: new Date(pickupAt.getTime() - 30 * 3600 * 1000),
      cancelledByAdmin: false,
      policy: samplePolicy,
    });
    expect(full.refundEligiblePaise).toBe(1000000);

    // 10 hours prior -> 50%
    const half = calculateCancellationRefund({
      paidAmountPaise: paid,
      pickupAt,
      cancelledAt: new Date(pickupAt.getTime() - 10 * 3600 * 1000),
      cancelledByAdmin: false,
      policy: samplePolicy,
    });
    expect(half.refundEligiblePaise).toBe(500000);

    // 2 hours prior -> 0%
    const none = calculateCancellationRefund({
      paidAmountPaise: paid,
      pickupAt,
      cancelledAt: new Date(pickupAt.getTime() - 2 * 3600 * 1000),
      cancelledByAdmin: false,
      policy: samplePolicy,
    });
    expect(none.refundEligiblePaise).toBe(0);
  });
});
