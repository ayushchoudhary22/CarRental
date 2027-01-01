import { NextRequest, NextResponse } from "next/server";
import { ReviewModerationStatus } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { requireApiAdmin } from "@/lib/auth";
import { writeAuditLog } from "@/lib/audit";
import { z } from "zod";

const moderateSchema = z.object({
  status: z.enum(["APPROVED", "REJECTED"]),
  moderationNote: z.string().trim().max(300).optional().nullable(),
});

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const admin = await requireApiAdmin();
  if (!admin) {
    return NextResponse.json({ error: "Administrator access required." }, { status: 403 });
  }

  const { id } = await context.params;
  const body = await request.json();
  const parsed = moderateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid moderation payload." }, { status: 400 });
  }

  const updated = await prisma.review.update({
    where: { id },
    data: {
      moderationStatus: parsed.data.status as ReviewModerationStatus,
      moderationNote: parsed.data.moderationNote || null,
      moderatedById: admin.id,
      moderatedAt: new Date(),
    },
  });

  await writeAuditLog({
    actorId: admin.id,
    actorRole: "ADMIN",
    action: `REVIEW_${parsed.data.status}`,
    entityType: "Review",
    entityId: id,
  });

  return NextResponse.json({ review: updated });
}
