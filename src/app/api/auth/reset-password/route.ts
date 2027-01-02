import { checkRateLimit } from "@/lib/rate-limit";
import { getRequestIp } from "@/lib/audit";
import { NextRequest, NextResponse } from "next/server";
import { VerificationTokenType } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import {
  consumeVerificationToken,
  hashPassword,
} from "@/lib/auth";
import { writeAuditLog } from "@/lib/audit";
import { getZodErrorMessage, strongPasswordSchema } from "@/lib/validation";
import { z } from "zod";

const resetSchema = z.object({
  token: z.string().trim().min(16).max(256),
  password: strongPasswordSchema,
});

export async function POST(request: NextRequest) {
  const rate = await checkRateLimit({
    key: "reset-password:" + await getRequestIp(), limit: 10, windowSeconds: 900,
  });
  if (!rate.allowed) return NextResponse.json({ error: "Try again in 15 minutes." }, { status: 429 });
  const body = await request.json();
  const parsed = resetSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: getZodErrorMessage(parsed.error) }, { status: 400 });
  }

  const consumed = await consumeVerificationToken(
    parsed.data.token,
    VerificationTokenType.PASSWORD_RESET
  );
  if (!consumed) {
    return NextResponse.json(
      { error: "This password reset link is invalid or has expired." },
      { status: 400 }
    );
  }

  const passwordHash = await hashPassword(parsed.data.password);
  const userId = consumed.userId;
  const now = new Date();
  await prisma.$transaction([
    prisma.user.update({ where: { id: userId }, data: { passwordHash } }),
    prisma.session.updateMany({ where: { userId, revokedAt: null }, data: { revokedAt: now } }),
    prisma.verificationToken.updateMany({
      where: { userId, type: VerificationTokenType.PASSWORD_RESET, usedAt: null },
      data: { usedAt: now },
    }),
  ]);
  await writeAuditLog({
    actorId: consumed.userId,
    action: "PASSWORD_RESET_COMPLETED",
    entityType: "User",
    entityId: consumed.userId,
  });

  return NextResponse.json({ ok: true });
}
