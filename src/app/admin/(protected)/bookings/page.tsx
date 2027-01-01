import type { Metadata } from "next";
import Link from "next/link";
import { BookingStatus } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { expireStaleReservations } from "@/lib/availability";
import { formatDateTimeIST, formatINRPaise } from "@/lib/format";

export const metadata: Metadata = {
  title: "Manage Bookings | Admin",
  robots: { index: false, follow: false },
};

export default async function AdminBookingsPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string }>;
}) {
  await expireStaleReservations();
  const sp = await searchParams;
  const validStatuses = new Set<string>([
    "PENDING_PAYMENT",
    "CONFIRMED",
    "IN_PROGRESS",
    "COMPLETED",
    "CANCELLED",
    "EXPIRED",
    "PAYMENT_FAILED",
  ]);
  const filterStatus =
    sp.status && validStatuses.has(sp.status) ? (sp.status as BookingStatus) : undefined;

  const bookings = await prisma.booking.findMany({
    where: filterStatus ? { bookingStatus: filterStatus } : undefined,
    orderBy: { createdAt: "desc" },
    include: {
      vehicle: { select: { name: true } },
      pricingSnapshot: { select: { totalEstimatedPaise: true, finalTotalPaise: true } },
    },
  });

  const tabs = [
    "",
    "CONFIRMED",
    "PENDING_PAYMENT",
    "IN_PROGRESS",
    "COMPLETED",
    "CANCELLED",
    "EXPIRED",
  ];

  return (
    <div className="space-y-6">
      <header className="border-b border-[#DFD8C8] pb-5">
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#894625]">
          Reservations & Dispatch
        </p>
        <h1 className="font-editorial mt-1 text-3xl sm:text-4xl font-medium text-[#34261f]">
          All Bookings ({bookings.length})
        </h1>

        <div className="mt-4 flex flex-wrap gap-2">
          {tabs.map((tab) => {
            const active = (filterStatus || "") === tab;
            return (
              <Link
                key={tab || "ALL"}
                href={tab ? `/admin/bookings?status=${tab}` : "/admin/bookings"}
                className={`border px-3 py-1.5 text-xs font-medium ${
                  active
                    ? "border-[#34261f] bg-[#34261f] text-[#FAF8F4]"
                    : "border-[#DFD8C8] bg-parchment text-[#594e46]"
                }`}
              >
                {tab ? tab.replace(/_/g, " ") : "ALL"}
              </Link>
            );
          })}
        </div>
      </header>

      <div className="border border-[#DFD8C8] bg-parchment">
        <table className="responsive-table w-full text-left text-xs sm:text-sm">
          <thead className="border-b border-[#DFD8C8] bg-[#FAF8F4] text-[#594e46]">
            <tr>
              <th className="p-3.5">Ref</th>
              <th className="p-3.5">Customer</th>
              <th className="p-3.5">Vehicle</th>
              <th className="p-3.5">Pickup (IST)</th>
              <th className="p-3.5">Fare</th>
              <th className="p-3.5">Status / Payment</th>
              <th className="p-3.5">Manage</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#EFEAE0]">
            {bookings.map((b) => (
              <tr key={b.id}>
                <td data-label="Ref" className="p-3.5 font-mono text-xs font-semibold">{b.bookingReference}</td>
                <td data-label="Customer" className="p-3.5">
                  <p className="font-medium text-[#34261f]">{b.customerName}</p>
                  <p className="text-xs text-[#594e46]">{b.customerPhone}</p>
                </td>
                <td data-label="Vehicle" className="p-3.5">{b.vehicle.name}</td>
                <td data-label="Pickup (IST)" className="p-3.5 tabular-nums text-xs">
                  {formatDateTimeIST(b.pickupAt)}
                  <br />
                  <span className="text-[#594e46]">{b.destination}</span>
                </td>
                <td data-label="Fare" className="p-3.5 tabular-nums">
                  {b.pricingSnapshot
                    ? formatINRPaise(
                        b.pricingSnapshot.finalTotalPaise ?? b.pricingSnapshot.totalEstimatedPaise
                      )
                    : "-"}
                </td>
                <td data-label="Status / Payment" className="p-3.5 text-xs">
                  <span className="block font-semibold">{b.bookingStatus}</span>
                  <span className="text-[#594e46]">{b.paymentStatus}</span>
                </td>
                <td data-label="Manage" className="p-3.5">
                  <Link
                    href={`/admin/bookings/${b.id}`}
                    className="border border-[#34261f] px-3 py-1.5 text-xs font-semibold uppercase tracking-wider text-[#34261f]"
                  >
                    Open
                  </Link>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
