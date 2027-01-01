import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireApiAdmin } from "@/lib/auth";
import { getCompanySettings } from "@/lib/settings";
import { writeAuditLog } from "@/lib/audit";
import { companySettingsUpdateSchema, getZodErrorMessage } from "@/lib/validation";

export async function PATCH(request: NextRequest) {
  const admin = await requireApiAdmin();
  if (!admin) {
    return NextResponse.json({ error: "Administrator access required." }, { status: 403 });
  }

  const body = await request.json();
  const parsed = companySettingsUpdateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: getZodErrorMessage(parsed.error) }, { status: 400 });
  }

  await getCompanySettings();
  const updated = await prisma.companySettings.update({
    where: { id: "default" },
    data: {
      ...parsed.data,
      logoUrl: parsed.data.logoUrl || null,
      heroImageUrl: parsed.data.heroImageUrl || null,
      gstin: parsed.data.gstin || null,
    },
  });

  await writeAuditLog({
    actorId: admin.id,
    actorRole: "ADMIN",
    action: "COMPANY_SETTINGS_UPDATED",
    entityType: "CompanySettings",
    entityId: "default",
  });

  return NextResponse.json({ settings: updated });
}
