import type { Metadata } from "next";
import { getPublicSettings } from "@/lib/settings";
import { ContactForm } from "@/components/ContactForm";

export const metadata: Metadata = {
  title: "Contact the Jaipur desk",
  description:
    "Reach YatraMarg Travels in Jaipur, Rajasthan by phone, WhatsApp, email, or inquiry form for car rental bookings and privacy/grievance support.",
};

export default async function ContactPage() {
  const settings = await getPublicSettings();
  const cleanPhoneHref = settings.phone.replace(/[^+\d]/g, "");
  const cleanWhatsapp = settings.whatsappNumber.replace(/\D/g, "");

  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 sm:py-16 lg:px-8">
      <div className="grid grid-cols-1 gap-10 lg:grid-cols-12">
        <div className="lg:col-span-5 space-y-6">
          <div>
            <p className="eyebrow">
              Jaipur Operations & Support
            </p>
            <h1 className="font-editorial mt-2 text-4xl sm:text-5xl font-medium text-ink">
              Contact {settings.companyName}
            </h1>
            <p className="mt-3 text-sm sm:text-base leading-relaxed text-muted">
              Questions regarding pickup timings, outstation routes, GST invoicing, or privacy
              requests can be sent directly to our Jaipur office.
            </p>
          </div>

          <div className="border border-[#DFD8C8] bg-sand p-6 space-y-4 text-sm">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-wider text-copper">
                Office Address
              </p>
              <p className="mt-1 text-ink">{settings.officeAddress}</p>
            </div>
            {cleanPhoneHref && <p>Telephone · <a href={`tel:${cleanPhoneHref}`} className="underline">{settings.phone}</a></p>}
            {cleanWhatsapp && <p><a href={`https://wa.me/${cleanWhatsapp}`} className="underline">Message on WhatsApp</a></p>}
            {settings.email && <p>Bookings · <a href={`mailto:${settings.email}`} className="underline">{settings.email}</a></p>}
            {settings.grievanceOfficerEmail && <p>
              {settings.grievanceOfficerName} ·{" "}
              <a href={`mailto:${settings.grievanceOfficerEmail}`} className="underline">{settings.grievanceOfficerEmail}</a>
            </p>}
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-wider text-copper">
                Business Hours
              </p>
              <p className="mt-1 text-muted">{settings.businessHours}</p>
            </div>
          </div>
        </div>

        <div className="lg:col-span-7">
          <ContactForm />
        </div>
      </div>
    </div>
  );
}
