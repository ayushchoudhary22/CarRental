"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export function AdminBookingControls({
  bookingId,
  bookingStatus,
  estimatedKm,
}: {
  bookingId: string;
  bookingStatus: string;
  estimatedKm: number;
}) {
  const router = useRouter();
  const [actualKm, setActualKm] = useState(String(estimatedKm));
  const [extraRupees, setExtraRupees] = useState("0");
  const [note, setNote] = useState("");
  const [cancelReason, setCancelReason] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  async function runAction(payload: Record<string, unknown>) {
    if (payload.action === "CANCEL" && !window.confirm("Cancel this trip and apply the refund policy?")) return;
    if (payload.action === "COMPLETE" && !window.confirm("Complete this trip using the entered distance and extra charges?")) return;
    setError(null);
    setMessage(null);
    setBusy(true);
    try {
      const res = await fetch(`/api/admin/bookings/${bookingId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Action failed.");
        return;
      }
      setMessage("Booking updated.");
      router.refresh();
    } catch {
      setError("Network error.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-6">
      {error && (
        <p className="border border-[#991B1B] bg-[#FEE2E2]/40 p-3 text-xs text-[#991B1B]">
          {error}
        </p>
      )}
      {message && (
        <p className="border border-[#894625] bg-[#F2EDE3] p-3 text-xs text-[#894625]">
          {message}
        </p>
      )}

      {bookingStatus === "CONFIRMED" && (
        <div className="border border-[#DFD8C8] bg-parchment p-5 space-y-3">
          <h3 className="font-editorial text-xl font-semibold text-[#34261f]">Dispatch Journey</h3>
          <button
            type="button"
            disabled={busy}
            onClick={() => runAction({ action: "MARK_IN_PROGRESS" })}
            className="bg-[#894625] px-4 py-2 text-xs font-semibold uppercase tracking-wider text-[#FAF8F4]"
          >
            Mark Journey In Progress
          </button>
        </div>
      )}

      {(bookingStatus === "CONFIRMED" || bookingStatus === "IN_PROGRESS") && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            runAction({
              action: "COMPLETE",
              actualKm: Number.parseInt(actualKm, 10),
              finalExtraChargesPaise: Math.round(Number.parseFloat(extraRupees || "0") * 100),
              finalAdjustmentNote: note,
            });
          }}
          className="border border-[#DFD8C8] bg-parchment p-5 space-y-3"
        >
          <h3 className="font-editorial text-xl font-semibold text-[#34261f]">
            Complete Journey & Reconcile Final Charges
          </h3>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-[#594e46] mb-1">
                Actual Odometer Distance (km)
              </label>
              <input
                type="number"
                required
                min={1}
                value={actualKm}
                onChange={(e) => setActualKm(e.target.value)}
                className="w-full border border-[#CFC6B4] px-3 py-2 text-sm tabular-nums"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-[#594e46] mb-1">
                Extra Tolls / Parking / Misc (₹)
              </label>
              <input
                type="number"
                step="0.01"
                min={0}
                value={extraRupees}
                onChange={(e) => setExtraRupees(e.target.value)}
                className="w-full border border-[#CFC6B4] px-3 py-2 text-sm tabular-nums"
              />
            </div>
          </div>
          <input
            placeholder="Reconciliation note (toll receipts, extra hours, etc.)"
            value={note}
            onChange={(e) => setNote(e.target.value)}
            className="w-full border border-[#CFC6B4] px-3 py-2 text-sm"
          />
          <button
            type="submit"
            disabled={busy}
            className="bg-[#34261f] px-5 py-2.5 text-xs font-semibold uppercase tracking-wider text-[#FAF8F4]"
          >
            Mark Journey Completed
          </button>
        </form>
      )}

      {(bookingStatus === "PENDING_PAYMENT" ||
        bookingStatus === "CONFIRMED" ||
        bookingStatus === "IN_PROGRESS") && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            runAction({ action: "CANCEL", reason: cancelReason });
          }}
          className="border border-[#DFD8C8] bg-parchment p-5 space-y-3"
        >
          <h3 className="font-editorial text-xl font-semibold text-[#34261f]">
            Operator Cancellation & Refund
          </h3>
          <p className="text-xs text-[#594e46]">
            Admin-initiated cancellation triggers a 100% refund of captured payment via Razorpay
            (when gateway credentials are active).
          </p>
          <input
            required
            minLength={3}
            placeholder="Cancellation reason"
            value={cancelReason}
            onChange={(e) => setCancelReason(e.target.value)}
            className="w-full border border-[#CFC6B4] px-3 py-2 text-sm"
          />
          <button
            type="submit"
            disabled={busy}
            className="border border-[#991B1B] px-4 py-2 text-xs font-semibold uppercase tracking-wider text-[#991B1B]"
          >
            Cancel Booking & Process Refund
          </button>
        </form>
      )}
    </div>
  );
}
