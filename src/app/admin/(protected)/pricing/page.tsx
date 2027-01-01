import { requireAdminSession } from "@/lib/auth";
import type { Metadata } from "next";
import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { getDefaultRentalPolicy } from "@/lib/settings";
import { formatINRPaise } from "@/lib/format";
import { AdminPricingForm } from "@/components/AdminPricingForm";

export const metadata: Metadata = {
  title: "Pricing & Policy | Admin",
  robots: { index: false, follow: false },
};

export default async function AdminPricingPage() {
  await requireAdminSession();
  const [policy, vehicles] = await Promise.all([
    getDefaultRentalPolicy(),
    prisma.vehicle.findMany({
      orderBy: { perKmRatePaise: "asc" },
      select: {
        id: true,
        name: true,
        perKmRatePaise: true,
        dailyRentalRatePaise: true,
        minDailyKm: true,
        driverAllowancePaise: true,
        extraKmRatePaise: true,
      },
    }),
  ]);

  return (
    <div className="space-y-8 max-w-5xl">
      <header className="border-b border-[#DFD8C8] pb-5">
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#894625]">
          Rates, Taxes & Buffers
        </p>
        <h1 className="font-editorial mt-1 text-3xl sm:text-4xl font-medium text-[#34261f]">
          Pricing Rules & Cancellation Policy
        </h1>
      </header>

      <AdminPricingForm
        initial={{
          bufferMinutesBetweenBookings: policy.bufferMinutesBetweenBookings,
          reservationHoldMinutes: policy.reservationHoldMinutes,
          taxRateBps: policy.taxRateBps,
          advancePaymentPercent: policy.advancePaymentPercent,
          freeCancellationHours: policy.freeCancellationHours,
          partialRefundHours: policy.partialRefundHours,
          partialRefundPercent: policy.partialRefundPercent,
          noRefundWithinHours: policy.noRefundWithinHours,
          cancellationNotes: policy.cancellationNotes,
          termsNotes: policy.termsNotes,
        }}
      />

      <section className="border border-[#DFD8C8] bg-parchment p-6 space-y-4">
        <h2 className="font-editorial text-2xl font-semibold text-[#34261f]">
          Per-Vehicle Rate Matrix
        </h2>
        <div>
          <table className="responsive-table w-full text-left text-xs sm:text-sm">
            <thead className="border-b border-[#DFD8C8] text-[#594e46]">
              <tr>
                <th className="py-2 pr-4">Vehicle</th>
                <th className="py-2 pr-4">Per-km</th>
                <th className="py-2 pr-4">Daily Min</th>
                <th className="py-2 pr-4">Min km/day</th>
                <th className="py-2 pr-4">Driver/day</th>
                <th className="py-2">Edit</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EFEAE0]">
              {vehicles.map((v) => (
                <tr key={v.id}>
                  <td data-label="Vehicle" className="py-2.5 pr-4 font-medium">{v.name}</td>
                  <td data-label="Per-km" className="py-2.5 pr-4 tabular-nums">{formatINRPaise(v.perKmRatePaise)}</td>
                  <td data-label="Daily Min" className="py-2.5 pr-4 tabular-nums">
                    {formatINRPaise(v.dailyRentalRatePaise)}
                  </td>
                  <td data-label="Min km/day" className="py-2.5 pr-4 tabular-nums">{v.minDailyKm} km</td>
                  <td data-label="Driver/day" className="py-2.5 pr-4 tabular-nums">
                    {formatINRPaise(v.driverAllowancePaise)}
                  </td>
                  <td data-label="Edit" className="py-2.5">
                    <Link
                      href={`/admin/vehicles/${v.id}/edit`}
                      className="text-xs text-[#894625] underline"
                    >
                      Edit Rates
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
