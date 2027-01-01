import { requireAdminSession } from "@/lib/auth";
import type { Metadata } from "next";
import Link from "next/link";
import { BookingStatus } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { expireStaleReservations } from "@/lib/availability";
import { parseISTDateTime, formatDateTimeIST, formatINRPaise } from "@/lib/format";

export const metadata: Metadata = {
  title: "Manage Bookings | Admin",
  robots: { index: false, follow: false },
};

export default async function AdminBookingsPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string; q?: string; day?: string }>;
}) {
  await requireAdminSession();
  await expireStaleReservations();
  const sp = await searchParams;
  const filterStatus = Object.values(BookingStatus).find((status) => status === sp.status);
  const q = typeof sp.q === "string" ? sp.q.trim().slice(0, 100) : "";
  const match = { contains: q, mode: "insensitive" as const };
  const date = typeof sp.day === "string" ? parseISTDateTime(sp.day, "00:00") : null;
  const bookings = await prisma.booking.findMany({
    where: {
      bookingStatus: filterStatus,
      pickupAt: date ? { gte: date, lt: new Date(+date + 86400000) } : undefined,
      OR: q
        ? [
            { bookingReference: match },
            { customerName: match },
            { customerEmail: match },
            { customerPhone: match },
            { vehicle: { name: match } },
            { vehicle: { registrationNumber: match } },
            { dispatch: { driverName: match } },
            { dispatch: { driverPhone: match } },
          ]
        : undefined,
    },
    orderBy: { createdAt: "desc" },
    include: {
      vehicle: { select: { name: true } },
      dispatch: true,
      pricingSnapshot: { select: { totalEstimatedPaise: true, finalTotalPaise: true } },
    },
  });

  return (
    <div className="space-y-6">
      <header className="border-b border-[#DFD8C8] pb-5">
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#894625]">
          Reservations & Dispatch
        </p>
        <h1 className="font-editorial mt-1 text-3xl sm:text-4xl font-medium text-[#34261f]">
          All Bookings ({bookings.length})
        </h1>
        <Link className="desk-action primary" href="/admin/bookings/new">
          New booking
        </Link>
      </header>
      <form className="desk-tools" key={JSON.stringify(sp)}>
        <label className="flex-1 basis-64">
          Guest, driver, car or booking reference
          <input name="q" defaultValue={q} type="search" maxLength={100} />
        </label>
        <label>
          Pickup date (IST)
          <input name="day" type="date" defaultValue={date ? sp.day : ""} />
        </label>
        <label>
          Status
          <select name="status" defaultValue={filterStatus ?? ""}>
            <option value="">All statuses</option>
            {Object.values(BookingStatus).map((status) => (
              <option key={status} value={status}>
                {status.replaceAll("_", " ").toLowerCase()}
              </option>
            ))}
          </select>
        </label>
        <button className="desk-action primary">Search</button>
        <Link className="desk-action" href="/admin/bookings">
          Clear
        </Link>
      </form>
      {!bookings.length && <p className="desk-empty">No bookings match this view.</p>}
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
                <td data-label="Ref" className="p-3.5 font-mono text-xs font-semibold">
                  {b.bookingReference}
                </td>
                <td data-label="Customer" className="p-3.5">
                  <p className="font-medium text-[#34261f]">{b.customerName}</p>
                  <a href={"tel:" + b.customerPhone}>{b.customerPhone}</a>
                </td>
                <td data-label="Vehicle" className="p-3.5">
                  {b.vehicle.name}
                  {b.dispatch && <small className="block">Driver · {b.dispatch.driverName}</small>}
                </td>
                <td data-label="Pickup (IST)" className="p-3.5 tabular-nums text-xs">
                  {formatDateTimeIST(b.pickupAt)}
                  <br />
                  <span className="text-[#594e46]">{b.destination}</span>
                </td>
                <td data-label="Fare" className="p-3.5 tabular-nums">
                  {b.pricingSnapshot
                    ? formatINRPaise(
                        b.pricingSnapshot.finalTotalPaise ?? b.pricingSnapshot.totalEstimatedPaise,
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
