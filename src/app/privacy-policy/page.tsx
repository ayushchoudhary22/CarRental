import type { Metadata } from "next";
import { getCompanySettings } from "@/lib/settings";

export const metadata: Metadata = {
  title: "Privacy Policy (India DPDP Notice)",
  description:
    "How YatraMarg Travels collects, processes, retains, and safeguards personal data in Jaipur, Rajasthan.",
};

export default async function PrivacyPolicyPage() {
  const settings = await getCompanySettings();

  return (
    <article className="mx-auto max-w-4xl px-4 py-12 sm:px-6 sm:py-16 lg:px-8 space-y-8">
      <header className="border-b border-[#DFD8C8] pb-6">
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#0E5E6F]">
          Legal & Data Protection
        </p>
        <h1 className="font-editorial mt-2 text-4xl sm:text-5xl font-medium text-[#0A1628]">
          Privacy Policy
        </h1>
        <p className="mt-2 text-xs text-[#435063]">
          Operated by {settings.companyName} · {settings.city}, {settings.state}, India
        </p>
      </header>

      <div className="border border-[#B45309] bg-[#FEF3C7]/40 p-4 text-xs sm:text-sm leading-relaxed text-[#78350F]">
        <strong>Legal Review Notice:</strong> This privacy notice is structured to account for
        applicable Indian privacy legislation, including the Digital Personal Data Protection Act,
        2023 and applicable rules and commencement provisions. It must be reviewed and customized
        with verified business details by a qualified Indian legal professional prior to commercial
        launch.
      </div>

      <section className="space-y-3 text-sm leading-relaxed text-[#435063]">
        <h2 className="font-editorial text-2xl font-semibold text-[#0A1628]">
          1. Data Fiduciary Identity & Contact
        </h2>
        <p>
          This platform is operated by <strong>{settings.companyName}</strong>, located at{" "}
          {settings.officeAddress}. Privacy inquiries, correction requests, or grievances may be
          directed to our designated Grievance Contact:{" "}
          <strong>{settings.grievanceOfficerName}</strong> (
          <a href={`mailto:${settings.grievanceOfficerEmail}`} className="underline text-[#0E5E6F]">
            {settings.grievanceOfficerEmail}
          </a>
          ).
        </p>
      </section>

      <section className="space-y-3 text-sm leading-relaxed text-[#435063]">
        <h2 className="font-editorial text-2xl font-semibold text-[#0A1628]">
          2. Personal Data We Collect
        </h2>
        <p>We restrict collection strictly to information necessary for full-car rental fulfilment:</p>
        <ul className="list-disc pl-5 space-y-1.5">
          <li>Account and passenger identity: full name, email address, and Indian mobile number.</li>
          <li>
            Journey details: pickup location, destination, pickup/return timestamps (IST), estimated
            distance, and optional pickup instructions.
          </li>
          <li>
            Payment metadata: Razorpay order IDs, payment IDs, payment status, and refund references.
            We never collect, store, or view your card numbers, CVV, UPI PINs, or netbanking
            passwords.
          </li>
          <li>
            Security and consent logs: session identifiers (HTTP-only cookies), IP/user-agent for
            session protection and rate limiting, and cookie consent records.
          </li>
        </ul>
      </section>

      <section className="space-y-3 text-sm leading-relaxed text-[#435063]">
        <h2 className="font-editorial text-2xl font-semibold text-[#0A1628]">
          3. Purpose of Processing
        </h2>
        <p>
          Personal data is processed exclusively to verify fleet availability, issue pricing
          snapshots, process bookings and Razorpay payments, dispatch your chauffeur/car in Jaipur,
          issue tax/billing receipts, process refunds, and protect against unauthorized account
          access.
        </p>
      </section>

      <section className="space-y-3 text-sm leading-relaxed text-[#435063]">
        <h2 className="font-editorial text-2xl font-semibold text-[#0A1628]">
          4. Razorpay & Third-Party Disclosures
        </h2>
        <p>
          Online payments are processed via <strong>Razorpay Software Private Limited</strong>{" "}
          (India). When you initiate checkout, Razorpay collects and processes payment instrument
          details under Razorpay’s security standards and privacy terms. If configured by the
          operator, transactional booking emails may be delivered via SMTP mail servers and fleet
          photographs served via Cloudinary CDN. We do not sell or rent personal data to third
          parties.
        </p>
      </section>

      <section className="space-y-3 text-sm leading-relaxed text-[#435063]">
        <h2 className="font-editorial text-2xl font-semibold text-[#0A1628]">
          5. Retention & Security Safeguards
        </h2>
        <p>
          Booking, payment, and GST/invoice records are retained as required for tax, accounting,
          and dispute resolution under Indian law. Passwords are stored using adaptive salted hashing
          (`bcrypt`), sessions use HTTP-only cookies stored server-side, and image uploads strip EXIF
          metadata before storage.
        </p>
      </section>

      <section className="space-y-3 text-sm leading-relaxed text-[#435063]">
        <h2 className="font-editorial text-2xl font-semibold text-[#0A1628]">
          6. Your Rights & Consent Withdrawal
        </h2>
        <p>
          Subject to applicable provisions of the Digital Personal Data Protection Act, 2023 upon
          commencement, you may request access to a summary of your personal data, correction or
          updating of inaccurate profile details, erasure of non-mandatory account data where no
          statutory retention obligation applies, and withdrawal of optional cookie consent. Write to{" "}
          <a href={`mailto:${settings.grievanceOfficerEmail}`} className="underline text-[#0E5E6F]">
            {settings.grievanceOfficerEmail}
          </a>{" "}
          for assistance.
        </p>
      </section>
    </article>
  );
}
