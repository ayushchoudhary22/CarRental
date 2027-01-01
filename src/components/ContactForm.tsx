"use client";

import { useState } from "react";

export function ContactForm() {
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, phone, email, subject, message }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Unable to send your inquiry.");
        return;
      }
      setSent(true);
      setName("");
      setPhone("");
      setEmail("");
      setSubject("");
      setMessage("");
    } catch {
      setError("Network error while sending message.");
    } finally {
      setLoading(false);
    }
  }

  if (sent) {
    return (
      <div className="border border-[#0E5E6F] bg-white p-6">
        <p className="font-editorial text-2xl text-[#0A1628]">Inquiry Recorded</p>
        <p className="mt-2 text-sm text-[#435063]">
          Thank you for writing to YatraMarg Travels. Our Jaipur operations desk has received your
          message and will respond during business hours.
        </p>
        <button
          type="button"
          onClick={() => setSent(false)}
          className="mt-4 border border-[#0A1628] px-4 py-2 text-xs font-semibold uppercase tracking-wider text-[#0A1628]"
        >
          Send Another Message
        </button>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4 border border-[#DFD8C8] bg-white p-6 sm:p-8">
      <h2 className="font-editorial text-2xl font-semibold text-[#0A1628]">Send an Inquiry</h2>
      {error && (
        <p className="border border-[#991B1B] bg-[#FEE2E2]/40 p-3 text-xs text-[#991B1B]">
          {error}
        </p>
      )}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="contact-name" className="block text-xs font-semibold uppercase tracking-wider text-[#435063] mb-1">
            Full Name
          </label>
          <input
            id="contact-name"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="w-full border border-[#CFC6B4] px-3 py-2.5 text-sm text-[#0A1628] focus:border-[#0E5E6F] focus:outline-none"
          />
        </div>
        <div>
          <label htmlFor="contact-phone" className="block text-xs font-semibold uppercase tracking-wider text-[#435063] mb-1">
            Mobile Number (India)
          </label>
          <input
            id="contact-phone"
            required
            placeholder="+91 98290 00000"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            className="w-full border border-[#CFC6B4] px-3 py-2.5 text-sm text-[#0A1628] focus:border-[#0E5E6F] focus:outline-none"
          />
        </div>
      </div>

      <div>
        <label htmlFor="contact-email" className="block text-xs font-semibold uppercase tracking-wider text-[#435063] mb-1">
          Email Address
        </label>
        <input
          id="contact-email"
          type="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          className="w-full border border-[#CFC6B4] px-3 py-2.5 text-sm text-[#0A1628] focus:border-[#0E5E6F] focus:outline-none"
        />
      </div>

      <div>
        <label htmlFor="contact-subject" className="block text-xs font-semibold uppercase tracking-wider text-[#435063] mb-1">
          Subject
        </label>
        <input
          id="contact-subject"
          required
          value={subject}
          onChange={(e) => setSubject(e.target.value)}
          className="w-full border border-[#CFC6B4] px-3 py-2.5 text-sm text-[#0A1628] focus:border-[#0E5E6F] focus:outline-none"
        />
      </div>

      <div>
        <label htmlFor="contact-message" className="block text-xs font-semibold uppercase tracking-wider text-[#435063] mb-1">
          Message
        </label>
        <textarea
          id="contact-message"
          rows={4}
          required
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          className="w-full border border-[#CFC6B4] px-3 py-2.5 text-sm text-[#0A1628] focus:border-[#0E5E6F] focus:outline-none"
        />
      </div>

      <button
        type="submit"
        disabled={loading}
        className="w-full bg-[#0A1628] py-3 text-xs font-semibold uppercase tracking-[0.16em] text-[#FAF8F4] hover:bg-[#132540] disabled:opacity-50"
      >
        {loading ? "Sending..." : "Submit Inquiry"}
      </button>
    </form>
  );
}
