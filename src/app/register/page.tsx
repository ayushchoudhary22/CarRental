"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

export default function RegisterPage() {
  const router = useRouter();
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ fullName, email, phone, password }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Registration failed.");
        return;
      }
      router.push("/bookings");
      router.refresh();
    } catch {
      setError("Network error while creating account.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="mx-auto max-w-md px-4 py-14 sm:py-20">
      <div className="border border-[#DFD8C8] bg-white p-7 sm:p-9">
        <p className="eyebrow">
          Customer Registration
        </p>
        <h1 className="font-editorial mt-2 text-3xl font-semibold text-pine">
          Create Account
        </h1>
        <p className="mt-2 text-sm text-leaf">
          Manage your Jaipur car bookings, track status, and access tax invoices.
        </p>

        {error && (
          <p className="mt-4 border border-[#991B1B] bg-[#FEE2E2]/40 p-3 text-xs text-[#991B1B]">
            {error}
          </p>
        )}

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <div>
            <label htmlFor="fullName" className="block text-xs font-semibold uppercase tracking-wider text-leaf mb-1">
              Full Name
            </label>
            <input
              id="fullName"
              required
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              className="w-full border border-[#CFC6B4] px-3 py-2.5 text-sm text-pine focus:border-jade focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="reg-email" className="block text-xs font-semibold uppercase tracking-wider text-leaf mb-1">
              Email Address
            </label>
            <input
              id="reg-email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full border border-[#CFC6B4] px-3 py-2.5 text-sm text-pine focus:border-jade focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="reg-phone" className="block text-xs font-semibold uppercase tracking-wider text-leaf mb-1">
              Mobile Number (India)
            </label>
            <input
              id="reg-phone"
              required
              placeholder="+91 98290 12345"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className="w-full border border-[#CFC6B4] px-3 py-2.5 text-sm text-pine focus:border-jade focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="reg-password" className="block text-xs font-semibold uppercase tracking-wider text-leaf mb-1">
              Password (min 8 characters, letters & numbers)
            </label>
            <input
              id="reg-password"
              type="password"
              required
              minLength={8}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full border border-[#CFC6B4] px-3 py-2.5 text-sm text-pine focus:border-jade focus:outline-none"
            />
          </div>

          <p className="text-xs leading-relaxed text-leaf">
            By creating an account, you agree to our{" "}
            <Link href="/terms-and-conditions" className="underline text-jade">
              Terms
            </Link>{" "}
            and{" "}
            <Link href="/privacy-policy" className="underline text-jade">
              Privacy Policy
            </Link>
            .
          </p>

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-pine py-3 text-xs font-semibold uppercase tracking-[0.16em] text-paper hover:bg-forest disabled:opacity-50"
          >
            {loading ? "Creating Account..." : "Create Account"}
          </button>
        </form>

        <p className="mt-6 border-t border-[#EFEAE0] pt-5 text-center text-sm text-leaf">
          Already registered?{" "}
          <Link href="/login" className="font-semibold text-jade underline">
            Sign In
          </Link>
        </p>
      </div>
    </div>
  );
}
