import { NextResponse } from "next/server";
import { getCurrentUser, revokeCurrentSession } from "@/lib/auth";
import { writeAuditLog } from "@/lib/audit";

export async function POST() {
  const user = await getCurrentUser();
  await revokeCurrentSession();
  if (user) {
    await writeAuditLog({
      actorId: user.id,
      actorRole: user.role,
      action: "USER_LOGGED_OUT",
      entityType: "User",
      entityId: user.id,
    });
  }
  return NextResponse.json({ ok: true });
}
