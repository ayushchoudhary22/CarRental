"use client";

import { useState } from "react";

export function ConsentPreferenceControls() {
  const [saved, setSaved] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function updateConsent(analyticsAccepted: boolean) {
    setBusy(true);
    setSaved(null);
    try {
      const res = await fetch("/api/consent", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          essentialAccepted: true,
          analyticsAccepted,
          policyVersion: "2026-v1",
        }),
      });
      if (!res.ok) throw new Error();
      window.dispatchEvent(new Event("consent-saved"));
      setSaved(
        analyticsAccepted
          ? "Preference saved: Essential + Optional Analytics accepted."
          : "Preference saved: Essential cookies only."
      );
    } catch {
      setSaved("Could not save preferences. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="border border-[#DFD8C8] bg-sand p-5 space-y-3">
      <p className="text-sm font-semibold text-ink">Update Cookie Consent Preference</p>
      {saved && <p role="status" className="text-xs font-medium text-copper">{saved}</p>}
      <div className="flex flex-wrap gap-3">
        <button
          type="button"
          disabled={busy}
          onClick={() => updateConsent(false)}
          className="border border-ink bg-parchment px-4 py-2 text-xs font-semibold uppercase tracking-wider text-ink"
        >
          Essential Only
        </button>
        <button
          type="button"
          disabled={busy}
          onClick={() => updateConsent(true)}
          className="bg-ink px-4 py-2 text-xs font-semibold uppercase tracking-wider text-paper"
        >
          Accept Essential & Analytics
        </button>
      </div>
    </div>
  );
}
