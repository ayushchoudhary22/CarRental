import type { Metadata } from "next";
import { getCompanySettings, getDefaultRentalPolicy } from "@/lib/settings";

export const metadata: Metadata = {
  title: "Terms & Conditions",
};

export default async function TermsPage() {
  const [settings, policy] = await Promise.all([
    getCompanySettings(),
    getDefaultRentalPolicy(),
  ]);

  return (
    <article className="mx-auto max-w-4xl px-4 py-12 sm:px-6 sm:py-16 lg:px-8 space-y-8">
      <header className="border-b border-[#DFD8C8] pb-6">
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#0E5E6F]">
          Rental Agreement
        </p>
        <h1 className="font-editorial mt-2 text-4xl sm:text-5xl font-medium text-[#0A1628]">
          Terms & Conditions
        </h1>
      </header>

      <div className="border border-[#B45309] bg-[#FEF3C7]/40 p-4 text-xs sm:text-sm text-[#78350F]">
        <strong>Legal Review Notice:</strong> Review and finalize these terms with a qualified
        Indian legal professional before commercial launch. Operator details currently stored:{" "}
        {settings.companyName}, {settings.officeAddress}.
      </div>

      <section className="space-y-4 text-sm leading-relaxed text-[#435063]">
        <h2 className="font-editorial text-2xl font-semibold text-[#0A1628]">
          1. Full-Car Private Rental Scope
        </h2>
        <p>
          All reservations made through {settings.companyName} cover private full-vehicle hire
          originating in or coordinated from Jaipur, Rajasthan. We do not operate shared seats, bus
          services, tempo travellers, or packaged tour marketplaces.
        </p>

        <h2 className="font-editorial text-2xl font-semibold text-[#0A1628]">
          2. Billing, Minimum Kilometres & Final Reconciliation
        </h2>
        <p>
          Initial quotes represent estimated charges based on your declared itinerary, the vehicle’s
          per-kilometre rate, minimum daily kilometres, driver allowance, and{" "}
          {policy.taxRateBps / 100}% tax. Final charges reconcile actual odometer kilometres,
          applicable extra-kilometre rates, highway tolls/FASTag charges, state entry taxes, and
          parking receipts upon trip completion.
        </p>

        <h2 className="font-editorial text-2xl font-semibold text-[#0A1628]">
          3. Reservation Holds & Payment Confirmation
        </h2>
        <p>
          Initiating checkout places a temporary {policy.reservationHoldMinutes}-minute hold on the
          selected vehicle. A booking is confirmed only once Razorpay verifies payment capture.
          Unpaid or failed holds expire automatically.
        </p>

        <h2 className="font-editorial text-2xl font-semibold text-[#0A1628]">
          4. Operator Notes
        </h2>
        <p>{policy.termsNotes}</p>

        <h2 className="font-editorial text-2xl font-semibold text-[#0A1628]">
          5. Governing Law & Jurisdiction
        </h2>
        <p>
          These terms are governed by the laws of India, with courts in Jaipur, Rajasthan having
          jurisdiction subject to applicable consumer protection statutes.
        </p>
      </section>
    </article>
  );
}
