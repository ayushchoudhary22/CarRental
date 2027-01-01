import type { Metadata } from "next";
import { getCompanySettings } from "@/lib/settings";
import { ContactForm } from "@/components/ContactForm";

export const metadata: Metadata = {
  title: "Contact Us | Jaipur Desk",
  description:
    "Reach YatraMarg Travels in Jaipur, Rajasthan by phone, WhatsApp, email, or inquiry form for car rental bookings and privacy/grievance support.",
};

export default async function ContactPage() {
  const settings = await getCompanySettings();
  const cleanPhoneHref = settings.phone.replace(/[^+\d]/g, "");
  const cleanWhatsapp = settings.whatsappNumber.replace(/\D/g, "");

  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 sm:py-16 lg:px-8">
      <div className="grid grid-cols-1 gap-10 lg:grid-cols-12">
        <div className="lg:col-span-5 space-y-6">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#0E5E6F]">
              Jaipur Operations & Support
            </p>
            <h1 className="font-editorial mt-2 text-4xl sm:text-5xl font-medium text-[#0A1628]">
              Contact {settings.companyName}
            </h1>
            <p className="mt-3 text-sm sm:text-base leading-relaxed text-[#435063]">
              Questions regarding pickup timings, outstation routes, GST invoicing, or privacy
              requests can be sent directly to our Jaipur office.
            </p>
          </div>

          <div className="border border-[#DFD8C8] bg-[#F2EDE3] p-6 space-y-4 text-sm">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-wider text-[#0E5E6F]">
                Office Address
              </p>
              <p className="mt-1 text-[#0A1628]">{settings.officeAddress}</p>
            </div>
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-wider text-[#0E5E6F]">
                Telephone & WhatsApp
              </p>
              <p className="mt-1">
                <a href={`tel:${cleanPhoneHref}`} className="font-medium text-[#0A1628] underline">
                  {settings.phone}
                </a>
              </p>
              <p className="mt-2">
                <a
                  href={`https://wa.me/${cleanWhatsapp}?text=${encodeURIComponent(
                    "Hello YatraMarg Travels, I need assistance with a car rental in Jaipur."
                  )}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-block border border-[#0A1628] px-4 py-1.5 text-xs font-semibold uppercase tracking-wider text-[#0A1628]"
                >
                  Message on WhatsApp
                </a>
              </p>
            </div>
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-wider text-[#0E5E6F]">
                Booking & Support Email
              </p>
              <p className="mt-1">
                <a href={`mailto:${settings.email}`} className="text-[#0A1628] underline">
                  {settings.email}
                </a>
              </p>
            </div>
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-wider text-[#0E5E6F]">
                Grievance Redressal Contact
              </p>
              <p className="mt-1 text-[#0A1628]">
                {settings.grievanceOfficerName} ·{" "}
                <a
                  href={`mailto:${settings.grievanceOfficerEmail}`}
                  className="underline text-[#0E5E6F]"
                >
                  {settings.grievanceOfficerEmail}
                </a>
              </p>
            </div>
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-wider text-[#0E5E6F]">
                Business Hours
              </p>
              <p className="mt-1 text-[#435063]">{settings.businessHours}</p>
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
