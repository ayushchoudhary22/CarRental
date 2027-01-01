import type { Metadata } from "next";
import { UserRole } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { formatDateIST } from "@/lib/format";

export const metadata: Metadata = {
  title: "Customers | Admin",
  robots: { index: false, follow: false },
};

export default async function AdminCustomersPage() {
  const customers = await prisma.user.findMany({
    where: { role: UserRole.CUSTOMER },
    orderBy: { createdAt: "desc" },
    select: {
      id: true,
      fullName: true,
      email: true,
      phone: true,
      emailVerifiedAt: true,
      createdAt: true,
      _count: { select: { bookings: true } },
    },
  });

  return (
    <div className="space-y-6">
      <header className="border-b border-[#DFD8C8] pb-5">
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#0E5E6F]">
          Registered Accounts
        </p>
        <h1 className="font-editorial mt-1 text-3xl sm:text-4xl font-medium text-[#0A1628]">
          Customers ({customers.length})
        </h1>
      </header>

      <div className="overflow-x-auto border border-[#DFD8C8] bg-white">
        <table className="w-full text-left text-xs sm:text-sm">
          <thead className="border-b border-[#DFD8C8] bg-[#FAF8F4] text-[#435063]">
            <tr>
              <th className="p-3.5">Customer</th>
              <th className="p-3.5">Phone</th>
              <th className="p-3.5">Bookings</th>
              <th className="p-3.5">Joined (IST)</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#EFEAE0]">
            {customers.map((c) => (
              <tr key={c.id}>
                <td className="p-3.5">
                  <p className="font-semibold text-[#0A1628]">{c.fullName}</p>
                  <p className="text-xs text-[#435063]">{c.email}</p>
                </td>
                <td className="p-3.5 tabular-nums">{c.phone || "-"}</td>
                <td className="p-3.5 tabular-nums">{c._count.bookings}</td>
                <td className="p-3.5 tabular-nums text-xs">{formatDateIST(c.createdAt)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
