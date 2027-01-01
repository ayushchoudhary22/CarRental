import type { Metadata } from "next";
import Link from "next/link";
import { VehicleCategory } from "@prisma/client";
import { getPublicFleet } from "@/lib/vehicle-queries";
import { formatINRPaise } from "@/lib/format";
import { VehicleVisual } from "@/components/VehicleVisual";
import { LuggageMark, SeatMark, ShieldCheckMark } from "@/components/icons";

export const metadata: Metadata = {
  title: "Our Fleet | Jaipur Car Rentals",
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

  const vehicles = await getPublicFleet({
    category: selectedCategory,
    minSeats: Number.isFinite(minSeats) ? minSeats : undefined,
  });

  const hasSampleVehicles = vehicles.some((v) => v.isSampleData);

  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 sm:py-16 lg:px-8">
      <header className="border-b border-[#DFD8C8] pb-8">
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#0E5E6F]">
          Jaipur Full-Car Fleet
        </p>
        <h1 className="font-editorial mt-2 text-4xl sm:text-5xl font-medium tracking-tight text-[#0A1628]">
          Select Your Vehicle
        </h1>
        <p className="mt-3 max-w-2xl text-sm sm:text-base leading-relaxed text-[#435063]">
          Every listing is rented exclusively as a full vehicle with transparent per-kilometre rates,
          daily minimum distance terms, and clear driver allowance disclosure.
        </p>

        {hasSampleVehicles && (
          <div className="mt-5 border border-[#D7BE89] bg-[#F2EDE3] px-4 py-3 text-xs sm:text-sm text-[#435063]">
            <strong className="font-semibold text-[#0A1628]">Fleet Notice:</strong> Vehicles marked{" "}
            <span className="font-medium text-[#8C6A2E]">Sample</span> are initial development
            templates. Verified vehicle photographs, rates, and private registration numbers are
            managed by the operator in the Admin Console.
          </div>
        )}

        <form method="GET" className="mt-7 flex flex-wrap items-end gap-3">
          <div>
            <label
              htmlFor="category"
              className="block text-[11px] font-semibold uppercase tracking-[0.14em] text-[#435063] mb-1.5"
            >
              Category
            </label>
            <select
              id="category"
              name="category"
              defaultValue={selectedCategory || ""}
              className="border border-[#CFC6B4] bg-white px-3.5 py-2 text-sm text-[#0A1628] focus:border-[#0E5E6F] focus:outline-none"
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
              className="block text-[11px] font-semibold uppercase tracking-[0.14em] text-[#435063] mb-1.5"
            >
              Minimum Seats
            </label>
            <select
              id="minSeats"
              name="minSeats"
              defaultValue={minSeats ? String(minSeats) : ""}
              className="border border-[#CFC6B4] bg-white px-3.5 py-2 text-sm text-[#0A1628] focus:border-[#0E5E6F] focus:outline-none"
            >
              <option value="">Any Capacity</option>
              <option value="5">5+ Seats</option>
              <option value="7">7+ Seats</option>
            </select>
          </div>

          <button
            type="submit"
            className="bg-[#0A1628] px-5 py-2 text-xs font-semibold uppercase tracking-[0.14em] text-[#FAF8F4] hover:bg-[#132540]"
          >
            Apply Filter
          </button>

          {(selectedCategory || minSeats) && (
            <Link
              href="/fleet"
              className="border border-[#CFC6B4] px-4 py-2 text-xs font-medium text-[#435063] hover:border-[#0A1628]"
            >
              Reset
            </Link>
          )}
        </form>
      </header>

      {vehicles.length === 0 ? (
        <div className="mt-10 border border-[#DFD8C8] bg-white p-10 text-center">
          <p className="font-editorial text-2xl text-[#0A1628]">No Matching Vehicles Found</p>
          <p className="mt-2 text-sm text-[#435063]">
            Adjust your category or seating filter to view all available vehicles in Jaipur.
          </p>
          <Link
            href="/fleet"
            className="mt-5 inline-block bg-[#0A1628] px-5 py-2.5 text-xs font-semibold uppercase tracking-[0.14em] text-[#FAF8F4]"
          >
            Show All Cars
          </Link>
        </div>
      ) : (
        <div className="mt-10 grid grid-cols-1 gap-8 md:grid-cols-2 lg:grid-cols-3">
          {vehicles.map((vehicle) => {
            const categoryLabel = CATEGORY_LABELS[vehicle.category] || vehicle.category;
            return (
              <article
                key={vehicle.id}
                className="flex flex-col border border-[#DFD8C8] bg-white"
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
                      <p className="text-[11px] uppercase tracking-[0.16em] text-[#0E5E6F] font-semibold">
                        {vehicle.brand} · {vehicle.model} · {vehicle.manufacturingYear}
                      </p>
                      <h2 className="font-editorial mt-1 text-2xl font-semibold text-[#0A1628]">
                        <Link href={`/fleet/${vehicle.slug}`} className="hover:text-[#0E5E6F]">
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

                  <p className="mt-3 text-sm leading-relaxed text-[#435063] line-clamp-2">
                    {vehicle.description}
                  </p>

                  <div className="mt-4 grid grid-cols-2 gap-y-2 border-y border-[#EFEAE0] py-3 text-xs text-[#435063]">
                    <span className="inline-flex items-center gap-1.5">
                      <SeatMark className="h-4 w-4 text-[#0E5E6F]" />
                      <span>{vehicle.seatingCapacity} Seats</span>
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <LuggageMark className="h-4 w-4 text-[#0E5E6F]" />
                      <span>{vehicle.luggageCapacity} Suitcases</span>
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <ShieldCheckMark className="h-4 w-4 text-[#0E5E6F]" />
                      <span>{vehicle.hasAc ? "Air Conditioned" : "Non-AC"}</span>
                    </span>
                    <span>
                      {vehicle.transmission} · {vehicle.fuelType}
                    </span>
                  </div>

                  <div className="mt-5 space-y-1">
                    <div className="flex items-baseline justify-between">
                      <span className="tabular-nums text-2xl font-semibold text-[#0A1628]">
                        {formatINRPaise(vehicle.perKmRatePaise)}
                        <span className="text-xs font-normal text-[#435063]"> / km</span>
                      </span>
                      <span className="tabular-nums text-xs text-[#435063]">
                        {formatINRPaise(vehicle.dailyRentalRatePaise)} / day min
                      </span>
                    </div>
                    <p className="tabular-nums text-xs text-[#435063]">
                      Min {vehicle.minRentalDays} day(s) · {vehicle.minDailyKm} km/day · Driver{" "}
                      {formatINRPaise(vehicle.driverAllowancePaise)}/day
                    </p>
                  </div>

                  <div className="mt-6 grid grid-cols-2 gap-3 pt-1">
                    <Link
                      href={`/fleet/${vehicle.slug}`}
                      className="border border-[#0A1628] py-2.5 text-center text-xs font-semibold uppercase tracking-[0.12em] text-[#0A1628] hover:bg-[#F2EDE3]"
                    >
                      Details
                    </Link>
                    <Link
                      href={`/book?vehicle=${vehicle.slug}`}
                      className="bg-[#0A1628] py-2.5 text-center text-xs font-semibold uppercase tracking-[0.12em] text-[#FAF8F4] hover:bg-[#132540]"
                    >
                      Reserve
                    </Link>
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
