import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { UserRole } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { requireCustomerSession } from "@/lib/auth";
import { formatDateTimeIST, formatINRPaise } from "@/lib/format";

export const metadata: Metadata = {
  title: "Booking Confirmation",
};

export default async function BookingConfirmationPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const user = await requireCustomerSession("/login");
  const { id } = await params;

  const booking = await prisma.booking.findUnique({
    where: { id },
    include: {
      pricingSnapshot: true,
      vehicle: { select: { name: true, brand: true, model: true } },
    },
  });

  if (!booking || (user.role !== UserRole.ADMIN && booking.customerId !== user.id)) {
    notFound();
  }

  return (
    <div className="mx-auto max-w-3xl px-4 py-14 sm:px-6 lg:px-8">
      <div className="border border-[#DFD8C8] bg-white p-7 sm:p-10 space-y-6">
        <div className="border-b border-[#EFEAE0] pb-5">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#0E5E6F]">
            Reservation Receipt
          </p>
          <h1 className="font-editorial mt-2 text-3xl sm:text-4xl font-semibold text-[#0A1628]">
            {booking.bookingStatus === "CONFIRMED"
              ? `Booking Confirmed: ${booking.bookingReference}`
              : `Booking Reference: ${booking.bookingReference}`}
          </h1>
          <p className="mt-2 text-sm text-[#435063]">
            Status: <strong className="text-[#0A1628]">{booking.bookingStatus}</strong> · Payment:{" "}
            <strong className="text-[#0A1628]">{booking.paymentStatus}</strong>
          </p>
        </div>

        <dl className="space-y-3 text-sm">
          <div className="flex justify-between border-b border-[#EFEAE0] pb-2">
            <dt className="text-[#435063]">Vehicle</dt>
            <dd className="font-semibold text-[#0A1628]">{booking.vehicle.name}</dd>
          </div>
          <div className="flex justify-between border-b border-[#EFEAE0] pb-2">
            <dt className="text-[#435063]">Pickup</dt>
            <dd className="text-right text-[#0A1628]">
              {formatDateTimeIST(booking.pickupAt)}
              <br />
              <span className="text-xs text-[#435063]">{booking.pickupLocation}</span>
            </dd>
          </div>
          <div className="flex justify-between border-b border-[#EFEAE0] pb-2">
            <dt className="text-[#435063]">Return & Destination</dt>
            <dd className="text-right text-[#0A1628]">
              {formatDateTimeIST(booking.returnAt)}
              <br />
              <span className="text-xs text-[#435063]">{booking.destination}</span>
            </dd>
          </div>
          {booking.pricingSnapshot && (
            <>
              <div className="flex justify-between border-b border-[#EFEAE0] pb-2">
                <dt className="text-[#435063]">Total Estimated Trip Fare</dt>
                <dd className="tabular-nums font-semibold text-[#0A1628]">
                  {formatINRPaise(booking.pricingSnapshot.totalEstimatedPaise)}
                </dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-[#435063]">Online Payable / Paid Amount</dt>
                <dd className="tabular-nums font-semibold text-[#0E5E6F]">
                  {formatINRPaise(booking.pricingSnapshot.payableNowPaise)}
                </dd>
              </div>
            </>
          )}
        </dl>

        <div className="flex flex-wrap gap-3 pt-2">
          <Link
            href={`/bookings/${booking.id}`}
            className="bg-[#0A1628] px-5 py-2.5 text-xs font-semibold uppercase tracking-wider text-[#FAF8F4]"
          >
            Track Booking
          </Link>
          <Link
            href="/bookings"
            className="border border-[#0A1628] px-5 py-2.5 text-xs font-semibold uppercase tracking-wider text-[#0A1628]"
          >
            All My Bookings
          </Link>
        </div>
      </div>
    </div>
  );
}
