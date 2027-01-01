import { NextRequest, NextResponse } from "next/server";
import { BookingStatus } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { requireApiAdmin } from "@/lib/auth";
import { parseISTDateTime } from "@/lib/format";
import { writeAuditLog } from "@/lib/audit";
import { availabilityBlockSchema, getZodErrorMessage } from "@/lib/validation";

export async function GET() {
  const admin = await requireApiAdmin();
  if (!admin) {
    return NextResponse.json({ error: "Administrator access required." }, { status: 403 });
  }

  const blocks = await prisma.availabilityBlock.findMany({
    orderBy: { startAt: "asc" },
    include: {
      vehicle: { select: { id: true, name: true, slug: true } },
    },
  });

  return NextResponse.json({ blocks });
}

export async function POST(request: NextRequest) {
  const admin = await requireApiAdmin();
  if (!admin) {
    return NextResponse.json({ error: "Administrator access required." }, { status: 403 });
  }

  try {
    const body = await request.json();
    const parsed = availabilityBlockSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: getZodErrorMessage(parsed.error) }, { status: 400 });
    }

    const startAt = parseISTDateTime(parsed.data.startDate, parsed.data.startTime);
    const endAt = parseISTDateTime(parsed.data.endDate, parsed.data.endTime);

    if (!startAt || !endAt || startAt >= endAt) {
      return NextResponse.json(
        { error: "Block end date/time must be after start date/time." },
        { status: 400 }
      );
    }

    // Warn/block if a confirmed or active booking already exists in this range
    const conflict = await prisma.booking.findFirst({
      where: {
        vehicleId: parsed.data.vehicleId,
        bookingStatus: { in: [BookingStatus.CONFIRMED, BookingStatus.IN_PROGRESS] },
        pickupAt: { lt: endAt },
        returnAt: { gt: startAt },
      },
      select: { bookingReference: true },
    });

    if (conflict) {
      return NextResponse.json(
        {
          error: `Confirmed booking ${conflict.bookingReference} overlaps this period. Cancel or reschedule that booking before blocking.`,
        },
        { status: 409 }
      );
    }

    const block = await prisma.availabilityBlock.create({
      data: {
        vehicleId: parsed.data.vehicleId,
        startAt,
        endAt,
        type: parsed.data.type,
        reason: parsed.data.reason,
        createdById: admin.id,
      },
      include: {
        vehicle: { select: { id: true, name: true } },
      },
    });

    await writeAuditLog({
      actorId: admin.id,
      actorRole: "ADMIN",
      action: "AVAILABILITY_BLOCK_CREATED",
      entityType: "AvailabilityBlock",
      entityId: block.id,
      details: { vehicleId: block.vehicleId, type: block.type },
    });

    return NextResponse.json({ block }, { status: 201 });
  } catch {
    return NextResponse.json({ error: "Unable to create availability block." }, { status: 500 });
  }
}

export async function DELETE(request: NextRequest) {
  const admin = await requireApiAdmin();
  if (!admin) {
    return NextResponse.json({ error: "Administrator access required." }, { status: 403 });
  }

  const id = request.nextUrl.searchParams.get("id");
  if (!id) {
    return NextResponse.json({ error: "Block ID is required." }, { status: 400 });
  }

  await prisma.availabilityBlock.delete({ where: { id } }).catch(() => null);
  await writeAuditLog({
    actorId: admin.id,
    actorRole: "ADMIN",
    action: "AVAILABILITY_BLOCK_DELETED",
    entityType: "AvailabilityBlock",
    entityId: id,
  });

  return NextResponse.json({ ok: true });
}
