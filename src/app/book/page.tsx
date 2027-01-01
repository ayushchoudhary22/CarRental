import type { Metadata } from "next";
import { getPublicFleet } from "@/lib/vehicle-queries";
import { getCurrentUser } from "@/lib/auth";
import { getRazorpayConfig } from "@/lib/env";
import { getDefaultRentalPolicy } from "@/lib/settings";
import { getDefaultBookingDatesIST } from "@/lib/format";
import { BookingWizard } from "@/components/BookingWizard";

export const metadata: Metadata = {
  title: "Book Your Car | Jaipur Full-Car Rental",
  description:
    "Check live vehicle availability, review itemized INR pricing, and book your Jaipur private car online with Razorpay.",
};

export default async function BookPage({
  searchParams,
}: {
  searchParams: Promise<{ vehicle?: string }>;
}) {
  const sp = await searchParams;
  const [vehicles, user, policy] = await Promise.all([
    getPublicFleet(),
    getCurrentUser(),
    getDefaultRentalPolicy(),
  ]);

  const razorpay = getRazorpayConfig();
  const { pickupDate, returnDate } = getDefaultBookingDatesIST();

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 sm:py-14 lg:px-8">
      <header className="mb-8 border-b border-[#DFD8C8] pb-6">
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#0E5E6F]">
          Online Reservation · Jaipur
        </p>
        <h1 className="font-editorial mt-2 text-3xl sm:text-5xl font-medium text-[#0A1628]">
          Book Your Journey
        </h1>
        <p className="mt-2 max-w-2xl text-sm text-[#435063]">
          Select your vehicle, enter pickup and return schedule in IST, verify live fleet
          availability, and complete checkout securely.
        </p>
      </header>

      {vehicles.length === 0 ? (
        <div className="border border-[#DFD8C8] bg-white p-8 text-center">
          <p className="font-editorial text-2xl text-[#0A1628]">Fleet Temporarily Unavailable</p>
          <p className="mt-2 text-sm text-[#435063]">
            No active vehicles are currently open for online booking. Please contact our Jaipur desk.
          </p>
        </div>
      ) : (
        <BookingWizard
          vehicles={vehicles}
          initialVehicleSlug={sp.vehicle}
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
