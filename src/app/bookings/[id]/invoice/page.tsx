import { notFound } from "next/navigation";
import { requireCustomerSession } from "@/lib/auth";
import { getPublicSettings } from "@/lib/settings";
import { prisma } from "@/lib/prisma";
import { formatINRPaise as money, formatDateIST as date } from "@/lib/format";
import { calculateFinalTripTotalPaise } from "@/lib/pricing";
import { PrintButton } from "@/components/PrintButton";

export const metadata = {
  title: "Trip invoice",
  robots: { index: false, follow: false },
};
export default async function Invoice({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const user = await requireCustomerSession("/login");
  const b = await prisma.booking.findUnique({
    where: {
      id: (await params).id,
      ...(user.role === "ADMIN" ? {} : { customerId: user.id }),
    },
    include: {
      vehicle: { select: { name: true } },
      pricingSnapshot: true,
      payments: {
        where: {
          verifiedAt: { not: null },
          status: { in: ["CAPTURED", "REFUNDED", "PARTIALLY_REFUNDED"] },
        },
        select: {
          amountPaise: true,
          mode: true,
          refunds: {
            where: { status: "PROCESSED" },
            select: { amountPaise: true },
          },
        },
      },
    },
  });
  if (
    !b?.pricingSnapshot ||
    !["CONFIRMED", "IN_PROGRESS", "COMPLETED"].includes(b.bookingStatus)
  )
    notFound();
  const s = await getPublicSettings();
  const p = b.pricingSnapshot;
  const final =
    p.finalTotalPaise !== null && b.actualKm !== null
      ? calculateFinalTripTotalPaise({
          snapshot: p,
          actualKm: b.actualKm,
          finalExtraChargesPaise: b.finalExtraChargesPaise,
        })
      : null;
  const total = p.finalTotalPaise ?? p.totalEstimatedPaise;
  const paid = b.payments.reduce((t, v) => t + v.amountPaise, 0);
  const refunded = b.payments
    .flatMap((v) => v.refunds)
    .reduce((t, v) => t + v.amountPaise, 0);
  const lines: [string, number][] = [
    ["Car hire", final?.finalBaseFarePaise ?? p.baseFarePaise],
    ["Driver allowance", p.driverAllowanceTotalPaise],
    [
      final ? "Additional charges" : "Estimated tolls and parking",
      final
        ? b.finalExtraChargesPaise
        : p.estimatedTollPaise + p.estimatedParkingPaise,
    ],
    ["Tax (" + p.taxRateBps / 100 + "%)", final?.finalTaxPaise ?? p.taxPaise],
    ["Total", total],
    ["Online payments", paid],
    ["Processed refunds", refunded],
    ["Refundable deposit", p.securityDepositPaise],
    ["Total with deposit less net online payments", total + p.securityDepositPaise - paid + refunded],
  ];
  return (
    <article className="trip-invoice mx-auto max-w-3xl px-5 py-12 space-y-5 break-words">
      <p>
        {s.companyName} · {s.officeAddress}
      </p>
      <h1 className="font-editorial text-4xl">
        {final ? "Trip invoice" : "Pro forma invoice"}
      </h1>
      {b.payments.some((x) => x.mode !== "LIVE") && (
        <strong>Test booking · No real payment</strong>
      )}
      <p>
        {b.bookingReference} ·{" "}
        {date(b.completedAt ?? b.confirmedAt ?? b.createdAt)}
        <br />
        {b.customerName} · {b.vehicle.name}
        <br />
        {date(b.pickupAt)} to {date(b.returnAt)} · {b.destination} ·{" "}
        {b.actualKm ?? p.chargeableKm} km {final ? "travelled" : "billable"}
      </p>
      <dl>
        {lines.map(([label, value]) => (
          <div
            key={label}
            className="flex justify-between gap-3 border-b border-sand py-3 last:font-bold"
          >
            <dt>{label}</dt>
            <dd>{money(value)}</dd>
          </div>
        ))}
      </dl>
      <p className="text-sm">
        {!final && "Estimated charges may change after your trip. "}Offline
        payments are excluded. Contact the Jaipur desk for a GST tax invoice.
      </p>
      <PrintButton />
    </article>
  );
}
