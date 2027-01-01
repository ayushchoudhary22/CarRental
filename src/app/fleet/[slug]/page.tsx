import type { Metadata } from "next";
import Link from "next/link";
import Image from "next/image";
import { notFound } from "next/navigation";
import { getPublicVehicleBySlug } from "@/lib/vehicle-queries";
import { getDefaultRentalPolicy } from "@/lib/settings";
import { formatDateIST, formatINRPaise } from "@/lib/format";
import { VehicleVisual } from "@/components/VehicleVisual";
import { ArrowRightMark, StarMark } from "@/components/icons";

const CATEGORY_LABELS: Record<string, string> = {
  SEDAN: "Sedan",
  EXECUTIVE_SEDAN: "Executive Sedan",
  SUV: "7-Seater SUV / MPV",
  LUXURY_SUV: "Flagship SUV",
  HATCHBACK: "Compact Hatchback",
};

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const vehicle = await getPublicVehicleBySlug(slug);
  if (!vehicle) {
    return { title: "Vehicle Not Found" };
  }
  return {
    title: `${vehicle.name} (${vehicle.manufacturingYear}) — Jaipur Car Rental`,
    description: `${vehicle.name} private full-car rental from Jaipur at ${formatINRPaise(
      vehicle.perKmRatePaise
    )}/km. ${vehicle.seatingCapacity} seats, ${vehicle.luggageCapacity} luggage capacity.`,
  };
}

