import type { Metadata } from "next";
import { getPublicSettings, getDefaultRentalPolicy } from "@/lib/settings";

export const metadata: Metadata = {
  description: "Read the rental agreement, payment conditions and passenger responsibilities.",
  title: "Terms & Conditions",
};

export default async function TermsPage() {
  const [settings, policy] = await Promise.all([
    getPublicSettings(),
    getDefaultRentalPolicy(),
  ]);

  return (
    <article className="mx-auto max-w-4xl px-4 py-12 sm:px-6 sm:py-16 lg:px-8 space-y-8">
      <header className="border-b border-[#DFD8C8] pb-6">
        <p className="eyebrow">
          Rental Agreement
        </p>
        <h1 className="font-editorial mt-2 text-4xl sm:text-5xl font-medium text-ink">
          Terms & Conditions
        </h1>
      </header>

      <p>{settings.companyName}, {settings.officeAddress}.</p>

      <section className="space-y-4 text-sm leading-relaxed text-muted">
        <h2 className="font-editorial text-2xl font-semibold text-ink">
          1. Full-Car Private Rental Scope
        </h2>
        <p>
          All reservations made through {settings.companyName} cover private full-vehicle hire
          originating in or coordinated from Jaipur, Rajasthan. We do not operate shared seats, bus
          services, tempo travellers, or packaged tour marketplaces.
        </p>

        <h2 className="font-editorial text-2xl font-semibold text-ink">
          2. Billing, Minimum Kilometres & Final Reconciliation
        </h2>
        <p>
          Initial quotes represent estimated charges based on your declared itinerary, the vehicle’s
          per-kilometre rate, minimum daily kilometres, driver allowance, and{" "}
          {policy.taxRateBps / 100}% tax. Final charges reconcile actual odometer kilometres,
          applicable extra-kilometre rates, highway tolls/FASTag charges, state entry taxes, and
          parking receipts upon trip completion.
        </p>

        <h2 className="font-editorial text-2xl font-semibold text-ink">
          3. Reservation Holds & Payment Confirmation
        </h2>
        <p>
          Initiating checkout places a temporary {policy.reservationHoldMinutes}-minute hold on the
          selected vehicle. A booking is confirmed only once Razorpay verifies payment capture.
          Unpaid or failed holds expire automatically.
        </p>

        <h2 className="font-editorial text-2xl font-semibold text-ink">
          4. Operator Notes
        </h2>
        <p>{policy.termsNotes}</p>

        <h2 className="font-editorial text-2xl font-semibold text-ink">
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
