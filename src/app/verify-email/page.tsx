"use client";

import { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";

function VerifyEmailInner() {
  const searchParams = useSearchParams();
  const token = searchParams.get("token") || "";
  const [status, setStatus] = useState<"loading" | "ok" | "error">(
    token ? "loading" : "error"
  );
  const [message, setMessage] = useState(
    token ? "Verifying email address..." : "Verification token is missing."
  );

  useEffect(() => {
    if (!token) return;

    let cancelled = false;
    fetch("/api/auth/verify-email", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ token }),
    })
      .then(async (res) => {
        if (cancelled) return;
        const data = await res.json();
        if (res.ok) {
          setStatus("ok");
          setMessage("Your email address is verified.");
        } else {
          setStatus("error");
          setMessage(data.error || "Verification failed.");
        }
      })
      .catch(() => {
        if (cancelled) return;
        setStatus("error");
        setMessage("Network error during verification.");
      });

    return () => {
      cancelled = true;
    };
  }, [token]);

  return (
    <div className="border border-[#DFD8C8] bg-white p-8 text-center">
      <h1 className="font-editorial text-3xl font-semibold text-[#0A1628]">Email Verification</h1>
      <p className={`mt-3 text-sm ${status === "error" ? "text-[#991B1B]" : "text-[#0E5E6F]"}`}>
        {message}
      </p>
      <Link
        href="/bookings"
        className="mt-6 inline-block bg-[#0A1628] px-5 py-2.5 text-xs font-semibold uppercase tracking-wider text-[#FAF8F4]"
      >
        Go to My Bookings
      </Link>
    </div>
  );
}

export default function VerifyEmailPage() {
  return (
    <div className="mx-auto max-w-md px-4 py-14 sm:py-20">
      <Suspense fallback={<div className="border border-[#DFD8C8] bg-white p-8 text-sm">Verifying...</div>}>
        <VerifyEmailInner />
      </Suspense>
    </div>
  );
}
