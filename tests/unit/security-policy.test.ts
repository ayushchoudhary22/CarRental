import { describe, expect, it } from "vitest";
import { availabilityCheckSchema, createBookingSchema, profileUpdateSchema, registerSchema } from "@/lib/validation";
import { NextRequest } from "next/server";
import { proxy } from "@/proxy";

const profile = { fullName: "Test User", phone: "9829000001" };
const trip = { vehicleId: "test", pickupDate: "2030-01-01", pickupTime: "09:00",
  returnDate: "2030-01-02", returnTime: "12:00", estimatedKm: 300 };
describe("Public request contracts", () => {
  it("only accepts editable identity fields", () => {
    expect(profileUpdateSchema.safeParse(profile).success).toBe(true);
    expect(profileUpdateSchema.safeParse({ ...profile, credits: 5 }).success).toBe(false);
    const registration = { ...profile, email: "user@example.org", password: "TestUser123" };
    expect(registerSchema.safeParse(registration).success).toBe(true);
    expect(registerSchema.safeParse({ ...registration, role: "ADMIN" }).success).toBe(false);
  });

  it("reserves pricing decisions for the server", () => {
    const booking = { ...trip, customerName: profile.fullName, customerPhone: profile.phone,
      customerEmail: "user@example.org", pickupLocation: "Jaipur", destination: "Agra", idempotencyKey: "example-key" };
    expect(createBookingSchema.safeParse(booking).success).toBe(true);
    expect(createBookingSchema.safeParse({ ...booking, payableNowPaise: 1 }).success).toBe(false);
  });

  it.each([0, -1, 1.5, 50001, "20.3", [50]])("enforces the distance contract for %j", estimatedKm => {
    expect(availabilityCheckSchema.safeParse({ ...trip, estimatedKm }).success).toBe(false);
  });

  it("generates a fresh script nonce for every page response", () => {
    const policy = () => proxy(new NextRequest("https://example.org/")).headers.get("content-security-policy")!;
    const first = policy();
    expect(first).toContain("'nonce-");
    expect(first.match(/script-src[^;]+/)?.[0]).not.toContain("unsafe-inline");
    expect(policy()).not.toEqual(first);
  });
});
