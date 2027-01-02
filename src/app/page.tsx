import { headers } from "next/headers";
import { TouringCar } from "@/components/TouringCar";
import { getAppUrl } from "@/lib/env";
import { FareEstimate } from "@/components/FareEstimate";
import Link from "next/link";
import { getFleetCards, getApprovedReviews } from "@/lib/vehicle-queries";
import { getPublicSettings, getDefaultRentalPolicy } from "@/lib/settings";
import { getDefaultBookingDatesIST, formatDateInputValueIST, formatDateIST, formatINRPaise } from "@/lib/format";
import { CinematicHero } from "@/components/CinematicHero";
import { HomeSections } from "@/components/HomeSections";
import { VehicleVisual } from "@/components/VehicleVisual";
import {
  ArrowRightMark,
  LuggageMark,
  SeatMark,
  ShieldCheckMark,
  StarMark,
} from "@/components/icons";

export const metadata = {
  title: "Car Rental in Jaipur with Driver",
  description: "Compare private cars with drivers in Jaipur. Check per-kilometre rates, estimate round trips across Rajasthan and book airport or city pickups.",
};

const CATEGORY_LABELS: Record<string, string> = {
  SEDAN: "Sedan",
  EXECUTIVE_SEDAN: "Executive Sedan",
  SUV: "7-Seater SUV / MPV",
  LUXURY_SUV: "Flagship SUV",
  HATCHBACK: "Compact Hatchback",
};

