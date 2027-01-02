export interface PricingVehicleInput {
  perKmRatePaise: number;
  dailyRentalRatePaise: number;
  minRentalDays: number;
  minDailyKm: number;
  extraKmRatePaise: number;
  driverAllowancePaise: number;
  estimatedTollPerDayPaise: number;
  estimatedParkingPerDayPaise: number;
  securityDepositPaise: number;
  tollPolicy: string;
  parkingPolicy: string;
}

export interface PricingPolicyInput {
  taxRateBps: number;
  advancePaymentPercent: number;
  bufferMinutesBetweenBookings: number;
  freeCancellationHours: number;
  partialRefundHours: number;
  partialRefundPercent: number;
  noRefundWithinHours: number;
}

export interface PricingCalculationInput {
  vehicle: PricingVehicleInput;
  policy: PricingPolicyInput;
  pickupAt: Date;
  returnAt: Date;
  estimatedKm: number;
}

export interface PricingBreakdown {
  durationHours: number;
  billedDays: number;
  estimatedKm: number;
  chargeableKm: number;
  kmBaseFarePaise: number;
  dailyFloorFarePaise: number;
  baseFarePaise: number;
  driverAllowanceTotalPaise: number;
  estimatedTollPaise: number;
  estimatedParkingPaise: number;
  subtotalPaise: number;
  taxRateBps: number;
  taxPaise: number;
  totalEstimatedPaise: number;
  advancePaymentPercent: number;
  advanceRentalPaise: number;
  securityDepositPaise: number;
  payableNowPaise: number;
  remainingBalancePaise: number;
  perKmRatePaise: number;
  dailyRentalRatePaise: number;
  minRentalDays: number;
  minDailyKm: number;
  extraKmRatePaise: number;
  driverAllowancePerDayPaise: number;
  bufferMinutesApplied: number;
  tollPolicy: string;
  parkingPolicy: string;
  currency: "INR";
}

const MS_PER_HOUR = 60 * 60 * 1000;
const MS_PER_DAY = 24 * MS_PER_HOUR;

export function calculateRentalQuote(input: PricingCalculationInput): PricingBreakdown {
  const { vehicle, policy, pickupAt, returnAt, estimatedKm } = input;

  const durationMs = returnAt.getTime() - pickupAt.getTime();
  if (!Number.isFinite(durationMs) || durationMs <= 0) {
    throw new Error("Return date and time must be after pickup date and time.");
  }
  if (durationMs > 365 * MS_PER_DAY) throw new Error("Rental cannot exceed 365 days.");
  if (!Number.isInteger(estimatedKm) || estimatedKm < 10 || estimatedKm > 50000) {
    throw new Error("Enter a whole distance between 10 and 50000 km.");
  }

  const durationHours = Math.max(1, Math.ceil(durationMs / MS_PER_HOUR));
  const calendarBlocks = Math.max(1, Math.ceil(durationMs / MS_PER_DAY));
  const billedDays = Math.max(vehicle.minRentalDays, calendarBlocks);

  const minimumKmForDuration = billedDays * vehicle.minDailyKm;
  const chargeableKm = Math.max(estimatedKm, minimumKmForDuration);

  const kmBaseFarePaise = chargeableKm * vehicle.perKmRatePaise;
  const dailyFloorFarePaise = billedDays * vehicle.dailyRentalRatePaise;
  const baseFarePaise = Math.max(kmBaseFarePaise, dailyFloorFarePaise);

  const driverAllowanceTotalPaise = billedDays * vehicle.driverAllowancePaise;
  const estimatedTollPaise = billedDays * vehicle.estimatedTollPerDayPaise;
  const estimatedParkingPaise = billedDays * vehicle.estimatedParkingPerDayPaise;

  const subtotalPaise =
    baseFarePaise + driverAllowanceTotalPaise + estimatedTollPaise + estimatedParkingPaise;

  const taxPaise = Math.round((subtotalPaise * policy.taxRateBps) / 10000);
  const totalEstimatedPaise = subtotalPaise + taxPaise;

  const clampedAdvancePercent = Math.min(100, Math.max(1, policy.advancePaymentPercent));
  const advanceRentalPaise =
    clampedAdvancePercent === 100
      ? totalEstimatedPaise
      : Math.round((totalEstimatedPaise * clampedAdvancePercent) / 100);

  const payableNowPaise = advanceRentalPaise + vehicle.securityDepositPaise;
  const remainingBalancePaise = Math.max(0, totalEstimatedPaise - advanceRentalPaise);

  return {
    durationHours,
    billedDays,
    estimatedKm,
    chargeableKm,
    kmBaseFarePaise,
    dailyFloorFarePaise,
    baseFarePaise,
    driverAllowanceTotalPaise,
    estimatedTollPaise,
    estimatedParkingPaise,
    subtotalPaise,
    taxRateBps: policy.taxRateBps,
    taxPaise,
    totalEstimatedPaise,
    advancePaymentPercent: clampedAdvancePercent,
    advanceRentalPaise,
    securityDepositPaise: vehicle.securityDepositPaise,
    payableNowPaise,
    remainingBalancePaise,
    perKmRatePaise: vehicle.perKmRatePaise,
    dailyRentalRatePaise: vehicle.dailyRentalRatePaise,
    minRentalDays: vehicle.minRentalDays,
    minDailyKm: vehicle.minDailyKm,
    extraKmRatePaise: vehicle.extraKmRatePaise,
    driverAllowancePerDayPaise: vehicle.driverAllowancePaise,
    bufferMinutesApplied: policy.bufferMinutesBetweenBookings,
    tollPolicy: vehicle.tollPolicy,
    parkingPolicy: vehicle.parkingPolicy,
    currency: "INR",
  };
}

