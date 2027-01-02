"use client";

import Link from "next/link";
import { useState } from "react";
import {
  calculateRentalQuote,
  type PricingPolicyInput,
  type PricingVehicleInput,
} from "@/lib/pricing";
import { formatINRPaise as money } from "@/lib/format";
import styles from "./FareEstimate.module.css";

const trips = [
  {
    city: "Pushkar",
    km: 300,
    days: 1,
    road: "M6 25 C62 25 48 4 98 10 S146 40 198 26 S230 9 274 12",
  },
  { city: "Agra", km: 500, days: 2, road: "M6 25 C54 33 58 5 116 9 S174 36 223 30 Q254 26 274 12" },
  {
    city: "Udaipur",
    km: 820,
    days: 3,
    road: "M6 25 C44 26 54 1 82 9 S88 41 137 29 S184 6 214 14 S248 27 274 12",
  },
];

type Car = PricingVehicleInput & { name: string; slug: string; isSampleData: boolean };

export function FareEstimate({
  cars,
  policy,
  pickup,
}: {
  cars: Car[];
  policy: PricingPolicyInput;
  pickup: string;
}) {
  const [slug, setSlug] = useState(cars[0]?.slug);
  const [route, setRoute] = useState("");
  const [days, setDays] = useState("1");
  const [distance, setDistance] = useState("300");
  const trip = trips.find((t) => String(t.days) === days && String(t.km) === distance);
  const car = cars.find((item) => item.slug === slug) ?? cars[0];
  const km = Number(distance);
  const length = Number(days);
  const validKm = Number.isInteger(km) && km >= 10 && km <= 50000;
  const validDays = Number.isInteger(length) && length >= 1 && length <= 365;
  // Match the wizard's 09:00 pickup and 21:00 return in Jaipur.
  const valid = validDays && validKm;
  const pickupAt = new Date(pickup + "T09:00:00+05:30");
  const returnAt = new Date(+pickupAt + (((validDays ? length : 1) - 1) * 24 + 12) * 3600000);
  const quote = car
    ? calculateRentalQuote({
        vehicle: car,
        policy,
        pickupAt,
        returnAt,
        estimatedKm: validKm ? km : 10,
      })
    : null;
  const extras = quote ? quote.estimatedTollPaise + quote.estimatedParkingPaise : 0;
  return (
    <section className={styles.section} aria-labelledby="fare-heading">
      <div className={styles.inner}>
        <div data-scene="illustration" className={styles.intro}>
          <p className="eyebrow">Fare guide</p>
          <h2 id="fare-heading">
            What will your
            <br />
            <em>journey cost?</em>
          </h2>
          <p>
            Choose a car and enter your total distance, including the drive back. See the estimate
            for your whole group.
          </p>
          <Link href="/cancellation-policy">
            Free cancellation up to {policy.freeCancellationHours} hours before pickup
          </Link>
        </div>
        {car ? (
          <form action="/book" className={styles.sheet}>
            <fieldset className={styles.trips}>
              <legend>Try a round trip from Jaipur</legend>
              <div>
                {trips.map((t) => (
                  <button
                    type="button"
                    key={t.city}
                    aria-pressed={trip === t}
                    onClick={() => {
                      setRoute(t.city);
                      setDays(String(t.days));
                      setDistance(String(t.km));
                    }}
                  >
                    {t.city}
                  </button>
                ))}
              </div>
              <svg viewBox="0 0 280 40" aria-hidden="true" fill="none" stroke="currentColor">
                <path d={trip?.road ?? "M6 25 Q140 4 274 12"} strokeDasharray="2 3" />
                {trip && (
                  <path key={trip.city} className={styles.road} d={trip.road} pathLength="1" />
                )}
                <circle cx="6" cy="25" r="3" fill="currentColor" />
                <circle cx="274" cy="12" r="5" />
                <circle cx="274" cy="12" r="1.5" fill="currentColor" />
              </svg>
              <p aria-live="polite">
                {trip
                  ? `Jaipur to ${trip.city} and back · About ${trip.km} km in ${trip.days} ${trip.days === 1 ? "day" : "days"}`
                  : "Custom trip · Enter the distance including your return."}
              </p>
            </fieldset>
            <div className={styles.controls}>
              <label>
                Choose a car
                <select name="vehicle" value={car.slug} onChange={(e) => setSlug(e.target.value)}>
                  {cars.map((c) => (
                    <option key={c.slug} value={c.slug}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                Days
                <input
                  type="number"
                  inputMode="numeric"
                  required
                  min="1"
                  max="365"
                  value={days}
                  onChange={(e) => setDays(e.target.value)}
                />
              </label>
              <label>
                Trip km
                <input
                  type="number"
                  inputMode="numeric"
                  name="km"
                  required
                  min="10"
                  max="50000"
                  value={distance}
                  onChange={(e) => setDistance(e.target.value)}
                />
              </label>
            </div>
            {quote && (
              <>
                {trip && route === trip.city && <input type="hidden" name="destination" value={trip.city} />}
                <input type="hidden" name="pickup" value={pickup} />
                <input type="hidden" name="drop" value={returnAt.toISOString().slice(0, 10)} />
                <div className={styles.details}>
                  {!valid && (
                    <p role="alert">
                      {!validDays
                        ? "Enter 1 to 365 whole days."
                        : "Enter a whole distance from 10 to 50,000 km."}
                    </p>
                  )}
                  <dl style={{ visibility: valid ? "visible" : "hidden" }}>
                    <div>
                      <dt>
                        {quote.dailyFloorFarePaise > quote.kmBaseFarePaise
                          ? `Daily minimum · ${quote.billedDays} × ${money(car.dailyRentalRatePaise)}`
                          : `Car hire · ${quote.chargeableKm} km × ${money(car.perKmRatePaise)}`}
                      </dt>
                      <dd>{money(quote.baseFarePaise)}</dd>
                    </div>
                    <div>
                      <dt>Driver allowance</dt>
                      <dd>{money(quote.driverAllowanceTotalPaise)}</dd>
                    </div>
                    {extras > 0 && (
                      <div>
                        <dt>Estimated tolls & parking</dt>
                        <dd>{money(extras)}</dd>
                      </div>
                    )}
                    <div>
                      <dt>Tax ({quote.taxRateBps / 100}%)</dt>
                      <dd>{money(quote.taxPaise)}</dd>
                    </div>
                  </dl>
                </div>
                <div className={styles.total}>
                  <div aria-live="polite" aria-atomic="true">
                    <span>{car.isSampleData ? "Sample estimate" : "Estimated total"}</span>
                    <strong key={quote.totalEstimatedPaise}>
                      {valid ? money(quote.totalEstimatedPaise) : "…"}
                    </strong>
                  </div>
                  <button type="submit" disabled={!valid}>
                    Choose dates
                  </button>
                </div>
                <p className={styles.note}>
                  Minimum {car.minDailyKm} km per day
                  {car.minRentalDays > 1 ? ` · ${car.minRentalDays} days minimum` : ""}.{" "}
                  {extras
                    ? "Actual tolls and parking may vary."
                    : "Tolls and parking may cost extra."}
                  {quote.securityDepositPaise > 0 &&
                    ` Deposit of ${money(quote.securityDepositPaise)} is separate.`}
                </p>
              </>
            )}
          </form>
        ) : (
          <div className={styles.sheet}>
            <p>Online estimates are currently unavailable.</p>
            <Link href="/contact">Request a quote from the Jaipur desk</Link>
          </div>
        )}
      </div>
    </section>
  );
}
