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
    <div className="border border-[#DFD8C8] bg-[#F2EDE3] p-5 space-y-3">
      <p className="text-sm font-semibold text-[#0A1628]">Update Cookie Consent Preference</p>
      {saved && <p className="text-xs font-medium text-[#0E5E6F]">{saved}</p>}
      <div className="flex flex-wrap gap-3">
        <button
          type="button"
          disabled={busy}
          onClick={() => updateConsent(false)}
          className="border border-[#0A1628] bg-white px-4 py-2 text-xs font-semibold uppercase tracking-wider text-[#0A1628]"
        >
          Essential Only
        </button>
        <button
          type="button"
          disabled={busy}
          onClick={() => updateConsent(true)}
          className="bg-[#0A1628] px-4 py-2 text-xs font-semibold uppercase tracking-wider text-[#FAF8F4]"
        >
          Accept Essential & Analytics
        </button>
      </div>
    </div>
  );
}
