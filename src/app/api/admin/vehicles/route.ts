import { NextRequest, NextResponse } from "next/server";
import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { requireApiAdmin } from "@/lib/auth";
import { slugify } from "@/lib/format";
import { writeAuditLog } from "@/lib/audit";
import { getZodErrorMessage, vehicleInputSchema } from "@/lib/validation";

export async function GET() {
  const admin = await requireApiAdmin();
  if (!admin) {
    return NextResponse.json({ error: "Administrator access required." }, { status: 403 });
  }

  const vehicles = await prisma.vehicle.findMany({
    orderBy: [{ isActive: "desc" }, { createdAt: "desc" }],
    include: {
      images: { orderBy: { sortOrder: "asc" } },
      _count: { select: { bookings: true } },
    },
  });

  return NextResponse.json({ vehicles });
}

export async function POST(request: NextRequest) {
  const admin = await requireApiAdmin();
  if (!admin) {
    return NextResponse.json({ error: "Administrator access required." }, { status: 403 });
  }

  try {
    const body = await request.json();
    const parsed = vehicleInputSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: getZodErrorMessage(parsed.error) }, { status: 400 });
    }

    const data = parsed.data;
    const baseSlug = slugify(data.name) || slugify(`${data.brand}-${data.model}`);
    let uniqueSlug = baseSlug;
    let counter = 1;
    while (await prisma.vehicle.findUnique({ where: { slug: uniqueSlug } })) {
      counter += 1;
      uniqueSlug = `${baseSlug}-${counter}`;
    }

    const vehicle = await prisma.vehicle.create({
      data: {
        slug: uniqueSlug,
        name: data.name,
        brand: data.brand,
        model: data.model,
        manufacturingYear: data.manufacturingYear,
        registrationNumber: data.registrationNumber,
        category: data.category,
        seatingCapacity: data.seatingCapacity,
        luggageCapacity: data.luggageCapacity,
        luggageNote: data.luggageNote || null,
        hasAc: data.hasAc,
        transmission: data.transmission,
        fuelType: data.fuelType,
        description: data.description,
        specifications: data.specifications
          ? (data.specifications as Prisma.InputJsonValue)
          : Prisma.JsonNull,
        mainImageUrl: data.mainImageUrl || null,
        mainImagePublicId: data.mainImagePublicId || null,
        mainImageAlt: data.mainImageAlt || `${data.name} rental car`,
        perKmRatePaise: data.perKmRatePaise,
        dailyRentalRatePaise: data.dailyRentalRatePaise,
        minRentalDays: data.minRentalDays,
        minDailyKm: data.minDailyKm,
        extraKmRatePaise: data.extraKmRatePaise,
        driverAllowancePaise: data.driverAllowancePaise,
        tollPolicy: data.tollPolicy,
        parkingPolicy: data.parkingPolicy,
        estimatedTollPerDayPaise: data.estimatedTollPerDayPaise,
        estimatedParkingPerDayPaise: data.estimatedParkingPerDayPaise,
        securityDepositPaise: data.securityDepositPaise,
        isAvailable: data.isAvailable,
        isFeatured: data.isFeatured,
        isActive: data.isActive,
        isSampleData: data.isSampleData,
        sampleDisclaimer: data.isSampleData
          ? "Marked as sample development data by admin."
          : null,
      },
    });

    await writeAuditLog({
      actorId: admin.id,
      actorRole: "ADMIN",
      action: "VEHICLE_CREATED",
      entityType: "Vehicle",
      entityId: vehicle.id,
      details: { name: vehicle.name, slug: vehicle.slug },
    });

    return NextResponse.json({ vehicle }, { status: 201 });
  } catch (err) {
    if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === "P2002") {
      return NextResponse.json(
        { error: "A vehicle with this registration number already exists." },
        { status: 409 }
      );
    }
    return NextResponse.json({ error: "Unable to create vehicle." }, { status: 500 });
  }
}
