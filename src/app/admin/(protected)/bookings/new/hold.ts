"use server";

import { requireAdminSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { createTransactionalBooking, BookingConflictError } from "@/lib/booking-service";
import { parseISTDateTime } from "@/lib/format";
import { createBookingSchema, getZodErrorMessage } from "@/lib/validation";
import { revalidatePath } from "next/cache";

export async function holdCar(form: FormData) {
  const actor = await requireAdminSession();
  if (!form.get("key")) return { error: "Check the fare again before placing the hold." };
  const email = String(form.get("customerEmail")).trim().toLowerCase();
  const customer = await prisma.user.findFirst({
    where: { email, role: "CUSTOMER", isActive: true },
    select: { id: true, fullName: true, phone: true },
  });
  if (!customer) return { error: "No active customer found. Ask the guest to register first." };
  const parsed = createBookingSchema.safeParse({
    ...Object.fromEntries(form),
    customerEmail: email,
    customerName: customer.fullName,
    customerPhone: customer.phone,
    idempotencyKey: "desk-" + actor.id + "-" + String(form.get("key")),
  });
  if (!parsed.success) return { error: getZodErrorMessage(parsed.error) };
  const data = parsed.data;
  const pickupAt = parseISTDateTime(data.pickupDate, data.pickupTime);
  const returnAt = parseISTDateTime(data.returnDate, data.returnTime);
  if (!pickupAt || !returnAt) return { error: "Check the pickup and return dates." };
  try {
    const { booking } = await createTransactionalBooking({
      ...data,
      customerId: customer.id,
      adminActorId: actor.id,
      pickupAt,
      returnAt,
    });
    revalidatePath("/admin/dashboard");
    revalidatePath("/admin/bookings");
    return { id: booking.id };
  } catch (error) {
    return {
      error:
        error instanceof BookingConflictError
          ? error.message
          : "Unable to reserve the car. Check bookings before retrying.",
    };
  }
}
