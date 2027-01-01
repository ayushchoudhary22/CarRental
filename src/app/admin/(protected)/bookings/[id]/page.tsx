import { expireStaleReservations } from "@/lib/availability";
import { requireAdminSession } from "@/lib/auth";
import { DriverForm } from "@/components/AdminDeskForms";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { formatDateTimeIST, formatINRPaise } from "@/lib/format";
import { AdminBookingControls } from "@/components/AdminBookingControls";

export const metadata: Metadata = {
  title: "Booking Inspection | Admin",
  robots: { index: false, follow: false },
};

export default async function AdminBookingDetailPage({ params }: { params: Promise<{ id: string }> }) {
  await requireAdminSession();
  const { id } = await params;
  await expireStaleReservations();
  const booking = await prisma.booking.findUnique({
    where: { id },
    include: {
      customer: { select: { id: true, fullName: true, email: true, phone: true } },
      vehicle: { select: { name: true, registrationNumber: true } },
      dispatch: true,
      pricingSnapshot: true,
      payments: { orderBy: { createdAt: "desc" } },
      refunds: { orderBy: { createdAt: "desc" } },
    },
  });

  if (!booking) {
    notFound();
  }

  return (
    <div className="space-y-8 max-w-5xl">
      <div className="border-b border-[#DFD8C8] pb-4">
        <Link href="/admin/bookings" className="text-xs font-medium text-[#894625] underline">
          ← Back to Bookings
        </Link>
        <h1 className="font-editorial mt-2 text-3xl sm:text-4xl font-medium text-[#34261f]">
          {booking.bookingReference} · {booking.bookingStatus}
        </h1>
        <p className="mt-1 text-xs text-[#594e46]">
          Payment Status: {booking.paymentStatus} · Vehicle: {booking.vehicle.name} (
          {booking.vehicle.registrationNumber})
        </p>
      </div>

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
        <div className="lg:col-span-7 space-y-6">
          <div className="border border-[#DFD8C8] bg-parchment p-6 space-y-3 text-sm">
            <h2 className="font-editorial text-2xl font-semibold text-[#34261f]">Customer & Schedule</h2>
            <dl className="space-y-2 border-t border-[#EFEAE0] pt-3">
              <div className="flex justify-between">
                <dt className="text-[#594e46]">Passenger</dt>
                <dd className="font-medium text-[#34261f]">
                  {booking.customerName} (
                  <a href={"tel:" + booking.customerPhone}>{booking.customerPhone}</a>)
                </dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-[#594e46]">Email</dt>
                <dd>
                  <a href={"mailto:" + booking.customerEmail}>{booking.customerEmail}</a>
                </dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-[#594e46]">Pickup</dt>
                <dd className="text-right">
                  {formatDateTimeIST(booking.pickupAt)}
                  <br />
                  <span className="text-xs text-[#594e46]">{booking.pickupLocation}</span>
                </dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-[#594e46]">Return & Destination</dt>
                <dd className="text-right">
                  {formatDateTimeIST(booking.returnAt)}
                  <br />
                  <span className="text-xs text-[#594e46]">{booking.destination}</span>
                </dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-[#594e46]">Estimated / Actual km</dt>
                <dd className="tabular-nums">
                  {booking.estimatedKm} km / {booking.actualKm ?? "Pending"}
                </dd>
              </div>
              {booking.customerNotes && (
                <div className="pt-2 border-t border-[#EFEAE0]">
                  <dt className="text-xs uppercase text-[#594e46]">Customer Notes</dt>
                  <dd className="mt-1">{booking.customerNotes}</dd>
                </div>
              )}
            </dl>
          </div>

          {booking.bookingStatus === "PENDING_PAYMENT" && booking.reservationExpiresAt && (
            <p className="desk-note">
              Payment hold until {formatDateTimeIST(booking.reservationExpiresAt)}. Ask the customer to
              open My Bookings to pay.
            </p>
          )}
          <AdminBookingControls
            bookingId={booking.id}
            bookingStatus={booking.bookingStatus}
            estimatedKm={booking.estimatedKm}
          />
        </div>

        <aside className="lg:col-span-5 space-y-6">
          {["CONFIRMED", "IN_PROGRESS"].includes(booking.bookingStatus) ? (
            <DriverForm id={booking.id} driver={booking.dispatch} />
          ) : (
            booking.dispatch && (
              <div className="desk-note">
                <h2>Driver</h2>
                {booking.dispatch.driverName} · {booking.dispatch.driverPhone}
                <p>{booking.dispatch.notes}</p>
              </div>
            )
          )}
          {booking.pricingSnapshot && (
            <div className="border border-[#DFD8C8] bg-parchment p-6 space-y-2.5 text-sm">
              <h2 className="font-editorial text-2xl font-semibold text-[#34261f]">Pricing Snapshot</h2>
              <div className="flex justify-between pt-2 border-t border-[#EFEAE0]">
                <span className="text-[#594e46]">Base Fare</span>
                <span className="tabular-nums">
                  {formatINRPaise(booking.pricingSnapshot.baseFarePaise)}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#594e46]">Driver Allowance</span>
                <span className="tabular-nums">
                  {formatINRPaise(booking.pricingSnapshot.driverAllowanceTotalPaise)}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#594e46]">Tax</span>
                <span className="tabular-nums">{formatINRPaise(booking.pricingSnapshot.taxPaise)}</span>
              </div>
              <div className="flex justify-between border-t border-[#DFD8C8] pt-2 font-semibold">
                <span>Estimated Total</span>
                <span className="tabular-nums">
                  {formatINRPaise(booking.pricingSnapshot.totalEstimatedPaise)}
                </span>
              </div>
              {booking.pricingSnapshot.finalTotalPaise !== null && (
                <div className="flex justify-between border-t border-[#34261f] pt-2 font-semibold text-[#894625]">
                  <span>Final Reconciled Total</span>
                  <span className="tabular-nums">
                    {formatINRPaise(booking.pricingSnapshot.finalTotalPaise)}
                  </span>
                </div>
              )}
            </div>
          )}

          <div className="border border-[#DFD8C8] bg-parchment p-6 space-y-3 text-xs">
            <h2 className="font-editorial text-xl font-semibold text-[#34261f]">
              Razorpay Payment Audit
            </h2>
            {booking.payments.length === 0 ? (
              <p className="text-[#594e46]">No payment orders initiated yet.</p>
            ) : (
              booking.payments.map((p) => (
                <div key={p.id} className="border border-[#EFEAE0] p-3 space-y-1">
                  <p className="font-semibold">
                    {p.razorpayOrderId} · {p.status}
                  </p>
                  <p className="tabular-nums">{formatINRPaise(p.amountPaise)}</p>
                  {p.razorpayPaymentId && <p>Payment: {p.razorpayPaymentId}</p>}
                  {p.failureDescription && <p className="text-[#991B1B]">{p.failureDescription}</p>}
                </div>
              ))
            )}
          </div>
        </aside>
      </div>
    </div>
  );
}
