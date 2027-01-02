import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireApiAdmin } from "@/lib/auth";
import { writeAuditLog } from "@/lib/audit";
import { deleteStoredImage, processAndStoreVehicleImage } from "@/lib/storage";

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const admin = await requireApiAdmin();
  if (!admin) {
    return NextResponse.json({ error: "Administrator access required." }, { status: 403 });
  }

  const { id } = await context.params;
  const vehicle = await prisma.vehicle.findUnique({ where: { id } });
  if (!vehicle) {
    return NextResponse.json({ error: "Vehicle not found." }, { status: 404 });
  }

  try {
    if (Number(request.headers.get("content-length")) > 6 * 1024 * 1024) {
      return NextResponse.json({ error: "Upload too large." }, { status: 413 });
    }
    const formData = await request.formData();
    const file = formData.get("file");
    const role = formData.get("role") === "gallery" ? "gallery" : "main";
    const altTextRaw = formData.get("altText");
    const altText =
      typeof altTextRaw === "string" && altTextRaw.trim().length > 0
        ? altTextRaw.trim().slice(0, 220)
        : `${vehicle.name} genuine vehicle photograph`;

    if (file instanceof File && file.size > 5 * 1024 * 1024) {
      return NextResponse.json({ error: "Image exceeds 5 MB." }, { status: 413 });
    }
    if (!(file instanceof File)) {
      return NextResponse.json({ error: "Please attach an image file." }, { status: 400 });
    }

    const arrayBuffer = await file.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);

    const uploaded = await processAndStoreVehicleImage({
      fileBuffer: buffer,
      originalName: file.name,
      declaredMimeType: file.type,
      folder: `yatramarg-fleet/${vehicle.slug}`,
    });

    if (role === "main") {
      if (vehicle.mainImagePublicId) {
        await deleteStoredImage(vehicle.mainImagePublicId);
      }
      const updated = await prisma.vehicle.update({
        where: { id: vehicle.id },
        data: {
          mainImageUrl: uploaded.url,
          mainImagePublicId: uploaded.publicId,
          mainImageAlt: altText,
        },
      });
      await writeAuditLog({
        actorId: admin.id,
        actorRole: "ADMIN",
        action: "VEHICLE_MAIN_IMAGE_UPLOADED",
        entityType: "Vehicle",
        entityId: vehicle.id,
        details: { url: uploaded.url, provider: uploaded.storageProvider },
      });
      return NextResponse.json({ url: uploaded.url, vehicle: updated }, { status: 201 });
    }

    const count = await prisma.vehicleImage.count({ where: { vehicleId: vehicle.id } });
    const galleryImage = await prisma.vehicleImage.create({
      data: {
        vehicleId: vehicle.id,
        url: uploaded.url,
        publicId: uploaded.publicId,
        altText,
        sortOrder: count,
      },
    });

    await writeAuditLog({
      actorId: admin.id,
      actorRole: "ADMIN",
      action: "VEHICLE_GALLERY_IMAGE_UPLOADED",
      entityType: "VehicleImage",
      entityId: galleryImage.id,
      details: { vehicleId: vehicle.id, url: uploaded.url },
    });

    return NextResponse.json({ image: galleryImage }, { status: 201 });
  } catch {
    return NextResponse.json({ error: "Upload failed. Use a matching JPEG, PNG or WebP file up to 5 MB and 25 megapixels." }, { status: 400 });
  }
}

export async function DELETE(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const admin = await requireApiAdmin();
  if (!admin) {
    return NextResponse.json({ error: "Administrator access required." }, { status: 403 });
  }

  const { id } = await context.params;
  const imageId = request.nextUrl.searchParams.get("imageId");
  const role = request.nextUrl.searchParams.get("role");

  if (role === "main") {
    const vehicle = await prisma.vehicle.findUnique({ where: { id } });
    if (!vehicle) {
      return NextResponse.json({ error: "Vehicle not found." }, { status: 404 });
    }
    await deleteStoredImage(vehicle.mainImagePublicId);
    await prisma.vehicle.update({
      where: { id },
      data: { mainImageUrl: null, mainImagePublicId: null },
    });
    return NextResponse.json({ ok: true });
  }

  if (!imageId) {
    return NextResponse.json({ error: "imageId is required." }, { status: 400 });
  }

  const img = await prisma.vehicleImage.findUnique({ where: { id: imageId } });
  if (!img || img.vehicleId !== id) {
    return NextResponse.json({ error: "Image not found." }, { status: 404 });
  }

  await deleteStoredImage(img.publicId);
  await prisma.vehicleImage.delete({ where: { id: imageId } });

  return NextResponse.json({ ok: true });
}
