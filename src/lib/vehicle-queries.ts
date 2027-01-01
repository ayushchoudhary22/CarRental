import "server-only";
import { ReviewModerationStatus, VehicleCategory } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { getCompanySettings } from "@/lib/settings";

export const PUBLIC_VEHICLE_SELECT = {
  id: true,
  slug: true,
  name: true,
  brand: true,
  model: true,
  manufacturingYear: true,
  category: true,
  seatingCapacity: true,
  luggageCapacity: true,
  luggageNote: true,
  hasAc: true,
  transmission: true,
  fuelType: true,
  description: true,
  specifications: true,
  mainImageUrl: true,
  mainImageAlt: true,
  perKmRatePaise: true,
  dailyRentalRatePaise: true,
  minRentalDays: true,
  minDailyKm: true,
  extraKmRatePaise: true,
  driverAllowancePaise: true,
  tollPolicy: true,
  parkingPolicy: true,
  estimatedTollPerDayPaise: true,
  estimatedParkingPerDayPaise: true,
  securityDepositPaise: true,
  isAvailable: true,
  isFeatured: true,
  isActive: true,
  isSampleData: true,
  sampleDisclaimer: true,
  images: {
    orderBy: { sortOrder: "asc" as const },
    select: {
      id: true,
      url: true,
      altText: true,
      sortOrder: true,
    },
  },
};

export async function getPublicFleet(filters?: {
  category?: VehicleCategory;
  minSeats?: number;
  featuredOnly?: boolean;
}) {
  const settings = await getCompanySettings();
  const vehicles = await prisma.vehicle.findMany({
    where: {
      isActive: true,
      ...(filters?.category ? { category: filters.category } : {}),
      ...(filters?.minSeats ? { seatingCapacity: { gte: filters.minSeats } } : {}),
      ...(filters?.featuredOnly ? { isFeatured: true } : {}),
    },
    orderBy: [{ isFeatured: "desc" }, { perKmRatePaise: "asc" }],
    select: {
      ...PUBLIC_VEHICLE_SELECT,
      ...(settings.exposeRegistrationPublicly ? { registrationNumber: true } : {}),
    },
  });

  return vehicles;
}

export async function getPublicVehicleBySlug(slug: string) {
  const settings = await getCompanySettings();
  const vehicle = await prisma.vehicle.findFirst({
    where: { slug, isActive: true },
    select: {
      ...PUBLIC_VEHICLE_SELECT,
      ...(settings.exposeRegistrationPublicly ? { registrationNumber: true } : {}),
      reviews: {
        where: { moderationStatus: ReviewModerationStatus.APPROVED },
        orderBy: { createdAt: "desc" },
        take: 10,
        select: {
          id: true,
          rating: true,
          title: true,
          comment: true,
          createdAt: true,
          customer: {
            select: { fullName: true },
          },
        },
      },
    },
  });

  return vehicle;
}

export async function getApprovedReviews(limit = 6) {
  return prisma.review.findMany({
    where: { moderationStatus: ReviewModerationStatus.APPROVED },
    orderBy: { createdAt: "desc" },
    take: limit,
    select: {
      id: true,
      rating: true,
      title: true,
      comment: true,
      createdAt: true,
      customer: {
        select: { fullName: true },
      },
      vehicle: {
        select: { name: true, slug: true },
      },
    },
  });
}
