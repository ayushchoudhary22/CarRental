import { NextRequest, NextResponse } from "next/server";
import { safeCompare } from "@/lib/auth";
import { expireStaleReservations } from "@/lib/availability";

export async function POST(request: NextRequest) {
  const cronSecret = process.env.CRON_SECRET?.trim();
  if (!cronSecret) {
    return NextResponse.json({ error: "CRON_SECRET is not configured." }, { status: 500 });
  }

  const authHeader = request.headers.get("authorization") || "";
  const token = authHeader.startsWith("Bearer ") ? authHeader.slice(7) : "";
  if (!token || !safeCompare(token, cronSecret)) {
    return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  }

  const expiredCount = await expireStaleReservations();
  return NextResponse.json({ ok: true, expiredCount });
}
