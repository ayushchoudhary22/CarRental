"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { formatDateIST, formatDateTimeIST, formatINRPaise } from "@/lib/format";
import type { PricingBreakdown } from "@/lib/pricing";
import dynamic from "next/dynamic";
import { VehicleVisual } from "@/components/VehicleVisual";

import type { getBookingFleet } from "@/lib/vehicle-queries";

const RazorpayCheckoutButton = dynamic(() =>
  import("@/components/RazorpayCheckoutButton").then(module => module.RazorpayCheckoutButton)
);

export type BookableVehicle = Awaited<ReturnType<typeof getBookingFleet>>[number];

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
  whatsapp: string;
  vehicles: BookableVehicle[];
  initialVehicleSlug?: string;
  defaultDestination: string;
  defaultDistance: string;
  defaultLocation?: string;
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
  whatsapp,
  vehicles,
  initialVehicleSlug,
  defaultDestination,
  defaultDistance,
  defaultLocation = "Jaipur Airport / City Pickup",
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
  const [pickupLocation, setPickupLocation] = useState(defaultLocation);
  const [destination, setDestination] = useState(defaultDestination);
  const [pickupDate, setPickupDate] = useState(defaultPickupDate);
  const [pickupTime, setPickupTime] = useState("09:00");
  const [returnDate, setReturnDate] = useState(defaultReturnDate);
  const [returnTime, setReturnTime] = useState("21:00");
  const [estimatedKm, setEstimatedKm] = useState(defaultDistance);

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
          estimatedKm: Number(estimatedKm),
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
          estimatedKm: Number(estimatedKm),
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

  const progress = useRef<HTMLElement>(null);
  const lastStep = useRef(step);
  useEffect(() => {
    if (lastStep.current === step) return;
    lastStep.current = step;
    progress.current?.focus({ preventScroll: true });
    progress.current?.scrollIntoView({ block: "start", behavior: "instant" });
  }, [step]);

  function chooseCar(id: string) {
    setSelectedVehicleId(id);
    resetAvailabilityAndKey();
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
    <div className="reservation">
      <nav ref={progress} tabIndex={-1} aria-label={`Step ${step} of 6, ${stepsMeta[step - 1].title}`} className="trip-steps">
        <ol>
          {stepsMeta.map(s => (
            <li key={s.num} aria-current={step === s.num ? "step" : undefined}
                data-past={s.num < step}>
              <span>0{s.num}</span> {s.title}
            </li>
          ))}
        </ol>
        <p>Step {step} of 6 · {stepsMeta[step - 1].title}</p>
      </nav>

      {step === 1 && selectedVehicle && (
        <section className="car-choice" aria-label="Choose your car">
          <div className="car-preview">
            <VehicleVisual key={selectedVehicle.id} src={selectedVehicle.mainImageUrl}
              alt={selectedVehicle.mainImageAlt || selectedVehicle.name}
              vehicleName={selectedVehicle.name} brand={selectedVehicle.brand}
              categoryLabel={selectedVehicle.category.replaceAll("_", " ").toLowerCase()}
              isSampleData={selectedVehicle.isSampleData} className="aspect-[16/9]" priority />
            <div className="car-caption" aria-live="polite">
              <h2>{selectedVehicle.name}</h2>
              <p>{selectedVehicle.isSampleData ? "Sample rate · " : ""}{formatINRPaise(selectedVehicle.perKmRatePaise)} / km</p>
            </div>
            <p className="car-spec">{selectedVehicle.seatingCapacity} seats · {selectedVehicle.luggageCapacity} bags · {selectedVehicle.hasAc ? "AC" : "Non-AC"} · {selectedVehicle.minDailyKm} km minimum per day</p>
          </div>
          <div className="car-options">
            <fieldset>
              <legend>Choose your car</legend>
              {vehicles.map(v => (
                <label key={v.id}>
                  <input type="radio" name="car" checked={v.id === selectedVehicleId}
                    disabled={!v.isAvailable} onChange={() => chooseCar(v.id)} />
                  <span>{v.name}</span>
                  <small>{v.isAvailable ? formatINRPaise(v.perKmRatePaise) + "/km" : "Paused"}</small>
                </label>
              ))}
            </fieldset>
            <label className="mobile-picker">Choose your car
              <select value={selectedVehicleId} onChange={e => chooseCar(e.target.value)}>
                {vehicles.map(v => <option key={v.id} value={v.id} disabled={!v.isAvailable}>
                  {v.name}{!v.isAvailable ? " (paused)" : ""}
                </option>)}
              </select>
            </label>
            <button type="button" disabled={!selectedVehicle.isAvailable} onClick={() => setStep(2)}>
              {selectedVehicle.isAvailable ? "Continue to Journey Details" : "No cars available"}
            </button>
            <p>Check your dates and full fare before payment.</p>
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
            className="lg:col-span-8 space-y-5 border border-[#DFD8C8] bg-parchment p-6 sm:p-8"
          >
            <div className="flex items-center justify-between border-b border-[#EFEAE0] pb-4">
              <div>
                <h2 className="font-editorial text-2xl sm:text-3xl font-medium text-ink">
                  Your route and dates
                </h2>
                <p className="text-xs text-muted mt-1">
                  All times are in India Standard Time (IST).
                </p>
              </div>
              <button
                type="button"
                onClick={() => setStep(1)}
                className="text-xs font-medium text-copper underline"
              >
                Change Car
              </button>
            </div>

            {availError && (
              <p role="alert" className="border border-[#991B1B] bg-[#FEE2E2]/40 p-3 text-xs text-[#991B1B]">
                {availError}
              </p>
            )}

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="pickupLocation" className="block text-xs font-semibold uppercase tracking-wider text-muted mb-1">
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
                  className="w-full border border-[#CFC6B4] px-3 py-2.5 text-sm text-ink"
                />
              </div>

              <div>
                <label htmlFor="destination" className="block text-xs font-semibold uppercase tracking-wider text-muted mb-1">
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
                  className="w-full border border-[#CFC6B4] px-3 py-2.5 text-sm text-ink"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="pickupDate" className="block text-xs font-semibold uppercase tracking-wider text-muted mb-1">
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
                  className="w-full border border-[#CFC6B4] px-3 py-2.5 text-sm text-ink"
                />
              </div>
              <div>
                <label htmlFor="pickupTime" className="block text-xs font-semibold uppercase tracking-wider text-muted mb-1">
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
                  className="w-full border border-[#CFC6B4] px-3 py-2.5 text-sm text-ink"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="returnDate" className="block text-xs font-semibold uppercase tracking-wider text-muted mb-1">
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
                  className="w-full border border-[#CFC6B4] px-3 py-2.5 text-sm text-ink"
                />
              </div>
              <div>
                <label htmlFor="returnTime" className="block text-xs font-semibold uppercase tracking-wider text-muted mb-1">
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
                  className="w-full border border-[#CFC6B4] px-3 py-2.5 text-sm text-ink"
                />
              </div>
            </div>

            <div>
              <label htmlFor="estimatedKm" className="block text-xs font-semibold uppercase tracking-wider text-muted mb-1">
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
                className="w-full border border-[#CFC6B4] px-3 py-2.5 text-sm tabular-nums text-ink"
              />
              <p className="mt-1 text-xs text-muted">
                Minimum daily billing for {selectedVehicle.name}: {selectedVehicle.minDailyKm}{" "}
                km/day. Actual odometer reading is reconciled at journey completion.
              </p>
            </div>

            <div className="flex flex-col sm:flex-row gap-3 pt-2">
              <button
                type="button"
                onClick={() => setStep(1)}
                className="border border-ink px-5 py-3 text-xs font-semibold uppercase tracking-wider text-ink"
              >
                Back
              </button>
              <button
                type="submit"
                disabled={checkingAvail}
                className="flex-1 bg-ink py-3 text-xs font-semibold uppercase tracking-[0.16em] text-paper hover:bg-espresso disabled:opacity-50"
              >
                {checkingAvail ? "Checking Availability..." : "Check Availability & Quote"}
              </button>
            </div>
            {/^[1-9]\d{7,14}$/.test(whatsapp) && (
              <div className="border-t border-sand pt-4 text-sm">
                <a className="underline text-copper" target="_blank" rel="noreferrer"
                  href={"https://wa.me/" + whatsapp + "?text=" + encodeURIComponent(
                    `Please check availability for ${selectedVehicle.name} from Jaipur, ${pickupDate} ${pickupTime} to ${returnDate} ${returnTime} IST. Estimated distance: ${estimatedKm} km.`
                  )}>Request this trip on WhatsApp</a>
                <p>Review the dates and add your destination before sending. A message does not reserve the car.</p>
              </div>
            )}
          </form>

          <aside className="lg:col-span-4 border border-[#DFD8C8] bg-sand p-6 space-y-4 h-fit">
            <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-copper">
              Selected Vehicle
            </p>
            <h3 className="font-editorial text-2xl font-semibold text-ink">
              {selectedVehicle.name}
            </h3>
            <dl className="space-y-2 text-xs text-muted border-t border-[#DFD8C8] pt-3">
              <div className="flex justify-between">
                <dt>Per-km Rate</dt>
                <dd className="tabular-nums font-semibold text-ink">
                  {formatINRPaise(selectedVehicle.perKmRatePaise)}/km
                </dd>
              </div>
              <div className="flex justify-between">
                <dt>Daily Minimum</dt>
                <dd className="tabular-nums font-semibold text-ink">
                  {formatINRPaise(selectedVehicle.dailyRentalRatePaise)} ({selectedVehicle.minDailyKm}{" "}
                  km)
                </dd>
              </div>
              <div className="flex justify-between">
                <dt>Driver Allowance</dt>
                <dd className="tabular-nums font-semibold text-ink">
                  {formatINRPaise(selectedVehicle.driverAllowancePaise)}/day
                </dd>
              </div>
            </dl>
          </aside>
        </section>
      )}

      {/* STEP 3: AVAILABILITY CHECK & ALTERNATIVES */}
      {step === 3 && availResult && selectedVehicle && (
        <section className="border border-[#DFD8C8] bg-parchment p-6 sm:p-8 space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#EFEAE0] pb-4">
            <h2 className="font-editorial text-2xl sm:text-3xl font-medium text-ink">
              Availability and fare
            </h2>
            <button
              type="button"
              onClick={() => setStep(2)}
              className="text-xs font-medium text-copper underline"
            >
              Edit Journey Dates
            </button>
          </div>

          {availResult.available && availResult.pricing ? (
            <div className="space-y-6">
              <div className="border border-copper bg-sand p-5">
                <p className="text-xs font-semibold uppercase tracking-[0.16em] text-copper">
                  Vehicle Confirmed Available
                </p>
                <p className="font-editorial mt-1 text-2xl text-ink">
                  {selectedVehicle.name} is open for your schedule
                </p>
                <p className="mt-2 text-sm text-muted">
                  Estimated Total Fare:{" "}
                  <strong className="tabular-nums text-ink">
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
                  className="border border-ink px-5 py-3 text-xs font-semibold uppercase tracking-wider text-ink"
                >
                  Back
                </button>
                <button
                  type="button"
                  onClick={() => setStep(4)}
                  className="bg-ink px-6 py-3 text-xs font-semibold uppercase tracking-[0.16em] text-paper hover:bg-espresso"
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
                  <h3 className="font-editorial text-2xl text-ink">
                    Available Alternative Cars for the Exact Same Dates
                  </h3>
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                    {availResult.alternativeCars.map((alt) => (
                      <div key={alt.id} className="border border-[#DFD8C8] p-4 space-y-2">
                        <p className="font-editorial text-xl font-semibold text-ink">
                          {alt.name}
                        </p>
                        <p className="text-xs text-muted">
                          {alt.seatingCapacity} Seats · {alt.luggageCapacity} Suitcases ·{" "}
                          {formatINRPaise(alt.perKmRatePaise)}/km
                        </p>
                        <p className="tabular-nums text-sm font-semibold text-copper">
                          Est. Total: {formatINRPaise(alt.totalEstimatedPaise)}
                        </p>
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedVehicleId(alt.id);
                            resetAvailabilityAndKey();
                            runAvailabilityCheck(alt.id);
                          }}
                          className="w-full bg-ink py-2 text-xs font-semibold uppercase tracking-wider text-paper"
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
                  <h3 className="font-editorial text-2xl text-ink">
                    Nearby Open Dates for {selectedVehicle.name}
                  </h3>
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    {availResult.alternativeSlots.map((slot, idx) => (
                      <div
                        key={idx}
                        className="border border-[#DFD8C8] p-4 flex items-center justify-between gap-3"
                      >
                        <div className="text-xs text-muted">
                          <p className="font-semibold text-ink">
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
                          className="border border-ink px-3 py-2 text-xs font-semibold uppercase tracking-wider text-ink"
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
        <section className="border border-[#DFD8C8] bg-parchment p-6 sm:p-8 space-y-6">
          <div className="border-b border-[#EFEAE0] pb-4">
            <h2 className="font-editorial text-2xl sm:text-3xl font-medium text-ink">
              Passenger details
            </h2>
            <p className="mt-1 text-sm text-muted">
              We’ll use these details to confirm your booking and arrange pickup.
            </p>
          </div>

          {!user ? (
            <form onSubmit={handleInlineAuth} className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3 border border-[#D7BE89] bg-sand p-4">
                <p className="text-xs sm:text-sm text-ink">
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
                  className="text-xs font-semibold text-copper underline"
                >
                  {authMode === "register"
                    ? "Already have an account? Sign In"
                    : "New customer? Create Account"}
                </button>
              </div>

              {authError && (
                <p role="alert" className="border border-[#991B1B] bg-[#FEE2E2]/40 p-3 text-xs text-[#991B1B]">
                  {authError}
                </p>
              )}

              {authMode === "register" && (
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label htmlFor="c-name" className="block text-xs font-semibold uppercase tracking-wider text-muted mb-1">
                      Full Name
                    </label>
                    <input
                      id="c-name"
                      required
                      value={customerName}
                      onChange={(e) => setCustomerName(e.target.value)}
                      className="w-full border border-[#CFC6B4] px-3 py-2.5 text-sm text-ink"
                    />
                  </div>
                  <div>
                    <label htmlFor="c-phone" className="block text-xs font-semibold uppercase tracking-wider text-muted mb-1">
                      Mobile Number (India)
                    </label>
                    <input
                      id="c-phone"
                      required
                      value={customerPhone}
                      onChange={(e) => setCustomerPhone(e.target.value)}
                      className="w-full border border-[#CFC6B4] px-3 py-2.5 text-sm text-ink"
                    />
                  </div>
                </div>
              )}

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="c-email" className="block text-xs font-semibold uppercase tracking-wider text-muted mb-1">
                    Email Address
                  </label>
                  <input
                    id="c-email"
                    type="email"
                    required
                    value={customerEmail}
                    onChange={(e) => setCustomerEmail(e.target.value)}
                    className="w-full border border-[#CFC6B4] px-3 py-2.5 text-sm text-ink"
                  />
                </div>
                <div>
                  <label htmlFor="c-pass" className="block text-xs font-semibold uppercase tracking-wider text-muted mb-1">
                    {authMode === "register" ? "Choose Password (min 8 chars)" : "Account Password"}
                  </label>
                  <input
                    id="c-pass"
                    type="password"
                    required
                    minLength={authMode === "register" ? 8 : 1}
                    value={authPassword}
                    onChange={(e) => setAuthPassword(e.target.value)}
                    className="w-full border border-[#CFC6B4] px-3 py-2.5 text-sm text-ink"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="c-notes" className="block text-xs font-semibold uppercase tracking-wider text-muted mb-1">
                  Flight / Train / Special Instructions (Optional)
                </label>
                <textarea
                  id="c-notes"
                  rows={2}
                  value={customerNotes}
                  onChange={(e) => setCustomerNotes(e.target.value)}
                  className="w-full border border-[#CFC6B4] px-3 py-2.5 text-sm text-ink"
                />
              </div>

              <div className="flex flex-col sm:flex-row gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setStep(3)}
                  className="border border-ink px-5 py-3 text-xs font-semibold uppercase tracking-wider text-ink"
                >
                  Back
                </button>
                <button
                  type="submit"
                  disabled={authBusy}
                  className="bg-ink px-6 py-3 text-xs font-semibold uppercase tracking-[0.16em] text-paper"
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
                  <label htmlFor="signed-name" className="block text-xs font-semibold uppercase tracking-wider text-muted mb-1">
                    Passenger Full Name
                  </label>
                  <input
                    id="signed-name"
                    required
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    className="w-full border border-[#CFC6B4] px-3 py-2.5 text-sm text-ink"
                  />
                </div>
                <div>
                  <label htmlFor="signed-phone" className="block text-xs font-semibold uppercase tracking-wider text-muted mb-1">
                    Mobile Number
                  </label>
                  <input
                    id="signed-phone"
                    required
                    value={customerPhone}
                    onChange={(e) => setCustomerPhone(e.target.value)}
                    className="w-full border border-[#CFC6B4] px-3 py-2.5 text-sm text-ink"
                  />
                </div>
                <div>
                  <label htmlFor="signed-email" className="block text-xs font-semibold uppercase tracking-wider text-muted mb-1">
                    Confirmation Email
                  </label>
                  <input
                    id="signed-email"
                    type="email"
                    required
                    value={customerEmail}
                    onChange={(e) => setCustomerEmail(e.target.value)}
                    className="w-full border border-[#CFC6B4] px-3 py-2.5 text-sm text-ink"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="signed-notes" className="block text-xs font-semibold uppercase tracking-wider text-muted mb-1">
                  Pickup Notes (Optional)
                </label>
                <textarea
                  id="signed-notes"
                  rows={2}
                  value={customerNotes}
                  onChange={(e) => setCustomerNotes(e.target.value)}
                  className="w-full border border-[#CFC6B4] px-3 py-2.5 text-sm text-ink"
                />
              </div>

              <div className="flex flex-col sm:flex-row gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setStep(3)}
                  className="border border-ink px-5 py-3 text-xs font-semibold uppercase tracking-wider text-ink"
                >
                  Back
                </button>
                <button
                  type="submit"
                  className="bg-ink px-6 py-3 text-xs font-semibold uppercase tracking-[0.16em] text-paper"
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
        <section className="border border-[#DFD8C8] bg-parchment p-6 sm:p-8 space-y-6">
          <div className="border-b border-[#EFEAE0] pb-4">
            <h2 className="font-editorial text-2xl sm:text-3xl font-medium text-ink">
              Review your fare
            </h2>
            <p className="mt-1 text-xs sm:text-sm text-muted">
              Estimated charges below are calculated server-side and locked as a pricing snapshot on
              your booking.
            </p>
          </div>

          {bookingError && (
            <p role="alert" className="border border-[#991B1B] bg-[#FEE2E2]/40 p-3 text-xs text-[#991B1B]">
              {bookingError}
            </p>
          )}

          <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
            <div className="lg:col-span-6 space-y-3 text-sm">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-copper">
                Journey Summary
              </h3>
              <dl className="space-y-2 border-t border-[#EFEAE0] pt-3">
                <div className="flex justify-between">
                  <dt className="text-muted">Vehicle</dt>
                  <dd className="font-semibold text-ink">{selectedVehicle.name}</dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-muted">Pickup</dt>
                  <dd className="text-right text-ink">
                    {formatDateIST(pickupDate)} · {pickupTime} IST
                    <br />
                    <span className="text-xs text-muted">{pickupLocation}</span>
                  </dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-muted">Return & Destination</dt>
                  <dd className="text-right text-ink">
                    {formatDateIST(returnDate)} · {returnTime} IST
                    <br />
                    <span className="text-xs text-muted">{destination}</span>
                  </dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-muted">Billed Duration</dt>
                  <dd className="tabular-nums font-medium text-ink">
                    {availResult.pricing.billedDays} day(s) ({availResult.pricing.durationHours} hrs)
                  </dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-muted">Distance (Estimated / Chargeable)</dt>
                  <dd className="tabular-nums font-medium text-ink">
                    {availResult.pricing.estimatedKm} km / {availResult.pricing.chargeableKm} km
                  </dd>
                </div>
              </dl>
            </div>

            <div className="lg:col-span-6 border border-[#DFD8C8] bg-paper p-5 space-y-3 text-sm">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-copper">
                Fare Breakdown (INR)
              </h3>
              <dl className="space-y-2 border-t border-[#DFD8C8] pt-3">
                <div className="flex justify-between">
                  <dt className="text-muted">
                    Base Fare ({availResult.pricing.chargeableKm} km x{" "}
                    {formatINRPaise(availResult.pricing.perKmRatePaise)})
                  </dt>
                  <dd className="tabular-nums font-medium text-ink">
                    {formatINRPaise(availResult.pricing.baseFarePaise)}
                  </dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-muted">
                    Driver Allowance ({availResult.pricing.billedDays} x{" "}
                    {formatINRPaise(availResult.pricing.driverAllowancePerDayPaise)})
                  </dt>
                  <dd className="tabular-nums font-medium text-ink">
                    {formatINRPaise(availResult.pricing.driverAllowanceTotalPaise)}
                  </dd>
                </div>
                {availResult.pricing.taxPaise > 0 && (
                  <div className="flex justify-between">
                    <dt className="text-muted">
                      Applicable Tax ({availResult.pricing.taxRateBps / 100}%)
                    </dt>
                    <dd className="tabular-nums font-medium text-ink">
                      {formatINRPaise(availResult.pricing.taxPaise)}
                    </dd>
                  </div>
                )}
                <div className="flex justify-between border-t border-[#DFD8C8] pt-2 font-semibold text-ink">
                  <dt>Total Estimated Trip Fare</dt>
                  <dd className="tabular-nums">
                    {formatINRPaise(availResult.pricing.totalEstimatedPaise)}
                  </dd>
                </div>
                {availResult.pricing.securityDepositPaise > 0 && (
                  <div className="flex justify-between text-xs text-muted">
                    <dt>Refundable Security Deposit</dt>
                    <dd className="tabular-nums">
                      {formatINRPaise(availResult.pricing.securityDepositPaise)}
                    </dd>
                  </div>
                )}
                <div className="flex justify-between border-t border-ink pt-2 text-base font-semibold text-copper">
                  <dt>Amount Payable Now ({availResult.pricing.advancePaymentPercent}%)</dt>
                  <dd className="tabular-nums">
                    {formatINRPaise(availResult.pricing.payableNowPaise)}
                  </dd>
                </div>
                {availResult.pricing.remainingBalancePaise > 0 && (
                  <div className="flex justify-between text-xs text-muted">
                    <dt>Remaining Estimated Balance</dt>
                    <dd className="tabular-nums">
                      {formatINRPaise(availResult.pricing.remainingBalancePaise)}
                    </dd>
                  </div>
                )}
              </dl>
              <p className="text-[11px] leading-relaxed text-muted pt-2 border-t border-[#DFD8C8]">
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
              className="border border-ink px-5 py-3 text-xs font-semibold uppercase tracking-wider text-ink"
            >
              Back
            </button>
            <button
              type="button"
              disabled={creatingBooking}
              onClick={handleReserveBooking}
              className="bg-ink px-6 py-3 text-xs font-semibold uppercase tracking-[0.16em] text-paper hover:bg-espresso disabled:opacity-50"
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
        <section className="mx-auto max-w-2xl border border-[#DFD8C8] bg-parchment p-6 sm:p-8 space-y-6">
          <div className="border-b border-[#EFEAE0] pb-4">
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-copper">
              Step 6 · Payment Checkout
            </p>
            <h2 className="font-editorial mt-1 text-3xl font-medium text-ink">
              Booking Hold Created: {createdBooking.bookingReference}
            </h2>
            {createdBooking.reservationExpiresAt && (
              <p className="mt-2 text-xs text-muted">
                Temporary reservation active until{" "}
                <strong className="text-ink">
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

          <div className="border-t border-[#EFEAE0] pt-4 text-center text-xs text-muted">
            You can also view or complete payment later from{" "}
            <Link href={`/bookings/${createdBooking.id}`} className="text-copper underline">
              Booking Details ({createdBooking.bookingReference})
            </Link>
            .
          </div>
        </section>
      )}
    </div>
  );
}