export function calculateFinalTripTotalPaise(params: {
  snapshot: {
    billedDays: number;
    minDailyKm: number;
    perKmRatePaise: number;
    dailyRentalRatePaise: number;
    extraKmRatePaise: number;
    driverAllowancePerDayPaise: number;
    taxRateBps: number;
    chargeableKm: number;
  };
  actualKm: number;
  finalExtraChargesPaise: number;
}): {
  finalBaseFarePaise: number;
  extraKmCount: number;
  extraKmChargePaise: number;
  finalSubtotalPaise: number;
  finalTaxPaise: number;
  finalTotalPaise: number;
} {
  const { snapshot, actualKm, finalExtraChargesPaise } = params;
  const minimumKm = snapshot.billedDays * snapshot.minDailyKm;
  const coveredKm = Math.max(minimumKm, snapshot.chargeableKm);
  const extraKmCount = Math.max(0, actualKm - coveredKm);
  const extraKmChargePaise = extraKmCount * snapshot.extraKmRatePaise;

  const baseKmFare = coveredKm * snapshot.perKmRatePaise;
  const dailyFloor = snapshot.billedDays * snapshot.dailyRentalRatePaise;
  const finalBaseFarePaise = Math.max(baseKmFare, dailyFloor) + extraKmChargePaise;

  const driverTotal = snapshot.billedDays * snapshot.driverAllowancePerDayPaise;
  const finalSubtotalPaise = finalBaseFarePaise + driverTotal + Math.max(0, finalExtraChargesPaise);
  const finalTaxPaise = Math.round((finalSubtotalPaise * snapshot.taxRateBps) / 10000);
  const finalTotalPaise = finalSubtotalPaise + finalTaxPaise;

  return {
    finalBaseFarePaise,
    extraKmCount,
    extraKmChargePaise,
    finalSubtotalPaise,
    finalTaxPaise,
    finalTotalPaise,
  };
}

export function calculateCancellationRefund(params: {
  paidAmountPaise: number;
  pickupAt: Date;
  cancelledAt: Date;
  cancelledByAdmin: boolean;
  policy: Pick<
    PricingPolicyInput,
    "freeCancellationHours" | "partialRefundHours" | "partialRefundPercent" | "noRefundWithinHours"
  >;
}): {
  refundPercent: number;
  refundEligiblePaise: number;
  tierLabel: string;
} {
  const { paidAmountPaise, pickupAt, cancelledAt, cancelledByAdmin, policy } = params;
  if (paidAmountPaise <= 0) {
    return { refundPercent: 0, refundEligiblePaise: 0, tierLabel: "No payment captured" };
  }

  if (cancelledByAdmin) {
    return {
      refundPercent: 100,
      refundEligiblePaise: paidAmountPaise,
      tierLabel: "100% refund (cancelled by operator)",
    };
  }

  const hoursUntilPickup = (pickupAt.getTime() - cancelledAt.getTime()) / MS_PER_HOUR;

  if (hoursUntilPickup >= policy.freeCancellationHours) {
    return {
      refundPercent: 100,
      refundEligiblePaise: paidAmountPaise,
      tierLabel: `Full refund (>= ${policy.freeCancellationHours}h before pickup)`,
    };
  }

  if (hoursUntilPickup >= policy.partialRefundHours) {
    const refundEligiblePaise = Math.round((paidAmountPaise * policy.partialRefundPercent) / 100);
    return {
      refundPercent: policy.partialRefundPercent,
      refundEligiblePaise,
      tierLabel: `${policy.partialRefundPercent}% refund (${policy.partialRefundHours}h–${policy.freeCancellationHours}h before pickup)`,
    };
  }

  return {
    refundPercent: 0,
    refundEligiblePaise: 0,
    tierLabel: `No refund (< ${policy.noRefundWithinHours}h before pickup)`,
  };
}
