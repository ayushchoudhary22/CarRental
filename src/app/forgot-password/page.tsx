"use client";

import { useState } from "react";
import Link from "next/link";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setMessage(null);
    setLoading(true);
    try {
      const res = await fetch("/api/auth/forgot-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Request failed.");
        return;
      }
      setMessage(
        data.emailConfigured
          ? data.message
          : "SMTP email delivery is not configured in this environment. Contact YatraMarg support for manual verification or configure SMTP settings."
      );
    } catch {
      setError("Network error.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="mx-auto max-w-md px-4 py-14 sm:py-20">
      <div className="border border-[#DFD8C8] bg-white p-7 sm:p-9">
        <h1 className="font-editorial text-3xl font-semibold text-[#0A1628]">Reset Password</h1>
        <p className="mt-2 text-sm text-[#435063]">
          Enter your registered email address to request a password reset link.
        </p>
        {error && <p className="mt-4 border border-[#991B1B] p-3 text-xs text-[#991B1B]">{error}</p>}
        {message && (
          <p className="mt-4 border border-[#0E5E6F] bg-[#F2EDE3] p-3 text-xs text-[#0A1628]">
            {message}
          </p>
        )}
        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <div>
            <label htmlFor="fp-email" className="block text-xs font-semibold uppercase tracking-wider text-[#435063] mb-1">
              Email Address
            </label>
            <input
              id="fp-email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full border border-[#CFC6B4] px-3 py-2.5 text-sm text-[#0A1628]"
            />
          </div>
          <button
            type="submit"
            disabled={loading}
            className="w-full bg-[#0A1628] py-3 text-xs font-semibold uppercase tracking-[0.16em] text-[#FAF8F4]"
          >
            {loading ? "Requesting..." : "Request Reset Link"}
          </button>
        </form>
        <p className="mt-5 text-center text-xs">
          <Link href="/login" className="text-[#0E5E6F] underline">
            Back to Sign In
          </Link>
        </p>
      </div>
    </div>
  );
}
