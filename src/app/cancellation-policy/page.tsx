import type { Metadata } from "next";
import { getCompanySettings, getDefaultRentalPolicy } from "@/lib/settings";

export const metadata: Metadata = {
  title: "Cancellation & Refund Policy",
};

export default async function CancellationPolicyPage() {
  const [settings, policy] = await Promise.all([
    getCompanySettings(),
    getDefaultRentalPolicy(),
  ]);

  return (
    <article className="mx-auto max-w-4xl px-4 py-12 sm:px-6 sm:py-16 lg:px-8 space-y-8">
      <header className="border-b border-[#DFD8C8] pb-6">
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#0E5E6F]">
          Refund Schedule
        </p>
        <h1 className="font-editorial mt-2 text-4xl sm:text-5xl font-medium text-[#0A1628]">
          Cancellation & Refund Policy
        </h1>
      </header>

      <div className="border border-[#B45309] bg-[#FEF3C7]/40 p-4 text-xs sm:text-sm text-[#78350F]">
        <strong>Legal Review Notice:</strong> Policy tiers below reflect the active operator
        configuration in the database and should be reviewed by an Indian legal advisor prior to
        launch.
      </div>

      <section className="border border-[#DFD8C8] bg-white p-6 space-y-4">
        <h2 className="font-editorial text-2xl font-semibold text-[#0A1628]">
          Configured Refund Tiers (IST)
        </h2>
        <dl className="divide-y divide-[#EFEAE0] text-sm">
          <div className="py-3 flex justify-between gap-4">
            <dt className="text-[#435063]">
              Cancelled {policy.freeCancellationHours}+ hours prior to pickup
            </dt>
            <dd className="font-semibold text-[#0E5E6F]">100% Refund of Paid Amount</dd>
          </div>
          <div className="py-3 flex justify-between gap-4">
            <dt className="text-[#435063]">
              Cancelled {policy.partialRefundHours} to {policy.freeCancellationHours} hours prior to
              pickup
            </dt>
            <dd className="font-semibold text-[#0A1628]">
              {policy.partialRefundPercent}% Refund of Paid Amount
            </dd>
          </div>
          <div className="py-3 flex justify-between gap-4">
            <dt className="text-[#435063]">
              Cancelled within {policy.noRefundWithinHours} hours of pickup
            </dt>
            <dd className="font-semibold text-[#991B1B]">No Refund</dd>
          </div>
          <div className="py-3 flex justify-between gap-4">
            <dt className="text-[#435063]">Cancelled by {settings.companyName}</dt>
            <dd className="font-semibold text-[#0E5E6F]">100% Refund</dd>
          </div>
        </dl>
      </section>

      <section className="space-y-3 text-sm leading-relaxed text-[#435063]">
        <h2 className="font-editorial text-2xl font-semibold text-[#0A1628]">
          Processing & Gateway Timelines
        </h2>
        <p>{policy.cancellationNotes}</p>
        <p>
          Approved refunds are initiated back to your original payment source via Razorpay. Bank
          settlement typically reflects within 5 to 7 working days depending on your issuing bank or
          UPI provider. For refund queries, write to{" "}
          <a href={`mailto:${settings.supportEmail}`} className="underline text-[#0E5E6F]">
            {settings.supportEmail}
          </a>
          .
        </p>
      </section>
    </article>
  );
}
