import { NextRequest, NextResponse } from "next/server";
import { VerificationTokenType } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { consumeVerificationToken } from "@/lib/auth";
import { z } from "zod";

const verifySchema = z.object({
  token: z.string().trim().min(16),
});

export async function POST(request: NextRequest) {
  const body = await request.json();
  const parsed = verifySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid verification token." }, { status: 400 });
  }

  const consumed = await consumeVerificationToken(
    parsed.data.token,
    VerificationTokenType.EMAIL_VERIFY
  );
  if (!consumed) {
    return NextResponse.json(
      { error: "Verification link is invalid or has expired." },
      { status: 400 }
    );
  }

  await prisma.user.update({
    where: { id: consumed.userId },
    data: { emailVerifiedAt: new Date() },
  });

  return NextResponse.json({ ok: true });
}
