"use client";

import { useRef, useState } from "react";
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
  const toggle = useRef<HTMLButtonElement>(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const [logoutError, setLogoutError] = useState(false);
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
      setLogoutError(false);
      const response = await fetch("/api/auth/logout", { method: "POST" });
      if (!response.ok) throw new Error();
      setMenuOpen(false);
      router.push("/");
      router.refresh();
    } catch {
      setLogoutError(true);
    } finally {
      setLoggingOut(false);
    }
  }

  return (
    <header
      onKeyDown={(event) => {
        if (menuOpen && event.key === "Escape") {
          setMenuOpen(false);
          toggle.current?.focus();
        }
      }}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) setMenuOpen(false);
      }}
      className="masthead sticky top-0 z-40 border-b border-[#DFD8C8] bg-paper">
      <div className="mx-auto flex h-20 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        <Link
          href="/"
          className="flex items-center gap-3 text-ink"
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
            <span className="block text-[10px] uppercase tracking-[0.2em] text-copper">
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
                className={`text-sm tracking-wide ${
                  active
                    ? "text-copper font-semibold"
                    : "text-ink hover:text-copper"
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
                className="text-sm font-medium text-ink hover:text-copper"
              >
                My Bookings
              </Link>
              <Link
                href="/profile"
                className="text-sm text-muted hover:text-ink"
              >
                {user.fullName.split(" ")[0]}
              </Link>
              {user.role === "ADMIN" && (
                <Link
                  href="/admin/dashboard"
                  className="border border-copper px-3 py-1.5 text-xs font-medium text-copper hover:bg-copper hover:text-paper"
                >
                  Admin
                </Link>
              )}
              <button
                type="button"
                disabled={loggingOut}
                onClick={handleLogout}
                className="border border-[#DFD8C8] px-3 py-1.5 text-xs font-medium text-muted hover:border-ink hover:text-ink"
              >
                Sign Out
              </button>
            </>
          ) : (
            <>
              <Link
                href="/login"
                className="text-sm font-medium text-ink hover:text-copper"
              >
                Sign In
              </Link>
              <Link
                href="/book"
                className="reserve"
              >
                Book a car
              </Link>
            </>
          )}
        </div>

        <button
          type="button"
          className="lg:hidden p-2 text-ink"
          ref={toggle}
          aria-controls={menuOpen ? "site-menu" : undefined}
          aria-expanded={menuOpen}
          aria-label="Toggle navigation menu"
          onClick={() => setMenuOpen((prev) => !prev)}
        >
          {menuOpen ? <CloseCrossMark /> : <MenuLinesMark />}
        </button>
      </div>

      {menuOpen && (
        <div id="site-menu" className="max-h-[75dvh] overflow-y-auto border-t border-[#DFD8C8] bg-paper px-4 py-5 lg:hidden">
          <nav className="flex flex-col gap-3" aria-label="Mobile navigation">
            {NAV_LINKS.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                aria-current={pathname === item.href || pathname.startsWith(item.href + "/") ? "page" : undefined}
                onClick={() => setMenuOpen(false)}
                className="py-1.5 text-base font-medium text-ink border-b border-[#EFEAE0]"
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
                  className="py-1.5 text-base font-medium text-copper border-b border-[#EFEAE0]"
                >
                  My Bookings
                </Link>
                <Link
                  href="/profile"
                  onClick={() => setMenuOpen(false)}
                  className="py-1.5 text-base text-ink border-b border-[#EFEAE0]"
                >
                  Profile ({user.fullName})
                </Link>
                {user.role === "ADMIN" && (
                  <Link
                    href="/admin/dashboard"
                    onClick={() => setMenuOpen(false)}
                    className="py-1.5 text-base font-medium text-copper border-b border-[#EFEAE0]"
                  >
                    Admin Dashboard
                  </Link>
                )}
                <button
                  type="button"
                  onClick={handleLogout}
                  disabled={loggingOut}
                  className="mt-2 w-full border border-ink py-2.5 text-sm font-medium text-ink"
                >
                  Sign Out
                </button>
              </>
            ) : (
              <div className="mt-2 grid grid-cols-2 gap-3">
                <Link
                  href="/login"
                  onClick={() => setMenuOpen(false)}
                  className="border border-ink py-2.5 text-center text-sm font-medium text-ink"
                >
                  Sign In
                </Link>
                <Link
                  href="/book"
                  onClick={() => setMenuOpen(false)}
                  className="bg-ink py-2.5 text-center text-sm font-medium text-paper"
                >
                  Book Now
                </Link>
              </div>
            )}
          </nav>
        </div>
      )}
      {logoutError && <p role="alert" className="p-2 text-center">Sign out failed. Please try again.</p>}
    </header>
  );
}
