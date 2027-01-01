import "server-only";
import crypto from "node:crypto";
import Razorpay from "razorpay";
import { getRazorpayConfig } from "@/lib/env";
import { safeCompare } from "@/lib/auth";

export function createRazorpayClient(): Razorpay {
  const { configured, keyId, keySecret } = getRazorpayConfig();
  if (!configured) {
    throw new Error(
      "Razorpay API credentials (RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET) are not configured."
    );
  }
  return new Razorpay({
    key_id: keyId,
    key_secret: keySecret,
  });
}

export function verifyRazorpayPaymentSignature(params: {
  razorpayOrderId: string;
  razorpayPaymentId: string;
  razorpaySignature: string;
}): boolean {
  const { keySecret } = getRazorpayConfig();
  if (!keySecret) {
    return false;
  }
  const payload = `${params.razorpayOrderId}|${params.razorpayPaymentId}`;
  const expectedSignature = crypto
    .createHmac("sha256", keySecret)
    .update(payload)
    .digest("hex");

  return safeCompare(expectedSignature, params.razorpaySignature);
}

export function verifyRazorpayWebhookSignature(params: {
  rawBody: string;
  signatureHeader: string | null;
}): boolean {
  const { webhookSecret } = getRazorpayConfig();
  if (!webhookSecret || !params.signatureHeader) {
    return false;
  }
  const expected = crypto
    .createHmac("sha256", webhookSecret)
    .update(params.rawBody)
    .digest("hex");

  return safeCompare(expected, params.signatureHeader);
}

export function computeWebhookEventId(rawBody: string, headerEventId: string | null): string {
  if (headerEventId && headerEventId.trim().length > 0) {
    return headerEventId.trim();
  }
  return `hash_${crypto.createHash("sha256").update(rawBody).digest("hex")}`;
}
