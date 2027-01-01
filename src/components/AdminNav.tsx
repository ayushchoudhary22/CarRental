"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import { BrandCrest, CloseCrossMark, MenuLinesMark } from "@/components/icons";

const ADMIN_LINKS = [
  { href: "/admin/dashboard", label: "Dashboard" },
  { href: "/admin/vehicles", label: "Vehicles & Photos" },
  { href: "/admin/bookings", label: "Bookings" },
  { href: "/admin/availability", label: "Availability & Blocks" },
  { href: "/admin/payments", label: "Payments & Webhooks" },
  { href: "/admin/customers", label: "Customers" },
  { href: "/admin/reviews", label: "Reviews" },
  { href: "/admin/pricing", label: "Pricing & Policy" },
  { href: "/admin/settings", label: "Company Settings" },
];

export function AdminShell({
  adminName,
  children,
}: {
  adminName: string;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [navOpen, setNavOpen] = useState(false);

  async function handleLogout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/admin/login");
    router.refresh();
  }

  return (
    <div className="min-h-screen bg-[#FAF8F4] text-[#0A1628] flex flex-col lg:flex-row">
      {/* Mobile Header */}
      <header className="lg:hidden flex items-center justify-between border-b border-[#1D2F4A] bg-[#0A1628] px-4 py-3 text-[#FAF8F4]">
        <Link href="/admin/dashboard" className="flex items-center gap-2.5">
          <BrandCrest className="h-7 w-7" />
          <span className="font-editorial text-lg font-semibold">YatraMarg Admin</span>
        </Link>
        <button
          type="button"
          onClick={() => setNavOpen((v) => !v)}
          aria-label="Toggle admin menu"
          className="p-1.5"
        >
          {navOpen ? <CloseCrossMark /> : <MenuLinesMark />}
        </button>
      </header>

      {/* Sidebar */}
      <aside
        className={`${
          navOpen ? "block" : "hidden"
        } lg:block w-full lg:w-64 shrink-0 bg-[#0A1628] text-[#FAF8F4] border-r border-[#1D2F4A] flex flex-col`}
      >
        <div className="hidden lg:flex items-center gap-3 border-b border-[#1D2F4A] px-6 py-5">
          <BrandCrest className="h-8 w-8" />
          <div>
            <p className="font-editorial text-lg font-semibold leading-none">YatraMarg</p>
            <p className="text-[10px] uppercase tracking-[0.2em] text-[#D7BE89] mt-1">
              Operator Console
            </p>
          </div>
        </div>

        <nav className="p-4 space-y-1 flex-1" aria-label="Admin sections">
          {ADMIN_LINKS.map((item) => {
            const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setNavOpen(false)}
                className={`block px-3.5 py-2.5 text-xs uppercase tracking-[0.14em] transition-colors ${
                  active
                    ? "bg-[#132540] text-[#D7BE89] font-semibold border-l-2 border-[#B89352]"
                    : "text-[#D6DEE8] hover:bg-[#10203A] hover:text-white"
                }`}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="border-t border-[#1D2F4A] p-4 space-y-3 text-xs">
          <p className="text-[#9FB1C8]">Signed in as {adminName}</p>
          <div className="flex flex-col gap-2">
            <Link
              href="/"
              className="border border-[#2A4163] py-2 text-center text-[#FAF8F4] hover:border-[#D7BE89]"
            >
              View Public Site
            </Link>
            <button
              type="button"
              onClick={handleLogout}
              className="border border-[#991B1B] py-2 text-[#FCA5A5] hover:bg-[#991B1B]/20"
            >
              Sign Out
            </button>
          </div>
        </div>
      </aside>

      <div className="flex-1 min-w-0 p-4 sm:p-6 lg:p-10">{children}</div>
    </div>
  );
}
