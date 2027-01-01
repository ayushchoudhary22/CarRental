import type { Metadata } from "next";
import { getPublicFleet } from "@/lib/vehicle-queries";
import { getCurrentUser } from "@/lib/auth";
import { getRazorpayConfig } from "@/lib/env";
import { getDefaultRentalPolicy } from "@/lib/settings";
import { formatDateInputValueIST, getDefaultBookingDatesIST } from "@/lib/format";
import { BookingWizard } from "@/components/BookingWizard";

export const metadata: Metadata = {
  title: "Book a car in Jaipur",
  description:
    "Check live vehicle availability, review itemized INR pricing, and book your Jaipur private car online with Razorpay.",
};

export default async function BookPage({
  searchParams,
}: {
  searchParams: Promise<{ vehicle?: string; pickup?: string; drop?: string; location?: string; km?: string }>;
}) {
  const sp = await searchParams;
  const [vehicles, user, policy] = await Promise.all([
    getPublicFleet(),
    getCurrentUser(),
    getDefaultRentalPolicy(),
  ]);

  const km = typeof sp.km === "string" ? Number(sp.km) : NaN;
  const distance = Number.isInteger(km) && km >= 10 && km <= 50000 ? String(km) : "300";
  const razorpay = getRazorpayConfig();
  const defaults = getDefaultBookingDatesIST();
  const today = formatDateInputValueIST(new Date());
  function validDate(value: unknown): value is string {
    return typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value)
      && Number.isFinite(Date.parse(value)) && new Date(value).toISOString().startsWith(value);
  }
  const pickupDate = validDate(sp.pickup) && sp.pickup >= today ? sp.pickup : defaults.pickupDate;
  const returnDate = validDate(sp.drop) && sp.drop >= pickupDate
    ? sp.drop : pickupDate > defaults.returnDate ? pickupDate : defaults.returnDate;
  const location = ["Jaipur City", "Jaipur Airport", "Jaipur Junction"].find(item => item === sp.location);

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 sm:py-14 lg:px-8">
      <header className="mb-8 border-b border-[#DFD8C8] pb-6">
        <p className="eyebrow">
          Online Reservation · Jaipur
        </p>
        <h1 className="font-editorial mt-2 text-3xl sm:text-5xl font-medium text-ink">
          Book Your Journey
        </h1>
        <p className="mt-2 max-w-2xl text-sm text-muted">
          Select your vehicle, enter pickup and return schedule in IST, verify live fleet
          availability, and complete checkout securely.
        </p>
      </header>

      {vehicles.length === 0 ? (
        <div className="border border-[#DFD8C8] bg-parchment p-8 text-center">
          <p className="font-editorial text-2xl text-ink">Fleet Temporarily Unavailable</p>
          <p className="mt-2 text-sm text-muted">
            No active vehicles are currently open for online booking. Please contact our Jaipur desk.
          </p>
        </div>
      ) : (
        <BookingWizard
          vehicles={vehicles}
          initialVehicleSlug={sp.vehicle}
          key={JSON.stringify([location, pickupDate, returnDate, sp.vehicle, distance])}
          defaultDistance={distance}
          defaultLocation={location}
          defaultPickupDate={pickupDate}
          defaultReturnDate={returnDate}
          currentUser={
            user
              ? {
                  id: user.id,
                  fullName: user.fullName,
                  email: user.email,
                  phone: user.phone,
                }
              : null
          }
          gatewayConfigured={razorpay.configured}
          gatewayMode={razorpay.mode}
          holdMinutes={policy.reservationHoldMinutes}
        />
      )}
    </div>
  );
}
