import type { Metadata } from "next";
import Link from "next/link";
import { getApprovedReviews } from "@/lib/vehicle-queries";
import { formatDateIST } from "@/lib/format";
import { StarMark } from "@/components/icons";

export const metadata: Metadata = {
  title: "Customer Reviews | YatraMarg Travels",
  description:
    "Verified customer reviews moderated by YatraMarg Travels Jaipur after completed car rental journeys.",
};

export default async function ReviewsPage() {
  const reviews = await getApprovedReviews(24);

  return (
    <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 sm:py-16 lg:px-8">
      <header className="border-b border-[#DFD8C8] pb-6">
        <p className="eyebrow">
          Verified Passenger Feedback
        </p>
        <h1 className="font-editorial mt-2 text-4xl sm:text-5xl font-medium text-pine">
          Customer Reviews
        </h1>
        <p className="mt-2 max-w-2xl text-sm text-leaf">
          Reviews can only be submitted by authenticated customers after their booking is marked
          completed, and appear here once approved by our team.
        </p>
      </header>

      {reviews.length === 0 ? (
        <div className="mt-10 border border-[#DFD8C8] bg-white p-10 text-center space-y-3">
          <p className="font-editorial text-2xl text-pine">No Published Reviews Yet</p>
          <p className="text-sm text-leaf">
            Completed journeys can be rated directly from your My Bookings dashboard.
          </p>
          <Link
            href="/bookings"
            className="inline-block bg-pine px-5 py-2.5 text-xs font-semibold uppercase tracking-wider text-paper"
          >
            Go to My Bookings
          </Link>
        </div>
      ) : (
        <div className="mt-10 grid grid-cols-1 gap-6 md:grid-cols-2">
          {reviews.map((review) => (
            <article key={review.id} className="border border-[#DFD8C8] bg-white p-6">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-1 text-[#B89352]">
                  {Array.from({ length: 5 }).map((_, idx) => (
                    <StarMark key={idx} className="h-4 w-4" filled={idx < review.rating} />
                  ))}
                </div>
                <span className="tabular-nums text-xs text-leaf">
                  {formatDateIST(review.createdAt)}
                </span>
              </div>
              {review.title && (
                <h2 className="font-editorial mt-3 text-xl font-semibold text-pine">
                  {review.title}
                </h2>
              )}
              <p className="mt-2 text-sm leading-relaxed text-leaf">{review.comment}</p>
              <div className="mt-4 flex items-center justify-between border-t border-[#EFEAE0] pt-3 text-xs">
                <span className="font-medium text-pine">{review.customer.fullName}</span>
                <Link href={`/fleet/${review.vehicle.slug}`} className="text-jade underline">
                  {review.vehicle.name}
                </Link>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
