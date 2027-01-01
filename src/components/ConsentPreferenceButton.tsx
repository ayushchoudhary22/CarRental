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
      if (res.ok) {
        setSaved(
          analyticsAccepted
            ? "Preference saved: Essential + Optional Analytics accepted."
            : "Preference saved: Essential cookies only."
        );
      }
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="border border-[#DFD8C8] bg-sand p-5 space-y-3">
      <p className="text-sm font-semibold text-pine">Update Cookie Consent Preference</p>
      {saved && <p className="text-xs font-medium text-jade">{saved}</p>}
      <div className="flex flex-wrap gap-3">
        <button
          type="button"
          disabled={busy}
          onClick={() => updateConsent(false)}
          className="border border-pine bg-white px-4 py-2 text-xs font-semibold uppercase tracking-wider text-pine"
        >
          Essential Only
        </button>
        <button
          type="button"
          disabled={busy}
          onClick={() => updateConsent(true)}
          className="bg-pine px-4 py-2 text-xs font-semibold uppercase tracking-wider text-paper"
        >
          Accept Essential & Analytics
        </button>
      </div>
    </div>
  );
}
