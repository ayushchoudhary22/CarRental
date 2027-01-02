import type { Metadata } from "next";
import Link from "next/link";
import { VehicleCategory } from "@prisma/client";
import { getFleetCards } from "@/lib/vehicle-queries";
import { formatINRPaise } from "@/lib/format";
import { VehicleVisual } from "@/components/VehicleVisual";
import { LuggageMark, SeatMark, ShieldCheckMark } from "@/components/icons";

export const metadata: Metadata = {
  title: "Our fleet in Jaipur",
  description:
    "Explore YatraMarg Travels private cars available for full-car rental from Jaipur with transparent per-kilometre INR pricing.",
};

const CATEGORY_LABELS: Record<string, string> = {
  ALL: "All Vehicles",
  SEDAN: "Sedan",
  EXECUTIVE_SEDAN: "Executive Sedan",
  SUV: "SUV / MPV",
  LUXURY_SUV: "Luxury SUV",
  HATCHBACK: "Hatchback",
};

export default async function FleetPage({
  searchParams,
}: {
  searchParams: Promise<{ category?: string; minSeats?: string }>;
}) {
  const sp = await searchParams;
  const validCategories = new Set<string>([
    "SEDAN",
    "EXECUTIVE_SEDAN",
    "SUV",
    "LUXURY_SUV",
    "HATCHBACK",
  ]);
  const selectedCategory =
    sp.category && validCategories.has(sp.category)
      ? (sp.category as VehicleCategory)
      : undefined;
  const minSeats = sp.minSeats ? Number.parseInt(sp.minSeats, 10) : undefined;

  const vehicles = await getFleetCards({
    category: selectedCategory,
    minSeats: Number.isFinite(minSeats) ? minSeats : undefined,
  });

  const hasSampleVehicles = vehicles.some((v) => v.isSampleData);

  return (
    <div className="catalogue mx-auto max-w-7xl px-4 py-12 sm:px-6 sm:py-16 lg:px-8">
      <header className="border-b border-[#DFD8C8] pb-8">
        <p className="eyebrow">
          Our fleet
        </p>
        <h1 className="font-editorial mt-2 text-4xl sm:text-5xl font-medium tracking-tight text-ink">
          Find your <em>car</em>
        </h1>
        <p className="mt-3 max-w-2xl text-sm sm:text-base leading-relaxed text-muted">
          Compare seats, luggage space and rates for a private car with a driver.
        </p>

        {hasSampleVehicles && (
          <div className="mt-5 border border-[#D7BE89] bg-sand px-4 py-3 text-xs sm:text-sm text-muted">
            Sample cars and rates are illustrative. <Link className="underline underline-offset-4" href="/contact">Confirm with the Jaipur desk</Link>.
          </div>
        )}

        <form method="GET" className="mt-7 flex flex-wrap items-end gap-3">
          <div>
            <label
              htmlFor="category"
              className="block text-[11px] font-semibold uppercase tracking-[0.14em] text-muted mb-1.5"
            >
              Category
            </label>
            <select
              id="category"
              name="category"
              defaultValue={selectedCategory || ""}
              className="border border-[#CFC6B4] bg-parchment px-3.5 py-2 text-sm text-ink focus:border-copper focus:outline-none"
            >
              <option value="">All Categories</option>
              <option value="SEDAN">Sedan</option>
              <option value="EXECUTIVE_SEDAN">Executive Sedan</option>
              <option value="SUV">SUV / MPV</option>
              <option value="LUXURY_SUV">Luxury SUV</option>
              <option value="HATCHBACK">Hatchback</option>
            </select>
          </div>

          <div>
            <label
              htmlFor="minSeats"
              className="block text-[11px] font-semibold uppercase tracking-[0.14em] text-muted mb-1.5"
            >
              Minimum Seats
            </label>
            <select
              id="minSeats"
              name="minSeats"
              defaultValue={minSeats ? String(minSeats) : ""}
              className="border border-[#CFC6B4] bg-parchment px-3.5 py-2 text-sm text-ink focus:border-copper focus:outline-none"
            >
              <option value="">Any Capacity</option>
              <option value="5">5+ Seats</option>
              <option value="7">7+ Seats</option>
            </select>
          </div>

          <button
            type="submit"
            className="bg-ink px-5 py-2 text-xs font-semibold uppercase tracking-[0.14em] text-paper hover:bg-espresso"
          >
            Apply filters
          </button>

          {(selectedCategory || minSeats) && (
            <Link
              href="/fleet"
              className="border border-[#CFC6B4] px-4 py-2 text-xs font-medium text-muted hover:border-ink"
            >
              Reset
            </Link>
          )}
        </form>
        <p className="car-count">{vehicles.length} {vehicles.length === 1 ? "car" : "cars"} shown</p>
      </header>

      {vehicles.length === 0 ? (
        <div className="mt-10 border border-[#DFD8C8] bg-parchment p-10 text-center">
          <p className="font-editorial text-2xl text-ink">No Matching Vehicles Found</p>
          <p className="mt-2 text-sm text-muted">
            Adjust your category or seating filter to view all available vehicles in Jaipur.
          </p>
          <Link
            href="/fleet"
            className="mt-5 inline-block bg-ink px-5 py-2.5 text-xs font-semibold uppercase tracking-[0.14em] text-paper"
          >
            Show All Cars
          </Link>
        </div>
      ) : (
        <div className="fleet-list fleet-drive mt-8">
          {vehicles.map((vehicle, index) => {
            const categoryLabel = CATEGORY_LABELS[vehicle.category] || vehicle.category;
            return (
              <article
                key={vehicle.id}
                className="fleet-entry"
              >
                <VehicleVisual
                  src={vehicle.mainImageUrl}
                  alt={vehicle.mainImageAlt || `${vehicle.name} car rental Jaipur`}
                  vehicleName={vehicle.name}
                  brand={vehicle.brand}
                  categoryLabel={categoryLabel}
                  isSampleData={vehicle.isSampleData}
                />

                <div className="flex flex-1 flex-col p-6">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="text-[11px] uppercase tracking-[0.16em] text-copper font-semibold">
                        {String(index + 1).padStart(2, "0")} / {vehicle.manufacturingYear}{vehicle.isSampleData && " · Sample"}
                      </p>
                      <h2 className="font-editorial mt-1 text-2xl font-semibold text-ink">
                        <Link href={`/fleet/${vehicle.slug}`} className="hover:text-copper">
                          {vehicle.name}
                        </Link>
                      </h2>
                    </div>
                    {!vehicle.isAvailable && (
                      <span className="border border-[#B45309] px-2 py-0.5 text-[10px] uppercase tracking-wider text-[#B45309]">
                        Paused
                      </span>
                    )}
                  </div>

                  <p className="mt-3 text-sm leading-relaxed text-muted line-clamp-2">
                    {vehicle.description}
                  </p>

                  <div className="mt-4 grid grid-cols-2 gap-y-2 border-y border-[#EFEAE0] py-3 text-xs text-muted">
                    <span className="inline-flex items-center gap-1.5">
                      <SeatMark className="h-4 w-4 text-copper" />
                      <span>{vehicle.seatingCapacity} Seats</span>
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <LuggageMark className="h-4 w-4 text-copper" />
                      <span>{vehicle.luggageCapacity} Suitcases</span>
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <ShieldCheckMark className="h-4 w-4 text-copper" />
                      <span>{vehicle.hasAc ? "Air Conditioned" : "Non-AC"}</span>
                    </span>
                    <span>
                      {vehicle.transmission.toLowerCase()} · {vehicle.fuelType.toLowerCase()}
                    </span>
                  </div>

                  <div className="mt-5 space-y-1">
                    <div className="flex items-baseline justify-between">
                      <span className="tabular-nums text-2xl font-semibold text-ink">
                        {formatINRPaise(vehicle.perKmRatePaise)}
                        <span className="text-xs font-normal text-muted"> / km</span>
                      </span>
                      <span className="tabular-nums text-xs text-muted">
                        {formatINRPaise(vehicle.dailyRentalRatePaise)} / day min
                      </span>
                    </div>
                    <p className="tabular-nums text-xs text-muted">
                      Minimum {vehicle.minRentalDays} {vehicle.minRentalDays === 1 ? "day" : "days"} · {vehicle.minDailyKm} km/day · Driver{" "}
                      {formatINRPaise(vehicle.driverAllowancePaise)}/day
                    </p>
                  </div>

                  <div className="mt-6 grid grid-cols-2 gap-3 pt-1">
                    <Link
                      href={`/fleet/${vehicle.slug}`}
                      className="border border-ink py-2.5 text-center text-xs font-semibold uppercase tracking-[0.12em] text-ink hover:bg-sand"
                    >
                      Details
                    </Link>
                    {vehicle.isAvailable ? <Link
                      href={`/book?vehicle=${vehicle.slug}`}
                      className="bg-ink py-2.5 text-center text-xs font-semibold uppercase tracking-[0.12em] text-paper hover:bg-espresso"
                    >
                      Reserve
                    </Link> : <span className="self-center text-center text-sm">Unavailable</span>}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
