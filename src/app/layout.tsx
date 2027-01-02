import type { Metadata } from "next";
import { cookies } from "next/headers";
import "@fontsource-variable/eb-garamond";
import "@fontsource-variable/eb-garamond/wght-italic.css";
import "@fontsource-variable/dm-sans";
import "./globals.css";
import "./customer.css";
import { getCurrentUser } from "@/lib/auth";
import { getPublicSettings } from "@/lib/settings";
import { getAppUrl } from "@/lib/env";
import { LenisProvider } from "@/components/LenisProvider";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { CookieConsentBanner } from "@/components/CookieConsentBanner";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const appUrl = getAppUrl();
  let title = "YatraMarg Travels | Jaipur Full-Car Rentals";
  let description =
    "Book private full-car rentals from Jaipur, Rajasthan with transparent per-kilometre INR pricing, verified availability, and Razorpay online checkout.";

  try {
    const settings = await getPublicSettings();
    title = `${settings.companyName} | Jaipur Private Full-Car Rentals`;
    description = `${settings.companyName} (${settings.city}, ${settings.state}) · private full-car rentals with transparent per-kilometre INR pricing and online Razorpay booking.`;
  } catch {
    // Fallback if database is not yet initialized
  }

  return {
    metadataBase: new URL(appUrl),
    alternates: { canonical: "./" },
    verification: { google: process.env.GOOGLE_SITE_VERIFICATION },
    title: {
      default: title,
      template: `%s | ${title.split(" | ")[0]}`,
    },
    description,
    openGraph: {
      type: "website",
      locale: "en_IN",
      siteName: "YatraMarg Travels",
      title,
      description,
      url: "./",
      images: ["/jaipur.webp"],
    },
    twitter: {
      card: "summary_large_image",
      images: ["/jaipur.webp"],
      title,
      description,
    },
  };
}

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const [user, cookieStore, settings] = await Promise.all([
    getCurrentUser().catch(() => null),
    cookies(),
    getPublicSettings().catch(() => ({
      companyName: "YatraMarg Travels",
      tagline: "Jaipur Private Full-Car Rentals",
      phone: "",
      whatsappNumber: "",
      email: "",
      officeAddress: "Jaipur, Rajasthan 302001",
      businessHours: "Monday to Sunday · 07:00 AM to 10:00 PM IST",
    })),
  ]);

  const hasConsentCookie = cookieStore.has("ym_consent");

  return (
    <html
      lang="en-IN"
      className="h-full antialiased"
    >
      <body className="min-h-full flex flex-col bg-paper text-ink">
        <LenisProvider>
          <a className="skip-content" href="#main-content">Skip to content</a>
          <SiteHeader
            companyName={settings.companyName}
            logoUrl={"logoUrl" in settings ? settings.logoUrl : null}
            user={user ? { id: user.id, fullName: user.fullName, role: user.role } : null}
          />
          <main id="main-content" tabIndex={-1} className="flex-1">{children}</main>
          <SiteFooter settings={settings} />
          <CookieConsentBanner initialVisible={!hasConsentCookie} />
        </LenisProvider>
      </body>
    </html>
  );
}
