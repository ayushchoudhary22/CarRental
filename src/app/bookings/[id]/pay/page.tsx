import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { UserRole } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { requireCustomerSession } from "@/lib/auth";
import { getRazorpayConfig } from "@/lib/env";
import { formatDateTimeIST, formatINRPaise } from "@/lib/format";
import { RazorpayCheckoutButton } from "@/components/RazorpayCheckoutButton";

export const metadata: Metadata = {
  title: "Complete Payment | YatraMarg Travels",
};

export default async function BookingPayPage({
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
      vehicle: { select: { name: true } },
    },
  });

  if (!booking || !booking.pricingSnapshot) {
    notFound();
  }

  if (user.role !== UserRole.ADMIN && booking.customerId !== user.id) {
    notFound();
  }

  if (booking.bookingStatus === "CONFIRMED") {
    redirect(`/bookings/${booking.id}/confirmation`);
  }

  const razorpay = getRazorpayConfig();

  return (
    <div className="mx-auto max-w-2xl px-4 py-14 sm:px-6 lg:px-8">
      <div className="border border-[#DFD8C8] bg-white p-7 sm:p-9 space-y-6">
        <div className="border-b border-[#EFEAE0] pb-4">
          <Link href={`/bookings/${booking.id}`} className="text-xs text-[#0E5E6F] underline">
            ← Back to Booking {booking.bookingReference}
          </Link>
          <h1 className="font-editorial mt-2 text-3xl font-semibold text-[#0A1628]">
            Complete Payment for {booking.vehicle.name}
          </h1>
          <p className="mt-1 text-xs text-[#435063]">
            Pickup: {formatDateTimeIST(booking.pickupAt)} · Return:{" "}
            {formatDateTimeIST(booking.returnAt)}
          </p>
        </div>

        <dl className="space-y-2 text-sm">
          <div className="flex justify-between">
            <dt className="text-[#435063]">Estimated Trip Fare</dt>
            <dd className="tabular-nums font-medium">
              {formatINRPaise(booking.pricingSnapshot.totalEstimatedPaise)}
            </dd>
          </div>
          <div className="flex justify-between border-t border-[#EFEAE0] pt-2 text-base font-semibold text-[#0E5E6F]">
            <dt>Amount Payable Now</dt>
            <dd className="tabular-nums">
              {formatINRPaise(booking.pricingSnapshot.payableNowPaise)}
            </dd>
          </div>
        </dl>

        <RazorpayCheckoutButton
          bookingId={booking.id}
          payableNowPaise={booking.pricingSnapshot.payableNowPaise}
          gatewayConfigured={razorpay.configured}
          gatewayMode={razorpay.mode}
        />
      </div>
    </div>
  );
}
