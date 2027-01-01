import { requireAdminSession } from "@/lib/auth";
import Link from "next/link";
import type { Metadata } from "next";
import { UserRole } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { formatDateIST } from "@/lib/format";

export const metadata: Metadata = {
  title: "Customers | Admin",
  robots: { index: false, follow: false },
};

export default async function AdminCustomersPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  await requireAdminSession();
  const { q } = await searchParams;
  const term = typeof q === "string" ? q.trim().slice(0, 100) : "";
  const match = { contains: term, mode: "insensitive" as const };
  const customers = await prisma.user.findMany({
    where: {
      role: UserRole.CUSTOMER,
      OR: term ? [{ fullName: match }, { phone: match }, { email: match }] : undefined,
    },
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
      <form className="desk-tools">
        <label>
          Customer name, phone or email
          <input type="search" name="q" defaultValue={term} />
        </label>
        <button className="desk-action primary">Search</button>
        <Link className="desk-action" href="/admin/customers">
          Clear
        </Link>
      </form>
      {!customers.length && <p>No customers found.</p>}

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
                  <p className="text-xs text-[#594e46]">
                    <a href={"mailto:" + c.email}>{c.email}</a>
                  </p>
                </td>
                <td data-label="Phone" className="p-3.5 tabular-nums">
                  {c.phone ? <a href={"tel:" + c.phone}>{c.phone}</a> : "No phone"}
                </td>
                <td data-label="Bookings" className="p-3.5 tabular-nums">
                  <Link href={"/admin/bookings?q=" + encodeURIComponent(c.email)} className="underline">
                    {c._count.bookings} bookings
                  </Link>
                </td>
                <td data-label="Joined (IST)" className="p-3.5 tabular-nums text-xs">
                  {formatDateIST(c.createdAt)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
