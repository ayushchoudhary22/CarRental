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

  async function moderate(status: "APPROVED" | "REJECTED") {
    setBusy(true);
    await fetch(`/api/admin/reviews/${reviewId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status }),
    });
    setBusy(false);
    router.refresh();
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
    </div>
  );
}
