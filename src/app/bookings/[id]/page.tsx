import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { UserRole } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { requireCustomerSession } from "@/lib/auth";
import { expireStaleReservations } from "@/lib/availability";
import { getRazorpayConfig } from "@/lib/env";
import { formatDateTimeIST, formatINRPaise } from "@/lib/format";
import { RazorpayCheckoutButton } from "@/components/RazorpayCheckoutButton";
import { CancelBookingForm, SubmitReviewForm } from "@/components/BookingActionsClient";

export const metadata: Metadata = {
  title: "Booking Details & Tracking",
};

export default async function BookingDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const user = await requireCustomerSession("/login");
  const { id } = await params;
  await expireStaleReservations();

  const booking = await prisma.booking.findUnique({
    where: { id, ...(user.role === UserRole.ADMIN ? {} : { customerId: user.id }) },
    include: {
      pricingSnapshot: true,
      vehicle: {
        select: {
          name: true,
          slug: true,
          brand: true,
          model: true,
          category: true,
        },
      },
      payments: { orderBy: { createdAt: "desc" } },
      refunds: { orderBy: { createdAt: "desc" } },
      review: true,
    },
  });

  if (!booking || (user.role !== UserRole.ADMIN && booking.customerId !== user.id)) {
    notFound();
  }

  const razorpay = getRazorpayConfig();
  const canPayOrRetry =
    booking.bookingStatus === "PENDING_PAYMENT" ||
    booking.bookingStatus === "PAYMENT_FAILED" ||
    booking.bookingStatus === "EXPIRED";

  const canCancel =
    booking.bookingStatus === "PENDING_PAYMENT" ||
    booking.bookingStatus === "PAYMENT_FAILED" ||
    booking.bookingStatus === "CONFIRMED";

  return (
    <div className="mx-auto max-w-5xl px-4 py-12 sm:px-6 lg:px-8 space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#DFD8C8] pb-6">
        <div>
          <Link href="/bookings" className="text-xs font-medium text-copper underline">
            ← Back to My Bookings
          </Link>
          <h1 className="font-editorial mt-2 text-3xl sm:text-4xl font-medium text-ink">
            Booking {booking.bookingReference}
          </h1>
          <p className="mt-1 text-sm text-muted">
            Status: <strong className="text-ink">{booking.bookingStatus.replace(/_/g, " ")}</strong>{" "}
            · Payment:{" "}
            <strong className="text-ink">{booking.paymentStatus.replace(/_/g, " ")}</strong>
          </p>
        </div>

        {booking.bookingStatus === "CONFIRMED" && (
          <Link
            href={`/bookings/${booking.id}/confirmation`}
            className="border border-copper px-4 py-2 text-xs font-semibold uppercase tracking-wider text-copper"
          >
            View Confirmation Receipt
          </Link>
        )}
      </div>

      <div className="flex flex-wrap gap-6 text-copper underline">
        {booking.pricingSnapshot && ["CONFIRMED","IN_PROGRESS","COMPLETED"].includes(booking.bookingStatus) && (
          <Link href={`/bookings/${booking.id}/invoice`}>View & print invoice</Link>
        )}
        <Link href={`/book?vehicle=${encodeURIComponent(booking.vehicle.slug)}&km=${booking.estimatedKm}`}>Book this car again</Link>
      </div>
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
        <div className="lg:col-span-7 space-y-6">
          <div className="border border-[#DFD8C8] bg-parchment p-6 space-y-4 text-sm">
            <h2 className="font-editorial text-2xl font-semibold text-ink">
              Trip & Vehicle Details
            </h2>
            <dl className="space-y-2.5 border-t border-[#EFEAE0] pt-3">
              <div className="flex justify-between">
                <dt className="text-muted">Vehicle</dt>
                <dd className="font-semibold text-ink">{booking.vehicle.name}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-muted">Pickup</dt>
                <dd className="text-right text-ink">
                  {formatDateTimeIST(booking.pickupAt)}
                  <br />
                  <span className="text-xs text-muted">{booking.pickupLocation}</span>
                </dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-muted">Return & Destination</dt>
                <dd className="text-right text-ink">
                  {formatDateTimeIST(booking.returnAt)}
                  <br />
                  <span className="text-xs text-muted">{booking.destination}</span>
                </dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-muted">Distance (Est. / Actual)</dt>
                <dd className="tabular-nums text-ink">
                  {booking.estimatedKm} km /{" "}
                  {booking.actualKm !== null ? `${booking.actualKm} km` : "Pending completion"}
                </dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-muted">Passenger</dt>
                <dd className="text-right text-ink">
                  {booking.customerName} ({booking.customerPhone})
                </dd>
              </div>
            </dl>
          </div>

          {booking.payments.length > 0 && (
            <div className="border border-[#DFD8C8] bg-parchment p-6 space-y-3 text-sm">
              <h2 className="font-editorial text-2xl font-semibold text-ink">
                Payment Records
              </h2>
              {booking.payments.map((p) => (
                <div
                  key={p.id}
                  className="border border-[#EFEAE0] p-3 text-xs flex flex-wrap justify-between gap-2"
                >
                  <div>
                    <p className="font-semibold text-ink">
                      Order: {p.razorpayOrderId} ({p.mode})
                    </p>
                    {p.razorpayPaymentId && (
                      <p className="text-muted">Payment ID: {p.razorpayPaymentId}</p>
                    )}
                    {p.failureDescription && (
                      <p className="text-[#991B1B]">{p.failureDescription}</p>
                    )}
                  </div>
                  <div className="text-right">
                    <p className="tabular-nums font-semibold text-ink">
                      {formatINRPaise(p.amountPaise)}
                    </p>
                    <p className="uppercase tracking-wider text-copper">{p.status}</p>
                  </div>
                </div>
              ))}
            </div>
          )}

          {booking.refunds.length > 0 && (
            <div className="border border-[#DFD8C8] bg-parchment p-6 space-y-3 text-sm">
              <h2 className="font-editorial text-2xl font-semibold text-ink">Refunds</h2>
              {booking.refunds.map((r) => (
                <div
                  key={r.id}
                  className="border border-[#EFEAE0] p-3 text-xs flex justify-between gap-2"
                >
                  <div>
                    <p className="font-semibold text-ink">{r.reason}</p>
                    <p className="text-muted">
                      Ref: {r.razorpayRefundId || "Pending gateway processing"}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="tabular-nums font-semibold text-ink">
                      {formatINRPaise(r.amountPaise)}
                    </p>
                    <p className="uppercase tracking-wider text-copper">{r.status}</p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <aside className="lg:col-span-5 space-y-6">
          {booking.pricingSnapshot && (
            <div className="border border-[#DFD8C8] bg-paper p-6 space-y-3 text-sm">
              <h2 className="font-editorial text-2xl font-semibold text-ink">
                Pricing Snapshot
              </h2>
              <dl className="space-y-2 border-t border-[#DFD8C8] pt-3">
                <div className="flex justify-between">
                  <dt className="text-muted">Base Rental Fare</dt>
                  <dd className="tabular-nums text-ink">
                    {formatINRPaise(booking.pricingSnapshot.baseFarePaise)}
                  </dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-muted">Driver Allowance</dt>
                  <dd className="tabular-nums text-ink">
                    {formatINRPaise(booking.pricingSnapshot.driverAllowanceTotalPaise)}
                  </dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-muted">
                    Tax ({booking.pricingSnapshot.taxRateBps / 100}%)
                  </dt>
                  <dd className="tabular-nums text-ink">
                    {formatINRPaise(booking.pricingSnapshot.taxPaise)}
                  </dd>
                </div>
                <div className="flex justify-between border-t border-[#DFD8C8] pt-2 font-semibold text-ink">
                  <dt>Estimated Total</dt>
                  <dd className="tabular-nums">
                    {formatINRPaise(booking.pricingSnapshot.totalEstimatedPaise)}
                  </dd>
                </div>
                {booking.pricingSnapshot.finalTotalPaise !== null && (
                  <div className="flex justify-between border-t border-ink pt-2 font-semibold text-copper">
                    <dt>Final Settled Total</dt>
                    <dd className="tabular-nums">
                      {formatINRPaise(booking.pricingSnapshot.finalTotalPaise)}
                    </dd>
                  </div>
                )}
              </dl>
            </div>
          )}

          {canPayOrRetry && booking.pricingSnapshot && (
            <div className="border border-[#DFD8C8] bg-parchment p-5 space-y-3">
              <h3 className="font-editorial text-xl font-semibold text-ink">
                Complete or Retry Payment
              </h3>
              <RazorpayCheckoutButton
                bookingId={booking.id}
                payableNowPaise={booking.pricingSnapshot.payableNowPaise}
                gatewayConfigured={razorpay.configured}
                gatewayMode={razorpay.mode}
                label="Pay via Razorpay"
              />
            </div>
          )}

          {canCancel && <CancelBookingForm bookingId={booking.id} />}
        </aside>
      </div>

      {/* Review Section */}
      {booking.bookingStatus === "COMPLETED" && (
        <section id="review" className="pt-4">
          {booking.review ? (
            <div className="border border-[#DFD8C8] bg-parchment p-6">
              <p className="text-xs font-semibold uppercase tracking-wider text-copper">
                Your Submitted Review ({booking.review.moderationStatus})
              </p>
              <p className="mt-2 font-semibold text-ink">
                Rating: {booking.review.rating} / 5 {booking.review.title ? `· ${booking.review.title}` : ""}
              </p>
              <p className="mt-1 text-sm text-muted">{booking.review.comment}</p>
            </div>
          ) : (
            <SubmitReviewForm bookingId={booking.id} />
          )}
        </section>
      )}
    </div>
  );
}
