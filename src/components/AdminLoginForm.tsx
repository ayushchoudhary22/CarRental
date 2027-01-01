"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

export function AdminLoginForm({ needsInitialSetup }: { needsInitialSetup: boolean }) {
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
        body: JSON.stringify({ email, password, portal: "admin" }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Administrator login failed.");
        return;
      }
      router.push("/admin/dashboard");
      router.refresh();
    } catch {
      setError("Network error during login.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="border border-[#DFD8C8] bg-parchment p-7 sm:p-9">
      <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#894625]">
        YatraMarg Operations
      </p>
      <h1 className="font-editorial mt-2 text-3xl font-semibold text-[#34261f]">
        Administrator Login
      </h1>
      <p className="mt-2 text-xs sm:text-sm text-[#594e46]">
        Authorized operator access for fleet, pricing, availability, and Razorpay records.
      </p>

      {needsInitialSetup && (
        <div className="mt-4 border border-[#B89352] bg-[#F2EDE3] p-4 text-xs text-[#34261f] space-y-2">
          <p className="font-semibold">No administrator account exists yet.</p>
          <p>
            Initialize the first administrator via CLI (<code>npm run admin:setup</code>) or via
            the one-time setup page using your server <code>ADMIN_BOOTSTRAP_TOKEN</code>.
          </p>
          <Link href="/admin/setup" className="inline-block font-semibold text-[#894625] underline">
            Open One-Time Admin Setup →
          </Link>
        </div>
      )}

      {error && (
        <p className="mt-4 border border-[#991B1B] bg-[#FEE2E2]/40 p-3 text-xs text-[#991B1B]">
          {error}
        </p>
      )}

      <form onSubmit={handleSubmit} className="mt-6 space-y-4">
        <div>
          <label htmlFor="admin-email" className="block text-xs font-semibold uppercase tracking-wider text-[#594e46] mb-1">
            Admin Email
          </label>
          <input
            id="admin-email"
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="w-full border border-[#CFC6B4] px-3 py-2.5 text-sm text-[#34261f]"
          />
        </div>
        <div>
          <label htmlFor="admin-pass" className="block text-xs font-semibold uppercase tracking-wider text-[#594e46] mb-1">
            Password
          </label>
          <input
            id="admin-pass"
            type="password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="w-full border border-[#CFC6B4] px-3 py-2.5 text-sm text-[#34261f]"
          />
        </div>
        <button
          type="submit"
          disabled={loading}
          className="w-full bg-[#34261f] py-3 text-xs font-semibold uppercase tracking-[0.16em] text-[#FAF8F4] hover:bg-[#261a13]"
        >
          {loading ? "Authenticating..." : "Sign In to Console"}
        </button>
      </form>

      <p className="mt-6 text-center text-xs text-[#594e46]">
        <Link href="/" className="underline hover:text-[#34261f]">
          Return to Public Website
        </Link>
      </p>
    </div>
  );
}