export default async function HomePage() {
  const [vehicles, settings, policy, reviews] = await Promise.all([
    getFleetCards(),
    getPublicSettings(),
    getDefaultRentalPolicy(),
    getApprovedReviews(4),
  ]);

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "AutoRental",
    url: getAppUrl(),
    image: new URL(settings.heroImageUrl || "/jaipur.webp", getAppUrl()).href,
    areaServed: "Jaipur, Rajasthan, India",
    name: settings.companyName,
    description:
      "Private full-car rental service in Jaipur, Rajasthan with transparent per-kilometre pricing and online booking.",
    address: {
      "@type": "PostalAddress",
      streetAddress: settings.officeAddress === [settings.city, settings.state].join(", ") ? undefined : settings.officeAddress,
      addressLocality: settings.city,
      addressRegion: settings.state,
      addressCountry: "IN",
    },
    telephone: settings.phone || undefined,
    email: settings.email || undefined,
  };

  return (
    <>
      <script
        nonce={(await headers()).get("x-nonce") ?? undefined}
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }}
      />

      <CinematicHero heroImageUrl={settings.heroImageUrl} {...getDefaultBookingDatesIST()} today={formatDateInputValueIST(new Date())} />

      <HomeSections>
        <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6 sm:py-16 lg:px-8">
          <div data-scene="fleet-heading">
            <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
              <div>
                <p className="eyebrow">
                  Our fleet
                </p>
                <h2 className="font-editorial mt-2 text-3xl sm:text-5xl font-medium tracking-tight text-ink">
                  Choose your ride
                </h2>
              </div>
              <Link
                href="/fleet"
                className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.16em] text-ink hover:text-copper"
              >
                <span>View all cars</span>
                <ArrowRightMark className="h-4 w-4" />
              </Link>
            </div>
          </div>

          <div className="fleet-list mt-8">
            {vehicles.slice(0, 2).map((vehicle) => {
              const categoryLabel = CATEGORY_LABELS[vehicle.category] || vehicle.category;
              return (
                <article
                  key={vehicle.id}
                  className="fleet-entry"
                >
                  <VehicleVisual
                    src={vehicle.mainImageUrl}
                    alt={vehicle.mainImageAlt || `${vehicle.name} private rental vehicle`}
                    vehicleName={vehicle.name}
                    brand={vehicle.brand}
                    categoryLabel={categoryLabel}
                    isSampleData={vehicle.isSampleData}
                    sizes="(max-width: 768px) 100vw, 45vw"
                  />

                  <div className="flex flex-1 flex-col p-6">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <p className="text-[11px] uppercase tracking-[0.18em] text-copper font-semibold">
                          {vehicle.brand} · {vehicle.manufacturingYear}
                        </p>
                        <h3 className="font-editorial mt-1 text-2xl font-semibold text-ink">
                          <Link href={`/fleet/${vehicle.slug}`} className="hover:text-copper">
                            {vehicle.name}
                          </Link>
                        </h3>
                      </div>
                      {vehicle.isSampleData && (
                        <span className="shrink-0 border border-[#D7BE89] bg-paper px-2 py-0.5 text-[10px] uppercase tracking-wider text-[#8C6A2E]">
                          Sample
                        </span>
                      )}
                    </div>

                    <p className="mt-3 line-clamp-2 text-sm leading-relaxed text-muted">
                      {vehicle.description}
                    </p>

                    <div className="mt-5 grid grid-cols-3 gap-2 border-y border-[#EFEAE0] py-3 text-xs text-muted">
                      <span className="inline-flex items-center gap-1.5">
                        <SeatMark className="h-4 w-4 text-copper" />
                        <span>{vehicle.seatingCapacity} Seats</span>
                      </span>
                      <span className="inline-flex items-center gap-1.5">
                        <LuggageMark className="h-4 w-4 text-copper" />
                        <span>{vehicle.luggageCapacity} Bags</span>
                      </span>
                      <span className="inline-flex items-center gap-1.5">
                        <ShieldCheckMark className="h-4 w-4 text-copper" />
                        <span>{vehicle.hasAc ? "AC" : "Non-AC"}</span>
                      </span>
                    </div>

                    <div className="mt-5 flex items-baseline justify-between">
                      <div>
                        <span className="tabular-nums text-2xl font-semibold text-ink">
                          {formatINRPaise(vehicle.perKmRatePaise)}
                        </span>
                        <span className="text-xs text-muted"> / km</span>
                      </div>
                      <p className="tabular-nums text-xs text-muted">
                        Min {vehicle.minDailyKm} km/day ·{" "}
                        {formatINRPaise(vehicle.dailyRentalRatePaise)}/day
                      </p>
                    </div>

                    <div className="mt-6 grid grid-cols-2 gap-3 pt-1">
                      <Link
                        href={`/fleet/${vehicle.slug}`}
                        className="border border-ink py-2.5 text-center text-xs font-semibold uppercase tracking-[0.12em] text-ink hover:bg-sand"
                      >
                        View details
                      </Link>
                      <Link
                        href={`/book?vehicle=${vehicle.slug}`}
                        className="bg-ink py-2.5 text-center text-xs font-semibold uppercase tracking-[0.12em] text-paper hover:bg-espresso"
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

        <FareEstimate
          cars={vehicles.filter(car => car.isAvailable).map(car => ({
            name: car.name, slug: car.slug, isSampleData: car.isSampleData,
            perKmRatePaise: car.perKmRatePaise, dailyRentalRatePaise: car.dailyRentalRatePaise,
            minRentalDays: car.minRentalDays, minDailyKm: car.minDailyKm,
            extraKmRatePaise: car.extraKmRatePaise, driverAllowancePaise: car.driverAllowancePaise,
            estimatedTollPerDayPaise: car.estimatedTollPerDayPaise,
            estimatedParkingPerDayPaise: car.estimatedParkingPerDayPaise,
            securityDepositPaise: car.securityDepositPaise,
            tollPolicy: car.tollPolicy, parkingPolicy: car.parkingPolicy,
          }))}
          policy={policy}
          pickup={getDefaultBookingDatesIST().pickupDate}
        />
      </HomeSections>
      <TouringCar />

      {reviews.length > 0 && (
      <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6 sm:py-16 lg:px-8">
        <div className="flex flex-col gap-3 border-b border-[#DFD8C8] pb-6 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="eyebrow">
              Verified Journeys
            </p>
            <h2 className="font-editorial mt-2 text-3xl sm:text-4xl font-medium text-ink">
              Customer Reviews
            </h2>
          </div>
          <p className="text-xs text-muted">
            Only verified customers with completed bookings can submit reviews.
          </p>
        </div>

          <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-2">
            {reviews.map((review) => (
              <article key={review.id} className="border border-[#DFD8C8] bg-parchment p-6">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1 text-[#B89352]" aria-label={`${review.rating} out of 5`}>
                    {Array.from({ length: 5 }).map((_, idx) => (
                      <StarMark key={idx} className="h-4 w-4" filled={idx < review.rating} />
                    ))}
                  </div>
                  <span className="tabular-nums text-xs text-muted">
                    {formatDateIST(review.createdAt)}
                  </span>
                </div>
                {review.title && (
                  <h3 className="font-editorial mt-3 text-xl font-semibold text-ink">
                    {review.title}
                  </h3>
                )}
                <p className="mt-2 text-sm leading-relaxed text-muted">{review.comment}</p>
                <div className="mt-4 flex items-center justify-between border-t border-[#EFEAE0] pt-3 text-xs text-muted">
                  <span className="font-medium text-ink">{review.customer.fullName}</span>
                  <Link href={`/fleet/${review.vehicle.slug}`} className="text-copper underline">
                    {review.vehicle.name}
                  </Link>
                </div>
              </article>
            ))}
          </div>
      </section>
      )}
    </>
  );
}
