import { requireAdminSession } from "@/lib/auth";
import type { Metadata } from "next";
import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { getRazorpayConfig } from "@/lib/env";
import { formatDateTimeIST, formatINRPaise } from "@/lib/format";

export const metadata: Metadata = {
  title: "Payments & refunds | Admin",
  robots: { index: false, follow: false },
};

export default async function AdminPaymentsPage({
  searchParams,
}: {
  searchParams: Promise<{ mode?: string }>;
}) {
  await requireAdminSession();
  const razorpay = getRazorpayConfig();
  const selected = (await searchParams).mode;
  const mode = selected === "LIVE" || selected === "TEST" ? selected : razorpay.mode;
  const [payments, webhooks, refunds, gross, processed, pending] = await Promise.all([
    prisma.payment.findMany({
      where: { mode },
      orderBy: { createdAt: "desc" },
      take: 40,
      include: {
        booking: { select: { id: true, bookingReference: true, customerName: true } },
      },
    }),
    prisma.webhookEvent.findMany({
      orderBy: { createdAt: "desc" },
      take: 25,
    }),
    prisma.refund.findMany({
      where: { payment: { mode } },
      orderBy: { createdAt: "desc" },
      take: 40,
      include: { booking: { select: { bookingReference: true } } },
    }),
    prisma.payment.aggregate({
      where: { mode, status: { in: ["CAPTURED", "PARTIALLY_REFUNDED", "REFUNDED"] } },
      _sum: { amountPaise: true },
    }),
    prisma.refund.aggregate({
      where: { payment: { mode }, status: "PROCESSED" },
      _sum: { amountPaise: true },
    }),
    prisma.refund.count({ where: { payment: { mode }, status: "INITIATED" } }),
  ]);
  const paid = gross._sum.amountPaise ?? 0;
  const returned = processed._sum.amountPaise ?? 0;

  return (
    <div className="space-y-8">
      <header className="border-b border-[#DFD8C8] pb-5">
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#894625]">
          Razorpay Audit Trail
        </p>
        <h1 className="font-editorial mt-1 text-3xl sm:text-4xl font-medium text-[#34261f]">
          Payments & refunds
        </h1>
        <Link className="underline" href={"/admin/reports?mode="+mode}>Monthly collections by vehicle</Link>
        <p className="mt-2 text-xs text-[#594e46]">
          Gateway status:{" "}
          <strong>
            {razorpay.configured
              ? `Configured (${razorpay.mode} Mode)`
              : "Awaiting RAZORPAY_KEY_ID & RAZORPAY_KEY_SECRET"}
          </strong>{" "}
          · Webhook secret:{" "}
          <strong>{razorpay.webhookConfigured ? "Configured" : "Not configured"}</strong>
        </p>
      </header>
      <div className="desk-tools">
        {["LIVE", "TEST"].map((m) => (
          <Link
            key={m}
            className={"desk-action " + (mode === m ? "primary" : "")}
            href={"/admin/payments?mode=" + m}
          >
            {m === "LIVE" ? "Live payments" : "Test payments"}
          </Link>
        ))}
      </div>
      <div className="desk-totals">
        <div>
          <span>Received · all time</span>
          <strong>{formatINRPaise(paid)}</strong>
        </div>
        <div>
          <span>Refunded</span>
          <strong>{formatINRPaise(returned)}</strong>
        </div>
        <div>
          <span>Net receipts</span>
          <strong>{formatINRPaise(paid - returned)}</strong>
        </div>
        <div>
          <span>Pending refunds</span>
          <strong>{pending}</strong>
        </div>
      </div>
      <section>
        <h2>Recent refunds</h2>
        {!refunds.length && <p>No refunds in this mode.</p>}
        {refunds.map((r) => (
          <Link key={r.id} href={"/admin/bookings/" + r.bookingId} className="desk-line">
            <div>
              {r.booking.bookingReference}
              <small>{formatDateTimeIST(r.createdAt)}</small>
            </div>
            <span>{r.status}</span>
            <b>{formatINRPaise(r.amountPaise)}</b>
          </Link>
        ))}
      </section>
      <h2>Recent payments</h2>
      {!payments.length && <p>No payments in this mode.</p>}

      <section className="border border-[#DFD8C8] bg-parchment">
        <table className="responsive-table w-full text-left text-xs sm:text-sm">
          <thead className="border-b border-[#DFD8C8] bg-[#FAF8F4] text-[#594e46]">
            <tr>
              <th className="p-3.5">Booking</th>
              <th className="p-3.5">Razorpay Order / Payment</th>
              <th className="p-3.5">Amount</th>
              <th className="p-3.5">Status</th>
              <th className="p-3.5">Timestamp (IST)</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#EFEAE0]">
            {payments.map((p) => (
              <tr key={p.id}>
                <td data-label="Booking" className="p-3.5">
                  <Link
                    href={`/admin/bookings/${p.booking.id}`}
                    className="font-semibold text-[#894625] underline"
                  >
                    {p.booking.bookingReference}
                  </Link>
                  <p className="text-xs text-[#594e46]">{p.booking.customerName}</p>
                </td>
                <td data-label="Razorpay Order / Payment" className="p-3.5 font-mono text-xs">
                  <p>{p.razorpayOrderId}</p>
                  {p.razorpayPaymentId && <p className="text-[#594e46]">{p.razorpayPaymentId}</p>}
                </td>
                <td data-label="Amount" className="p-3.5 tabular-nums font-medium">
                  {formatINRPaise(p.amountPaise)}
                </td>
                <td data-label="Status" className="p-3.5 text-xs font-semibold">
                  {p.status} ({p.mode})
                </td>
                <td data-label="Timestamp (IST)" className="p-3.5 tabular-nums text-xs">
                  {formatDateTimeIST(p.createdAt)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      <section className="border border-[#DFD8C8] bg-parchment p-6 space-y-3">
        <h2 className="font-editorial text-2xl font-semibold text-[#34261f]">
          Webhook events · all modes ({webhooks.length})
        </h2>
        {webhooks.length === 0 ? (
          <p className="text-xs text-[#594e46]">No Razorpay webhook events logged yet.</p>
        ) : (
          <div className="space-y-2 text-xs">
            {webhooks.map((w) => (
              <div key={w.id} className="border border-[#EFEAE0] p-3 flex justify-between gap-2">
                <div>
                  <span className="font-semibold">{w.eventType}</span> ·{" "}
                  <span className="font-mono text-[#594e46]">{w.eventId}</span>
                  {w.processingError && <p className="text-[#991B1B] mt-1">{w.processingError}</p>}
                </div>
                <span className="tabular-nums text-[#594e46]">{formatDateTimeIST(w.createdAt)}</span>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
