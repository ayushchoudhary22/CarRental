import type { Metadata } from "next";
import { getPublicSettings, getDefaultRentalPolicy } from "@/lib/settings";

export const metadata: Metadata = {
  description: "Check cancellation deadlines, refund amounts and processing times for your booking.",
  title: "Cancellation & Refund Policy",
};

export default async function CancellationPolicyPage() {
  const [settings, policy] = await Promise.all([
    getPublicSettings(),
    getDefaultRentalPolicy(),
  ]);

  return (
    <article className="mx-auto max-w-4xl px-4 py-12 sm:px-6 sm:py-16 lg:px-8 space-y-8">
      <header className="border-b border-[#DFD8C8] pb-6">
        <p className="eyebrow">
          Refund Schedule
        </p>
        <h1 className="font-editorial mt-2 text-4xl sm:text-5xl font-medium text-ink">
          Cancellation & Refund Policy
        </h1>
      </header>


      <section className="border border-[#DFD8C8] bg-parchment p-6 space-y-4">
        <h2 className="font-editorial text-2xl font-semibold text-ink">
          Refunds by cancellation time (IST)
        </h2>
        <dl className="divide-y divide-[#EFEAE0] text-sm">
          <div className="py-3 flex justify-between gap-4">
            <dt className="text-muted">
              Cancelled {policy.freeCancellationHours}+ hours prior to pickup
            </dt>
            <dd className="font-semibold text-copper">100% Refund of Paid Amount</dd>
          </div>
          <div className="py-3 flex justify-between gap-4">
            <dt className="text-muted">
              Cancelled {policy.partialRefundHours} to {policy.freeCancellationHours} hours prior to
              pickup
            </dt>
            <dd className="font-semibold text-ink">
              {policy.partialRefundPercent}% Refund of Paid Amount
            </dd>
          </div>
          <div className="py-3 flex justify-between gap-4">
            <dt className="text-muted">
              Cancelled within {policy.noRefundWithinHours} hours of pickup
            </dt>
            <dd className="font-semibold text-[#991B1B]">No Refund</dd>
          </div>
          <div className="py-3 flex justify-between gap-4">
            <dt className="text-muted">Cancelled by {settings.companyName}</dt>
            <dd className="font-semibold text-copper">100% Refund</dd>
          </div>
        </dl>
      </section>

      <section className="space-y-3 text-sm leading-relaxed text-muted">
        <h2 className="font-editorial text-2xl font-semibold text-ink">
          Processing & Gateway Timelines
        </h2>
        <p>{policy.cancellationNotes}</p>
        <p>
          Approved refunds are initiated back to your original payment source via Razorpay. Bank
          settlement typically reflects within 5 to 7 working days depending on your issuing bank or
          UPI provider. For refund queries, write to{" "}
          {settings.supportEmail ? (<a href={`mailto:${settings.supportEmail}`} className="underline text-copper">
            {settings.supportEmail}
          </a>) : <a href="/contact" className="underline">our contact form</a>}
          .
        </p>
      </section>
    </article>
  );
}
