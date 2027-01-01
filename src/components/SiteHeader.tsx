"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import Image from "next/image";
import { BrandCrest, CloseCrossMark, MenuLinesMark } from "@/components/icons";

interface SiteHeaderProps {
  companyName: string;
  logoUrl?: string | null;
  user: {
    id: string;
    fullName: string;
    role: string;
  } | null;
}

const NAV_LINKS = [
  { href: "/fleet", label: "Our Fleet" },
  { href: "/book", label: "Book a Car" },
  { href: "/about", label: "About Us" },
  { href: "/contact", label: "Contact" },
];

export function SiteHeader({ companyName, logoUrl, user }: SiteHeaderProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);
  const pathname = usePathname();
  const router = useRouter();

  const isAdminRoute = pathname.startsWith("/admin");
  if (isAdminRoute) {
    return null;
  }

  async function handleLogout() {
    setLoggingOut(true);
    try {
      await fetch("/api/auth/logout", { method: "POST" });
      setMenuOpen(false);
      router.push("/");
      router.refresh();
    } finally {
      setLoggingOut(false);
    }
  }

  return (
    <header className="sticky top-0 z-40 border-b border-[#DFD8C8] bg-[#FAF8F4]/95">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        <Link
          href="/"
          className="flex items-center gap-3 text-[#0A1628] focus:outline-none"
          onClick={() => setMenuOpen(false)}
        >
          {logoUrl ? (
            <div className="relative h-8 w-8 shrink-0 overflow-hidden">
              <Image src={logoUrl} alt={`${companyName} logo`} fill sizes="32px" className="object-contain" />
            </div>
          ) : (
            <BrandCrest className="h-8 w-8 shrink-0" />
          )}
          <div className="leading-none">
            <span className="font-editorial block text-lg sm:text-xl font-semibold tracking-tight">
              {companyName}
            </span>
            <span className="block text-[10px] uppercase tracking-[0.2em] text-[#0E5E6F]">
              Jaipur · Rajasthan
            </span>
          </div>
        </Link>

        <nav className="hidden md:flex items-center gap-7" aria-label="Main navigation">
          {NAV_LINKS.map((item) => {
            const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`text-sm tracking-wide transition-colors ${
                  active
                    ? "text-[#0E5E6F] font-semibold"
                    : "text-[#0A1628] hover:text-[#0E5E6F]"
                }`}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="hidden md:flex items-center gap-4">
          {user ? (
            <>
              <Link
                href="/bookings"
                className="text-sm font-medium text-[#0A1628] hover:text-[#0E5E6F]"
              >
                My Bookings
              </Link>
              <Link
                href="/profile"
                className="text-sm text-[#435063] hover:text-[#0A1628]"
              >
                {user.fullName.split(" ")[0]}
              </Link>
              {user.role === "ADMIN" && (
                <Link
                  href="/admin/dashboard"
                  className="border border-[#0E5E6F] px-3 py-1.5 text-xs font-medium text-[#0E5E6F] hover:bg-[#0E5E6F] hover:text-[#FAF8F4]"
                >
                  Admin
                </Link>
              )}
              <button
                type="button"
                disabled={loggingOut}
                onClick={handleLogout}
                className="border border-[#DFD8C8] px-3 py-1.5 text-xs font-medium text-[#435063] hover:border-[#0A1628] hover:text-[#0A1628]"
              >
                Sign Out
              </button>
            </>
          ) : (
            <>
              <Link
                href="/login"
                className="text-sm font-medium text-[#0A1628] hover:text-[#0E5E6F]"
              >
                Sign In
              </Link>
              <Link
                href="/book"
                className="bg-[#0A1628] px-4 py-2 text-xs font-semibold uppercase tracking-[0.14em] text-[#FAF8F4] hover:bg-[#132540]"
              >
                Book Journey
              </Link>
            </>
          )}
        </div>

        <button
          type="button"
          className="md:hidden p-2 text-[#0A1628]"
          aria-expanded={menuOpen}
          aria-label="Toggle navigation menu"
          onClick={() => setMenuOpen((prev) => !prev)}
        >
          {menuOpen ? <CloseCrossMark /> : <MenuLinesMark />}
        </button>
      </div>

      {menuOpen && (
        <div className="border-t border-[#DFD8C8] bg-[#FAF8F4] px-4 py-5 md:hidden">
          <nav className="flex flex-col gap-3" aria-label="Mobile navigation">
            {NAV_LINKS.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMenuOpen(false)}
                className="py-1.5 text-base font-medium text-[#0A1628] border-b border-[#EFEAE0]"
              >
                {item.label}
              </Link>
            ))}
            {user ? (
              <>
                <Link
                  href="/bookings"
                  onClick={() => setMenuOpen(false)}
                  className="py-1.5 text-base font-medium text-[#0E5E6F] border-b border-[#EFEAE0]"
                >
                  My Bookings
                </Link>
                <Link
                  href="/profile"
                  onClick={() => setMenuOpen(false)}
                  className="py-1.5 text-base text-[#0A1628] border-b border-[#EFEAE0]"
                >
                  Profile ({user.fullName})
                </Link>
                {user.role === "ADMIN" && (
                  <Link
                    href="/admin/dashboard"
                    onClick={() => setMenuOpen(false)}
                    className="py-1.5 text-base font-medium text-[#0E5E6F] border-b border-[#EFEAE0]"
                  >
                    Admin Dashboard
                  </Link>
                )}
                <button
                  type="button"
                  onClick={handleLogout}
                  disabled={loggingOut}
                  className="mt-2 w-full border border-[#0A1628] py-2.5 text-sm font-medium text-[#0A1628]"
                >
                  Sign Out
                </button>
              </>
            ) : (
              <div className="mt-2 grid grid-cols-2 gap-3">
                <Link
                  href="/login"
                  onClick={() => setMenuOpen(false)}
                  className="border border-[#0A1628] py-2.5 text-center text-sm font-medium text-[#0A1628]"
                >
                  Sign In
                </Link>
                <Link
                  href="/book"
                  onClick={() => setMenuOpen(false)}
                  className="bg-[#0A1628] py-2.5 text-center text-sm font-medium text-[#FAF8F4]"
                >
                  Book Now
                </Link>
              </div>
            )}
          </nav>
        </div>
      )}
    </header>
  );
}
