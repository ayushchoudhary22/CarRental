import crypto from "node:crypto";
import sharp from "sharp";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import {
  deleteStoredImage,
  detectImageMagicBytes,
  processAndStoreVehicleImage,
} from "@/lib/storage";
import {
  verifyRazorpayPaymentSignature,
  verifyRazorpayWebhookSignature,
} from "@/lib/razorpay";

describe("Security: Image Validation & Razorpay HMAC Verification", () => {
  const prevSecret = process.env.RAZORPAY_KEY_SECRET;
  const prevWebhookSecret = process.env.RAZORPAY_WEBHOOK_SECRET;

  beforeAll(() => {
    process.env.RAZORPAY_KEY_SECRET = "rzp_test_secret_unit";
    process.env.RAZORPAY_WEBHOOK_SECRET = "rzp_webhook_secret_unit";
  });

  afterAll(() => {
    process.env.RAZORPAY_KEY_SECRET = prevSecret;
    process.env.RAZORPAY_WEBHOOK_SECRET = prevWebhookSecret;
  });

  it("rejects spoofed text/SVG files disguised with image/jpeg MIME type", async () => {
    const fakeBuffer = Buffer.from("<svg><script>alert(1)</script></svg>", "utf-8");
    expect(detectImageMagicBytes(fakeBuffer)).toBeNull();
    await expect(
      processAndStoreVehicleImage({
        fileBuffer: fakeBuffer,
        originalName: "test.jpg",
        declaredMimeType: "image/jpeg",
      })
    ).rejects.toThrow(/File signature validation failed/);
  });

  it("accepts genuine PNG image, strips EXIF/re-encodes to WebP, and deletes cleanly", async () => {
    const validPng = await sharp({
      create: {
        width: 120,
        height: 80,
        channels: 3,
        background: { r: 10, g: 22, b: 40 },
      },
    })
      .png()
      .toBuffer();

    expect(detectImageMagicBytes(validPng)).toBe("png");

    await expect(processAndStoreVehicleImage({
      fileBuffer: validPng, originalName: "test.jpg", declaredMimeType: "image/png",
    })).rejects.toThrow(/must match/);

    const stored = await processAndStoreVehicleImage({
      fileBuffer: validPng,
      originalName: "test.png",
      declaredMimeType: "image/png",
    });

    expect(stored.url).toMatch(/^\/api\/media\/.+\.webp$/);
    expect(stored.width).toBe(120);
    await deleteStoredImage(stored.publicId);
  });

  it("verifies Razorpay payment signature and rejects tampered signatures", () => {
    const orderId = "order_Test12345";
    const paymentId = "pay_Test98765";
    const validSig = crypto
      .createHmac("sha256", "rzp_test_secret_unit")
      .update(`${orderId}|${paymentId}`)
      .digest("hex");

    expect(
      verifyRazorpayPaymentSignature({
        razorpayOrderId: orderId,
        razorpayPaymentId: paymentId,
        razorpaySignature: validSig,
      })
    ).toBe(true);

    expect(
      verifyRazorpayPaymentSignature({
        razorpayOrderId: orderId,
        razorpayPaymentId: paymentId,
        razorpaySignature: "0".repeat(validSig.length),
      })
    ).toBe(false);
  });

  it("verifies Razorpay webhook HMAC signature", () => {
    const rawBody = JSON.stringify({ event: "payment.captured" });
    const sig = crypto
      .createHmac("sha256", "rzp_webhook_secret_unit")
      .update(rawBody)
      .digest("hex");

    expect(verifyRazorpayWebhookSignature({ rawBody, signatureHeader: sig })).toBe(true);
    expect(verifyRazorpayWebhookSignature({ rawBody, signatureHeader: "bad" })).toBe(false);
  });
});
