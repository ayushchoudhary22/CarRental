import type { Metadata } from "next";
import Link from "next/link";
import { requireCustomerSession } from "@/lib/auth";
import { ProfileForm } from "@/components/ProfileForm";

export const metadata: Metadata = {
  title: "Customer Profile",
};

export default async function ProfilePage() {
  const user = await requireCustomerSession("/login");

  return (
    <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#DFD8C8] pb-6">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#0E5E6F]">
            Customer Account
          </p>
          <h1 className="font-editorial mt-1 text-3xl sm:text-4xl font-medium text-[#0A1628]">
            My Profile
          </h1>
        </div>
        <Link
          href="/bookings"
          className="border border-[#0A1628] px-4 py-2 text-xs font-semibold uppercase tracking-wider text-[#0A1628]"
        >
          View My Bookings
        </Link>
      </div>

      <div className="mt-8">
        <ProfileForm
          initialFullName={user.fullName}
          initialPhone={user.phone || ""}
          email={user.email}
          emailVerified={Boolean(user.emailVerifiedAt)}
        />
      </div>
    </div>
  );
}
