import type { Metadata } from "next";
import Link from "next/link";
import { getCompanySettings, getDefaultRentalPolicy } from "@/lib/settings";

export const metadata: Metadata = {
  title: "About Us | Jaipur Private Car Rentals",
  description:
    "Learn about YatraMarg Travels, a Jaipur-based private full-car rental operator committed to transparent INR pricing and dependable journeys.",
};

export default async function AboutPage() {
  const [settings, policy] = await Promise.all([
    getCompanySettings(),
    getDefaultRentalPolicy(),
  ]);

  return (
    <div className="mx-auto max-w-5xl px-4 py-12 sm:px-6 sm:py-16 lg:px-8">
      <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#0E5E6F]">
        About {settings.companyName}
      </p>
      <h1 className="font-editorial mt-2 text-4xl sm:text-5xl font-medium tracking-tight text-[#0A1628]">
        A Dedicated Private Car Fleet Based in Jaipur
      </h1>
      <p className="mt-5 text-base sm:text-lg leading-relaxed text-[#435063]">
        {settings.companyName} operates exclusively as a direct full-car rental provider in{" "}
        {settings.city}, {settings.state}. Rather than acting as an anonymous aggregator or selling
        bus seats and packaged tours, we focus strictly on well-maintained private cars with clear
        per-kilometre billing.
      </p>

      <div className="mt-10 grid grid-cols-1 gap-6 sm:grid-cols-2">
        <div className="border border-[#DFD8C8] bg-white p-6">
          <h2 className="font-editorial text-2xl font-semibold text-[#0A1628]">
            Direct Fleet Ownership
          </h2>
          <p className="mt-3 text-sm leading-relaxed text-[#435063]">
            Our operations begin with our own Jaipur-managed cars across compact sedans, executive
            sedans, 7-seater family MPVs, and flagship SUVs. Every specification, photograph, and
            maintenance window is controlled directly by our team.
          </p>
        </div>

        <div className="border border-[#DFD8C8] bg-white p-6">
          <h2 className="font-editorial text-2xl font-semibold text-[#0A1628]">
            Honest Fare Calculation
          </h2>
          <p className="mt-3 text-sm leading-relaxed text-[#435063]">
            Before you pay via Razorpay, our system computes the exact base distance fare, minimum
            daily kilometres, driver allowance, and {policy.taxRateBps / 100}% tax breakdown. Tolls
            and parking policies are disclosed upfront and settled strictly against receipts.
          </p>
        </div>
      </div>

      <div className="mt-10 border border-[#DFD8C8] bg-[#F2EDE3] p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-5">
        <div>
          <h2 className="font-editorial text-2xl font-semibold text-[#0A1628]">
            Ready to Plan Your Next Trip from Jaipur?
          </h2>
          <p className="mt-1 text-sm text-[#435063]">
            Check real-time availability and view an itemized fare quote online.
          </p>
        </div>
        <div className="flex gap-3 shrink-0">
          <Link
            href="/fleet"
            className="border border-[#0A1628] px-5 py-2.5 text-xs font-semibold uppercase tracking-[0.14em] text-[#0A1628]"
          >
            View Fleet
          </Link>
          <Link
            href="/book"
            className="bg-[#0A1628] px-5 py-2.5 text-xs font-semibold uppercase tracking-[0.14em] text-[#FAF8F4]"
          >
            Book Car
          </Link>
        </div>
      </div>
    </div>
  );
}
