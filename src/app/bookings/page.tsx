import type { Metadata } from "next";
import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { requireCustomerSession } from "@/lib/auth";
import { expireStaleReservations } from "@/lib/availability";
import { formatDateTimeIST, formatINRPaise } from "@/lib/format";

export const metadata: Metadata = {
  title: "My Bookings",
};

const STATUS_BADGE: Record<string, string> = {
  CONFIRMED: "border-jade bg-jade/10 text-jade",
  IN_PROGRESS: "border-jade bg-jade text-paper",
  COMPLETED: "border-[#166534] bg-[#DCFCE7] text-[#166534]",
  PENDING_PAYMENT: "border-[#B45309] bg-[#FEF3C7] text-[#92400E]",
  PAYMENT_FAILED: "border-[#991B1B] bg-[#FEE2E2] text-[#991B1B]",
  CANCELLED: "border-[#6B7280] bg-[#F3F4F6] text-[#374151]",
  EXPIRED: "border-[#6B7280] bg-[#F3F4F6] text-[#374151]",
};

export default async function MyBookingsPage() {
  const user = await requireCustomerSession("/login");
  await expireStaleReservations();

  const bookings = await prisma.booking.findMany({
    where: { customerId: user.id },
    orderBy: { createdAt: "desc" },
    include: {
      pricingSnapshot: true,
      vehicle: {
        select: {
          name: true,
          slug: true,
          category: true,
        },
      },
      review: {
        select: { id: true, moderationStatus: true },
      },
    },
  });

  return (
    <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#DFD8C8] pb-6">
        <div>
          <p className="eyebrow">
            Customer Dashboard
          </p>
          <h1 className="font-editorial mt-1 text-3xl sm:text-4xl font-medium text-pine">
            My Bookings
          </h1>
        </div>
        <Link
          href="/book"
          className="bg-pine px-5 py-2.5 text-xs font-semibold uppercase tracking-[0.14em] text-paper"
        >
          New Booking
        </Link>
      </div>

      {bookings.length === 0 ? (
        <div className="mt-10 border border-[#DFD8C8] bg-white p-10 text-center">
          <p className="font-editorial text-2xl text-pine">No Bookings Yet</p>
          <p className="mt-2 text-sm text-leaf">
            Browse our Jaipur vehicles and calculate a transparent quote to reserve your first trip.
          </p>
          <Link
            href="/fleet"
            className="mt-5 inline-block bg-pine px-6 py-2.5 text-xs font-semibold uppercase tracking-wider text-paper"
          >
            Explore Fleet
          </Link>
        </div>
      ) : (
        <div className="mt-8 space-y-4">
          {bookings.map((b) => (
            <article
              key={b.id}
              className="border border-[#DFD8C8] bg-white p-5 sm:p-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between"
            >
              <div className="space-y-1.5">
                <div className="flex flex-wrap items-center gap-2.5">
                  <span className="tabular-nums text-xs font-semibold tracking-wider text-pine">
                    {b.bookingReference}
                  </span>
                  <span
                    className={`border px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider ${
                      STATUS_BADGE[b.bookingStatus] || "border-[#CFC6B4] text-leaf"
                    }`}
                  >
                    {b.bookingStatus.replace(/_/g, " ")}
                  </span>
                  <span className="text-[11px] uppercase tracking-wider text-leaf">
                    Payment: {b.paymentStatus.replace(/_/g, " ")}
                  </span>
                </div>
                <h2 className="font-editorial text-2xl font-semibold text-pine">
                  {b.vehicle.name}
                </h2>
                <p className="text-xs sm:text-sm text-leaf">
                  {b.pickupLocation} → {b.destination}
                </p>
                <p className="tabular-nums text-xs text-leaf">
                  Pickup: {formatDateTimeIST(b.pickupAt)} · Return: {formatDateTimeIST(b.returnAt)}
                </p>
              </div>

              <div className="flex flex-col sm:items-end gap-2">
                {b.pricingSnapshot && (
                  <p className="tabular-nums text-lg font-semibold text-pine">
                    {formatINRPaise(
                      b.pricingSnapshot.finalTotalPaise ?? b.pricingSnapshot.totalEstimatedPaise
                    )}
                  </p>
                )}
                <div className="flex flex-wrap gap-2">
                  <Link
                    href={`/bookings/${b.id}`}
                    className="border border-pine px-4 py-2 text-xs font-semibold uppercase tracking-wider text-pine hover:bg-sand"
                  >
                    Track / Manage
                  </Link>
                  {b.bookingStatus === "COMPLETED" && !b.review && (
                    <Link
                      href={`/bookings/${b.id}#review`}
                      className="bg-jade px-4 py-2 text-xs font-semibold uppercase tracking-wider text-paper"
                    >
                      Write Review
                    </Link>
                  )}
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
