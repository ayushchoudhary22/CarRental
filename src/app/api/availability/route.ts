import { NextRequest, NextResponse } from "next/server";
import { checkVehicleAvailability, findAlternativesForSlot } from "@/lib/availability";
import { parseISTDateTime } from "@/lib/format";
import { checkRateLimit } from "@/lib/rate-limit";
import { getRequestIp } from "@/lib/audit";
import { availabilityCheckSchema, getZodErrorMessage } from "@/lib/validation";

export async function POST(request: NextRequest) {
  try {
    const ip = await getRequestIp();
    const rate = await checkRateLimit({
      key: `availability:${ip}`,
      limit: 60,
      windowSeconds: 300,
    });
    if (!rate.allowed) {
      return NextResponse.json(
        { error: "Too many availability checks. Please wait a moment." },
        { status: 429 }
      );
    }

    const body = await request.json();
    const parsed = availabilityCheckSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: getZodErrorMessage(parsed.error) }, { status: 400 });
    }

    const { vehicleId, pickupDate, pickupTime, returnDate, returnTime, estimatedKm } = parsed.data;
    const pickupAt = parseISTDateTime(pickupDate, pickupTime);
    const returnAt = parseISTDateTime(returnDate, returnTime);

    if (!pickupAt || !returnAt || returnAt.getTime() - pickupAt.getTime() > 365 * 86400000) {
      return NextResponse.json(
        { error: "Invalid pickup or return date/time format." },
        { status: 400 }
      );
    }

    const result = await checkVehicleAvailability({
      vehicleId,
      pickupAt,
      returnAt,
      estimatedKm,
    });

    if (!result.available) {
      const alternatives = await findAlternativesForSlot({
        vehicleId,
        pickupAt,
        returnAt,
        estimatedKm,
      });

      return NextResponse.json({
        available: false,
        reason: result.reason,
        pricing: result.pricing ?? null,
        alternativeCars: alternatives.alternativeCars,
        alternativeSlots: alternatives.alternativeSlots,
      });
    }

    return NextResponse.json({
      available: true,
      pricing: result.pricing,
      pickupAt: pickupAt.toISOString(),
      returnAt: returnAt.toISOString(),
    });
  } catch (err) {
    console.error("Availability error:", err instanceof Error ? err.message : "unknown");
    return NextResponse.json({ error: "Unable to check availability." }, { status: 500 });
  }
}
