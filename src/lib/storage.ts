import "server-only";
import crypto from "node:crypto";
import fs from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";
import { v2 as cloudinary } from "cloudinary";
import { isCloudinaryConfigured } from "@/lib/env";

const MAX_UPLOAD_BYTES = 5 * 1024 * 1024; // 5 MB

export interface UploadedImageResult {
  url: string;
  publicId: string;
  storageProvider: "cloudinary" | "local";
  width: number;
  height: number;
}

type DetectedImageType = "jpeg" | "png" | "webp";

export function detectImageMagicBytes(buffer: Buffer): DetectedImageType | null {
  if (buffer.length < 12) return null;

  // JPEG: FF D8 FF
  if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
    return "jpeg";
  }
  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4e &&
    buffer[3] === 0x47 &&
    buffer[4] === 0x0d &&
    buffer[5] === 0x0a &&
    buffer[6] === 0x1a &&
    buffer[7] === 0x0a
  ) {
    return "png";
  }
  // WebP: RIFF....WEBP
  if (
    buffer.subarray(0, 4).toString("ascii") === "RIFF" &&
    buffer.subarray(8, 12).toString("ascii") === "WEBP"
  ) {
    return "webp";
  }

  return null;
}

export async function processAndStoreVehicleImage(params: {
  fileBuffer: Buffer;
  originalName: string;
  declaredMimeType: string;
  folder?: string;
}): Promise<UploadedImageResult> {
  const { fileBuffer, declaredMimeType, folder = "yatramarg-fleet" } = params;

  if (fileBuffer.length === 0) {
    throw new Error("Uploaded file is empty.");
  }
  if (fileBuffer.length > MAX_UPLOAD_BYTES) {
    throw new Error("Image exceeds maximum allowed size of 5 MB.");
  }

  const allowedMimes = new Set(["image/jpeg", "image/jpg", "image/png", "image/webp"]);
  if (!allowedMimes.has(declaredMimeType.toLowerCase())) {
    throw new Error("Unsupported MIME type. Only JPEG, PNG, and WebP images are permitted.");
  }

  const magic = detectImageMagicBytes(fileBuffer);
  if (!magic) {
    throw new Error("File signature validation failed. Upload a genuine JPEG, PNG, or WebP photograph.");
  }

  const extension = path.extname(params.originalName).toLowerCase().slice(1);
  const mime = declaredMimeType.toLowerCase().replace("image/jpg", "image/jpeg");
  if ((extension === "jpg" ? "jpeg" : extension) !== magic || mime !== "image/" + magic) {
    throw new Error("The image extension, type and content must match.");
  }

  // Re-encode with sharp to strip EXIF/GPS metadata and sanitize image payload
  const sanitizedPipeline = sharp(fileBuffer, { failOn: "warning", limitInputPixels: 25000000 })
    .rotate()
    .resize({ width: 1920, height: 1280, fit: "inside", withoutEnlargement: true })
    .webp({ quality: 86 });

  const { data: optimizedBuffer, info } = await sanitizedPipeline.toBuffer({
    resolveWithObject: true,
  });

  const fileId = `${Date.now()}-${crypto.randomBytes(8).toString("hex")}`;

  if (isCloudinaryConfigured()) {
    cloudinary.config({
      cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
      api_key: process.env.CLOUDINARY_API_KEY,
      api_secret: process.env.CLOUDINARY_API_SECRET,
      secure: true,
    });

    const uploadRes = await new Promise<{ secure_url: string; public_id: string }>(
      (resolve, reject) => {
        const stream = cloudinary.uploader.upload_stream(
          {
            folder,
            public_id: fileId,
            resource_type: "image",
            format: "webp",
          },
          (error, result) => {
            if (error || !result) {
              reject(error || new Error("Cloudinary upload failed."));
              return;
            }
            resolve({
              secure_url: result.secure_url,
              public_id: result.public_id,
            });
          }
        );
        stream.end(optimizedBuffer);
      }
    );

    return {
      url: uploadRes.secure_url,
      publicId: uploadRes.public_id,
      storageProvider: "cloudinary",
      width: info.width,
      height: info.height,
    };
  }

  const uploadDir = path.join(process.cwd(), "storage", "uploads");
  await fs.mkdir(uploadDir, { recursive: true });

  const fileName = `${fileId}.webp`;
  const targetPath = path.join(uploadDir, fileName);
  await fs.writeFile(targetPath, optimizedBuffer, { flag: "wx", mode: 0o600 });

  return {
    url: `/api/media/${fileName}`,
    publicId: `local:${fileName}`,
    storageProvider: "local",
    width: info.width,
    height: info.height,
  };
}

export async function deleteStoredImage(publicId: string | null | undefined): Promise<void> {
  if (!publicId) return;

  try {
    if (publicId.startsWith("local:")) {
      const safeFile = path.basename(publicId.slice("local:".length));
      if (!/^[a-zA-Z0-9._-]+\.webp$/.test(safeFile)) return;
      const target = path.join(process.cwd(), "storage", "uploads", safeFile);
      await fs.unlink(target).catch(() => undefined);
      return;
    }

    if (isCloudinaryConfigured()) {
      cloudinary.config({
        cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
        api_key: process.env.CLOUDINARY_API_KEY,
        api_secret: process.env.CLOUDINARY_API_SECRET,
        secure: true,
      });
      await cloudinary.uploader.destroy(publicId);
    }
  } catch (err) {
    console.error("Failed to remove image:", err instanceof Error ? err.message : "unknown");
  }
}
