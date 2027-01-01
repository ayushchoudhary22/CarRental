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
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#894625]">
          Registered Accounts
        </p>
        <h1 className="font-editorial mt-1 text-3xl sm:text-4xl font-medium text-[#34261f]">
          Customers ({customers.length})
        </h1>
      </header>

      <div className="border border-[#DFD8C8] bg-parchment">
        <table className="responsive-table w-full text-left text-xs sm:text-sm">
          <thead className="border-b border-[#DFD8C8] bg-[#FAF8F4] text-[#594e46]">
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
                <td data-label="Customer" className="p-3.5">
                  <p className="font-semibold text-[#34261f]">{c.fullName}</p>
                  <p className="text-xs text-[#594e46]">{c.email}</p>
                </td>
                <td data-label="Phone" className="p-3.5 tabular-nums">{c.phone || "-"}</td>
                <td data-label="Bookings" className="p-3.5 tabular-nums">{c._count.bookings}</td>
                <td data-label="Joined (IST)" className="p-3.5 tabular-nums text-xs">{formatDateIST(c.createdAt)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
