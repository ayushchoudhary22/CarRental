import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireApiAdmin } from "@/lib/auth";
import { getDefaultRentalPolicy } from "@/lib/settings";
import { writeAuditLog } from "@/lib/audit";
import { getZodErrorMessage, rentalPolicyUpdateSchema } from "@/lib/validation";

export async function PATCH(request: NextRequest) {
  const admin = await requireApiAdmin();
  if (!admin) {
    return NextResponse.json({ error: "Administrator access required." }, { status: 403 });
  }

  const body = await request.json();
  const parsed = rentalPolicyUpdateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: getZodErrorMessage(parsed.error) }, { status: 400 });
  }

  const current = await getDefaultRentalPolicy();
  const updated = await prisma.rentalPolicy.update({
    where: { id: current.id },
    data: parsed.data,
  });

  await writeAuditLog({
    actorId: admin.id,
    actorRole: "ADMIN",
    action: "RENTAL_POLICY_UPDATED",
    entityType: "RentalPolicy",
    entityId: updated.id,
  });

  return NextResponse.json({ policy: updated });
}
