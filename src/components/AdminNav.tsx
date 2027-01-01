"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import { BrandCrest, CloseCrossMark, MenuLinesMark } from "@/components/icons";

const sections = [
  [
    "Operations",
    ["dashboard", "Daily desk"],
    ["bookings", "Bookings"],
    ["availability", "Availability"],
    ["vehicles", "Fleet"],
  ],
  ["Customers", ["inquiries", "Inquiries"], ["customers", "Directory"], ["reviews", "Reviews"]],
  [
    "Business",
    ["payments", "Payments & refunds"],
    ["pricing", "Rates & policies"],
    ["settings", "Company settings"],
  ],
] as const;

export function AdminShell({
  adminName,
  company,
  children,
}: {
  adminName: string;
  company: string;
  children: React.ReactNode;
}) {
  const path = usePathname();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [error, setError] = useState(false);

  async function logout() {
    try {
      const response = await fetch("/api/auth/logout", { method: "POST" });
      if (!response.ok) throw new Error();
      router.replace("/admin/login");
      router.refresh();
    } catch {
      setError(true);
    }
  }

  return (
    <div
      className="desk"
      onKeyDown={(e) => {
        if (e.key === "Escape") setOpen(false);
      }}
    >
      <aside className="desk-nav">
        <div className="flex items-center justify-between">
          <Link
            href="/admin/dashboard"
            onClick={() => setOpen(false)}
            className="flex items-center gap-3"
          >
            <BrandCrest className="size-10 shrink-0" />
            <span className="font-editorial text-xl leading-tight">
              {company}
              <small className="desk-label block mt-1">Owner desk</small>
            </span>
          </Link>
          <button
            className="lg:hidden p-2"
            aria-expanded={open}
            aria-controls="desk-menu"
            aria-label="Toggle admin menu"
            onClick={() => setOpen(!open)}
          >
            {open ? <CloseCrossMark /> : <MenuLinesMark />}
          </button>
        </div>
        <div id="desk-menu" className={open ? "block" : "hidden lg:block"}>
          <nav aria-label="Admin sections">
            {sections.map(([group, ...items]) => (
              <div key={group}>
                <p className="desk-label">{group}</p>
                {items.map(([slug, label]) => (
                  <Link
                    key={slug}
                    href={`/admin/${slug}`}
                    aria-current={path.split("/")[2] === slug ? "page" : undefined}
                    onClick={() => setOpen(false)}
                  >
                    {label}
                  </Link>
                ))}
              </div>
            ))}
          </nav>
          <div className="border-t border-[#d8cbb9] mt-6 pt-5 text-sm">
            <p className="font-semibold mb-3">{adminName}</p>
            <div className="flex justify-between underline underline-offset-4">
              <Link href="/">View website</Link>
              <button onClick={logout}>Sign out</button>
            </div>
            {error && <p role="alert">Sign out failed. Please retry.</p>}
          </div>
        </div>
      </aside>
      <div className="desk-body">{children}</div>
    </div>
  );
}
