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
      className="fixed bottom-4 left-4 right-4 z-50 mx-auto max-w-3xl border border-[#C5B9A0] bg-[#FAF8F4] p-4 sm:p-5 text-[#0A1628] shadow-sm"
    >
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-1 text-xs sm:text-sm leading-relaxed text-[#435063]">
          <p className="font-semibold text-[#0A1628]">
            Privacy & Cookie Preferences (India DPDP Act Notice)
          </p>
          <p>
            Essential cookies maintain your secure booking session and Razorpay checkout state.
            Optional analytics remain disabled unless you choose to accept them. Read our{" "}
            <Link href="/privacy-policy" className="underline text-[#0E5E6F]">
              Privacy Policy
            </Link>{" "}
            and{" "}
            <Link href="/cookie-policy" className="underline text-[#0E5E6F]">
              Cookie Policy
            </Link>
            .
          </p>
        </div>
        <div className="flex flex-wrap shrink-0 gap-2">
          <button
            type="button"
            disabled={saving}
            onClick={() => saveChoice(false)}
            className="border border-[#0A1628] px-3.5 py-2 text-xs font-medium text-[#0A1628] hover:bg-[#F2EDE3] disabled:opacity-50"
          >
            Essential Only
          </button>
          <button
            type="button"
            disabled={saving}
            onClick={() => saveChoice(true)}
            className="bg-[#0A1628] px-3.5 py-2 text-xs font-medium text-[#FAF8F4] hover:bg-[#132540] disabled:opacity-50"
          >
            Accept All
          </button>
        </div>
      </div>
    </aside>
  );
}
