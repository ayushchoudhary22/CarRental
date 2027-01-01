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
  const currentYear = new Intl.DateTimeFormat("en-IN", { year: "numeric", timeZone: "Asia/Kolkata" }).format(new Date());

  return (
    <footer className="border-t border-copper bg-ink text-paper">
      <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-10 md:grid-cols-2 lg:grid-cols-4">
          <div className="space-y-4">
            <Link href="/" className="flex items-center gap-3">
              <BrandCrest className="h-8 w-8 text-paper" />
              <div>
                <p className="font-editorial text-xl font-semibold">{settings.companyName}</p>
                <p className="text-[11px] uppercase tracking-[0.18em] text-[#D7BE89]">
                  {settings.tagline}
                </p>
              </div>
            </Link>
            <p className="text-sm leading-relaxed text-[#e4d5c4]">
              Private full-car rental service operating out of Jaipur, Rajasthan with transparent
              per-kilometre pricing and verified online booking.
            </p>
            <p className="text-xs text-[#d3bea6]">{settings.businessHours}</p>
          </div>

          <div>
            <h2 className="font-editorial text-lg font-medium text-[#D7BE89] mb-4">Navigation</h2>
            <ul className="space-y-2.5 text-sm text-[#eee3d6]">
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
            <ul className="space-y-2.5 text-sm text-[#eee3d6]">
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

            </ul>
          </div>

          <div className="space-y-3 text-sm text-[#eee3d6]">
            <h2 className="font-editorial text-lg font-medium text-[#D7BE89] mb-4">
              Jaipur Desk
            </h2>
            <p className="leading-relaxed text-[#e4d5c4]">{settings.officeAddress}</p>
            {cleanPhoneHref && <a className="flex items-center gap-2" href={`tel:${cleanPhoneHref}`}>
              <PhoneMark /> {settings.phone}
            </a>}
            {settings.email && <a className="block underline" href={`mailto:${settings.email}`}>{settings.email}</a>}
            {cleanWhatsapp && <a className="block underline" href={`https://wa.me/${cleanWhatsapp}`}>WhatsApp</a>}
            <Link className="inline-block border border-[#B89352] px-4 py-2" href="/contact">Send an inquiry</Link>
          </div>
        </div>

        <div className="mt-12 flex flex-col gap-3 border-t border-copper pt-6 text-xs text-[#d3bea6] sm:flex-row sm:items-center sm:justify-between">
          <p>
            © {currentYear} {settings.companyName}. Jaipur, Rajasthan, India. All rights reserved.
          </p>
          <p>Currency: INR (₹) · Timezone: Asia/Kolkata (IST)</p>
        </div>
      </div>
    </footer>
  );
}
