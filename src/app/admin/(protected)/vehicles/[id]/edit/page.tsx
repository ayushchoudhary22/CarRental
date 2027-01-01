import { requireAdminSession } from "@/lib/auth";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { AdminVehicleForm } from "@/components/AdminVehicleForm";

export const metadata: Metadata = {
  title: "Edit Vehicle | Admin",
  robots: { index: false, follow: false },
};

export default async function AdminEditVehiclePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await requireAdminSession();
  const { id } = await params;
  const vehicle = await prisma.vehicle.findUnique({
    where: { id },
    include: { images: { orderBy: { sortOrder: "asc" } } },
  });

  if (!vehicle) {
    notFound();
  }

  return (
    <div className="space-y-6 max-w-5xl">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#DFD8C8] pb-4">
        <div>
          <Link href="/admin/vehicles" className="text-xs font-medium text-[#894625] underline">
            ← Back to Vehicles
          </Link>
          <h1 className="font-editorial mt-2 text-3xl sm:text-4xl font-medium text-[#34261f]">
            Edit {vehicle.name}
          </h1>
        </div>
        <Link
          href={`/fleet/${vehicle.slug}`}
          className="border border-[#34261f] px-4 py-2 text-xs font-semibold uppercase tracking-wider text-[#34261f]"
        >
          Preview Public Page
        </Link>
      </div>

      <AdminVehicleForm
        mode="edit"
        initial={{
          id: vehicle.id,
          name: vehicle.name,
          brand: vehicle.brand,
          model: vehicle.model,
          manufacturingYear: vehicle.manufacturingYear,
          registrationNumber: vehicle.registrationNumber,
          category: vehicle.category,
          seatingCapacity: vehicle.seatingCapacity,
          luggageCapacity: vehicle.luggageCapacity,
          luggageNote: vehicle.luggageNote || "",
          hasAc: vehicle.hasAc,
          transmission: vehicle.transmission,
          fuelType: vehicle.fuelType,
          description: vehicle.description,
          perKmRateRupees: vehicle.perKmRatePaise / 100,
          dailyRentalRateRupees: vehicle.dailyRentalRatePaise / 100,
          minRentalDays: vehicle.minRentalDays,
          minDailyKm: vehicle.minDailyKm,
          extraKmRateRupees: vehicle.extraKmRatePaise / 100,
          driverAllowanceRupees: vehicle.driverAllowancePaise / 100,
          estimatedTollPerDayRupees: vehicle.estimatedTollPerDayPaise / 100,
          estimatedParkingPerDayRupees: vehicle.estimatedParkingPerDayPaise / 100,
          securityDepositRupees: vehicle.securityDepositPaise / 100,
          tollPolicy: vehicle.tollPolicy,
          parkingPolicy: vehicle.parkingPolicy,
          isAvailable: vehicle.isAvailable,
          isFeatured: vehicle.isFeatured,
          isActive: vehicle.isActive,
          isSampleData: vehicle.isSampleData,
          mainImageUrl: vehicle.mainImageUrl,
          mainImageAlt: vehicle.mainImageAlt,
          images: vehicle.images.map((img) => ({
            id: img.id,
            url: img.url,
            altText: img.altText,
          })),
        }}
      />
    </div>
  );
}
