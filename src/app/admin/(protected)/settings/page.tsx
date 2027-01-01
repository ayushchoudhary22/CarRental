import { requireAdminSession } from "@/lib/auth";
import type { Metadata } from "next";
import { getCompanySettings } from "@/lib/settings";
import { AdminSettingsForm } from "@/components/AdminSettingsForm";

export const metadata: Metadata = {
  title: "Company Settings | Admin",
  robots: { index: false, follow: false },
};

export default async function AdminSettingsPage() {
  await requireAdminSession();
  const settings = await getCompanySettings();

  return (
    <div className="space-y-6 max-w-5xl">
      <header className="border-b border-[#DFD8C8] pb-5">
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#894625]">
          Business Configuration
        </p>
        <h1 className="font-editorial mt-1 text-3xl sm:text-4xl font-medium text-[#34261f]">
          Company Settings & Brand Media
        </h1>
      </header>

      <AdminSettingsForm
        initial={{
          companyName: settings.companyName,
          tagline: settings.tagline,
          logoUrl: settings.logoUrl || "",
          heroImageUrl: settings.heroImageUrl || "",
          phone: settings.phone,
          whatsappNumber: settings.whatsappNumber,
          email: settings.email,
          supportEmail: settings.supportEmail,
          grievanceOfficerName: settings.grievanceOfficerName,
          grievanceOfficerEmail: settings.grievanceOfficerEmail,
          officeAddress: settings.officeAddress,
          city: settings.city,
          state: settings.state,
          businessHours: settings.businessHours,
          gstin: settings.gstin || "",
          exposeRegistrationPublicly: settings.exposeRegistrationPublicly,
          enableEmailNotifications: settings.enableEmailNotifications,
          isProfileVerified: settings.isProfileVerified,
        }}
      />
    </div>
  );
}
