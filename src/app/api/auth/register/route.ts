import { NextRequest, NextResponse } from "next/server";
import { UserRole, VerificationTokenType } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import {
  createSession,
  createVerificationToken,
  hashPassword,
} from "@/lib/auth";
import { checkRateLimit } from "@/lib/rate-limit";
import { getRequestIp, writeAuditLog } from "@/lib/audit";
import { getAppUrl } from "@/lib/env";
import { sendAccountSecurityEmail } from "@/lib/email";
import { getZodErrorMessage, registerSchema } from "@/lib/validation";

export async function POST(request: NextRequest) {
  try {
    const ip = await getRequestIp();
    const rate = await checkRateLimit({
      key: `register:${ip}`,
      limit: 10,
      windowSeconds: 900,
    });
    if (!rate.allowed) {
      return NextResponse.json(
        { error: "Too many registration attempts. Please try again shortly." },
        { status: 429 }
      );
    }

    const body = await request.json();
    const parsed = registerSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: getZodErrorMessage(parsed.error) }, { status: 400 });
    }

    const { fullName, email, phone, password } = parsed.data;

    const existing = await prisma.user.findUnique({ where: { email } });
    if (existing) {
      return NextResponse.json(
        { error: "An account with this email address already exists." },
        { status: 409 }
      );
    }

    const passwordHash = await hashPassword(password);
    const user = await prisma.user.create({
      data: {
        fullName,
        email,
        phone,
        passwordHash,
        role: UserRole.CUSTOMER,
        isActive: true,
      },
      select: {
        id: true,
        fullName: true,
        email: true,
        phone: true,
        role: true,
      },
    });

    await createSession(user.id);

    const verifyToken = await createVerificationToken(
      user.id,
      VerificationTokenType.EMAIL_VERIFY,
      60 * 24
    );
    await sendAccountSecurityEmail({
      to: user.email,
      subject: "Verify your YatraMarg Travels email address",
      heading: "Confirm your email address",
      bodyText: `Welcome to YatraMarg Travels, ${user.fullName}. Please verify your email address to complete account setup.`,
      actionUrl: `${getAppUrl()}/verify-email?token=${verifyToken}`,
      actionLabel: "Verify Email Address",
    });

    await writeAuditLog({
      actorId: user.id,
      actorRole: UserRole.CUSTOMER,
      action: "CUSTOMER_REGISTERED",
      entityType: "User",
      entityId: user.id,
      ipAddress: ip,
    });

    return NextResponse.json({ user }, { status: 201 });
  } catch (err) {
    console.error("Register error:", err instanceof Error ? err.message : "unknown");
    return NextResponse.json({ error: "Unable to complete registration." }, { status: 500 });
  }
}
