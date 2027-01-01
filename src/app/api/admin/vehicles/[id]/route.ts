import { NextRequest, NextResponse } from "next/server";
import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { requireApiAdmin } from "@/lib/auth";
import { writeAuditLog } from "@/lib/audit";
import { deleteStoredImage } from "@/lib/storage";
import { getZodErrorMessage, vehicleInputSchema } from "@/lib/validation";

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const admin = await requireApiAdmin();
  if (!admin) {
    return NextResponse.json({ error: "Administrator access required." }, { status: 403 });
  }

  const { id } = await context.params;
  try {
    const body = await request.json();
    const parsed = vehicleInputSchema.partial().safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: getZodErrorMessage(parsed.error) }, { status: 400 });
    }

    const existing = await prisma.vehicle.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json({ error: "Vehicle not found." }, { status: 404 });
    }

    const data = parsed.data;
    const updated = await prisma.vehicle.update({
      where: { id },
      data: {
        ...(data.name !== undefined ? { name: data.name } : {}),
        ...(data.brand !== undefined ? { brand: data.brand } : {}),
        ...(data.model !== undefined ? { model: data.model } : {}),
        ...(data.manufacturingYear !== undefined
          ? { manufacturingYear: data.manufacturingYear }
          : {}),
        ...(data.registrationNumber !== undefined
          ? { registrationNumber: data.registrationNumber }
          : {}),
        ...(data.category !== undefined ? { category: data.category } : {}),
        ...(data.seatingCapacity !== undefined ? { seatingCapacity: data.seatingCapacity } : {}),
        ...(data.luggageCapacity !== undefined ? { luggageCapacity: data.luggageCapacity } : {}),
        ...(data.luggageNote !== undefined ? { luggageNote: data.luggageNote } : {}),
        ...(data.hasAc !== undefined ? { hasAc: data.hasAc } : {}),
        ...(data.transmission !== undefined ? { transmission: data.transmission } : {}),
        ...(data.fuelType !== undefined ? { fuelType: data.fuelType } : {}),
        ...(data.description !== undefined ? { description: data.description } : {}),
        ...(data.specifications !== undefined
          ? {
              specifications: data.specifications
                ? (data.specifications as Prisma.InputJsonValue)
                : Prisma.JsonNull,
            }
          : {}),
        ...(data.mainImageAlt !== undefined ? { mainImageAlt: data.mainImageAlt } : {}),
        ...(data.perKmRatePaise !== undefined ? { perKmRatePaise: data.perKmRatePaise } : {}),
        ...(data.dailyRentalRatePaise !== undefined
          ? { dailyRentalRatePaise: data.dailyRentalRatePaise }
          : {}),
        ...(data.minRentalDays !== undefined ? { minRentalDays: data.minRentalDays } : {}),
        ...(data.minDailyKm !== undefined ? { minDailyKm: data.minDailyKm } : {}),
        ...(data.extraKmRatePaise !== undefined
          ? { extraKmRatePaise: data.extraKmRatePaise }
          : {}),
        ...(data.driverAllowancePaise !== undefined
          ? { driverAllowancePaise: data.driverAllowancePaise }
          : {}),
        ...(data.tollPolicy !== undefined ? { tollPolicy: data.tollPolicy } : {}),
        ...(data.parkingPolicy !== undefined ? { parkingPolicy: data.parkingPolicy } : {}),
        ...(data.estimatedTollPerDayPaise !== undefined
          ? { estimatedTollPerDayPaise: data.estimatedTollPerDayPaise }
          : {}),
        ...(data.estimatedParkingPerDayPaise !== undefined
          ? { estimatedParkingPerDayPaise: data.estimatedParkingPerDayPaise }
          : {}),
        ...(data.securityDepositPaise !== undefined
          ? { securityDepositPaise: data.securityDepositPaise }
          : {}),
        ...(data.isAvailable !== undefined ? { isAvailable: data.isAvailable } : {}),
        ...(data.isFeatured !== undefined ? { isFeatured: data.isFeatured } : {}),
        ...(data.isActive !== undefined ? { isActive: data.isActive } : {}),
        ...(data.isSampleData !== undefined
          ? {
              isSampleData: data.isSampleData,
              sampleDisclaimer: data.isSampleData
                ? existing.sampleDisclaimer || "Sample development record."
                : null,
            }
          : {}),
      },
    });

    await writeAuditLog({
      actorId: admin.id,
      actorRole: "ADMIN",
      action: "VEHICLE_UPDATED",
      entityType: "Vehicle",
      entityId: updated.id,
      details: { name: updated.name },
    });

    return NextResponse.json({ vehicle: updated });
  } catch (err) {
    if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === "P2002") {
      return NextResponse.json(
        { error: "Another vehicle already uses this registration number." },
        { status: 409 }
      );
    }
    return NextResponse.json({ error: "Unable to update vehicle." }, { status: 500 });
  }
}

export async function DELETE(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const admin = await requireApiAdmin();
  if (!admin) {
    return NextResponse.json({ error: "Administrator access required." }, { status: 403 });
  }

  const { id } = await context.params;
  const vehicle = await prisma.vehicle.findUnique({
    where: { id },
    include: {
      images: true,
      _count: { select: { bookings: true } },
    },
  });

  if (!vehicle) {
    return NextResponse.json({ error: "Vehicle not found." }, { status: 404 });
  }

  // Archive safely if historical bookings reference this vehicle
  if (vehicle._count.bookings > 0) {
    const archived = await prisma.vehicle.update({
      where: { id },
      data: {
        isActive: false,
        isAvailable: false,
        isFeatured: false,
      },
    });
    await writeAuditLog({
      actorId: admin.id,
      actorRole: "ADMIN",
      action: "VEHICLE_ARCHIVED",
      entityType: "Vehicle",
      entityId: id,
      details: { bookingsCount: vehicle._count.bookings },
    });
    return NextResponse.json({ archived: true, vehicle: archived });
  }

  await deleteStoredImage(vehicle.mainImagePublicId);
  for (const img of vehicle.images) {
    await deleteStoredImage(img.publicId);
  }

  await prisma.vehicle.delete({ where: { id } });

  await writeAuditLog({
    actorId: admin.id,
    actorRole: "ADMIN",
    action: "VEHICLE_DELETED",
    entityType: "Vehicle",
    entityId: id,
    details: { name: vehicle.name },
  });

  return NextResponse.json({ deleted: true });
}
