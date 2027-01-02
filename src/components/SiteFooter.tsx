import Link from "next/link";
import { BrandCrest } from "@/components/icons";

import styles from "./SiteFooter.module.css";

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
  const currentYear = new Intl.DateTimeFormat("en-IN", {
    year: "numeric",
    timeZone: "Asia/Kolkata",
  }).format(new Date());

  return (
    <footer className={styles.footer}>
      <div className={styles.inner}>
        <div className={styles.columns}>
          <div className={styles.brand}>
            <Link href="/">
              <BrandCrest className="size-12 shrink-0" />
              <span>
                {settings.companyName}
                <small>Jaipur · Rajasthan</small>
              </span>
            </Link>
            <p>{settings.officeAddress}</p>
            <p>{settings.businessHours}</p>
          </div>
          <nav aria-label="Explore">
            <h2>Explore</h2>
            <Link href="/destinations">Routes from Jaipur</Link>
            <Link href="/fleet">Our fleet</Link>
            <Link href="/about">About us</Link>
            <Link href="/reviews">Guest reviews</Link>
          </nav>
          <nav aria-label="Reservations">
            <h2>Reservations</h2>
            <Link href="/book">Book a car</Link>
            <Link href="/bookings">My bookings</Link>
            <Link href="/cancellation-policy">Cancellations & refunds</Link>
          </nav>
          <div className={styles.contact}>
            <h2>Jaipur desk</h2>
            {cleanPhoneHref && <a href={`tel:${cleanPhoneHref}`}>{settings.phone}</a>}
            {settings.email && <a href={`mailto:${settings.email}`}>{settings.email}</a>}
            {cleanWhatsapp && <a href={`https://wa.me/${cleanWhatsapp}`}>WhatsApp</a>}
            <Link href="/contact">Get in touch</Link>
          </div>
        </div>
        <div className={styles.legal}>
          <span>
            © {currentYear} {settings.companyName}
          </span>
          <nav aria-label="Legal">
            <Link href="/privacy-policy">Privacy</Link>
            <Link href="/terms-and-conditions">Terms & conditions</Link>
            <Link href="/cookie-policy">Cookies</Link>
          </nav>
          <span>India · INR (₹) · IST</span>
        </div>
      </div>
    </footer>
  );
}
