import type { Metadata } from "next";
import Link from "next/link";
import { BookingStatus, PaymentStatus, RefundStatus } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { expireStaleReservations } from "@/lib/availability";
import { getCompanySettings } from "@/lib/settings";
import { formatDateInputValueIST, formatDateTimeIST, formatINRPaise } from "@/lib/format";

export const metadata: Metadata = {
  title: "Admin Dashboard",
  robots: { index: false, follow: false },
};

export default async function AdminDashboardPage() {
  await expireStaleReservations();
  const settings = await getCompanySettings();

  const todayISTDate = formatDateInputValueIST(new Date());
  const todayStart = new Date(`${todayISTDate}T00:00:00+05:30`);
  const todayEnd = new Date(`${todayISTDate}T23:59:59+05:30`);
  const now = new Date();

  const [
    totalVehicles,
    activeVehicles,
    sampleVehicles,
    todaysBookings,
    upcomingBookings,
    completedTrips,
    pendingPaymentsCount,
    capturedAggregate,
    refundedAggregate,
    recentBookings,
    pendingReviewsCount,
  ] = await Promise.all([
    prisma.vehicle.count(),
    prisma.vehicle.count({ where: { isActive: true } }),
    prisma.vehicle.count({ where: { isSampleData: true } }),
    prisma.booking.count({
      where: {
        createdAt: { gte: todayStart, lte: todayEnd },
      },
    }),
    prisma.booking.count({
      where: {
        bookingStatus: { in: [BookingStatus.CONFIRMED, BookingStatus.IN_PROGRESS] },
        pickupAt: { gte: now },
      },
    }),
    prisma.booking.count({
      where: { bookingStatus: BookingStatus.COMPLETED },
    }),
    prisma.booking.count({
      where: { bookingStatus: BookingStatus.PENDING_PAYMENT },
    }),
    prisma.payment.aggregate({
      where: { status: { in: [PaymentStatus.CAPTURED, PaymentStatus.PARTIALLY_REFUNDED] } },
      _sum: { amountPaise: true },
    }),
    prisma.refund.aggregate({
      where: { status: RefundStatus.PROCESSED },
      _sum: { amountPaise: true },
    }),
    prisma.booking.findMany({
      orderBy: { createdAt: "desc" },
      take: 8,
      include: {
        vehicle: { select: { name: true } },
        pricingSnapshot: { select: { totalEstimatedPaise: true } },
      },
    }),
    prisma.review.count({ where: { moderationStatus: "PENDING" } }),
  ]);

  const netVerifiedRevenuePaise = Math.max(
    0,
    (capturedAggregate._sum.amountPaise ?? 0) - (refundedAggregate._sum.amountPaise ?? 0)
  );

  const metrics = [
    { label: "Total Vehicles", value: String(totalVehicles), sub: `${activeVehicles} active` },
    { label: "Today's Bookings (IST)", value: String(todaysBookings), sub: "Created today" },
    { label: "Upcoming Confirmed Trips", value: String(upcomingBookings), sub: "Active schedule" },
    { label: "Completed Trips", value: String(completedTrips), sub: "Finished journeys" },
    {
      label: "Verified Net Revenue",
      value: formatINRPaise(netVerifiedRevenuePaise),
      sub: "Captured minus refunds",
    },
    {
      label: "Pending Checkouts",
      value: String(pendingPaymentsCount),
      sub: `${pendingReviewsCount} reviews awaiting moderation`,
    },
  ];

  return (
    <div className="space-y-8">
      <header className="flex flex-wrap items-end justify-between gap-4 border-b border-[#DFD8C8] pb-5">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#894625]">
            Operations Overview
          </p>
          <h1 className="font-editorial mt-1 text-3xl sm:text-4xl font-medium text-[#34261f]">
            {settings.companyName} Dashboard
          </h1>
        </div>
        <div className="flex flex-wrap gap-3">
          <Link
            href="/admin/vehicles/new"
            className="bg-[#34261f] px-4 py-2 text-xs font-semibold uppercase tracking-wider text-[#FAF8F4]"
          >
            Add Vehicle
          </Link>
          <Link
            href="/admin/availability"
            className="border border-[#34261f] px-4 py-2 text-xs font-semibold uppercase tracking-wider text-[#34261f]"
          >
            Manage Blocks
          </Link>
        </div>
      </header>

      {(!settings.isProfileVerified || sampleVehicles > 0) && (
        <div className="border border-[#B89352] bg-[#F2EDE3] p-4 text-xs sm:text-sm text-[#34261f] space-y-1">
          <p className="font-semibold">Pre-Launch Operator Checklist</p>
          {sampleVehicles > 0 && (
            <p>
              • {sampleVehicles} vehicle(s) are currently marked as sample starter records. Update
              verified specifications, private registration numbers, and upload real car photos in{" "}
              <Link href="/admin/vehicles" className="underline text-[#894625]">
                Vehicles & Photos
              </Link>
              .
            </p>
          )}
          {!settings.isProfileVerified && (
            <p>
              • Company office address, phone, GSTIN, and grievance contact contain editable
              placeholders. Confirm them in{" "}
              <Link href="/admin/settings" className="underline text-[#894625]">
                Company Settings
              </Link>
              .
            </p>
          )}
        </div>
      )}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {metrics.map((m) => (
          <div key={m.label} className="border border-[#DFD8C8] bg-parchment p-5">
            <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#594e46]">
              {m.label}
            </p>
            <p className="tabular-nums mt-2 font-editorial text-3xl font-semibold text-[#34261f]">
              {m.value}
            </p>
            <p className="mt-1 text-xs text-[#894625]">{m.sub}</p>
          </div>
        ))}
      </div>

      <section className="border border-[#DFD8C8] bg-parchment p-6">
        <div className="flex items-center justify-between border-b border-[#EFEAE0] pb-4">
          <h2 className="font-editorial text-2xl font-semibold text-[#34261f]">Recent Bookings</h2>
          <Link href="/admin/bookings" className="text-xs font-semibold text-[#894625] underline">
            View All Bookings
          </Link>
        </div>

        {recentBookings.length === 0 ? (
          <p className="py-6 text-sm text-[#594e46]">No bookings recorded yet.</p>
        ) : (
          <div className="mt-4 ">
            <table className="responsive-table w-full text-left text-xs sm:text-sm">
              <thead className="border-b border-[#DFD8C8] text-[#594e46]">
                <tr>
                  <th className="py-2.5 pr-4">Reference</th>
                  <th className="py-2.5 pr-4">Customer</th>
                  <th className="py-2.5 pr-4">Vehicle</th>
                  <th className="py-2.5 pr-4">Pickup (IST)</th>
                  <th className="py-2.5 pr-4">Estimate</th>
                  <th className="py-2.5">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EFEAE0]">
                {recentBookings.map((b) => (
                  <tr key={b.id}>
                    <td data-label="Reference" className="py-3 pr-4 font-medium">
                      <Link href={`/admin/bookings/${b.id}`} className="text-[#894625] underline">
                        {b.bookingReference}
                      </Link>
                    </td>
                    <td data-label="Customer" className="py-3 pr-4">{b.customerName}</td>
                    <td data-label="Vehicle" className="py-3 pr-4">{b.vehicle.name}</td>
                    <td data-label="Pickup (IST)" className="py-3 pr-4 tabular-nums">{formatDateTimeIST(b.pickupAt)}</td>
                    <td data-label="Estimate" className="py-3 pr-4 tabular-nums">
                      {b.pricingSnapshot
                        ? formatINRPaise(b.pricingSnapshot.totalEstimatedPaise)
                        : "-"}
                    </td>
                    <td data-label="Status" className="py-3 text-xs font-semibold">{b.bookingStatus}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
