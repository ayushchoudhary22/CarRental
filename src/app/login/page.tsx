"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password, portal: "customer" }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Sign in failed.");
        return;
      }
      router.push("/bookings");
      router.refresh();
    } catch {
      setError("Network error while signing in.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="mx-auto max-w-md px-4 py-14 sm:py-20">
      <div className="border border-[#DFD8C8] bg-white p-7 sm:p-9">
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#0E5E6F]">
          Customer Account
        </p>
        <h1 className="font-editorial mt-2 text-3xl font-semibold text-[#0A1628]">Sign In</h1>
        <p className="mt-2 text-sm text-[#435063]">
          Access your bookings, payment receipts, and completed trip reviews.
        </p>

        {error && (
          <p className="mt-4 border border-[#991B1B] bg-[#FEE2E2]/40 p-3 text-xs text-[#991B1B]">
            {error}
          </p>
        )}

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <div>
            <label htmlFor="email" className="block text-xs font-semibold uppercase tracking-wider text-[#435063] mb-1">
              Email Address
            </label>
            <input
              id="email"
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full border border-[#CFC6B4] px-3 py-2.5 text-sm text-[#0A1628] focus:border-[#0E5E6F] focus:outline-none"
            />
          </div>

          <div>
            <div className="flex items-center justify-between mb-1">
              <label htmlFor="password" className="block text-xs font-semibold uppercase tracking-wider text-[#435063]">
                Password
              </label>
              <Link href="/forgot-password" className="text-xs text-[#0E5E6F] underline">
                Forgot password?
              </Link>
            </div>
            <input
              id="password"
              type="password"
              required
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full border border-[#CFC6B4] px-3 py-2.5 text-sm text-[#0A1628] focus:border-[#0E5E6F] focus:outline-none"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-[#0A1628] py-3 text-xs font-semibold uppercase tracking-[0.16em] text-[#FAF8F4] hover:bg-[#132540] disabled:opacity-50"
          >
            {loading ? "Signing In..." : "Sign In"}
          </button>
        </form>

        <p className="mt-6 border-t border-[#EFEAE0] pt-5 text-center text-sm text-[#435063]">
          New to YatraMarg Travels?{" "}
          <Link href="/register" className="font-semibold text-[#0E5E6F] underline">
            Create an Account
          </Link>
        </p>
      </div>
    </div>
  );
}
