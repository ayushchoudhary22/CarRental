"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { requireAdminSession } from "@/lib/auth";
import { Prisma } from "@prisma/client";

export async function saveDriver(bookingId: string, _: string, form: FormData) {
  const actor = await requireAdminSession();
  const driverName = String(form.get("name") ?? "").trim();
  const driverPhone = String(form.get("phone") ?? "")
    .replace(/[ ()-]/g, "")
    .replace(/^(?:\+91|91|0)(?=\d{10}$)/, "");
  const notes = String(form.get("notes") ?? "").trim();
  if (!driverName || driverName.length > 100 || !/^[6-9]\d{9}$/.test(driverPhone) || notes.length > 500)
    return "Enter a driver name and a valid Indian mobile number.";
  try {
    const problem = await prisma.$transaction(
      async (tx) => {
        const trip = await tx.booking.findUnique({ where: { id: bookingId } });
        if (!trip || !["CONFIRMED", "IN_PROGRESS"].includes(trip.bookingStatus))
          return "This trip is no longer open for dispatch.";
        const conflict = await tx.dispatch.findFirst({
          where: {
            driverPhone,
            bookingId: { not: bookingId },
            booking: {
              bookingStatus: { in: ["CONFIRMED", "IN_PROGRESS"] },
              pickupAt: { lt: trip.returnAt },
              returnAt: { gt: trip.pickupAt },
            },
          },
          select: { booking: { select: { bookingReference: true } } },
        });
        if (conflict)
          return (
            "Driver already assigned to overlapping booking " + conflict.booking.bookingReference + "."
          );
        const data = { driverName, driverPhone, notes: notes || null };
        await tx.dispatch.upsert({ where: { bookingId }, create: { bookingId, ...data }, update: data });
        await tx.auditLog.create({
          data: {
            actorId: actor.id,
            actorRole: actor.role,
            action: "DRIVER_ASSIGNED",
            entityType: "Booking",
            entityId: bookingId,
          },
        });
        return null;
      },
      { isolationLevel: Prisma.TransactionIsolationLevel.Serializable },
    );
    if (problem) return problem;
  } catch {
    return "Could not save the assignment. Refresh and try again.";
  }
  revalidatePath("/admin/dashboard");
  revalidatePath("/admin/bookings/" + bookingId);
  return "Driver saved.";
}

export async function setInquiryResolved(id: string, resolved: boolean) {
  const actor = await requireAdminSession();
  try {
    await prisma.$transaction([
      prisma.contactInquiry.update({
        where: { id },
        data: { resolvedAt: resolved ? new Date() : null },
      }),
      prisma.auditLog.create({
        data: {
          actorId: actor.id,
          actorRole: actor.role,
          entityType: "ContactInquiry",
          entityId: id,
          action: resolved ? "INQUIRY_RESOLVED" : "INQUIRY_REOPENED",
        },
      }),
    ]);
  } catch {
    return "Update failed. Please try again.";
  }
  revalidatePath("/admin/inquiries");
  revalidatePath("/admin/dashboard");
  return resolved ? "Inquiry resolved." : "Inquiry reopened.";
}
