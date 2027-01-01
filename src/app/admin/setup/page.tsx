import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { UserRole } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { AdminSetupForm } from "@/components/AdminSetupForm";

export const metadata: Metadata = {
  title: "Initial Admin Setup",
  robots: { index: false, follow: false },
};

export default async function AdminSetupPage() {
  const adminCount = await prisma.user.count({
    where: { role: UserRole.ADMIN },
  });

  if (adminCount > 0) {
    redirect("/admin/login");
  }

  return (
    <div className="min-h-screen bg-[#34261f] flex items-center justify-center px-4 py-14">
      <div className="w-full max-w-md">
        <AdminSetupForm />
      </div>
    </div>
  );
}
