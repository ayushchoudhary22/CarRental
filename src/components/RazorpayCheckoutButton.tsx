"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { formatINRPaise } from "@/lib/format";

interface RazorpaySuccessResponse {
  razorpay_order_id: string;
  razorpay_payment_id: string;
  razorpay_signature: string;
}

interface RazorpayFailedResponse {
  error?: {
    code?: string;
    description?: string;
  };
}

interface RazorpayCheckoutInstance {
  on: (event: string, cb: (res: RazorpayFailedResponse) => void) => void;
  open: () => void;
}

declare global {
  interface Window {
    Razorpay?: new (options: Record<string, unknown>) => RazorpayCheckoutInstance;
  }
}

async function loadRazorpayScript(): Promise<boolean> {
  if (typeof window === "undefined") return false;
  if (window.Razorpay) return true;

  return new Promise((resolve) => {
    const existing = document.querySelector('script[data-razorpay-checkout="true"]');
    if (existing) {
      existing.addEventListener("load", () => resolve(Boolean(window.Razorpay)));
      existing.addEventListener("error", () => resolve(false));
      return;
    }

    const script = document.createElement("script");
    script.src = "https://checkout.razorpay.com/v1/checkout.js";
    script.async = true;
    script.setAttribute("data-razorpay-checkout", "true");
    script.onload = () => resolve(Boolean(window.Razorpay));
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });
}

export function RazorpayCheckoutButton({
  bookingId,
  payableNowPaise,
  gatewayConfigured,
  gatewayMode,
  label = "Pay Online with Razorpay",
}: {
  bookingId: string;
  payableNowPaise: number;
  gatewayConfigured: boolean;
  gatewayMode: string;
  label?: string;
}) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function initiatePayment() {
    setError(null);
    setStatusMessage(null);
    setBusy(true);

    try {
      const orderRes = await fetch("/api/payments/razorpay/order", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ bookingId }),
      });

      const orderData = await orderRes.json();
      if (!orderRes.ok) {
        setError(orderData.error || "Unable to create Razorpay payment order.");
        setBusy(false);
        return;
      }

      const loaded = await loadRazorpayScript();
      if (!loaded || !window.Razorpay) {
        setError("Could not load Razorpay Checkout script. Check your network connection and retry.");
        setBusy(false);
        return;
      }

      const rzp = new window.Razorpay({
        key: orderData.keyId,
        amount: orderData.amountPaise,
        currency: orderData.currency,
        name: "YatraMarg Travels",
        description: `Full-Car Booking ${orderData.bookingReference} — ${orderData.vehicleName}`,
        order_id: orderData.orderId,
        prefill: {
          name: orderData.customerName,
          email: orderData.customerEmail,
          contact: orderData.customerPhone,
        },
        theme: {
          color: "#0A1628",
        },
        handler: async (response: RazorpaySuccessResponse) => {
          setStatusMessage("Verifying payment signature with server...");
          const verifyRes = await fetch("/api/payments/razorpay/verify", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              bookingId,
              razorpay_order_id: response.razorpay_order_id,
              razorpay_payment_id: response.razorpay_payment_id,
              razorpay_signature: response.razorpay_signature,
            }),
          });
          const verifyData = await verifyRes.json();
          if (!verifyRes.ok) {
            setError(verifyData.error || "Payment verification failed.");
            setBusy(false);
            router.refresh();
            return;
          }

          if (verifyData.status === "CONFIRMED") {
            router.push(`/bookings/${bookingId}/confirmation`);
            router.refresh();
          } else {
            setStatusMessage(
              "Payment is authorized and awaiting final bank confirmation. Refresh My Bookings shortly."
            );
            setBusy(false);
            router.refresh();
          }
        },
        modal: {
          ondismiss: () => {
            setBusy(false);
            setStatusMessage("Checkout closed before completion. You can retry while your reservation hold is active.");
          },
        },
      });

      rzp.on("payment.failed", async (resp: RazorpayFailedResponse) => {
        await fetch("/api/payments/razorpay/fail", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            bookingId,
            razorpayOrderId: orderData.orderId,
            code: resp.error?.code,
            description: resp.error?.description,
          }),
        });
        setError(resp.error?.description || "Payment failed at Razorpay gateway. You may retry.");
        setBusy(false);
        router.refresh();
      });

      rzp.open();
    } catch {
      setError("Network error while initializing Razorpay checkout.");
      setBusy(false);
    }
  }

  return (
    <div className="space-y-3">
      {!gatewayConfigured && (
        <div className="border border-[#B45309] bg-[#FEF3C7]/40 p-3.5 text-xs leading-relaxed text-[#78350F]">
          <strong className="font-semibold">Razorpay Credentials Not Configured:</strong> Set{" "}
          <code>RAZORPAY_KEY_ID</code> (e.g. <code>rzp_test_...</code>) and{" "}
          <code>RAZORPAY_KEY_SECRET</code> in server environment variables to launch Razorpay{" "}
          {gatewayMode} Checkout. Payments are never simulated without gateway keys.
        </div>
      )}

      {error && (
        <p className="border border-[#991B1B] bg-[#FEE2E2]/40 p-3 text-xs text-[#991B1B]">
          {error}
        </p>
      )}
      {statusMessage && (
        <p className="border border-[#0E5E6F] bg-[#F2EDE3] p-3 text-xs text-[#0A1628]">
          {statusMessage}
        </p>
      )}

      <button
        type="button"
        disabled={busy || !gatewayConfigured}
        onClick={initiatePayment}
        className="w-full bg-[#0A1628] py-3.5 text-xs font-semibold uppercase tracking-[0.16em] text-[#FAF8F4] hover:bg-[#132540] disabled:opacity-50"
      >
        {busy ? "Processing Checkout..." : `${label} (${formatINRPaise(payableNowPaise)})`}
      </button>

      {gatewayConfigured && (
        <p className="text-[11px] text-center text-[#435063]">
          Secured via Razorpay Standard Checkout ({gatewayMode} Mode) · Server-verified signatures
        </p>
      )}
    </div>
  );
}
