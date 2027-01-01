import Link from "next/link";
import { getPublicFleet, getApprovedReviews } from "@/lib/vehicle-queries";
import { getCompanySettings, getDefaultRentalPolicy } from "@/lib/settings";
import { formatDateIST, formatINRPaise } from "@/lib/format";
import { CinematicHero } from "@/components/CinematicHero";
import { ScrollRevealSection } from "@/components/HomeSections";
import { VehicleVisual } from "@/components/VehicleVisual";
import {
  ArrowRightMark,
  LuggageMark,
  SeatMark,
  ShieldCheckMark,
  StarMark,
} from "@/components/icons";

const CATEGORY_LABELS: Record<string, string> = {
  SEDAN: "Sedan",
  EXECUTIVE_SEDAN: "Executive Sedan",
  SUV: "7-Seater SUV / MPV",
  LUXURY_SUV: "Flagship SUV",
  HATCHBACK: "Compact Hatchback",
};

export default async function HomePage() {
  const [vehicles, settings, policy, reviews] = await Promise.all([
    getPublicFleet(),
    getCompanySettings(),
    getDefaultRentalPolicy(),
    getApprovedReviews(4),
  ]);

  const featuredWithPhoto = vehicles.find((v) => v.isFeatured && v.mainImageUrl) ?? vehicles.find((v) => v.mainImageUrl);
  const heroImageUrl = settings.heroImageUrl || featuredWithPhoto?.mainImageUrl || null;
  const heroVehicleName = featuredWithPhoto?.name || vehicles[0]?.name || null;

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "LocalBusiness",
    name: settings.companyName,
    description:
      "Private full-car rental service in Jaipur, Rajasthan with transparent per-kilometre pricing and online booking.",
    address: {
      "@type": "PostalAddress",
      streetAddress: settings.officeAddress,
      addressLocality: settings.city,
      addressRegion: settings.state,
      addressCountry: "IN",
    },
    telephone: settings.phone,
    email: settings.email,
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />

      <CinematicHero heroImageUrl={heroImageUrl} heroVehicleName={heroVehicleName} />

      {/* Section 1: Quick Value Pillars */}
      <section className="border-b border-[#DFD8C8] bg-[#F2EDE3]">
        <div className="mx-auto grid max-w-7xl grid-cols-1 divide-y divide-[#DFD8C8] sm:grid-cols-3 sm:divide-x sm:divide-y-0 px-4 sm:px-6 lg:px-8">
          <div className="py-6 sm:pr-6">
            <p className="text-[11px] uppercase tracking-[0.18em] text-[#0E5E6F] font-semibold">
              01 · Private Full-Car Rental
            </p>
            <p className="mt-2 text-sm leading-relaxed text-[#435063]">
              Every booking reserves the entire vehicle exclusively for your party—no shared seats,
              tour packages, or buses.
            </p>
          </div>
          <div className="py-6 sm:px-6">
            <p className="text-[11px] uppercase tracking-[0.18em] text-[#0E5E6F] font-semibold">
              02 · Server-Verified INR Fares
            </p>
            <p className="mt-2 text-sm leading-relaxed text-[#435063]">
              Clear per-kilometre rate, daily minimum distance, driver allowance, and {policy.taxRateBps / 100}% tax breakdown calculated upfront.
            </p>
          </div>
          <div className="py-6 sm:pl-6">
            <p className="text-[11px] uppercase tracking-[0.18em] text-[#0E5E6F] font-semibold">
              03 · Real-Time Slot Locking
            </p>
            <p className="mt-2 text-sm leading-relaxed text-[#435063]">
              Live availability engine with a {policy.bufferMinutesBetweenBookings}-minute turnaround buffer prevents overlapping reservations.
            </p>
          </div>
        </div>
      </section>

      {/* Section 2: Curated Jaipur Fleet */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 sm:py-20 lg:px-8">
        <ScrollRevealSection>
          <div className="flex flex-col gap-4 border-b border-[#DFD8C8] pb-8 md:flex-row md:items-end md:justify-between">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#0E5E6F]">
                The Fleet
              </p>
              <h2 className="font-editorial mt-2 text-3xl sm:text-5xl font-medium tracking-tight text-[#0A1628]">
                Private Vehicles Available from Jaipur
              </h2>
            </div>
            <Link
              href="/fleet"
              className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.16em] text-[#0A1628] hover:text-[#0E5E6F]"
            >
              <span>View Complete Fleet ({vehicles.length})</span>
              <ArrowRightMark className="h-4 w-4" />
            </Link>
          </div>
        </ScrollRevealSection>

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
                  alt={vehicle.mainImageAlt || `${vehicle.name} private rental vehicle`}
                  vehicleName={vehicle.name}
                  brand={vehicle.brand}
                  categoryLabel={categoryLabel}
                  isSampleData={vehicle.isSampleData}
                  sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
                />

                <div className="flex flex-1 flex-col p-6">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="text-[11px] uppercase tracking-[0.18em] text-[#0E5E6F] font-semibold">
                        {vehicle.brand} · {vehicle.manufacturingYear}
                      </p>
                      <h3 className="font-editorial mt-1 text-2xl font-semibold text-[#0A1628]">
                        <Link href={`/fleet/${vehicle.slug}`} className="hover:text-[#0E5E6F]">
                          {vehicle.name}
                        </Link>
                      </h3>
                    </div>
                    {vehicle.isSampleData && (
                      <span className="shrink-0 border border-[#D7BE89] bg-[#FAF8F4] px-2 py-0.5 text-[10px] uppercase tracking-wider text-[#8C6A2E]">
                        Sample
                      </span>
                    )}
                  </div>

                  <p className="mt-3 line-clamp-2 text-sm leading-relaxed text-[#435063]">
                    {vehicle.description}
                  </p>

                  <div className="mt-5 grid grid-cols-3 gap-2 border-y border-[#EFEAE0] py-3 text-xs text-[#435063]">
                    <span className="inline-flex items-center gap-1.5">
                      <SeatMark className="h-4 w-4 text-[#0E5E6F]" />
                      <span>{vehicle.seatingCapacity} Seats</span>
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <LuggageMark className="h-4 w-4 text-[#0E5E6F]" />
                      <span>{vehicle.luggageCapacity} Bags</span>
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <ShieldCheckMark className="h-4 w-4 text-[#0E5E6F]" />
                      <span>{vehicle.hasAc ? "AC" : "Non-AC"}</span>
                    </span>
                  </div>

                  <div className="mt-5 flex items-baseline justify-between">
                    <div>
                      <span className="tabular-nums text-2xl font-semibold text-[#0A1628]">
                        {formatINRPaise(vehicle.perKmRatePaise)}
                      </span>
                      <span className="text-xs text-[#435063]"> / km</span>
                    </div>
                    <p className="tabular-nums text-xs text-[#435063]">
                      Min {vehicle.minDailyKm} km/day ·{" "}
                      {formatINRPaise(vehicle.dailyRentalRatePaise)}/day
                    </p>
                  </div>

                  <div className="mt-6 grid grid-cols-2 gap-3 pt-1">
                    <Link
                      href={`/fleet/${vehicle.slug}`}
                      className="border border-[#0A1628] py-2.5 text-center text-xs font-semibold uppercase tracking-[0.12em] text-[#0A1628] hover:bg-[#F2EDE3]"
                    >
                      Specifications
                    </Link>
                    <Link
                      href={`/book?vehicle=${vehicle.slug}`}
                      className="bg-[#0A1628] py-2.5 text-center text-xs font-semibold uppercase tracking-[0.12em] text-[#FAF8F4] hover:bg-[#132540]"
                    >
                      Book Car
                    </Link>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </section>

      {/* Section 3: Transparent Fare Logic */}
      <section className="border-y border-[#DFD8C8] bg-[#0A1628] text-[#FAF8F4]">
        <div className="mx-auto grid max-w-7xl grid-cols-1 gap-10 px-4 py-16 sm:px-6 lg:grid-cols-12 lg:px-8 lg:py-20">
          <div className="lg:col-span-6 space-y-5">
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#D7BE89]">
              Transparent Billing
            </p>
            <h2 className="font-editorial text-3xl sm:text-5xl font-medium leading-tight">
              Know Every Rupee Before You Confirm
            </h2>
            <p className="text-sm sm:text-base leading-relaxed text-[#C4D0DF]">
              Our server-side pricing engine calculates your quote from database rates—applying the
              higher of estimated kilometres or daily minimum kilometres, plus driver allowance and
              applicable tax. Tolls and parking policies are stated explicitly before payment.
            </p>
            <div className="pt-2">
              <Link
                href="/book"
                className="inline-flex items-center gap-2 bg-[#B89352] px-6 py-3 text-xs font-semibold uppercase tracking-[0.14em] text-[#0A1628] hover:bg-[#D7BE89]"
              >
                <span>Calculate Instant Fare</span>
                <ArrowRightMark className="h-4 w-4" />
              </Link>
            </div>
          </div>

          <div className="lg:col-span-6 border border-[#223654] bg-[#10203A] p-6 sm:p-8">
            <p className="text-xs uppercase tracking-[0.18em] text-[#D7BE89] mb-4">
              Example Calculation Structure
            </p>
            <dl className="space-y-3 text-sm">
              <div className="flex justify-between border-b border-[#1E3352] pb-2">
                <dt className="text-[#B9C5D4]">Chargeable Distance</dt>
                <dd className="tabular-nums font-medium">max(Estimated km, Days x Min Daily km)</dd>
              </div>
              <div className="flex justify-between border-b border-[#1E3352] pb-2">
                <dt className="text-[#B9C5D4]">Base Rental Fare</dt>
                <dd className="tabular-nums font-medium">Chargeable km x Per-km Rate (INR)</dd>
              </div>
              <div className="flex justify-between border-b border-[#1E3352] pb-2">
                <dt className="text-[#B9C5D4]">Driver Allowance</dt>
                <dd className="tabular-nums font-medium">Billed Days x Configured Allowance</dd>
              </div>
              <div className="flex justify-between border-b border-[#1E3352] pb-2">
                <dt className="text-[#B9C5D4]">Free Cancellation Window</dt>
                <dd className="tabular-nums font-medium">
                  {policy.freeCancellationHours}+ hours prior to pickup
                </dd>
              </div>
              <div className="flex justify-between pt-1">
                <dt className="text-[#B9C5D4]">Checkout & Security</dt>
                <dd className="font-medium text-[#D7BE89]">Razorpay Verified Checkout</dd>
              </div>
            </dl>
          </div>
        </div>
      </section>

      {/* Section 4: Approved Customer Reviews */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 sm:py-20 lg:px-8">
        <div className="flex flex-col gap-3 border-b border-[#DFD8C8] pb-6 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#0E5E6F]">
              Verified Journeys
            </p>
            <h2 className="font-editorial mt-2 text-3xl sm:text-4xl font-medium text-[#0A1628]">
              Customer Reviews
            </h2>
          </div>
          <p className="text-xs text-[#435063]">
            Only verified customers with completed bookings can submit reviews.
          </p>
        </div>

        {reviews.length === 0 ? (
          <div className="mt-8 border border-[#DFD8C8] bg-white p-8 text-center">
            <p className="font-editorial text-2xl text-[#0A1628]">
              Verified Reviews Appear Here After Completed Trips
            </p>
            <p className="mx-auto mt-2 max-w-xl text-sm text-[#435063]">
              YatraMarg Travels publishes only genuine, admin-moderated feedback submitted by
              customers after their journey is marked completed.
            </p>
          </div>
        ) : (
          <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-2">
            {reviews.map((review) => (
              <article key={review.id} className="border border-[#DFD8C8] bg-white p-6">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1 text-[#B89352]" aria-label={`${review.rating} out of 5`}>
                    {Array.from({ length: 5 }).map((_, idx) => (
                      <StarMark key={idx} className="h-4 w-4" filled={idx < review.rating} />
                    ))}
                  </div>
                  <span className="tabular-nums text-xs text-[#435063]">
                    {formatDateIST(review.createdAt)}
                  </span>
                </div>
                {review.title && (
                  <h3 className="font-editorial mt-3 text-xl font-semibold text-[#0A1628]">
                    {review.title}
                  </h3>
                )}
                <p className="mt-2 text-sm leading-relaxed text-[#435063]">{review.comment}</p>
                <div className="mt-4 flex items-center justify-between border-t border-[#EFEAE0] pt-3 text-xs text-[#435063]">
                  <span className="font-medium text-[#0A1628]">{review.customer.fullName}</span>
                  <Link href={`/fleet/${review.vehicle.slug}`} className="text-[#0E5E6F] underline">
                    {review.vehicle.name}
                  </Link>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>
    </>
  );
}
