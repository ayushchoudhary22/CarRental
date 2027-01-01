import type { Metadata } from "next";
import { cookies } from "next/headers";
import { Cormorant_Garamond, Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";
import { getCurrentUser } from "@/lib/auth";
import { getCompanySettings } from "@/lib/settings";
import { getAppUrl } from "@/lib/env";
import { LenisProvider } from "@/components/LenisProvider";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { CookieConsentBanner } from "@/components/CookieConsentBanner";

const cormorant = Cormorant_Garamond({
  variable: "--font-serif-display",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  display: "swap",
});

const jakarta = Plus_Jakarta_Sans({
  variable: "--font-sans-body",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  display: "swap",
});

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const appUrl = getAppUrl();
  let title = "YatraMarg Travels | Jaipur Full-Car Rentals";
  let description =
    "Book private full-car rentals from Jaipur, Rajasthan with transparent per-kilometre INR pricing, verified availability, and Razorpay online checkout.";

  try {
    const settings = await getCompanySettings();
    title = `${settings.companyName} | Jaipur Private Full-Car Rentals`;
    description = `${settings.companyName} (${settings.city}, ${settings.state}) — private full-car rentals with transparent per-kilometre INR pricing and online Razorpay booking.`;
  } catch {
    // Fallback if database is not yet initialized
  }

  return {
    metadataBase: new URL(appUrl),
    title: {
      default: title,
      template: "%s | YatraMarg Travels",
    },
    description,
    alternates: {
      canonical: "/",
    },
    openGraph: {
      type: "website",
      locale: "en_IN",
      siteName: "YatraMarg Travels",
      title,
      description,
      url: appUrl,
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
    },
  };
}

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const [user, cookieStore, settings] = await Promise.all([
    getCurrentUser().catch(() => null),
    cookies(),
    getCompanySettings().catch(() => ({
      companyName: "YatraMarg Travels",
      tagline: "Jaipur Private Full-Car Rentals",
      phone: "+91 141 000 0000",
      whatsappNumber: "911410000000",
      email: "bookings@yatramargtravels.example",
      officeAddress: "Jaipur, Rajasthan 302001",
      businessHours: "Monday to Sunday · 07:00 AM to 10:00 PM IST",
    })),
  ]);

  const hasConsentCookie = cookieStore.has("ym_consent");

  return (
    <html
      lang="en-IN"
      className={`${cormorant.variable} ${jakarta.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col bg-[#FAF8F4] text-[#0A1628]">
        <LenisProvider>
          <SiteHeader
            companyName={settings.companyName}
            logoUrl={"logoUrl" in settings ? settings.logoUrl : null}
            user={user ? { id: user.id, fullName: user.fullName, role: user.role } : null}
          />
          <main className="flex-1">{children}</main>
          <SiteFooter settings={settings} />
          <CookieConsentBanner initialVisible={!hasConsentCookie} />
        </LenisProvider>
      </body>
    </html>
  );
}
