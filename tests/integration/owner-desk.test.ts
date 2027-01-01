import { randomUUID } from "node:crypto";
import { NextRequest } from "next/server";
import { afterAll, beforeAll, expect, it, vi } from "vitest";
import { prisma } from "@/lib/prisma";
import { saveDriver, setInquiryResolved } from "@/app/admin/(protected)/actions";
import { GET } from "@/app/api/bookings/[id]/route";

const tag = randomUUID();
const owner = tag + "-owner";
const guest = tag + "-guest";
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("@/lib/auth", () => ({
  requireAdminSession: async () => ({ id: owner, role: "ADMIN" }),
  requireApiUser: async () => ({ id: guest, role: "CUSTOMER" }),
}));

beforeAll(async () => {
  await prisma.user.createMany({
    data: [owner, guest].map((id) => ({
      id,
      fullName: "Desk fixture",
      email: id + "@example.org",
      passwordHash: "disabled",
      role: id === owner ? ("ADMIN" as const) : ("CUSTOMER" as const),
    })),
  });
  for (let i = 0; i < 2; i++) {
    await prisma.vehicle.create({
      data: {
        id: tag + i,
        slug: tag + i,
        name: "Test sedan",
        brand: "Test",
        model: "Sedan",
        registrationNumber: tag + i,
        category: "SEDAN",
        manufacturingYear: 2025,
        seatingCapacity: 5,
        luggageCapacity: 2,
        transmission: "MANUAL",
        fuelType: "PETROL",
        description: "Owner desk fixture",
        perKmRatePaise: 1200,
        dailyRentalRatePaise: 300000,
        minDailyKm: 250,
        extraKmRatePaise: 1200,
        driverAllowancePaise: 30000,
        tollPolicy: "Actuals",
        parkingPolicy: "Actuals",
        bookings: {
          create: {
            id: tag + i,
            customerId: guest,
            bookingReference: tag + i,
            idempotencyKey: tag + i,
            pickupAt: new Date(Date.now() + 86400000),
            returnAt: new Date(Date.now() + 172800000),
            pickupLocation: "Jaipur",
            destination: "Ajmer",
            estimatedKm: 140,
            billedDays: 1,
            customerName: "Desk fixture",
            customerPhone: "9000000000",
            customerEmail: guest + "@example.org",
            bookingStatus: "CONFIRMED",
          },
        },
      },
    });
  }
});
afterAll(async () => {
  await prisma.booking.deleteMany({ where: { customerId: guest } });
  await prisma.vehicle.deleteMany({ where: { id: { in: [tag + 0, tag + 1] } } });
  await prisma.contactInquiry.deleteMany({ where: { id: tag } });
  await prisma.auditLog.deleteMany({ where: { actorId: owner } });
  await prisma.user.deleteMany({ where: { id: { in: [guest, owner] } } });
});

it("rejects overlapping assignments and keeps driver details off the guest API", async () => {
  const form = new FormData();
  form.set("name", "Test driver");
  form.set("phone", "+91 9123456789");
  form.set("notes", "Private dispatch note");
  expect(await saveDriver(tag + 0, "", form)).toBe("Driver saved.");
  form.set("phone", "9123456789");
  expect(await saveDriver(tag + 1, "", form)).toContain("overlapping");
  const response = await GET(new NextRequest("http://localhost/api/bookings/" + tag + 0), {
    params: Promise.resolve({ id: tag + 0 }),
  });
  expect(response.status).toBe(200);
  const { booking } = await response.json();
  expect(booking.id).toBe(tag + 0);
  expect(booking).not.toHaveProperty("dispatch");
});

it("resolves and reopens a customer inquiry with an audit trail", async () => {
  await prisma.contactInquiry.create({
    data: {
      id: tag,
      name: "Guest",
      phone: "9000000000",
      email: "guest@example.org",
      subject: "Trip",
      message: "Airport pickup",
    },
  });
  for (const resolved of [true, false]) {
    await setInquiryResolved(tag, resolved);
    const entry = await prisma.contactInquiry.findUniqueOrThrow({ where: { id: tag } });
    expect(Boolean(entry.resolvedAt)).toBe(resolved);
  }
  expect(await prisma.auditLog.count({ where: { actorId: owner, entityId: tag } })).toBe(2);
});
