import { NextRequest, NextResponse } from "next/server";
import { VerificationTokenType } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { createVerificationToken } from "@/lib/auth";
import { checkRateLimit } from "@/lib/rate-limit";
import { getRequestIp } from "@/lib/audit";
import { getAppUrl, isSmtpConfigured } from "@/lib/env";
import { sendAccountSecurityEmail } from "@/lib/email";
import { z } from "zod";

const schema = z.object({
  email: z.string().trim().toLowerCase().email(),
});

export async function POST(request: NextRequest) {
  const ip = await getRequestIp();
  const rate = await checkRateLimit({
    key: `forgot:${ip}`,
    limit: 5,
    windowSeconds: 900,
  });
  if (!rate.allowed) {
    return NextResponse.json({ error: "Too many password reset requests." }, { status: 429 });
  }

  const body = await request.json();
  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Enter a valid email address." }, { status: 400 });
  }

  const user = await prisma.user.findUnique({ where: { email: parsed.data.email } });
  if (user && user.isActive && isSmtpConfigured()) {
    const token = await createVerificationToken(user.id, VerificationTokenType.PASSWORD_RESET, 60);
    await sendAccountSecurityEmail({
      to: user.email,
      subject: "Reset your YatraMarg Travels password",
      heading: "Password reset request",
      bodyText: "Use the link below within 60 minutes to choose a new password for your account.",
      actionUrl: `${getAppUrl()}/reset-password?token=${token}`,
      actionLabel: "Reset Password",
    });
  }

  return NextResponse.json({
    ok: true,
    emailConfigured: isSmtpConfigured(),
    message:
      "If an account exists for that email address and email delivery is configured, a password reset link has been sent.",
  });
}
