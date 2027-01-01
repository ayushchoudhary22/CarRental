import Link from "next/link";
import { BrandCrest, PhoneMark } from "@/components/icons";

interface SiteFooterProps {
  settings: {
    companyName: string;
    tagline: string;
    phone: string;
    whatsappNumber: string;
    email: string;
    officeAddress: string;
    businessHours: string;
  };
}

export function SiteFooter({ settings }: SiteFooterProps) {
  const cleanPhoneHref = settings.phone.replace(/[^+\d]/g, "");
  const cleanWhatsapp = settings.whatsappNumber.replace(/\D/g, "");
  const currentYear = new Date().getFullYear();

  return (
    <footer className="border-t border-[#1D2F4A] bg-[#0A1628] text-[#FAF8F4]">
      <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-10 md:grid-cols-2 lg:grid-cols-4">
          <div className="space-y-4">
            <div className="flex items-center gap-3">
              <BrandCrest className="h-8 w-8 text-[#FAF8F4]" />
              <div>
                <p className="font-editorial text-xl font-semibold">{settings.companyName}</p>
                <p className="text-[11px] uppercase tracking-[0.18em] text-[#D7BE89]">
                  {settings.tagline}
                </p>
              </div>
            </div>
            <p className="text-sm leading-relaxed text-[#B9C5D4]">
              Private full-car rental service operating out of Jaipur, Rajasthan with transparent
              per-kilometre pricing and verified online booking.
            </p>
            <p className="text-xs text-[#8FA2BA]">{settings.businessHours}</p>
          </div>

          <div>
            <h2 className="font-editorial text-lg font-medium text-[#D7BE89] mb-4">Navigation</h2>
            <ul className="space-y-2.5 text-sm text-[#D6DEE8]">
              <li>
                <Link href="/" className="hover:text-[#D7BE89]">
                  Home
                </Link>
              </li>
              <li>
                <Link href="/fleet" className="hover:text-[#D7BE89]">
                  Our Fleet
                </Link>
              </li>
              <li>
                <Link href="/book" className="hover:text-[#D7BE89]">
                  Book Your Journey
                </Link>
              </li>
              <li>
                <Link href="/bookings" className="hover:text-[#D7BE89]">
                  My Bookings
                </Link>
              </li>
              <li>
                <Link href="/about" className="hover:text-[#D7BE89]">
                  About Us
                </Link>
              </li>
              <li>
                <Link href="/contact" className="hover:text-[#D7BE89]">
                  Contact & Support
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h2 className="font-editorial text-lg font-medium text-[#D7BE89] mb-4">
              Policies & Legal
            </h2>
            <ul className="space-y-2.5 text-sm text-[#D6DEE8]">
              <li>
                <Link href="/privacy-policy" className="hover:text-[#D7BE89]">
                  Privacy Policy (DPDP Notice)
                </Link>
              </li>
              <li>
                <Link href="/terms-and-conditions" className="hover:text-[#D7BE89]">
                  Terms & Conditions
                </Link>
              </li>
              <li>
                <Link href="/cancellation-policy" className="hover:text-[#D7BE89]">
                  Cancellation & Refund Policy
                </Link>
              </li>
              <li>
                <Link href="/cookie-policy" className="hover:text-[#D7BE89]">
                  Cookie Policy
                </Link>
              </li>
              <li>
                <Link href="/admin/login" className="hover:text-[#D7BE89]">
                  Operator Console
                </Link>
              </li>
            </ul>
          </div>

          <div className="space-y-3 text-sm text-[#D6DEE8]">
            <h2 className="font-editorial text-lg font-medium text-[#D7BE89] mb-4">
              Jaipur Desk
            </h2>
            <p className="leading-relaxed text-[#B9C5D4]">{settings.officeAddress}</p>
            <p>
              <a
                href={`tel:${cleanPhoneHref}`}
                className="inline-flex items-center gap-2 text-[#FAF8F4] hover:text-[#D7BE89]"
              >
                <PhoneMark className="h-4 w-4 text-[#D7BE89]" />
                <span>{settings.phone}</span>
              </a>
            </p>
            <p>
              <a
                href={`mailto:${settings.email}`}
                className="text-[#FAF8F4] underline decoration-[#3A4E6D] underline-offset-4 hover:text-[#D7BE89]"
              >
                {settings.email}
              </a>
            </p>
            <div className="pt-2">
              <a
                href={`https://wa.me/${cleanWhatsapp}?text=${encodeURIComponent(
                  "Hello YatraMarg Travels, I would like to inquire about a car rental from Jaipur."
                )}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-block border border-[#B89352] px-4 py-2 text-xs font-medium uppercase tracking-[0.14em] text-[#D7BE89] hover:bg-[#B89352] hover:text-[#0A1628]"
              >
                WhatsApp Concierge
              </a>
            </div>
          </div>
        </div>

        <div className="mt-12 flex flex-col gap-3 border-t border-[#1D2F4A] pt-6 text-xs text-[#8FA2BA] sm:flex-row sm:items-center sm:justify-between">
          <p>
            © {currentYear} {settings.companyName}. Jaipur, Rajasthan, India. All rights reserved.
          </p>
          <p>Currency: INR (₹) · Timezone: Asia/Kolkata (IST)</p>
        </div>
      </div>
    </footer>
  );
}
