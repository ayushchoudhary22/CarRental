import { NextRequest, NextResponse } from "next/server";
import { VerificationTokenType } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import {
  consumeVerificationToken,
  hashPassword,
  revokeAllUserSessions,
} from "@/lib/auth";
import { writeAuditLog } from "@/lib/audit";
import { getZodErrorMessage, strongPasswordSchema } from "@/lib/validation";
import { z } from "zod";

const resetSchema = z.object({
  token: z.string().trim().min(16),
  password: strongPasswordSchema,
});

export async function POST(request: NextRequest) {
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
  await prisma.user.update({
    where: { id: consumed.userId },
    data: { passwordHash },
  });

  await revokeAllUserSessions(consumed.userId);
  await writeAuditLog({
    actorId: consumed.userId,
    action: "PASSWORD_RESET_COMPLETED",
    entityType: "User",
    entityId: consumed.userId,
  });

  return NextResponse.json({ ok: true });
}
