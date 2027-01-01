"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { formatDateIST, formatDateTimeIST, formatINRPaise } from "@/lib/format";
import type { PricingBreakdown } from "@/lib/pricing";
import { RazorpayCheckoutButton } from "@/components/RazorpayCheckoutButton";
import { VehicleVisual } from "@/components/VehicleVisual";

export interface BookableVehicle {
  id: string;
  slug: string;
  name: string;
  brand: string;
  model: string;
  manufacturingYear: number;
  category: string;
  seatingCapacity: number;
  luggageCapacity: number;
  hasAc: boolean;
  transmission: string;
  fuelType: string;
  mainImageUrl: string | null;
  mainImageAlt: string | null;
  perKmRatePaise: number;
  dailyRentalRatePaise: number;
  minRentalDays: number;
  minDailyKm: number;
  driverAllowancePaise: number;
  isAvailable: boolean;
  isSampleData: boolean;
}

interface AlternativeCar {
  id: string;
  slug: string;
  name: string;
  category: string;
  seatingCapacity: number;
  luggageCapacity: number;
  perKmRatePaise: number;
  totalEstimatedPaise: number;
}

interface AlternativeSlot {
  pickupAt: string;
  returnAt: string;
}

interface BookingWizardProps {
  vehicles: BookableVehicle[];
  initialVehicleSlug?: string;
  defaultPickupDate: string;
  defaultReturnDate: string;
  currentUser: {
    id: string;
    fullName: string;
    email: string;
    phone: string | null;
  } | null;
  gatewayConfigured: boolean;
  gatewayMode: string;
  holdMinutes: number;
}

