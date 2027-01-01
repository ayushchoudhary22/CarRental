"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export function AdminReviewActions({
  reviewId,
  currentStatus,
}: {
  reviewId: string;
  currentStatus: string;
}) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);

  const [notice, setNotice] = useState("");
  async function moderate(status: "APPROVED" | "REJECTED") {
    setBusy(true);
    try {
      const response = await fetch(`/api/admin/reviews/${reviewId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status }),
      });
      if (!response.ok) throw new Error();
      setNotice(status === "APPROVED" ? "Review approved." : "Review rejected.");
      router.refresh();
    } catch {
      setNotice("Update failed. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex flex-wrap gap-2">
      <button
        type="button"
        disabled={busy || currentStatus === "APPROVED"}
        onClick={() => moderate("APPROVED")}
        className="bg-[#894625] px-3 py-1.5 text-xs font-semibold uppercase tracking-wider text-[#FAF8F4] disabled:opacity-40"
      >
        Approve
      </button>
      <button
        type="button"
        disabled={busy || currentStatus === "REJECTED"}
        onClick={() => moderate("REJECTED")}
        className="border border-[#991B1B] px-3 py-1.5 text-xs font-semibold uppercase tracking-wider text-[#991B1B] disabled:opacity-40"
      >
        Reject
      </button>
      {notice && <p role="status">{notice}</p>}
    </div>
  );
}
