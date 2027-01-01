import crypto from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { getRequestIp } from "@/lib/audit";
import { consentSchema, getZodErrorMessage } from "@/lib/validation";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const parsed = consentSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: getZodErrorMessage(parsed.error) }, { status: 400 });
    }

    const [user, ip] = await Promise.all([getCurrentUser(), getRequestIp()]);
    const ipHash = crypto.createHash("sha256").update(ip).digest("hex").slice(0, 16);

    await prisma.consentRecord.create({
      data: {
        userId: user?.id ?? null,
        essentialAccepted: true,
        analyticsAccepted: parsed.data.analyticsAccepted,
        policyVersion: parsed.data.policyVersion,
        ipHash,
      },
    });

    const response = NextResponse.json({ ok: true });
    response.cookies.set(
      "ym_consent",
      JSON.stringify({
        essential: true,
        analytics: parsed.data.analyticsAccepted,
        version: parsed.data.policyVersion,
      }),
      {
        httpOnly: false,
        sameSite: "lax",
        secure: process.env.NODE_ENV === "production",
        path: "/",
        maxAge: 60 * 60 * 24 * 180,
      }
    );

    return response;
  } catch {
    return NextResponse.json({ error: "Unable to save consent preferences." }, { status: 500 });
  }
}
