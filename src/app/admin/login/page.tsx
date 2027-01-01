import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { UserRole } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { AdminLoginForm } from "@/components/AdminLoginForm";

export const metadata: Metadata = {
  title: "Admin Login",
  robots: { index: false, follow: false },
};

export default async function AdminLoginPage() {
  const [user, adminCount] = await Promise.all([
    getCurrentUser(),
    prisma.user.count({ where: { role: UserRole.ADMIN } }),
  ]);

  if (user?.role === UserRole.ADMIN) {
    redirect("/admin/dashboard");
  }

  return (
    <div className="min-h-screen bg-[#34261f] flex items-center justify-center px-4 py-14">
      <div className="w-full max-w-md">
        <AdminLoginForm needsInitialSetup={adminCount === 0} />
      </div>
    </div>
  );
}
