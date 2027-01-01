import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireApiAdmin } from "@/lib/auth";
import { processAndStoreVehicleImage } from "@/lib/storage";
import { writeAuditLog } from "@/lib/audit";

export async function POST(request: NextRequest) {
  const admin = await requireApiAdmin();
  if (!admin) {
    return NextResponse.json({ error: "Administrator access required." }, { status: 403 });
  }

  try {
    const formData = await request.formData();
    const file = formData.get("file");
    const target = formData.get("target"); // "hero" | "logo"

    if (!(file instanceof File)) {
      return NextResponse.json({ error: "Please attach an image file." }, { status: 400 });
    }

    const buffer = Buffer.from(await file.arrayBuffer());
    const uploaded = await processAndStoreVehicleImage({
      fileBuffer: buffer,
      declaredMimeType: file.type,
      folder: "yatramarg-brand",
    });

    if (target === "hero") {
      await prisma.companySettings.update({
        where: { id: "default" },
        data: { heroImageUrl: uploaded.url },
      });
    } else if (target === "logo") {
      await prisma.companySettings.update({
        where: { id: "default" },
        data: { logoUrl: uploaded.url },
      });
    }

    await writeAuditLog({
      actorId: admin.id,
      actorRole: "ADMIN",
      action: "BRAND_MEDIA_UPLOADED",
      entityType: "CompanySettings",
      entityId: "default",
      details: { target, url: uploaded.url },
    });

    return NextResponse.json({ url: uploaded.url }, { status: 201 });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Upload failed.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
