import { requireAdminSession } from "@/lib/auth";
import type { Metadata } from "next";
import { prisma } from "@/lib/prisma";
import { formatDateIST } from "@/lib/format";
import { AdminReviewActions } from "@/components/AdminReviewActions";

export const metadata: Metadata = {
  title: "Moderate Reviews | Admin",
  robots: { index: false, follow: false },
};

export default async function AdminReviewsPage() {
  await requireAdminSession();
  const reviews = await prisma.review.findMany({
    orderBy: { createdAt: "desc" },
    include: {
      customer: { select: { fullName: true, email: true } },
      vehicle: { select: { name: true } },
      booking: { select: { bookingReference: true } },
    },
  });

  return (
    <div className="space-y-6 max-w-5xl">
      <header className="border-b border-[#DFD8C8] pb-5">
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#894625]">
          Customer Feedback Moderation
        </p>
        <h1 className="font-editorial mt-1 text-3xl sm:text-4xl font-medium text-[#34261f]">
          Verified Trip Reviews ({reviews.length})
        </h1>
      </header>

      {reviews.length === 0 ? (
        <div className="border border-[#DFD8C8] bg-parchment p-8 text-sm text-[#594e46]">
          No customer reviews submitted yet. Reviews appear here after customers complete a trip.
        </div>
      ) : (
        <div className="space-y-4">
          {reviews.map((r) => (
            <div key={r.id} className="border border-[#DFD8C8] bg-parchment p-5 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <span className="text-xs font-semibold uppercase tracking-wider text-[#894625]">
                    {r.moderationStatus}
                  </span>
                  <h2 className="font-editorial text-xl font-semibold text-[#34261f]">
                    {r.vehicle.name} · {r.rating}/5 {r.title ? `— ${r.title}` : ""}
                  </h2>
                </div>
                <span className="tabular-nums text-xs text-[#594e46]">
                  {r.booking.bookingReference} · {formatDateIST(r.createdAt)}
                </span>
              </div>
              <p className="text-sm text-[#594e46]">{r.comment}</p>
              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#EFEAE0] pt-3">
                <p className="text-xs text-[#594e46]">
                  Submitted by {r.customer.fullName} ({r.customer.email})
                </p>
                <AdminReviewActions reviewId={r.id} currentStatus={r.moderationStatus} />
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
