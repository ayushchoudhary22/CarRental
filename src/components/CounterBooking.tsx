"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { formatINRPaise } from "@/lib/format";
import { holdCar } from "@/app/admin/(protected)/bookings/new/hold";
import type { PricingBreakdown } from "@/lib/pricing";

export function CounterBooking({
  vehicles,
  pickupDate,
  returnDate,
}: {
  vehicles: { id: string; name: string; registrationNumber: string }[];
  pickupDate: string;
  returnDate: string;
}) {
  const router = useRouter();
  const [quote, setQuote] = useState<PricingBreakdown | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [key, setKey] = useState("");
  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setBusy(true);
    setError("");
    try {
      if (!quote) {
        const response = await fetch("/api/availability", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(Object.fromEntries(form)),
        });
        const result = await response.json();
        if (!response.ok || !result.available)
          return setError(result.reason || result.error || "Unable to check this car.");
        setQuote(result.pricing);
        setKey(crypto.randomUUID());
      } else {
        form.set("key", key);
        const result = await holdCar(form);
        if (result.id) {
          router.push("/admin/bookings/" + result.id);
        } else setError(result.error ?? "Unable to reserve.");
      }
    } catch {
      setError("Connection failed. Check your bookings before trying again.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <form onSubmit={submit} className="space-y-6">
      <fieldset
        disabled={busy}
        className="desk-tools"
        onChange={() => {
          setQuote(null);
          setError("");
        }}
      >
        <label className="basis-full">
          Vehicle
          <select name="vehicleId">
            {vehicles.map((v) => (
              <option value={v.id} key={v.id}>
                {v.name} · {v.registrationNumber}
              </option>
            ))}
          </select>
        </label>
        <label>
          Pickup date
          <input name="pickupDate" type="date" defaultValue={pickupDate} required />
        </label>
        <label>
          Pickup time
          <input name="pickupTime" type="time" defaultValue="09:00" required />
        </label>
        <label>
          Return date
          <input name="returnDate" type="date" defaultValue={returnDate} required />
        </label>
        <label>
          Return time
          <input name="returnTime" type="time" defaultValue="19:00" required />
        </label>
        <label>
          Estimated km
          <input name="estimatedKm" type="number" min={10} max={50000} required />
        </label>
      </fieldset>
      {quote && (
        <>
          <div className="desk-note" role="status">
            <h2>{formatINRPaise(quote.totalEstimatedPaise)} estimated</h2>
            {quote.chargeableKm} billable km · Due now {formatINRPaise(quote.payableNowPaise)}
          </div>
          <fieldset className="desk-tools" disabled={busy}>
            <label className="flex-1 basis-60">
              Registered email
              <input name="customerEmail" type="email" required />
            </label>
            <label className="flex-1 basis-48">
              Pickup address
              <input name="pickupLocation" minLength={3} maxLength={240} required />
            </label>
            <label className="flex-1 basis-48">
              Destination
              <input name="destination" minLength={2} maxLength={240} required />
            </label>
          </fieldset>
        </>
      )}
      {error && (
        <p role="alert" className="text-copper">
          {error}
        </p>
      )}
      <button className="desk-action primary" disabled={busy}>
        {busy ? "Please wait…" : quote ? "Place payment hold" : "Check availability & fare"}
      </button>
    </form>
  );
}
