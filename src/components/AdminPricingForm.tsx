"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export function AdminPricingForm({
  initial,
}: {
  initial: {
    bufferMinutesBetweenBookings: number;
    reservationHoldMinutes: number;
    taxRateBps: number;
    advancePaymentPercent: number;
    freeCancellationHours: number;
    partialRefundHours: number;
    partialRefundPercent: number;
    noRefundWithinHours: number;
    cancellationNotes: string;
    termsNotes: string;
  };
}) {
  const router = useRouter();
  const [form, setForm] = useState(initial);
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setMsg(null);
    setErr(null);
    try {
      const res = await fetch("/api/admin/pricing", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const data = await res.json();
      if (!res.ok) {
        setErr(data.error || "Unable to update policy.");
        return;
      }
      setMsg("Rental pricing & cancellation policy saved.");
      router.refresh();
    } catch {
      setErr("Network error.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={submit} className="border border-[#DFD8C8] bg-parchment p-6 sm:p-8 space-y-5">
      {err && <p className="border border-[#991B1B] p-3 text-xs text-[#991B1B]">{err}</p>}
      {msg && <p className="border border-[#894625] bg-[#F2EDE3] p-3 text-xs text-[#894625]">{msg}</p>}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-4">
        <div>
          <label className="block text-xs font-semibold uppercase tracking-wider text-[#594e46] mb-1">
            Buffer Minutes Between Trips
          </label>
          <input
            type="number"
            min={0}
            value={form.bufferMinutesBetweenBookings}
            onChange={(e) =>
              setForm({ ...form, bufferMinutesBetweenBookings: Number(e.target.value) })
            }
            className="w-full border border-[#CFC6B4] px-3 py-2 text-sm tabular-nums"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold uppercase tracking-wider text-[#594e46] mb-1">
            Checkout Hold (Minutes)
          </label>
          <input
            type="number"
            min={5}
            value={form.reservationHoldMinutes}
            onChange={(e) => setForm({ ...form, reservationHoldMinutes: Number(e.target.value) })}
            className="w-full border border-[#CFC6B4] px-3 py-2 text-sm tabular-nums"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold uppercase tracking-wider text-[#594e46] mb-1">
            Tax Rate (Basis Points, 500 = 5%)
          </label>
          <input
            type="number"
            min={0}
            max={2800}
            value={form.taxRateBps}
            onChange={(e) => setForm({ ...form, taxRateBps: Number(e.target.value) })}
            className="w-full border border-[#CFC6B4] px-3 py-2 text-sm tabular-nums"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold uppercase tracking-wider text-[#594e46] mb-1">
            Online Payment % (10–100)
          </label>
          <input
            type="number"
            min={10}
            max={100}
            value={form.advancePaymentPercent}
            onChange={(e) => setForm({ ...form, advancePaymentPercent: Number(e.target.value) })}
            className="w-full border border-[#CFC6B4] px-3 py-2 text-sm tabular-nums"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-4">
        <div>
          <label className="block text-xs font-semibold uppercase tracking-wider text-[#594e46] mb-1">
            100% Refund Window (hrs)
          </label>
          <input
            type="number"
            min={0}
            value={form.freeCancellationHours}
            onChange={(e) => setForm({ ...form, freeCancellationHours: Number(e.target.value) })}
            className="w-full border border-[#CFC6B4] px-3 py-2 text-sm tabular-nums"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold uppercase tracking-wider text-[#594e46] mb-1">
            Partial Refund Window (hrs)
          </label>
          <input
            type="number"
            min={0}
            value={form.partialRefundHours}
            onChange={(e) => setForm({ ...form, partialRefundHours: Number(e.target.value) })}
            className="w-full border border-[#CFC6B4] px-3 py-2 text-sm tabular-nums"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold uppercase tracking-wider text-[#594e46] mb-1">
            Partial Refund %
          </label>
          <input
            type="number"
            min={0}
            max={100}
            value={form.partialRefundPercent}
            onChange={(e) => setForm({ ...form, partialRefundPercent: Number(e.target.value) })}
            className="w-full border border-[#CFC6B4] px-3 py-2 text-sm tabular-nums"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold uppercase tracking-wider text-[#594e46] mb-1">
            No Refund Cutoff (hrs)
          </label>
          <input
            type="number"
            min={0}
            value={form.noRefundWithinHours}
            onChange={(e) => setForm({ ...form, noRefundWithinHours: Number(e.target.value) })}
            className="w-full border border-[#CFC6B4] px-3 py-2 text-sm tabular-nums"
          />
        </div>
      </div>

      <div>
        <label className="block text-xs font-semibold uppercase tracking-wider text-[#594e46] mb-1">
          Cancellation Policy Summary
        </label>
        <textarea
          rows={3}
          required
          value={form.cancellationNotes}
          onChange={(e) => setForm({ ...form, cancellationNotes: e.target.value })}
          className="w-full border border-[#CFC6B4] px-3 py-2 text-sm"
        />
      </div>

      <div>
        <label className="block text-xs font-semibold uppercase tracking-wider text-[#594e46] mb-1">
          General Terms Notes
        </label>
        <textarea
          rows={3}
          required
          value={form.termsNotes}
          onChange={(e) => setForm({ ...form, termsNotes: e.target.value })}
          className="w-full border border-[#CFC6B4] px-3 py-2 text-sm"
        />
      </div>

      <button
        type="submit"
        disabled={saving}
        className="bg-[#34261f] px-6 py-3 text-xs font-semibold uppercase tracking-[0.16em] text-[#FAF8F4]"
      >
        {saving ? "Saving..." : "Save Policy Rules"}
      </button>
    </form>
  );
}
