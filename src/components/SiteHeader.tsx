"use client";

import { ArrowUpRight, UserRound } from "lucide-react";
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
  { href: "/", label: "Home" },
  { href: "/fleet", label: "Our Fleet" },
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
    <header className="masthead sticky top-0 z-40 border-b border-[#DFD8C8] bg-paper/95">
      <div className="mx-auto flex h-20 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        <Link
          href="/"
          className="flex items-center gap-3 text-pine focus:outline-none"
          onClick={() => setMenuOpen(false)}
        >
          {logoUrl ? (
            <div className="relative h-10 w-10 shrink-0 overflow-hidden">
              <Image src={logoUrl} alt={`${companyName} logo`} fill sizes="32px" className="object-contain" />
            </div>
          ) : (
            <BrandCrest className="h-10 w-10 shrink-0" />
          )}
          <div className="leading-none">
            <span className="font-editorial block text-xl sm:text-2xl font-semibold tracking-tight">
              {companyName}
            </span>
            <span className="block text-[10px] uppercase tracking-[0.2em] text-jade">
              Jaipur · Rajasthan
            </span>
          </div>
        </Link>

        <nav className="hidden lg:flex items-center gap-7" aria-label="Main navigation">
          {NAV_LINKS.map((item) => {
            const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
            return (
              <Link
                key={item.href}
                aria-current={active ? "page" : undefined}
                href={item.href}
                className={`text-sm tracking-wide transition-colors ${
                  active
                    ? "text-jade font-semibold"
                    : "text-pine hover:text-jade"
                }`}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="hidden lg:flex items-center gap-4">
          {user ? (
            <>
              <Link href="/book" className="reserve">Book a car</Link>
              <Link
                href="/bookings"
                className="text-sm font-medium text-pine hover:text-jade"
              >
                My Bookings
              </Link>
              <Link
                href="/profile"
                className="text-sm text-leaf hover:text-pine"
              >
                {user.fullName.split(" ")[0]}
              </Link>
              {user.role === "ADMIN" && (
                <Link
                  href="/admin/dashboard"
                  className="border border-jade px-3 py-1.5 text-xs font-medium text-jade hover:bg-jade hover:text-paper"
                >
                  Admin
                </Link>
              )}
              <button
                type="button"
                disabled={loggingOut}
                onClick={handleLogout}
                className="border border-[#DFD8C8] px-3 py-1.5 text-xs font-medium text-leaf hover:border-pine hover:text-pine"
              >
                Sign Out
              </button>
            </>
          ) : (
            <>
              <Link
                href="/login"
                className="text-sm font-medium text-pine hover:text-jade"
              >
                <UserRound size={17} /> Sign In
              </Link>
              <Link
                href="/book"
                className="reserve"
              >
                Book a car <ArrowUpRight size={17} />
              </Link>
            </>
          )}
        </div>

        <button
          type="button"
          className="lg:hidden p-2 text-pine"
          aria-expanded={menuOpen}
          aria-label="Toggle navigation menu"
          onClick={() => setMenuOpen((prev) => !prev)}
        >
          {menuOpen ? <CloseCrossMark /> : <MenuLinesMark />}
        </button>
      </div>

      {menuOpen && (
        <div className="border-t border-[#DFD8C8] bg-paper px-4 py-5 lg:hidden">
          <nav className="flex flex-col gap-3" aria-label="Mobile navigation">
            {NAV_LINKS.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMenuOpen(false)}
                className="py-1.5 text-base font-medium text-pine border-b border-[#EFEAE0]"
              >
                {item.label}
              </Link>
            ))}
            {user ? (
              <>
                <Link href="/book" onClick={() => setMenuOpen(false)}>Book a car</Link>
                <Link
                  href="/bookings"
                  onClick={() => setMenuOpen(false)}
                  className="py-1.5 text-base font-medium text-jade border-b border-[#EFEAE0]"
                >
                  My Bookings
                </Link>
                <Link
                  href="/profile"
                  onClick={() => setMenuOpen(false)}
                  className="py-1.5 text-base text-pine border-b border-[#EFEAE0]"
                >
                  Profile ({user.fullName})
                </Link>
                {user.role === "ADMIN" && (
                  <Link
                    href="/admin/dashboard"
                    onClick={() => setMenuOpen(false)}
                    className="py-1.5 text-base font-medium text-jade border-b border-[#EFEAE0]"
                  >
                    Admin Dashboard
                  </Link>
                )}
                <button
                  type="button"
                  onClick={handleLogout}
                  disabled={loggingOut}
                  className="mt-2 w-full border border-pine py-2.5 text-sm font-medium text-pine"
                >
                  Sign Out
                </button>
              </>
            ) : (
              <div className="mt-2 grid grid-cols-2 gap-3">
                <Link
                  href="/login"
                  onClick={() => setMenuOpen(false)}
                  className="border border-pine py-2.5 text-center text-sm font-medium text-pine"
                >
                  Sign In
                </Link>
                <Link
                  href="/book"
                  onClick={() => setMenuOpen(false)}
                  className="bg-pine py-2.5 text-center text-sm font-medium text-paper"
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