export function BookingWizard({
  vehicles,
  initialVehicleSlug,
  defaultPickupDate,
  defaultReturnDate,
  currentUser,
  gatewayConfigured,
  gatewayMode,
  holdMinutes,
}: BookingWizardProps) {
  const initialSelected =
    vehicles.find((v) => v.slug === initialVehicleSlug && v.isAvailable) ??
    vehicles.find((v) => v.isAvailable) ??
    vehicles[0];

  const [step, setStep] = useState<1 | 2 | 3 | 4 | 5 | 6>(1);
  const [selectedVehicleId, setSelectedVehicleId] = useState<string>(initialSelected?.id || "");
  const [pickupLocation, setPickupLocation] = useState("Jaipur Airport / City Pickup");
  const [destination, setDestination] = useState("");
  const [pickupDate, setPickupDate] = useState(defaultPickupDate);
  const [pickupTime, setPickupTime] = useState("09:00");
  const [returnDate, setReturnDate] = useState(defaultReturnDate);
  const [returnTime, setReturnTime] = useState("21:00");
  const [estimatedKm, setEstimatedKm] = useState("300");

  // Availability result
  const [checkingAvail, setCheckingAvail] = useState(false);
  const [availError, setAvailError] = useState<string | null>(null);
  const [availResult, setAvailResult] = useState<{
    available: boolean;
    reason?: string;
    pricing: PricingBreakdown | null;
    alternativeCars?: AlternativeCar[];
    alternativeSlots?: AlternativeSlot[];
  } | null>(null);

  // Customer & Inline Auth State
  const [user, setUser] = useState(currentUser);
  const [authMode, setAuthMode] = useState<"register" | "login">("register");
  const [authPassword, setAuthPassword] = useState("");
  const [authBusy, setAuthBusy] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  const [customerName, setCustomerName] = useState(currentUser?.fullName || "");
  const [customerPhone, setCustomerPhone] = useState(currentUser?.phone || "");
  const [customerEmail, setCustomerEmail] = useState(currentUser?.email || "");
  const [customerNotes, setCustomerNotes] = useState("");

  // Booking creation & payment state
  const [idempotencyKey, setIdempotencyKey] = useState(() =>
    typeof crypto !== "undefined" && "randomUUID" in crypto
      ? crypto.randomUUID()
      : `${Date.now()}-${Math.random()}`
  );
  const [creatingBooking, setCreatingBooking] = useState(false);
  const [bookingError, setBookingError] = useState<string | null>(null);
  const [createdBooking, setCreatedBooking] = useState<{
    id: string;
    bookingReference: string;
    reservationExpiresAt: string | null;
    pricingSnapshot: PricingBreakdown;
  } | null>(null);

  const selectedVehicle = useMemo(
    () => vehicles.find((v) => v.id === selectedVehicleId) || vehicles[0],
    [vehicles, selectedVehicleId]
  );

  function resetAvailabilityAndKey() {
    setAvailResult(null);
    setAvailError(null);
    setCreatedBooking(null);
    if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
      setIdempotencyKey(crypto.randomUUID());
    }
  }

  async function runAvailabilityCheck(overrideVehicleId?: string) {
    const vid = overrideVehicleId || selectedVehicleId;
    if (!vid) return;

    setCheckingAvail(true);
    setAvailError(null);
    try {
      const res = await fetch("/api/availability", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          vehicleId: vid,
          pickupDate,
          pickupTime,
          returnDate,
          returnTime,
          estimatedKm: Number.parseInt(estimatedKm, 10) || 250,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setAvailError(data.error || "Unable to verify vehicle availability.");
        return;
      }
      setAvailResult(data);
      setStep(3);
    } catch {
      setAvailError("Network error while checking availability.");
    } finally {
      setCheckingAvail(false);
    }
  }

  async function handleInlineAuth(e: React.FormEvent) {
    e.preventDefault();
    setAuthError(null);
    setAuthBusy(true);
    try {
      const endpoint = authMode === "register" ? "/api/auth/register" : "/api/auth/login";
      const payload =
        authMode === "register"
          ? {
              fullName: customerName,
              email: customerEmail,
              phone: customerPhone,
              password: authPassword,
            }
          : {
              email: customerEmail,
              password: authPassword,
              portal: "customer",
            };

      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        setAuthError(data.error || "Authentication failed.");
        return;
      }
      setUser(data.user);
      setCustomerName(data.user.fullName || customerName);
      setCustomerEmail(data.user.email || customerEmail);
      setCustomerPhone(data.user.phone || customerPhone);
      setStep(5);
    } catch {
      setAuthError("Network error during authentication.");
    } finally {
      setAuthBusy(false);
    }
  }

  async function handleReserveBooking() {
    if (!user) {
      setBookingError("Please sign in or complete customer registration in Step 4.");
      setStep(4);
      return;
    }

    setBookingError(null);
    setCreatingBooking(true);
    try {
      const res = await fetch("/api/bookings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          vehicleId: selectedVehicleId,
          pickupDate,
          pickupTime,
          returnDate,
          returnTime,
          estimatedKm: Number.parseInt(estimatedKm, 10),
          pickupLocation,
          destination,
          customerName,
          customerPhone,
          customerEmail,
          customerNotes,
          idempotencyKey,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setBookingError(data.error || "Unable to reserve this slot.");
        return;
      }

      setCreatedBooking({
        id: data.booking.id,
        bookingReference: data.booking.bookingReference,
        reservationExpiresAt: data.booking.reservationExpiresAt,
        pricingSnapshot: data.booking.pricingSnapshot,
      });
      setStep(6);
    } catch {
      setBookingError("Network error while creating reservation.");
    } finally {
      setCreatingBooking(false);
    }
  }

  const stepsMeta = [
    { num: 1, title: "Select Car" },
    { num: 2, title: "Journey" },
    { num: 3, title: "Availability" },
    { num: 4, title: "Passenger" },
    { num: 5, title: "Fare Review" },
    { num: 6, title: "Payment" },
  ] as const;

  return (
    <div className="space-y-8">
      {/* Compact Accessible Progress Bar */}
      <nav aria-label="Booking Steps" className="border border-[#DFD8C8] bg-white p-3 sm:p-4">
        <ol className="grid grid-cols-3 gap-2 sm:grid-cols-6">
          {stepsMeta.map((s) => {
            const active = step === s.num;
            const completed = step > s.num;
            return (
              <li
                key={s.num}
                className={`border px-2.5 py-2 text-center text-xs ${
                  active
                    ? "border-[#0A1628] bg-[#0A1628] text-[#FAF8F4] font-semibold"
                    : completed
                      ? "border-[#0E5E6F] bg-[#F2EDE3] text-[#0E5E6F] font-medium"
                      : "border-[#EFEAE0] text-[#435063]"
                }`}
              >
                <span className="block text-[10px] uppercase tracking-wider opacity-80">
                  Step {s.num}
                </span>
                <span className="block truncate">{s.title}</span>
              </li>
            );
          })}
        </ol>
      </nav>

      {/* STEP 1: SELECT VEHICLE */}
      {step === 1 && (
        <section className="space-y-6">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <h2 className="font-editorial text-2xl sm:text-3xl font-medium text-[#0A1628]">
                Step 1 · Select Your Car
              </h2>
              <p className="mt-1 text-sm text-[#435063]">
                Choose one of our private full-car rentals operating from Jaipur.
              </p>
            </div>
            <button
              type="button"
              disabled={!selectedVehicle}
              onClick={() => setStep(2)}
              className="bg-[#0A1628] px-6 py-3 text-xs font-semibold uppercase tracking-[0.14em] text-[#FAF8F4] hover:bg-[#132540] disabled:opacity-50"
            >
              Continue to Journey Details
            </button>
          </div>

          <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
            {vehicles.map((v) => {
              const isSelected = v.id === selectedVehicleId;
              return (
                <div
                  key={v.id}
                  className={`border bg-white transition-colors ${
                    isSelected ? "border-[#0A1628] ring-1 ring-[#0A1628]" : "border-[#DFD8C8]"
                  }`}
                >
                  <VehicleVisual
                    src={v.mainImageUrl}
                    alt={v.mainImageAlt || v.name}
                    vehicleName={v.name}
                    brand={v.brand}
                    categoryLabel={v.category}
                    isSampleData={v.isSampleData}
                    className="aspect-[16/9]"
                  />
                  <div className="p-5 space-y-3">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="text-[11px] uppercase tracking-wider text-[#0E5E6F] font-semibold">
                          {v.brand} · {v.manufacturingYear}
                        </p>
                        <h3 className="font-editorial text-xl font-semibold text-[#0A1628]">
                          {v.name}
                        </h3>
                      </div>
                      <span className="tabular-nums text-sm font-semibold text-[#0A1628]">
                        {formatINRPaise(v.perKmRatePaise)}/km
                      </span>
                    </div>
                    <p className="text-xs text-[#435063]">
                      {v.seatingCapacity} Seats · {v.luggageCapacity} Suitcases ·{" "}
                      {v.hasAc ? "AC" : "Non-AC"} · Min {v.minDailyKm} km/day
                    </p>
                    <button
                      type="button"
                      disabled={!v.isAvailable}
                      onClick={() => {
                        setSelectedVehicleId(v.id);
                        resetAvailabilityAndKey();
                        setStep(2);
                      }}
                      className={`w-full py-2.5 text-xs font-semibold uppercase tracking-[0.14em] ${
                        !v.isAvailable
                          ? "border border-[#CFC6B4] text-[#9CA3AF] cursor-not-allowed"
                          : isSelected
                            ? "bg-[#0E5E6F] text-[#FAF8F4]"
                            : "bg-[#0A1628] text-[#FAF8F4] hover:bg-[#132540]"
                      }`}
                    >
                      {!v.isAvailable
                        ? "Currently Paused"
                        : isSelected
                          ? "Selected · Enter Dates"
                          : "Select Vehicle"}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* STEP 2: JOURNEY DETAILS */}
      {step === 2 && selectedVehicle && (
        <section className="grid grid-cols-1 gap-8 lg:grid-cols-12">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              runAvailabilityCheck();
            }}
            className="lg:col-span-8 space-y-5 border border-[#DFD8C8] bg-white p-6 sm:p-8"
          >
            <div className="flex items-center justify-between border-b border-[#EFEAE0] pb-4">
              <div>
                <h2 className="font-editorial text-2xl sm:text-3xl font-medium text-[#0A1628]">
                  Step 2 · Journey Schedule & Route
                </h2>
                <p className="text-xs text-[#435063] mt-1">
                  All dates and pickup/return times are evaluated in IST (Asia/Kolkata).
                </p>
              </div>
              <button
                type="button"
                onClick={() => setStep(1)}
                className="text-xs font-medium text-[#0E5E6F] underline"
              >
                Change Car
              </button>
            </div>

            {availError && (
              <p className="border border-[#991B1B] bg-[#FEE2E2]/40 p-3 text-xs text-[#991B1B]">
                {availError}
              </p>
            )}

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="pickupLocation" className="block text-xs font-semibold uppercase tracking-wider text-[#435063] mb-1">
                  Pickup Location (Jaipur)
                </label>
                <input
                  id="pickupLocation"
                  required
                  value={pickupLocation}
                  onChange={(e) => {
                    setPickupLocation(e.target.value);
                    resetAvailabilityAndKey();
                  }}
                  placeholder="e.g. Jaipur Airport Terminal 2 / MI Road Hotel"
                  className="w-full border border-[#CFC6B4] px-3 py-2.5 text-sm text-[#0A1628]"
                />
              </div>

              <div>
                <label htmlFor="destination" className="block text-xs font-semibold uppercase tracking-wider text-[#435063] mb-1">
                  Destination / Route
                </label>
                <input
                  id="destination"
                  required
                  value={destination}
                  onChange={(e) => {
                    setDestination(e.target.value);
                    resetAvailabilityAndKey();
                  }}
                  placeholder="e.g. Udaipur / Jodhpur / Jaipur Local"
                  className="w-full border border-[#CFC6B4] px-3 py-2.5 text-sm text-[#0A1628]"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="pickupDate" className="block text-xs font-semibold uppercase tracking-wider text-[#435063] mb-1">
                  Pickup Date (IST)
                </label>
                <input
                  id="pickupDate"
                  type="date"
                  required
                  value={pickupDate}
                  onChange={(e) => {
                    setPickupDate(e.target.value);
                    resetAvailabilityAndKey();
                  }}
                  className="w-full border border-[#CFC6B4] px-3 py-2.5 text-sm text-[#0A1628]"
                />
              </div>
              <div>
                <label htmlFor="pickupTime" className="block text-xs font-semibold uppercase tracking-wider text-[#435063] mb-1">
                  Pickup Time (IST)
                </label>
                <input
                  id="pickupTime"
                  type="time"
                  required
                  value={pickupTime}
                  onChange={(e) => {
                    setPickupTime(e.target.value);
                    resetAvailabilityAndKey();
                  }}
                  className="w-full border border-[#CFC6B4] px-3 py-2.5 text-sm text-[#0A1628]"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="returnDate" className="block text-xs font-semibold uppercase tracking-wider text-[#435063] mb-1">
                  Return Date (IST)
                </label>
                <input
                  id="returnDate"
                  type="date"
                  required
                  value={returnDate}
                  onChange={(e) => {
                    setReturnDate(e.target.value);
                    resetAvailabilityAndKey();
                  }}
                  className="w-full border border-[#CFC6B4] px-3 py-2.5 text-sm text-[#0A1628]"
                />
              </div>
              <div>
                <label htmlFor="returnTime" className="block text-xs font-semibold uppercase tracking-wider text-[#435063] mb-1">
                  Return Time (IST)
                </label>
                <input
                  id="returnTime"
                  type="time"
                  required
                  value={returnTime}
                  onChange={(e) => {
                    setReturnTime(e.target.value);
                    resetAvailabilityAndKey();
                  }}
                  className="w-full border border-[#CFC6B4] px-3 py-2.5 text-sm text-[#0A1628]"
                />
              </div>
            </div>

            <div>
              <label htmlFor="estimatedKm" className="block text-xs font-semibold uppercase tracking-wider text-[#435063] mb-1">
                Estimated Total Distance (Kilometres)
              </label>
              <input
                id="estimatedKm"
                type="number"
                min={10}
                max={50000}
                required
                value={estimatedKm}
                onChange={(e) => {
                  setEstimatedKm(e.target.value);
                  resetAvailabilityAndKey();
                }}
                className="w-full border border-[#CFC6B4] px-3 py-2.5 text-sm tabular-nums text-[#0A1628]"
              />
              <p className="mt-1 text-xs text-[#435063]">
                Minimum daily billing for {selectedVehicle.name}: {selectedVehicle.minDailyKm}{" "}
                km/day. Actual odometer reading is reconciled at journey completion.
              </p>
            </div>

            <div className="flex flex-col sm:flex-row gap-3 pt-2">
              <button
                type="button"
                onClick={() => setStep(1)}
                className="border border-[#0A1628] px-5 py-3 text-xs font-semibold uppercase tracking-wider text-[#0A1628]"
              >
                Back
              </button>
              <button
                type="submit"
                disabled={checkingAvail}
                className="flex-1 bg-[#0A1628] py-3 text-xs font-semibold uppercase tracking-[0.16em] text-[#FAF8F4] hover:bg-[#132540] disabled:opacity-50"
              >
                {checkingAvail ? "Checking Availability..." : "Check Availability & Quote"}
              </button>
            </div>
          </form>

          <aside className="lg:col-span-4 border border-[#DFD8C8] bg-[#F2EDE3] p-6 space-y-4 h-fit">
            <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#0E5E6F]">
              Selected Vehicle
            </p>
            <h3 className="font-editorial text-2xl font-semibold text-[#0A1628]">
              {selectedVehicle.name}
            </h3>
            <dl className="space-y-2 text-xs text-[#435063] border-t border-[#DFD8C8] pt-3">
              <div className="flex justify-between">
                <dt>Per-km Rate</dt>
                <dd className="tabular-nums font-semibold text-[#0A1628]">
                  {formatINRPaise(selectedVehicle.perKmRatePaise)}/km
                </dd>
              </div>
              <div className="flex justify-between">
                <dt>Daily Minimum</dt>
                <dd className="tabular-nums font-semibold text-[#0A1628]">
                  {formatINRPaise(selectedVehicle.dailyRentalRatePaise)} ({selectedVehicle.minDailyKm}{" "}
                  km)
                </dd>
              </div>
              <div className="flex justify-between">
                <dt>Driver Allowance</dt>
                <dd className="tabular-nums font-semibold text-[#0A1628]">
                  {formatINRPaise(selectedVehicle.driverAllowancePaise)}/day
                </dd>
              </div>
            </dl>
          </aside>
        </section>
      )}

      {/* STEP 3: AVAILABILITY CHECK & ALTERNATIVES */}
      {step === 3 && availResult && selectedVehicle && (
        <section className="border border-[#DFD8C8] bg-white p-6 sm:p-8 space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#EFEAE0] pb-4">
            <h2 className="font-editorial text-2xl sm:text-3xl font-medium text-[#0A1628]">
              Step 3 · Availability Check
            </h2>
            <button
              type="button"
              onClick={() => setStep(2)}
              className="text-xs font-medium text-[#0E5E6F] underline"
            >
              Edit Journey Dates
            </button>
          </div>

          {availResult.available && availResult.pricing ? (
            <div className="space-y-6">
              <div className="border border-[#0E5E6F] bg-[#F2EDE3] p-5">
                <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#0E5E6F]">
                  Vehicle Confirmed Available
                </p>
                <p className="font-editorial mt-1 text-2xl text-[#0A1628]">
                  {selectedVehicle.name} is open for your schedule
                </p>
                <p className="mt-2 text-sm text-[#435063]">
                  Estimated Total Fare:{" "}
                  <strong className="tabular-nums text-[#0A1628]">
                    {formatINRPaise(availResult.pricing.totalEstimatedPaise)}
                  </strong>{" "}
                  ({availResult.pricing.billedDays} day(s) · {availResult.pricing.chargeableKm}{" "}
                  chargeable km)
                </p>
              </div>

              <div className="flex flex-col sm:flex-row gap-3">
                <button
                  type="button"
                  onClick={() => setStep(2)}
                  className="border border-[#0A1628] px-5 py-3 text-xs font-semibold uppercase tracking-wider text-[#0A1628]"
                >
                  Back
                </button>
                <button
                  type="button"
                  onClick={() => setStep(4)}
                  className="bg-[#0A1628] px-6 py-3 text-xs font-semibold uppercase tracking-[0.16em] text-[#FAF8F4] hover:bg-[#132540]"
                >
                  Continue to Passenger Details
                </button>
              </div>
            </div>
          ) : (
            <div className="space-y-6">
              <div className="border border-[#B45309] bg-[#FEF3C7]/40 p-5">
                <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#92400E]">
                  Selected Slot Unavailable
                </p>
                <p className="mt-1 text-sm text-[#78350F]">{availResult.reason}</p>
              </div>

              {availResult.alternativeCars && availResult.alternativeCars.length > 0 && (
                <div className="space-y-3">
                  <h3 className="font-editorial text-2xl text-[#0A1628]">
                    Available Alternative Cars for the Exact Same Dates
                  </h3>
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                    {availResult.alternativeCars.map((alt) => (
                      <div key={alt.id} className="border border-[#DFD8C8] p-4 space-y-2">
                        <p className="font-editorial text-xl font-semibold text-[#0A1628]">
                          {alt.name}
                        </p>
                        <p className="text-xs text-[#435063]">
                          {alt.seatingCapacity} Seats · {alt.luggageCapacity} Suitcases ·{" "}
                          {formatINRPaise(alt.perKmRatePaise)}/km
                        </p>
                        <p className="tabular-nums text-sm font-semibold text-[#0E5E6F]">
                          Est. Total: {formatINRPaise(alt.totalEstimatedPaise)}
                        </p>
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedVehicleId(alt.id);
                            resetAvailabilityAndKey();
                            runAvailabilityCheck(alt.id);
                          }}
                          className="w-full bg-[#0A1628] py-2 text-xs font-semibold uppercase tracking-wider text-[#FAF8F4]"
                        >
                          Switch to {alt.name}
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {availResult.alternativeSlots && availResult.alternativeSlots.length > 0 && (
                <div className="space-y-3">
                  <h3 className="font-editorial text-2xl text-[#0A1628]">
                    Nearby Open Dates for {selectedVehicle.name}
                  </h3>
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    {availResult.alternativeSlots.map((slot, idx) => (
                      <div
                        key={idx}
                        className="border border-[#DFD8C8] p-4 flex items-center justify-between gap-3"
                      >
                        <div className="text-xs text-[#435063]">
                          <p className="font-semibold text-[#0A1628]">
                            Pickup: {formatDateTimeIST(slot.pickupAt)}
                          </p>
                          <p>Return: {formatDateTimeIST(slot.returnAt)}</p>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            const pDate = new Date(slot.pickupAt);
                            const rDate = new Date(slot.returnAt);
                            const fmt = (d: Date) =>
                              new Intl.DateTimeFormat("en-CA", {
                                timeZone: "Asia/Kolkata",
                                year: "numeric",
                                month: "2-digit",
                                day: "2-digit",
                              }).format(d);
                            setPickupDate(fmt(pDate));
                            setReturnDate(fmt(rDate));
                            setStep(2);
                          }}
                          className="border border-[#0A1628] px-3 py-2 text-xs font-semibold uppercase tracking-wider text-[#0A1628]"
                        >
                          Use Slot
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </section>
      )}

      {/* STEP 4: CUSTOMER DETAILS */}
      {step === 4 && (
        <section className="border border-[#DFD8C8] bg-white p-6 sm:p-8 space-y-6">
          <div className="border-b border-[#EFEAE0] pb-4">
            <h2 className="font-editorial text-2xl sm:text-3xl font-medium text-[#0A1628]">
              Step 4 · Passenger & Contact Details
            </h2>
            <p className="mt-1 text-sm text-[#435063]">
              Chauffeur dispatch details and booking confirmation are sent to these details.
            </p>
          </div>

          {!user ? (
            <form onSubmit={handleInlineAuth} className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3 border border-[#D7BE89] bg-[#F2EDE3] p-4">
                <p className="text-xs sm:text-sm text-[#0A1628]">
                  {authMode === "register"
                    ? "Create your customer account right here to lock and track your booking."
                    : "Sign in with your existing YatraMarg Travels customer account."}
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setAuthMode((m) => (m === "register" ? "login" : "register"));
                    setAuthError(null);
                  }}
                  className="text-xs font-semibold text-[#0E5E6F] underline"
                >
                  {authMode === "register"
                    ? "Already have an account? Sign In"
                    : "New customer? Create Account"}
                </button>
              </div>

              {authError && (
                <p className="border border-[#991B1B] bg-[#FEE2E2]/40 p-3 text-xs text-[#991B1B]">
                  {authError}
                </p>
              )}

              {authMode === "register" && (
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label htmlFor="c-name" className="block text-xs font-semibold uppercase tracking-wider text-[#435063] mb-1">
                      Full Name
                    </label>
                    <input
                      id="c-name"
                      required
                      value={customerName}
                      onChange={(e) => setCustomerName(e.target.value)}
                      className="w-full border border-[#CFC6B4] px-3 py-2.5 text-sm text-[#0A1628]"
                    />
                  </div>
                  <div>
                    <label htmlFor="c-phone" className="block text-xs font-semibold uppercase tracking-wider text-[#435063] mb-1">
                      Mobile Number (India)
                    </label>
                    <input
                      id="c-phone"
                      required
                      placeholder="+91 98290 12345"
                      value={customerPhone}
                      onChange={(e) => setCustomerPhone(e.target.value)}
                      className="w-full border border-[#CFC6B4] px-3 py-2.5 text-sm text-[#0A1628]"
                    />
                  </div>
                </div>
              )}

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="c-email" className="block text-xs font-semibold uppercase tracking-wider text-[#435063] mb-1">
                    Email Address
                  </label>
                  <input
                    id="c-email"
                    type="email"
                    required
                    value={customerEmail}
                    onChange={(e) => setCustomerEmail(e.target.value)}
                    className="w-full border border-[#CFC6B4] px-3 py-2.5 text-sm text-[#0A1628]"
                  />
                </div>
                <div>
                  <label htmlFor="c-pass" className="block text-xs font-semibold uppercase tracking-wider text-[#435063] mb-1">
                    {authMode === "register" ? "Choose Password (min 8 chars)" : "Account Password"}
                  </label>
                  <input
                    id="c-pass"
                    type="password"
                    required
                    minLength={authMode === "register" ? 8 : 1}
                    value={authPassword}
                    onChange={(e) => setAuthPassword(e.target.value)}
                    className="w-full border border-[#CFC6B4] px-3 py-2.5 text-sm text-[#0A1628]"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="c-notes" className="block text-xs font-semibold uppercase tracking-wider text-[#435063] mb-1">
                  Flight / Train / Special Instructions (Optional)
                </label>
                <textarea
                  id="c-notes"
                  rows={2}
                  value={customerNotes}
                  onChange={(e) => setCustomerNotes(e.target.value)}
                  className="w-full border border-[#CFC6B4] px-3 py-2.5 text-sm text-[#0A1628]"
                />
              </div>

              <div className="flex flex-col sm:flex-row gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setStep(3)}
                  className="border border-[#0A1628] px-5 py-3 text-xs font-semibold uppercase tracking-wider text-[#0A1628]"
                >
                  Back
                </button>
                <button
                  type="submit"
                  disabled={authBusy}
                  className="bg-[#0A1628] px-6 py-3 text-xs font-semibold uppercase tracking-[0.16em] text-[#FAF8F4]"
                >
                  {authBusy
                    ? "Authenticating..."
                    : authMode === "register"
                      ? "Create Account & Review Fare"
                      : "Sign In & Review Fare"}
                </button>
              </div>
            </form>
          ) : (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                setStep(5);
              }}
              className="space-y-4"
            >
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div>
                  <label htmlFor="signed-name" className="block text-xs font-semibold uppercase tracking-wider text-[#435063] mb-1">
                    Passenger Full Name
                  </label>
                  <input
                    id="signed-name"
                    required
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    className="w-full border border-[#CFC6B4] px-3 py-2.5 text-sm text-[#0A1628]"
                  />
                </div>
                <div>
                  <label htmlFor="signed-phone" className="block text-xs font-semibold uppercase tracking-wider text-[#435063] mb-1">
                    Mobile Number
                  </label>
                  <input
                    id="signed-phone"
                    required
                    value={customerPhone}
                    onChange={(e) => setCustomerPhone(e.target.value)}
                    className="w-full border border-[#CFC6B4] px-3 py-2.5 text-sm text-[#0A1628]"
                  />
                </div>
                <div>
                  <label htmlFor="signed-email" className="block text-xs font-semibold uppercase tracking-wider text-[#435063] mb-1">
                    Confirmation Email
                  </label>
                  <input
                    id="signed-email"
                    type="email"
                    required
                    value={customerEmail}
                    onChange={(e) => setCustomerEmail(e.target.value)}
                    className="w-full border border-[#CFC6B4] px-3 py-2.5 text-sm text-[#0A1628]"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="signed-notes" className="block text-xs font-semibold uppercase tracking-wider text-[#435063] mb-1">
                  Pickup Notes (Optional)
                </label>
                <textarea
                  id="signed-notes"
                  rows={2}
                  value={customerNotes}
                  onChange={(e) => setCustomerNotes(e.target.value)}
                  className="w-full border border-[#CFC6B4] px-3 py-2.5 text-sm text-[#0A1628]"
                />
              </div>

              <div className="flex flex-col sm:flex-row gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setStep(3)}
                  className="border border-[#0A1628] px-5 py-3 text-xs font-semibold uppercase tracking-wider text-[#0A1628]"
                >
                  Back
                </button>
                <button
                  type="submit"
                  className="bg-[#0A1628] px-6 py-3 text-xs font-semibold uppercase tracking-[0.16em] text-[#FAF8F4]"
                >
                  Review Itemized Fare
                </button>
              </div>
            </form>
          )}
        </section>
      )}

      {/* STEP 5: FARE REVIEW */}
      {step === 5 && availResult?.pricing && selectedVehicle && (
        <section className="border border-[#DFD8C8] bg-white p-6 sm:p-8 space-y-6">
          <div className="border-b border-[#EFEAE0] pb-4">
            <h2 className="font-editorial text-2xl sm:text-3xl font-medium text-[#0A1628]">
              Step 5 · Itemized Fare Review
            </h2>
            <p className="mt-1 text-xs sm:text-sm text-[#435063]">
              Estimated charges below are calculated server-side and locked as a pricing snapshot on
              your booking.
            </p>
          </div>

          {bookingError && (
            <p className="border border-[#991B1B] bg-[#FEE2E2]/40 p-3 text-xs text-[#991B1B]">
              {bookingError}
            </p>
          )}

          <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
            <div className="lg:col-span-6 space-y-3 text-sm">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-[#0E5E6F]">
                Journey Summary
              </h3>
              <dl className="space-y-2 border-t border-[#EFEAE0] pt-3">
                <div className="flex justify-between">
                  <dt className="text-[#435063]">Vehicle</dt>
                  <dd className="font-semibold text-[#0A1628]">{selectedVehicle.name}</dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-[#435063]">Pickup</dt>
                  <dd className="text-right text-[#0A1628]">
                    {formatDateIST(pickupDate)} · {pickupTime} IST
                    <br />
                    <span className="text-xs text-[#435063]">{pickupLocation}</span>
                  </dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-[#435063]">Return & Destination</dt>
                  <dd className="text-right text-[#0A1628]">
                    {formatDateIST(returnDate)} · {returnTime} IST
                    <br />
                    <span className="text-xs text-[#435063]">{destination}</span>
                  </dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-[#435063]">Billed Duration</dt>
                  <dd className="tabular-nums font-medium text-[#0A1628]">
                    {availResult.pricing.billedDays} day(s) ({availResult.pricing.durationHours} hrs)
                  </dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-[#435063]">Distance (Estimated / Chargeable)</dt>
                  <dd className="tabular-nums font-medium text-[#0A1628]">
                    {availResult.pricing.estimatedKm} km / {availResult.pricing.chargeableKm} km
                  </dd>
                </div>
              </dl>
            </div>

            <div className="lg:col-span-6 border border-[#DFD8C8] bg-[#FAF8F4] p-5 space-y-3 text-sm">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-[#0E5E6F]">
                Fare Breakdown (INR)
              </h3>
              <dl className="space-y-2 border-t border-[#DFD8C8] pt-3">
                <div className="flex justify-between">
                  <dt className="text-[#435063]">
                    Base Fare ({availResult.pricing.chargeableKm} km x{" "}
                    {formatINRPaise(availResult.pricing.perKmRatePaise)})
                  </dt>
                  <dd className="tabular-nums font-medium text-[#0A1628]">
                    {formatINRPaise(availResult.pricing.baseFarePaise)}
                  </dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-[#435063]">
                    Driver Allowance ({availResult.pricing.billedDays} x{" "}
                    {formatINRPaise(availResult.pricing.driverAllowancePerDayPaise)})
                  </dt>
                  <dd className="tabular-nums font-medium text-[#0A1628]">
                    {formatINRPaise(availResult.pricing.driverAllowanceTotalPaise)}
                  </dd>
                </div>
                {availResult.pricing.taxPaise > 0 && (
                  <div className="flex justify-between">
                    <dt className="text-[#435063]">
                      Applicable Tax ({availResult.pricing.taxRateBps / 100}%)
                    </dt>
                    <dd className="tabular-nums font-medium text-[#0A1628]">
                      {formatINRPaise(availResult.pricing.taxPaise)}
                    </dd>
                  </div>
                )}
                <div className="flex justify-between border-t border-[#DFD8C8] pt-2 font-semibold text-[#0A1628]">
                  <dt>Total Estimated Trip Fare</dt>
                  <dd className="tabular-nums">
                    {formatINRPaise(availResult.pricing.totalEstimatedPaise)}
                  </dd>
                </div>
                {availResult.pricing.securityDepositPaise > 0 && (
                  <div className="flex justify-between text-xs text-[#435063]">
                    <dt>Refundable Security Deposit</dt>
                    <dd className="tabular-nums">
                      {formatINRPaise(availResult.pricing.securityDepositPaise)}
                    </dd>
                  </div>
                )}
                <div className="flex justify-between border-t border-[#0A1628] pt-2 text-base font-semibold text-[#0E5E6F]">
                  <dt>Amount Payable Now ({availResult.pricing.advancePaymentPercent}%)</dt>
                  <dd className="tabular-nums">
                    {formatINRPaise(availResult.pricing.payableNowPaise)}
                  </dd>
                </div>
                {availResult.pricing.remainingBalancePaise > 0 && (
                  <div className="flex justify-between text-xs text-[#435063]">
                    <dt>Remaining Estimated Balance</dt>
                    <dd className="tabular-nums">
                      {formatINRPaise(availResult.pricing.remainingBalancePaise)}
                    </dd>
                  </div>
                )}
              </dl>
              <p className="text-[11px] leading-relaxed text-[#435063] pt-2 border-t border-[#DFD8C8]">
                <strong>Note on Final Charges:</strong> {availResult.pricing.tollPolicy}{" "}
                {availResult.pricing.parkingPolicy} Extra kilometres beyond{" "}
                {availResult.pricing.chargeableKm} km are billed at{" "}
                {formatINRPaise(availResult.pricing.extraKmRatePaise)}/km at journey completion.
              </p>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row gap-3">
            <button
              type="button"
              onClick={() => setStep(4)}
              className="border border-[#0A1628] px-5 py-3 text-xs font-semibold uppercase tracking-wider text-[#0A1628]"
            >
              Back
            </button>
            <button
              type="button"
              disabled={creatingBooking}
              onClick={handleReserveBooking}
              className="bg-[#0A1628] px-6 py-3 text-xs font-semibold uppercase tracking-[0.16em] text-[#FAF8F4] hover:bg-[#132540] disabled:opacity-50"
            >
              {creatingBooking
                ? "Locking Slot..."
                : `Lock Reservation (${holdMinutes} min hold) & Proceed to Payment`}
            </button>
          </div>
        </section>
      )}

      {/* STEP 6: PAYMENT */}
      {step === 6 && createdBooking && (
        <section className="mx-auto max-w-2xl border border-[#DFD8C8] bg-white p-6 sm:p-8 space-y-6">
          <div className="border-b border-[#EFEAE0] pb-4">
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#0E5E6F]">
              Step 6 · Payment Checkout
            </p>
            <h2 className="font-editorial mt-1 text-3xl font-medium text-[#0A1628]">
              Booking Hold Created: {createdBooking.bookingReference}
            </h2>
            {createdBooking.reservationExpiresAt && (
              <p className="mt-2 text-xs text-[#435063]">
                Temporary reservation active until{" "}
                <strong className="text-[#0A1628]">
                  {formatDateTimeIST(createdBooking.reservationExpiresAt)}
                </strong>
                . Your booking is confirmed only after payment verification.
              </p>
            )}
          </div>

          <RazorpayCheckoutButton
            bookingId={createdBooking.id}
            payableNowPaise={createdBooking.pricingSnapshot.payableNowPaise}
            gatewayConfigured={gatewayConfigured}
            gatewayMode={gatewayMode}
          />

          <div className="border-t border-[#EFEAE0] pt-4 text-center text-xs text-[#435063]">
            You can also view or complete payment later from{" "}
            <Link href={`/bookings/${createdBooking.id}`} className="text-[#0E5E6F] underline">
              Booking Details ({createdBooking.bookingReference})
            </Link>
            .
          </div>
        </section>
      )}
    </div>
  );
}