export default async function VehicleDetailsPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const [vehicle, policy] = await Promise.all([
    getPublicVehicleBySlug(slug),
    getDefaultRentalPolicy(),
  ]);

  if (!vehicle) {
    notFound();
  }

  const categoryLabel = CATEGORY_LABELS[vehicle.category] || vehicle.category;
  const specsObj =
    vehicle.specifications && typeof vehicle.specifications === "object" && !Array.isArray(vehicle.specifications)
      ? (vehicle.specifications as Record<string, string>)
      : null;

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 sm:py-14 lg:px-8">
      <nav className="mb-6 text-xs text-leaf" aria-label="Breadcrumb">
        <Link href="/" className="hover:text-pine">
          Home
        </Link>{" "}
        /{" "}
        <Link href="/fleet" className="hover:text-pine">
          Fleet
        </Link>{" "}
        / <span className="text-pine font-medium">{vehicle.name}</span>
      </nav>

      {vehicle.isSampleData && (
        <div className="mb-6 border border-[#D7BE89] bg-sand px-4 py-3 text-xs sm:text-sm text-leaf">
          <strong className="text-pine">Sample Development Record:</strong>{" "}
          {vehicle.sampleDisclaimer ||
            "Starter specification and rate template. Confirm verified fleet details via Admin Console."}
        </div>
      )}

      <div className="grid grid-cols-1 gap-10 lg:grid-cols-12">
        {/* Left: Visuals & Gallery */}
        <div className="lg:col-span-7 space-y-4">
          <VehicleVisual
            src={vehicle.mainImageUrl}
            alt={vehicle.mainImageAlt || `${vehicle.name} primary photograph`}
            vehicleName={vehicle.name}
            brand={vehicle.brand}
            categoryLabel={categoryLabel}
            isSampleData={vehicle.isSampleData}
            priority
            className="aspect-[16/10]"
          />

          {vehicle.images.length > 0 && (
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              {vehicle.images.map((img) => (
                <div
                  key={img.id}
                  className="relative aspect-[16/10] overflow-hidden border border-[#DFD8C8] bg-pine"
                >
                  <Image
                    src={img.url}
                    alt={img.altText}
                    fill
                    sizes="(max-width: 768px) 50vw, 25vw"
                    className="object-cover"
                  />
                </div>
              ))}
            </div>
          )}

          <div className="border border-[#DFD8C8] bg-white p-6">
            <h2 className="font-editorial text-2xl font-semibold text-pine">
              Vehicle Overview & Specifications
            </h2>
            <p className="mt-3 text-sm sm:text-base leading-relaxed text-leaf">
              {vehicle.description}
            </p>

            <dl className="mt-6 grid grid-cols-1 gap-4 border-t border-[#EFEAE0] pt-5 sm:grid-cols-2 text-sm">
              <div>
                <dt className="text-xs uppercase tracking-wider text-leaf">Company / Brand</dt>
                <dd className="mt-1 font-medium text-pine">{vehicle.brand}</dd>
              </div>
              <div>
                <dt className="text-xs uppercase tracking-wider text-leaf">Model & Year</dt>
                <dd className="mt-1 font-medium text-pine">
                  {vehicle.model} ({vehicle.manufacturingYear})
                </dd>
              </div>
              <div>
                <dt className="text-xs uppercase tracking-wider text-leaf">Seating Capacity</dt>
                <dd className="mt-1 font-medium text-pine">
                  {vehicle.seatingCapacity} Total Seats
                </dd>
              </div>
              <div>
                <dt className="text-xs uppercase tracking-wider text-leaf">Luggage Capacity</dt>
                <dd className="mt-1 font-medium text-pine">
                  {vehicle.luggageCapacity} Suitcases{" "}
                  {vehicle.luggageNote ? `(${vehicle.luggageNote})` : ""}
                </dd>
              </div>
              <div>
                <dt className="text-xs uppercase tracking-wider text-leaf">Climate Control</dt>
                <dd className="mt-1 font-medium text-pine">
                  {vehicle.hasAc ? "Full Cabin Air Conditioning" : "Non-AC"}
                </dd>
              </div>
              <div>
                <dt className="text-xs uppercase tracking-wider text-leaf">
                  Transmission & Fuel
                </dt>
                <dd className="mt-1 font-medium text-pine">
                  {vehicle.transmission} · {vehicle.fuelType}
                </dd>
              </div>
              {"registrationNumber" in vehicle && typeof vehicle.registrationNumber === "string" && (
                <div>
                  <dt className="text-xs uppercase tracking-wider text-leaf">
                    Registration Number
                  </dt>
                  <dd className="mt-1 font-medium text-pine">
                    {vehicle.registrationNumber}
                  </dd>
                </div>
              )}
            </dl>

            {specsObj && Object.keys(specsObj).length > 0 && (
              <dl className="mt-5 grid grid-cols-1 gap-3 border-t border-[#EFEAE0] pt-5 text-sm">
                {Object.entries(specsObj).map(([key, value]) => (
                  <div key={key} className="flex flex-col sm:flex-row sm:justify-between gap-1">
                    <dt className="text-xs uppercase tracking-wider text-leaf">
                      {key.replace(/([A-Z])/g, " $1")}
                    </dt>
                    <dd className="font-medium text-pine">{String(value)}</dd>
                  </div>
                ))}
              </dl>
            )}
          </div>
        </div>

        {/* Right: Transparent Pricing Card & Direct CTA */}
        <aside className="lg:col-span-5">
          <div className="sticky top-24 border border-[#DFD8C8] bg-white p-6 sm:p-8">
            <p className="eyebrow">
              {categoryLabel} · Full-Car Rental
            </p>
            <h1 className="font-editorial mt-2 text-3xl sm:text-4xl font-semibold text-pine">
              {vehicle.name}
            </h1>

            <div className="mt-5 flex items-baseline gap-2 border-y border-[#EFEAE0] py-4">
              <span className="tabular-nums text-3xl font-semibold text-pine">
                {formatINRPaise(vehicle.perKmRatePaise)}
              </span>
              <span className="text-sm text-leaf">per kilometre</span>
            </div>

            <dl className="mt-5 space-y-3 text-sm">
              <div className="flex justify-between">
                <dt className="text-leaf">Minimum Daily Charge</dt>
                <dd className="tabular-nums font-medium text-pine">
                  {formatINRPaise(vehicle.dailyRentalRatePaise)} / day
                </dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-leaf">Minimum Rental Duration</dt>
                <dd className="tabular-nums font-medium text-pine">
                  {vehicle.minRentalDays} day(s)
                </dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-leaf">Minimum Daily Kilometres</dt>
                <dd className="tabular-nums font-medium text-pine">
                  {vehicle.minDailyKm} km / day
                </dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-leaf">Extra Kilometre Rate</dt>
                <dd className="tabular-nums font-medium text-pine">
                  {formatINRPaise(vehicle.extraKmRatePaise)} / km
                </dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-leaf">Driver Allowance</dt>
                <dd className="tabular-nums font-medium text-pine">
                  {formatINRPaise(vehicle.driverAllowancePaise)} / day
                </dd>
              </div>
              {vehicle.securityDepositPaise > 0 && (
                <div className="flex justify-between">
                  <dt className="text-leaf">Refundable Security Deposit</dt>
                  <dd className="tabular-nums font-medium text-pine">
                    {formatINRPaise(vehicle.securityDepositPaise)}
                  </dd>
                </div>
              )}
              <div className="flex justify-between">
                <dt className="text-leaf">Applicable Tax</dt>
                <dd className="tabular-nums font-medium text-pine">
                  {policy.taxRateBps / 100}%
                </dd>
              </div>
            </dl>

            <div className="mt-6 space-y-3 border-t border-[#EFEAE0] pt-5 text-xs leading-relaxed text-leaf">
              <p>
                <strong className="text-pine">Toll Policy:</strong> {vehicle.tollPolicy}
              </p>
              <p>
                <strong className="text-pine">Parking Policy:</strong> {vehicle.parkingPolicy}
              </p>
            </div>

            <div className="mt-7 space-y-3">
              {vehicle.isAvailable ? (
                <Link
                  href={`/book?vehicle=${vehicle.slug}`}
                  className="flex w-full items-center justify-center gap-2 bg-pine py-3.5 text-xs font-semibold uppercase tracking-[0.16em] text-paper hover:bg-forest"
                >
                  <span>Check Availability & Book</span>
                  <ArrowRightMark className="h-4 w-4" />
                </Link>
              ) : (
                <p className="border border-[#B45309] bg-[#FEF3C7]/40 p-3 text-center text-xs text-[#92400E]">
                  This vehicle is temporarily paused by the operator. Explore other vehicles in our
                  fleet.
                </p>
              )}
              <Link
                href="/cancellation-policy"
                className="block text-center text-xs text-jade underline"
              >
                View Cancellation & Refund Policy
              </Link>
            </div>
          </div>
        </aside>
      </div>

      {/* Vehicle Approved Reviews */}
      <section className="mt-16 border-t border-[#DFD8C8] pt-12">
        <h2 className="font-editorial text-3xl font-medium text-pine">
          Verified Reviews for {vehicle.name}
        </h2>
        {vehicle.reviews.length === 0 ? (
          <p className="mt-3 text-sm text-leaf">
            No approved reviews have been published for this vehicle yet.
          </p>
        ) : (
          <div className="mt-6 grid grid-cols-1 gap-6 md:grid-cols-2">
            {vehicle.reviews.map((review) => (
              <article key={review.id} className="border border-[#DFD8C8] bg-white p-5">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-1 text-[#B89352]">
                    {Array.from({ length: 5 }).map((_, idx) => (
                      <StarMark key={idx} className="h-4 w-4" filled={idx < review.rating} />
                    ))}
                  </div>
                  <span className="tabular-nums text-xs text-leaf">
                    {formatDateIST(review.createdAt)}
                  </span>
                </div>
                {review.title && (
                  <h3 className="font-editorial mt-2 text-lg font-semibold text-pine">
                    {review.title}
                  </h3>
                )}
                <p className="mt-2 text-sm text-leaf">{review.comment}</p>
                <p className="mt-3 text-xs font-medium text-pine">
                  {review.customer.fullName}
                </p>
              </article>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
