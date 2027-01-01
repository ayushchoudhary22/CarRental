import { requireAdminSession } from "@/lib/auth";
import { AdminShell } from "@/components/AdminNav";

export default async function ProtectedAdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const admin = await requireAdminSession();

  return <AdminShell adminName={admin.fullName}>{children}</AdminShell>;
}
