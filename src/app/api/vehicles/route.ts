import { NextRequest, NextResponse } from "next/server";
import { VehicleCategory } from "@prisma/client";
import { getPublicFleet } from "@/lib/vehicle-queries";

export async function GET(request: NextRequest) {
  const { searchParams } = request.nextUrl;
  const categoryParam = searchParams.get("category");
  const minSeatsParam = searchParams.get("minSeats");
  const featuredParam = searchParams.get("featured");

  const validCategories = new Set<string>([
    "SEDAN",
    "EXECUTIVE_SEDAN",
    "SUV",
    "LUXURY_SUV",
    "HATCHBACK",
  ]);

  const category =
    categoryParam && validCategories.has(categoryParam)
      ? (categoryParam as VehicleCategory)
      : undefined;

  const minSeats = minSeatsParam ? Number.parseInt(minSeatsParam, 10) : undefined;
  const featuredOnly = featuredParam === "true";

  const vehicles = await getPublicFleet({
    category,
    minSeats: Number.isFinite(minSeats) ? minSeats : undefined,
    featuredOnly,
  });

  return NextResponse.json({ vehicles });
}
