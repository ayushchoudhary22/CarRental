import { NextRequest, NextResponse } from "next/server";
import { UserRole } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { createSession, hashPassword, safeCompare } from "@/lib/auth";
import { checkRateLimit } from "@/lib/rate-limit";
import { getRequestIp, writeAuditLog } from "@/lib/audit";
import { adminStrongPasswordSchema, getZodErrorMessage } from "@/lib/validation";
import { z } from "zod";

const setupSchema = z.object({
  bootstrapToken: z.string().trim().min(1, "Bootstrap token is required."),
  fullName: z.string().trim().min(2).max(100),
  email: z.string().trim().toLowerCase().email(),
  password: adminStrongPasswordSchema,
});

export async function POST(request: NextRequest) {
  if (process.env.NODE_ENV === "production") return new NextResponse(null, { status: 404 });
  const ip = await getRequestIp();
  const rate = await checkRateLimit({
    key: `admin-setup:${ip}`,
    limit: 5,
    windowSeconds: 900,
  });
  if (!rate.allowed) {
    return NextResponse.json({ error: "Too many setup attempts." }, { status: 429 });
  }

  const expectedToken = process.env.ADMIN_BOOTSTRAP_TOKEN?.trim();
  if (!expectedToken) {
    return NextResponse.json(
      { error: "ADMIN_BOOTSTRAP_TOKEN is not configured on the server. Use CLI `npm run admin:setup`." },
      { status: 503 }
    );
  }

  const existingAdmins = await prisma.user.count({
    where: { role: UserRole.ADMIN },
  });
  if (existingAdmins > 0) {
    return NextResponse.json(
      { error: "Admin setup is already complete and locked." },
      { status: 403 }
    );
  }

  const body = await request.json();
  const parsed = setupSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: getZodErrorMessage(parsed.error) }, { status: 400 });
  }

  if (!safeCompare(parsed.data.bootstrapToken, expectedToken)) {
    await writeAuditLog({
      action: "ADMIN_SETUP_INVALID_TOKEN",
      entityType: "User",
      ipAddress: ip,
    });
    return NextResponse.json({ error: "Invalid bootstrap token." }, { status: 403 });
  }

  const existingEmail = await prisma.user.findUnique({
    where: { email: parsed.data.email },
  });
  if (existingEmail) {
    return NextResponse.json(
      { error: "A customer account already uses this email. Use a dedicated admin email." },
      { status: 409 }
    );
  }

  const passwordHash = await hashPassword(parsed.data.password);
  const admin = await prisma.user.create({
    data: {
      fullName: parsed.data.fullName,
      email: parsed.data.email,
      passwordHash,
      role: UserRole.ADMIN,
      emailVerifiedAt: new Date(),
      isActive: true,
    },
    select: {
      id: true,
      fullName: true,
      email: true,
      role: true,
    },
  });

  await createSession(admin.id);
  await writeAuditLog({
    actorId: admin.id,
    actorRole: UserRole.ADMIN,
    action: "ADMIN_INITIAL_SETUP",
    entityType: "User",
    entityId: admin.id,
    details: { method: "WEB_SETUP" },
    ipAddress: ip,
  });

  return NextResponse.json({ admin }, { status: 201 });
}
