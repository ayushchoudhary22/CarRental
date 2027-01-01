"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export function CancelBookingForm({ bookingId }: { bookingId: string }) {
  const router = useRouter();
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleCancel(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setBusy(true);
    try {
      const res = await fetch(`/api/bookings/${bookingId}/cancel`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ reason }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Unable to cancel booking.");
        return;
      }
      router.refresh();
    } catch {
      setError("Network error while cancelling.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={handleCancel} className="border border-[#DFD8C8] bg-white p-5 space-y-3">
      <h3 className="font-editorial text-xl font-semibold text-[#0A1628]">Cancel Booking</h3>
      <p className="text-xs text-[#435063]">
        Eligible refund is computed automatically per YatraMarg cancellation hours policy.
      </p>
      {error && <p className="border border-[#991B1B] p-2.5 text-xs text-[#991B1B]">{error}</p>}
      <input
        required
        minLength={3}
        placeholder="Reason for cancellation (e.g. Change of travel plans)"
        value={reason}
        onChange={(e) => setReason(e.target.value)}
        className="w-full border border-[#CFC6B4] px-3 py-2 text-sm text-[#0A1628]"
      />
      <button
        type="submit"
        disabled={busy}
        className="border border-[#991B1B] px-4 py-2 text-xs font-semibold uppercase tracking-wider text-[#991B1B] hover:bg-[#FEE2E2]/40 disabled:opacity-50"
      >
        {busy ? "Cancelling..." : "Confirm Cancellation"}
      </button>
    </form>
  );
}

export function SubmitReviewForm({ bookingId }: { bookingId: string }) {
  const router = useRouter();
  const [rating, setRating] = useState(5);
  const [title, setTitle] = useState("");
  const [comment, setComment] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setBusy(true);
    try {
      const res = await fetch("/api/reviews", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ bookingId, rating, title, comment }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Unable to submit review.");
        return;
      }
      setDone(true);
      router.refresh();
    } catch {
      setError("Network error while submitting review.");
    } finally {
      setBusy(false);
    }
  }

  if (done) {
    return (
      <div className="border border-[#0E5E6F] bg-[#F2EDE3] p-5 text-sm text-[#0A1628]">
        Thank you. Your review has been submitted and is awaiting moderation before publication.
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="border border-[#DFD8C8] bg-white p-6 space-y-4">
      <h3 className="font-editorial text-2xl font-semibold text-[#0A1628]">
        Rate Your Completed Journey
      </h3>
      {error && <p className="border border-[#991B1B] p-2.5 text-xs text-[#991B1B]">{error}</p>}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="rev-rating" className="block text-xs font-semibold uppercase tracking-wider text-[#435063] mb-1">
            Rating (1 to 5)
          </label>
          <select
            id="rev-rating"
            value={rating}
            onChange={(e) => setRating(Number(e.target.value))}
            className="w-full border border-[#CFC6B4] px-3 py-2 text-sm text-[#0A1628]"
          >
            <option value={5}>5 — Excellent</option>
            <option value={4}>4 — Very Good</option>
            <option value={3}>3 — Satisfactory</option>
            <option value={2}>2 — Fair</option>
            <option value={1}>1 — Poor</option>
          </select>
        </div>
        <div>
          <label htmlFor="rev-title" className="block text-xs font-semibold uppercase tracking-wider text-[#435063] mb-1">
            Headline (Optional)
          </label>
          <input
            id="rev-title"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="e.g. Punctual airport pickup"
            className="w-full border border-[#CFC6B4] px-3 py-2 text-sm text-[#0A1628]"
          />
        </div>
      </div>

      <div>
        <label htmlFor="rev-comment" className="block text-xs font-semibold uppercase tracking-wider text-[#435063] mb-1">
          Your Review
        </label>
        <textarea
          id="rev-comment"
          rows={3}
          required
          minLength={10}
          value={comment}
          onChange={(e) => setComment(e.target.value)}
          className="w-full border border-[#CFC6B4] px-3 py-2 text-sm text-[#0A1628]"
        />
      </div>

      <button
        type="submit"
        disabled={busy}
        className="bg-[#0A1628] px-6 py-2.5 text-xs font-semibold uppercase tracking-[0.14em] text-[#FAF8F4]"
      >
        {busy ? "Submitting..." : "Submit Review"}
      </button>
    </form>
  );
}
