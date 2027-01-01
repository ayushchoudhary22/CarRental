"use client";

import { useState } from "react";
import Link from "next/link";

const CONSENT_POLICY_VERSION = "2026-v1";

export function CookieConsentBanner({ initialVisible }: { initialVisible: boolean }) {
  const [visible, setVisible] = useState(initialVisible);
  const [saving, setSaving] = useState(false);

  async function saveChoice(analyticsAccepted: boolean) {
    setSaving(true);
    try {
      await fetch("/api/consent", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          essentialAccepted: true,
          analyticsAccepted,
          policyVersion: CONSENT_POLICY_VERSION,
        }),
      });
      setVisible(false);
    } finally {
      setSaving(false);
    }
  }

  if (!visible) return null;

  return (
    <aside
      role="dialog"
      aria-label="Cookie and Privacy Preferences"
      className="consent-bar"
    >
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-center sm:gap-6">
        <p className="text-xs leading-relaxed">
          We use cookies for secure bookings and, with your consent, analytics.{" "}
          <Link href="/privacy-policy" className="underline">Privacy</Link> ·{" "}
          <Link href="/cookie-policy" className="underline">Cookies</Link>
        </p>
        <div className="flex flex-wrap shrink-0 gap-2">
          <button
            type="button"
            disabled={saving}
            onClick={() => saveChoice(false)}
            className="border border-pine px-3.5 py-2 text-xs font-medium text-pine hover:bg-sand disabled:opacity-50"
          >
            Essential Only
          </button>
          <button
            type="button"
            disabled={saving}
            onClick={() => saveChoice(true)}
            className="bg-pine px-3.5 py-2 text-xs font-medium text-paper hover:bg-forest disabled:opacity-50"
          >
            Accept All
          </button>
        </div>
      </div>
    </aside>
  );
}
