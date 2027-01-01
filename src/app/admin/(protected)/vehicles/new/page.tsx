import type { Metadata } from "next";
import Link from "next/link";
import { AdminVehicleForm } from "@/components/AdminVehicleForm";

export const metadata: Metadata = {
  title: "Add Vehicle | Admin",
  robots: { index: false, follow: false },
};

export default function AdminNewVehiclePage() {
  return (
    <div className="space-y-6 max-w-5xl">
      <div className="border-b border-[#DFD8C8] pb-4">
        <Link href="/admin/vehicles" className="text-xs font-medium text-[#894625] underline">
          ← Back to Vehicles
        </Link>
        <h1 className="font-editorial mt-2 text-3xl sm:text-4xl font-medium text-[#34261f]">
          Add New Fleet Vehicle
        </h1>
      </div>

      <AdminVehicleForm mode="create" />
    </div>
  );
}
