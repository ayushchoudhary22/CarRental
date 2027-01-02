"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export function AdminAvailabilityClient({
  vehicles,
  selectedId,
  defaultDate,
}: {
  selectedId?: string;
  vehicles: Array<{ id: string; name: string }>;
  defaultDate: string;
}) {
  const router = useRouter();
  const [vehicleId, setVehicleId] = useState(vehicles.some(v => v.id === selectedId) ? selectedId! : selectedId ? "" : vehicles[0]?.id || "");
  const [startDate, setStartDate] = useState(defaultDate);
  const [startTime, setStartTime] = useState("08:00");
  const [endDate, setEndDate] = useState(defaultDate);
  const [endTime, setEndTime] = useState("20:00");
  const [type, setType] = useState<"MAINTENANCE" | "OWNER_HOLD" | "EXTERNAL_BOOKING">("MAINTENANCE");
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleAddBlock(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSaved(false);
    setBusy(true);
    try {
      const res = await fetch("/api/admin/availability", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          vehicleId,
          startDate,
          startTime,
          endDate,
          endTime,
          type,
          reason,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Unable to create availability block.");
        return;
      }
      setSaved(true);
      setReason("");
      router.refresh();
    } catch {
      setError("Network error.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={handleAddBlock} className="border border-[#DFD8C8] bg-parchment p-6 space-y-4">
      <h2 className="font-editorial text-2xl font-semibold text-[#34261f]">
        Add Maintenance or Hold Block (IST)
      </h2>
      {saved && <p role="status">Dates blocked.</p>}
      {error && <p className="border border-[#991B1B] p-3 text-xs text-[#991B1B]">{error}</p>}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <label className="block text-xs font-semibold uppercase tracking-wider text-[#594e46] mb-1">
            Vehicle
          </label>
          <select
            value={vehicleId}
            onChange={(e) => setVehicleId(e.target.value)}
            className="w-full border border-[#CFC6B4] px-3 py-2 text-sm"
          >
            {!vehicleId && <option value="" disabled>Select an active vehicle</option>}
            {vehicles.map((v) => (
              <option key={v.id} value={v.id}>
                {v.name}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="block text-xs font-semibold uppercase tracking-wider text-[#594e46] mb-1">
            Block Type
          </label>
          <select
            value={type}
            onChange={(e) => setType(e.target.value as typeof type)}
            className="w-full border border-[#CFC6B4] px-3 py-2 text-sm"
          >
            <option value="MAINTENANCE">Scheduled Maintenance</option>
            <option value="OWNER_HOLD">Owner Hold</option>
            <option value="EXTERNAL_BOOKING">Offline / Phone Booking Hold</option>
          </select>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
        <div>
          <label className="block text-xs font-semibold uppercase tracking-wider text-[#594e46] mb-1">
            Start Date
          </label>
          <input
            type="date"
            required
            value={startDate}
            onChange={(e) => setStartDate(e.target.value)}
            className="w-full border border-[#CFC6B4] px-3 py-2 text-sm"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold uppercase tracking-wider text-[#594e46] mb-1">
            Start Time
          </label>
          <input
            type="time"
            required
            value={startTime}
            onChange={(e) => setStartTime(e.target.value)}
            className="w-full border border-[#CFC6B4] px-3 py-2 text-sm"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold uppercase tracking-wider text-[#594e46] mb-1">
            End Date
          </label>
          <input
            type="date"
            required
            value={endDate}
            onChange={(e) => setEndDate(e.target.value)}
            className="w-full border border-[#CFC6B4] px-3 py-2 text-sm"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold uppercase tracking-wider text-[#594e46] mb-1">
            End Time
          </label>
          <input
            type="time"
            required
            value={endTime}
            onChange={(e) => setEndTime(e.target.value)}
            className="w-full border border-[#CFC6B4] px-3 py-2 text-sm"
          />
        </div>
      </div>

      <div>
        <label className="block text-xs font-semibold uppercase tracking-wider text-[#594e46] mb-1">
          Reason / Dispatch Note
        </label>
        <input
          required
          minLength={3}
          value={reason}
          onChange={(e) => setReason(e.target.value)}
          placeholder="e.g. Periodic 20,000 km service in Jaipur"
          className="w-full border border-[#CFC6B4] px-3 py-2 text-sm"
        />
      </div>

      <button
        type="submit"
        disabled={busy}
        className="bg-[#34261f] px-5 py-2.5 text-xs font-semibold uppercase tracking-wider text-[#FAF8F4]"
      >
        {busy ? "Creating..." : "Create Schedule Block"}
      </button>
    </form>
  );
}

export function DeleteBlockButton({ blockId }: { blockId: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);

  const [failed, setFailed] = useState(false);
  async function remove() {
    if (!window.confirm("Remove this block and release the dates?")) return;
    setBusy(true);
    setFailed(false);
    try {
      const res = await fetch(`/api/admin/availability?id=${encodeURIComponent(blockId)}`, {
        method: "DELETE",
      });
      if (!res.ok) throw new Error();
      router.refresh();
    } catch {
      setFailed(true);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div>
      <button
        type="button"
        disabled={busy}
        onClick={remove}
        className="text-xs text-[#991B1B] underline"
      >
        {busy ? "Removing..." : "Remove"}
      </button>
      {failed && <p role="alert">Removal failed. Please retry.</p>}
    </div>
  );
}
