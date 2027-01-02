import { NextRequest, NextResponse } from "next/server";
import { UserRole } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { createSession, hashToken, verifyPassword } from "@/lib/auth";
import { checkRateLimit } from "@/lib/rate-limit";
import { getRequestIp, writeAuditLog } from "@/lib/audit";
import { getZodErrorMessage, loginSchema } from "@/lib/validation";

export async function POST(request: NextRequest) {
  try {
    const ip = await getRequestIp();
    const body = await request.json();
    const parsed = loginSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: getZodErrorMessage(parsed.error) }, { status: 400 });
    }

    const { email, password } = parsed.data;
    const portal = body?.portal === "admin" ? "admin" : "customer";

    const accountKey = "login:account:" + hashToken(email);
    const network = await checkRateLimit({ key: "login:ip:" + hashToken(ip), limit: 60, windowSeconds: 900 });
    if (!network.allowed || !(await checkRateLimit({ key: accountKey, limit: 10, windowSeconds: 900 })).allowed) {
      return NextResponse.json(
        { error: "Too many login attempts. Please wait 15 minutes before trying again." },
        { status: 429 }
      );
    }

    const user = await prisma.user.findUnique({ where: { email } });
    const passwordMatches = user
      ? await verifyPassword(password, user.passwordHash)
      : false;

    if (!user || !passwordMatches || !user.isActive) {
      await writeAuditLog({
        actorId: user?.id ?? null,
        actorRole: user?.role ?? null,
        action: "LOGIN_FAILED",
        entityType: "User",
        entityId: user?.id ?? null,
        details: { portal },
        ipAddress: ip,
      });
      return NextResponse.json({ error: "Invalid email or password." }, { status: 401 });
    }

    if (portal === "admin" && user.role !== UserRole.ADMIN) {
      await writeAuditLog({
        actorId: user.id,
        actorRole: user.role,
        action: "ADMIN_LOGIN_DENIED",
        entityType: "User",
        entityId: user.id,
        ipAddress: ip,
      });
      return NextResponse.json(
        { error: "Administrator access is required for this portal." },
        { status: 403 }
      );
    }

    await prisma.rateLimitEntry.deleteMany({ where: { key: accountKey } });
    await createSession(user.id);

    await writeAuditLog({
      actorId: user.id,
      actorRole: user.role,
      action: portal === "admin" ? "ADMIN_LOGGED_IN" : "CUSTOMER_LOGGED_IN",
      entityType: "User",
      entityId: user.id,
      ipAddress: ip,
    });

    return NextResponse.json({
      user: {
        id: user.id,
        fullName: user.fullName,
        email: user.email,
        phone: user.phone,
        role: user.role,
      },
    });
  } catch (err) {
    console.error("Login error:", err instanceof Error ? err.message : "unknown");
    return NextResponse.json({ error: "Unable to sign in." }, { status: 500 });
  }
}
