import { getCompanySettings } from "@/lib/settings";
import { requireAdminSession } from "@/lib/auth";
import { AdminShell } from "@/components/AdminNav";

export default async function ProtectedAdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const admin = await requireAdminSession();

  const settings = await getCompanySettings();
  return <AdminShell company={settings.companyName} adminName={admin.fullName}>{children}</AdminShell>;
}
