"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export function AdminSetupForm() {
  const router = useRouter();
  const [bootstrapToken, setBootstrapToken] = useState("");
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await fetch("/api/admin/setup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ bootstrapToken, fullName, email, password }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Unable to complete admin setup.");
        return;
      }
      router.push("/admin/dashboard");
      router.refresh();
    } catch {
      setError("Network error during admin initialization.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="border border-[#DFD8C8] bg-parchment p-7 sm:p-9">
      <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#894625]">
        One-Time Initialization
      </p>
      <h1 className="font-editorial mt-2 text-3xl font-semibold text-[#34261f]">
        Create Initial Administrator
      </h1>
      <p className="mt-2 text-xs leading-relaxed text-[#594e46]">
        Enter the server <code>ADMIN_BOOTSTRAP_TOKEN</code> from your environment configuration.
        This page locks permanently as soon as the first administrator is created.
      </p>

      {error && (
        <p className="mt-4 border border-[#991B1B] bg-[#FEE2E2]/40 p-3 text-xs text-[#991B1B]">
          {error}
        </p>
      )}

      <form onSubmit={handleSubmit} className="mt-6 space-y-4">
        <div>
          <label htmlFor="bs-token" className="block text-xs font-semibold uppercase tracking-wider text-[#594e46] mb-1">
            ADMIN_BOOTSTRAP_TOKEN
          </label>
          <input
            id="bs-token"
            type="password"
            required
            value={bootstrapToken}
            onChange={(e) => setBootstrapToken(e.target.value)}
            className="w-full border border-[#CFC6B4] px-3 py-2.5 text-sm text-[#34261f]"
          />
        </div>
        <div>
          <label htmlFor="adm-name" className="block text-xs font-semibold uppercase tracking-wider text-[#594e46] mb-1">
            Administrator Full Name
          </label>
          <input
            id="adm-name"
            required
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            className="w-full border border-[#CFC6B4] px-3 py-2.5 text-sm text-[#34261f]"
          />
        </div>
        <div>
          <label htmlFor="adm-email" className="block text-xs font-semibold uppercase tracking-wider text-[#594e46] mb-1">
            Administrator Email
          </label>
          <input
            id="adm-email"
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="w-full border border-[#CFC6B4] px-3 py-2.5 text-sm text-[#34261f]"
          />
        </div>
        <div>
          <label htmlFor="adm-pw" className="block text-xs font-semibold uppercase tracking-wider text-[#594e46] mb-1">
            Strong Password (min 12 chars, upper/lower/digit/symbol)
          </label>
          <input
            id="adm-pw"
            type="password"
            required
            minLength={12}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="w-full border border-[#CFC6B4] px-3 py-2.5 text-sm text-[#34261f]"
          />
        </div>
        <button
          type="submit"
          disabled={loading}
          className="w-full bg-[#34261f] py-3 text-xs font-semibold uppercase tracking-[0.16em] text-[#FAF8F4]"
        >
          {loading ? "Initializing..." : "Create Administrator & Lock Setup"}
        </button>
      </form>
    </div>
  );
}
