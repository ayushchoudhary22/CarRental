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
      <p className="eyebrow">
        About {settings.companyName}
      </p>
      <h1 className="font-editorial mt-2 text-4xl sm:text-5xl font-medium tracking-tight text-pine">
        At home in Jaipur
      </h1>
      <p className="mt-5 text-base sm:text-lg leading-relaxed text-leaf">
        Based in {settings.city}, {settings.state}, our team at {settings.companyName} looks after
        your car and driver. You choose the route, the stops and who travels with you.
      </p>

      <div className="mt-10 grid grid-cols-1 gap-6 sm:grid-cols-2">
        <div className="border border-[#DFD8C8] bg-white p-6">
          <h2 className="font-editorial text-2xl font-semibold text-pine">
            Our cars
          </h2>
          <p className="mt-3 text-sm leading-relaxed text-leaf">
            Our operations begin with our own Jaipur-managed cars across compact sedans, executive
            sedans, 7-seater family MPVs, and flagship SUVs. Every specification, photograph, and
            maintenance window is controlled directly by our team.
          </p>
        </div>

        <div className="border border-[#DFD8C8] bg-white p-6">
          <h2 className="font-editorial text-2xl font-semibold text-pine">
            What you pay
          </h2>
          <p className="mt-3 text-sm leading-relaxed text-leaf">
            Before you pay via Razorpay, our system computes the exact base distance fare, minimum
            daily kilometres, driver allowance, and {policy.taxRateBps / 100}% tax breakdown. Tolls
            and parking policies are disclosed upfront and settled strictly against receipts.
          </p>
        </div>
      </div>

      <div className="mt-10 border border-[#DFD8C8] bg-sand p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-5">
        <div>
          <h2 className="font-editorial text-2xl font-semibold text-pine">
            Ready to Plan Your Next Trip from Jaipur?
          </h2>
          <p className="mt-1 text-sm text-leaf">
            Check real-time availability and view an itemized fare quote online.
          </p>
        </div>
        <div className="flex flex-wrap gap-3 shrink-0">
          <Link
            href="/fleet"
            className="border border-pine px-5 py-2.5 text-xs font-semibold uppercase tracking-[0.14em] text-pine"
          >
            View Fleet
          </Link>
          <Link
            href="/book"
            className="bg-pine px-5 py-2.5 text-xs font-semibold uppercase tracking-[0.14em] text-paper"
          >
            Book Car
          </Link>
        </div>
      </div>
    </div>
  );
}
