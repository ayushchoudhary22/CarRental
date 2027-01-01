import type { Metadata } from "next";
import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { formatINRPaise } from "@/lib/format";

export const metadata: Metadata = {
  title: "Manage Vehicles | Admin",
  robots: { index: false, follow: false },
};

export default async function AdminVehiclesPage() {
  const vehicles = await prisma.vehicle.findMany({
    orderBy: [{ isActive: "desc" }, { createdAt: "asc" }],
    include: {
      _count: { select: { bookings: true, images: true } },
    },
  });

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-4 border-b border-[#DFD8C8] pb-5">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#894625]">
            Fleet Administration
          </p>
          <h1 className="font-editorial mt-1 text-3xl sm:text-4xl font-medium text-[#34261f]">
            Manage Vehicles ({vehicles.length})
          </h1>
        </div>
        <Link
          href="/admin/vehicles/new"
          className="bg-[#34261f] px-5 py-2.5 text-xs font-semibold uppercase tracking-[0.14em] text-[#FAF8F4]"
        >
          + Add New Car
        </Link>
      </header>

      <div className="border border-[#DFD8C8] bg-parchment">
        <table className="responsive-table w-full text-left text-xs sm:text-sm">
          <thead className="border-b border-[#DFD8C8] bg-[#FAF8F4] text-[#594e46]">
            <tr>
              <th className="p-3.5">Vehicle</th>
              <th className="p-3.5">Private Reg. No.</th>
              <th className="p-3.5">Rate</th>
              <th className="p-3.5">Photos</th>
              <th className="p-3.5">Status</th>
              <th className="p-3.5">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#EFEAE0]">
            {vehicles.map((v) => (
              <tr key={v.id}>
                <td data-label="Vehicle" className="p-3.5">
                  <p className="font-semibold text-[#34261f]">{v.name}</p>
                  <p className="text-xs text-[#594e46]">
                    {v.brand} · {v.manufacturingYear} · {v.seatingCapacity} Seats
                  </p>
                </td>
                <td data-label="Private Reg. No." className="p-3.5 font-mono text-xs">{v.registrationNumber}</td>
                <td data-label="Rate" className="p-3.5 tabular-nums">
                  {formatINRPaise(v.perKmRatePaise)}/km
                  <br />
                  <span className="text-xs text-[#594e46]">
                    Min {v.minDailyKm} km/day
                  </span>
                </td>
                <td data-label="Photos" className="p-3.5 text-xs">
                  {v.mainImageUrl ? "Main + " : "No Main · "}
                  {v._count.images} gallery
                </td>
                <td data-label="Status" className="p-3.5 text-xs space-y-1">
                  <span className="block font-semibold text-[#34261f]">
                    {v.isActive ? (v.isAvailable ? "Active" : "Paused") : "Archived"}
                  </span>
                  {v.isSampleData && (
                    <span className="inline-block border border-[#D7BE89] px-1.5 py-0.5 text-[10px] text-[#8C6A2E]">
                      Sample Record
                    </span>
                  )}
                </td>
                <td data-label="Action" className="p-3.5">
                  <Link
                    href={`/admin/vehicles/${v.id}/edit`}
                    className="border border-[#34261f] px-3 py-1.5 text-xs font-semibold uppercase tracking-wider text-[#34261f]"
                  >
                    Edit & Upload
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
