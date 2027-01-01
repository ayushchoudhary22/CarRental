import { requireAdminSession } from "@/lib/auth";
import { getDefaultBookingDatesIST } from "@/lib/format";
import { getDefaultRentalPolicy } from "@/lib/settings";
import { getRazorpayConfig } from "@/lib/env";
import { prisma } from "@/lib/prisma";
import { CounterBooking } from "@/components/CounterBooking";

export const metadata = { title: "New booking" };

export default async function NewBooking() {
  await requireAdminSession();
  const vehicles = await prisma.vehicle.findMany({
    where: { isActive: true, isAvailable: true },
    orderBy: { name: "asc" },
    select: { id: true, name: true, registrationNumber: true },
  });
  const policy = await getDefaultRentalPolicy();
  const gateway = getRazorpayConfig();
  return (
    <div className="space-y-6 max-w-4xl">
      <header>
        <div>
          <p className="desk-label">Reservations · IST</p>
          <h1>New booking</h1>
        </div>
      </header>
      <p>
        Check a fare, then reserve a car for a registered customer. They have{" "}
        {policy.reservationHoldMinutes} minutes to pay through My Bookings before the hold expires.
      </p>
      {(!gateway.configured || gateway.mode === "TEST") && (
        <p className="desk-note">
          {gateway.configured ? "Test payments only." : "Online checkout is unavailable."} A hold does
          not confirm a trip or collect payment.
        </p>
      )}
      {vehicles.length ? (
        <CounterBooking vehicles={vehicles} {...getDefaultBookingDatesIST()} />
      ) : (
        <p>No active cars accepting bookings.</p>
      )}
    </div>
  );
}
