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
    if (Number(request.headers.get("content-length")) > 6 * 1024 * 1024) {
      return NextResponse.json({ error: "Upload too large." }, { status: 413 });
    }
    const formData = await request.formData();
    const file = formData.get("file");
    const target = formData.get("target"); // "hero" | "logo"

    if (target !== "logo" && target !== "hero") {
      return NextResponse.json({ error: "Invalid image destination." }, { status: 400 });
    }
    if (file instanceof File && file.size > 5 * 1024 * 1024) {
      return NextResponse.json({ error: "Image exceeds 5 MB." }, { status: 413 });
    }
    if (!(file instanceof File)) {
      return NextResponse.json({ error: "Please attach an image file." }, { status: 400 });
    }

    const buffer = Buffer.from(await file.arrayBuffer());
    const uploaded = await processAndStoreVehicleImage({
      fileBuffer: buffer,
      originalName: file.name,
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
  } catch {
    return NextResponse.json({ error: "Upload failed. Use a matching JPEG, PNG or WebP file up to 5 MB and 25 megapixels." }, { status: 400 });
  }
}
