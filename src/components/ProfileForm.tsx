"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export function ProfileForm({
  initialFullName,
  initialPhone,
  email,
  emailVerified,
}: {
  initialFullName: string;
  initialPhone: string;
  email: string;
  emailVerified: boolean;
}) {
  const router = useRouter();
  const [fullName, setFullName] = useState(initialFullName);
  const [phone, setPhone] = useState(initialPhone);
  const [status, setStatus] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setStatus(null);
    setSaving(true);
    try {
      const res = await fetch("/api/auth/me", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ fullName, phone }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Unable to update profile.");
        return;
      }
      setStatus("Profile updated.");
      router.refresh();
    } catch {
      setError("Network error while saving.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4 border border-[#DFD8C8] bg-parchment p-6 sm:p-8">
      {error && <p className="border border-[#991B1B] p-3 text-xs text-[#991B1B]">{error}</p>}
      {status && <p className="border border-copper bg-sand p-3 text-xs text-copper">{status}</p>}

      <div>
        <label className="block text-xs font-semibold uppercase tracking-wider text-muted mb-1">
          Email Address ({emailVerified ? "Verified" : "Unverified"})
        </label>
        <input
          disabled
          value={email}
          className="w-full border border-[#DFD8C8] bg-paper px-3 py-2.5 text-sm text-muted"
        />
      </div>

      <div>
        <label htmlFor="prof-name" className="block text-xs font-semibold uppercase tracking-wider text-muted mb-1">
          Full Name
        </label>
        <input
          id="prof-name"
          required
          value={fullName}
          onChange={(e) => setFullName(e.target.value)}
          className="w-full border border-[#CFC6B4] px-3 py-2.5 text-sm text-ink"
        />
      </div>

      <div>
        <label htmlFor="prof-phone" className="block text-xs font-semibold uppercase tracking-wider text-muted mb-1">
          Mobile Number
        </label>
        <input
          id="prof-phone"
          required
          value={phone}
          onChange={(e) => setPhone(e.target.value)}
          className="w-full border border-[#CFC6B4] px-3 py-2.5 text-sm text-ink"
        />
      </div>

      <button
        type="submit"
        disabled={saving}
        className="bg-ink px-6 py-2.5 text-xs font-semibold uppercase tracking-[0.14em] text-paper hover:bg-espresso"
      >
        {saving ? "Saving..." : "Save Changes"}
      </button>
    </form>
  );
}
