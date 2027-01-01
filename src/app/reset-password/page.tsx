"use client";

import { Suspense, useState } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";

function ResetPasswordInner() {
  const searchParams = useSearchParams();
  const token = searchParams.get("token") || "";
  const [password, setPassword] = useState("");
  const [done, setDone] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await fetch("/api/auth/reset-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token, password }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Unable to reset password.");
        return;
      }
      setDone(true);
    } catch {
      setError("Network error.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="border border-[#DFD8C8] bg-white p-7 sm:p-9">
      <h1 className="font-editorial text-3xl font-semibold text-[#0A1628]">Choose New Password</h1>
      {done ? (
        <div className="mt-4 space-y-4">
          <p className="text-sm text-[#0E5E6F]">Your password has been updated cleanly.</p>
          <Link
            href="/login"
            className="inline-block bg-[#0A1628] px-5 py-2.5 text-xs font-semibold uppercase tracking-wider text-[#FAF8F4]"
          >
            Sign In Now
          </Link>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          {error && <p className="border border-[#991B1B] p-3 text-xs text-[#991B1B]">{error}</p>}
          <div>
            <label htmlFor="new-pw" className="block text-xs font-semibold uppercase tracking-wider text-[#435063] mb-1">
              New Password
            </label>
            <input
              id="new-pw"
              type="password"
              required
              minLength={8}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full border border-[#CFC6B4] px-3 py-2.5 text-sm text-[#0A1628]"
            />
          </div>
          <button
            type="submit"
            disabled={loading || !token}
            className="w-full bg-[#0A1628] py-3 text-xs font-semibold uppercase tracking-[0.16em] text-[#FAF8F4] disabled:opacity-50"
          >
            {loading ? "Updating..." : "Update Password"}
          </button>
        </form>
      )}
    </div>
  );
}

export default function ResetPasswordPage() {
  return (
    <div className="mx-auto max-w-md px-4 py-14 sm:py-20">
      <Suspense fallback={<div className="border border-[#DFD8C8] bg-white p-8 text-sm">Loading...</div>}>
        <ResetPasswordInner />
      </Suspense>
    </div>
  );
}
