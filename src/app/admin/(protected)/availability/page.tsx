import { requireAdminSession } from "@/lib/auth";
import { expireStaleReservations } from "@/lib/availability";
import type { Metadata } from "next";
import Link from "next/link";
import { BookingStatus } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { getDefaultRentalPolicy } from "@/lib/settings";
import { formatDateInputValueIST, formatDateTimeIST } from "@/lib/format";
import {
  AdminAvailabilityClient,
  DeleteBlockButton,
} from "@/components/AdminAvailabilityClient";

export const metadata: Metadata = {
  title: "Availability & Schedule | Admin",
  robots: { index: false, follow: false },
};

export default async function AdminAvailabilityPage({searchParams}:{searchParams:Promise<{vehicle?:string}>}) {
  await requireAdminSession();
  const {vehicle} = await searchParams;
  const now = new Date();
  await expireStaleReservations();
  const [vehicles, blocks, upcomingBookings, policy] = await Promise.all([
    prisma.vehicle.findMany({
      where: { isActive: true },
      orderBy: { name: "asc" },
      select: { id: true, name: true },
    }),
    prisma.availabilityBlock.findMany({
      where: { endAt: { gte: now } },
      orderBy: { startAt: "asc" },
      include: { vehicle: { select: { name: true } } },
    }),
    prisma.booking.findMany({
      where: {
        bookingStatus: {
          in: [
            BookingStatus.CONFIRMED,
            BookingStatus.IN_PROGRESS,
            BookingStatus.PENDING_PAYMENT,
          ],
        },
        returnAt: { gte: now },
      },
      orderBy: { pickupAt: "asc" },
      include: { vehicle: { select: { name: true } } },
    }),
    getDefaultRentalPolicy(),
  ]);

  return (
    <div className="space-y-8 max-w-6xl">
      <header className="flex flex-wrap items-end justify-between gap-4 border-b border-[#DFD8C8] pb-5">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#894625]">
            Fleet Calendar & Buffers
          </p>
          <h1 className="font-editorial mt-1 text-3xl sm:text-4xl font-medium text-[#34261f]">
            Vehicle Availability & Schedule
          </h1>
          <p className="mt-1 text-xs text-[#594e46]">
            Active turnaround buffer: <strong>{policy.bufferMinutesBetweenBookings} minutes</strong>{" "}
            between bookings · Checkout hold: <strong>{policy.reservationHoldMinutes} minutes</strong>
          </p>
        </div>
        <Link
          href="/admin/pricing"
          className="border border-[#34261f] px-4 py-2 text-xs font-semibold uppercase tracking-wider text-[#34261f]"
        >
          Configure Buffer Policy
        </Link>
      </header>

      <AdminAvailabilityClient
        key={vehicle}
        vehicles={vehicles}
        selectedId={vehicle}
        defaultDate={formatDateInputValueIST(now)}
      />

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-2">
        <section className="border border-[#DFD8C8] bg-parchment p-6 space-y-4">
          <h2 className="font-editorial text-2xl font-semibold text-[#34261f]">
            Active Schedule Blocks ({blocks.length})
          </h2>
          {blocks.length === 0 ? (
            <p className="text-sm text-[#594e46]">No upcoming maintenance or hold blocks.</p>
          ) : (
            <div className="space-y-3 text-xs">
              {blocks.map((blk) => (
                <div
                  key={blk.id}
                  className="border border-[#EFEAE0] p-3.5 flex items-start justify-between gap-3"
                >
                  <div>
                    <p className="font-semibold text-[#34261f]">
                      {blk.vehicle.name} · {blk.type}
                    </p>
                    <p className="text-[#594e46] mt-0.5">{blk.reason}</p>
                    <p className="tabular-nums text-[#894625] mt-1">
                      {formatDateTimeIST(blk.startAt)} → {formatDateTimeIST(blk.endAt)}
                    </p>
                  </div>
                  <DeleteBlockButton blockId={blk.id} />
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="border border-[#DFD8C8] bg-parchment p-6 space-y-4">
          <h2 className="font-editorial text-2xl font-semibold text-[#34261f]">
            Reserved Vehicle Slots ({upcomingBookings.length})
          </h2>
          {upcomingBookings.length === 0 ? (
            <p className="text-sm text-[#594e46]">No upcoming reserved bookings.</p>
          ) : (
            <div className="space-y-3 text-xs">
              {upcomingBookings.map((b) => (
                <div key={b.id} className="border border-[#EFEAE0] p-3.5">
                  <div className="flex justify-between gap-2">
                    <Link
                      href={`/admin/bookings/${b.id}`}
                      className="font-semibold text-[#894625] underline"
                    >
                      {b.bookingReference} · {b.vehicle.name}
                    </Link>
                    <span className="font-semibold">{b.bookingStatus}</span>
                  </div>
                  <p className="tabular-nums text-[#594e46] mt-1">
                    {formatDateTimeIST(b.pickupAt)} → {formatDateTimeIST(b.returnAt)}
                  </p>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
