"use client";

import { useState } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";

export function AdminSettingsForm({
  initial,
}: {
  initial: {
    companyName: string;
    tagline: string;
    logoUrl: string;
    heroImageUrl: string;
    phone: string;
    whatsappNumber: string;
    email: string;
    supportEmail: string;
    grievanceOfficerName: string;
    grievanceOfficerEmail: string;
    officeAddress: string;
    city: string;
    state: string;
    businessHours: string;
    gstin: string;
    exposeRegistrationPublicly: boolean;
    enableEmailNotifications: boolean;
    isProfileVerified: boolean;
  };
}) {
  const router = useRouter();
  const [form, setForm] = useState(initial);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setMsg(null);
    setErr(null);
    try {
      const res = await fetch("/api/admin/settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const data = await res.json();
      if (!res.ok) {
        setErr(data.error || "Unable to save settings.");
        return;
      }
      setMsg("Company settings saved.");
      router.refresh();
    } catch {
      setErr("Network error.");
    } finally {
      setSaving(false);
    }
  }

  async function uploadMedia(e: React.ChangeEvent<HTMLInputElement>, target: "hero" | "logo") {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    setErr(null);
    setMsg(null);
    try {
      const fd = new FormData();
      fd.append("file", file);
      fd.append("target", target);
      const res = await fetch("/api/admin/upload", { method: "POST", body: fd });
      const data = await res.json();
      if (!res.ok) {
        setErr(data.error || "Upload failed.");
        return;
      }
      if (target === "hero") setForm((f) => ({ ...f, heroImageUrl: data.url }));
      if (target === "logo") setForm((f) => ({ ...f, logoUrl: data.url }));
      setMsg(target === "hero" ? "Homepage hero photograph updated." : "Company logo updated.");
      router.refresh();
    } finally {
      setUploading(false);
      e.target.value = "";
    }
  }

  return (
    <div className="space-y-8">
      {err && <p className="border border-[#991B1B] p-3 text-xs text-[#991B1B]">{err}</p>}
      {msg && <p className="border border-[#894625] bg-[#F2EDE3] p-3 text-xs text-[#894625]">{msg}</p>}

      <section className="border border-[#DFD8C8] bg-parchment p-6 space-y-5">
        <h2 className="font-editorial text-2xl font-semibold text-[#34261f]">
          Homepage Hero Photograph & Brand Logo
        </h2>
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
          <div className="space-y-3 border border-[#EFEAE0] p-4">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#894625]">
              Homepage Hero Car Photograph
            </p>
            {form.heroImageUrl ? (
              <div className="relative aspect-[16/9] w-full overflow-hidden bg-[#34261f]">
                <Image
                  src={form.heroImageUrl}
                  alt="YatraMarg Travels homepage hero"
                  fill
                  sizes="40vw"
                  className="object-cover"
                />
              </div>
            ) : (
              <p className="text-xs text-[#594e46]">
                No dedicated hero photo uploaded yet (uses featured vehicle photograph or
                architectural dark canvas).
              </p>
            )}
            <label className="inline-block cursor-pointer bg-[#34261f] px-4 py-2 text-xs font-semibold uppercase tracking-wider text-[#FAF8F4]">
              {uploading ? "Uploading..." : "Upload Hero Photo"}
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                className="hidden"
                disabled={uploading}
                onChange={(e) => uploadMedia(e, "hero")}
              />
            </label>
          </div>

          <div className="space-y-3 border border-[#EFEAE0] p-4">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#894625]">
              Company Logo Image
            </p>
            {form.logoUrl ? (
              <div className="relative h-20 w-48 overflow-hidden border border-[#DFD8C8] bg-parchment">
                <Image
                  src={form.logoUrl}
                  alt="Company logo"
                  fill
                  sizes="200px"
                  className="object-contain p-2"
                />
              </div>
            ) : (
              <p className="text-xs text-[#594e46]">Using geometric YatraMarg crest monogram.</p>
            )}
            <label className="inline-block cursor-pointer border border-[#34261f] px-4 py-2 text-xs font-semibold uppercase tracking-wider text-[#34261f]">
              {uploading ? "Uploading..." : "Upload Logo"}
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                className="hidden"
                disabled={uploading}
                onChange={(e) => uploadMedia(e, "logo")}
              />
            </label>
          </div>
        </div>
      </section>

      <form onSubmit={save} className="border border-[#DFD8C8] bg-parchment p-6 sm:p-8 space-y-5">
        <h2 className="font-editorial text-2xl font-semibold text-[#34261f]">
          Company Identity, Jaipur Address & Privacy Contacts
        </h2>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-[#594e46] mb-1">
              Company Name
            </label>
            <input
              required
              value={form.companyName}
              onChange={(e) => setForm({ ...form, companyName: e.target.value })}
              className="w-full border border-[#CFC6B4] px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-[#594e46] mb-1">
              Tagline
            </label>
            <input
              required
              value={form.tagline}
              onChange={(e) => setForm({ ...form, tagline: e.target.value })}
              className="w-full border border-[#CFC6B4] px-3 py-2 text-sm"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-[#594e46] mb-1">
              Phone Number
            </label>
            <input
              required
              value={form.phone}
              onChange={(e) => setForm({ ...form, phone: e.target.value })}
              className="w-full border border-[#CFC6B4] px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-[#594e46] mb-1">
              WhatsApp Number (with 91)
            </label>
            <input
              required
              value={form.whatsappNumber}
              onChange={(e) => setForm({ ...form, whatsappNumber: e.target.value })}
              className="w-full border border-[#CFC6B4] px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-[#594e46] mb-1">
              GSTIN (Optional)
            </label>
            <input
              value={form.gstin}
              onChange={(e) => setForm({ ...form, gstin: e.target.value })}
              className="w-full border border-[#CFC6B4] px-3 py-2 text-sm"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-[#594e46] mb-1">
              Primary Booking Email
            </label>
            <input
              type="email"
              required
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              className="w-full border border-[#CFC6B4] px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-[#594e46] mb-1">
              Support Email
            </label>
            <input
              type="email"
              required
              value={form.supportEmail}
              onChange={(e) => setForm({ ...form, supportEmail: e.target.value })}
              className="w-full border border-[#CFC6B4] px-3 py-2 text-sm"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-[#594e46] mb-1">
              Grievance Officer Name (DPDP)
            </label>
            <input
              required
              value={form.grievanceOfficerName}
              onChange={(e) => setForm({ ...form, grievanceOfficerName: e.target.value })}
              className="w-full border border-[#CFC6B4] px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-[#594e46] mb-1">
              Grievance Officer Email
            </label>
            <input
              type="email"
              required
              value={form.grievanceOfficerEmail}
              onChange={(e) => setForm({ ...form, grievanceOfficerEmail: e.target.value })}
              className="w-full border border-[#CFC6B4] px-3 py-2 text-sm"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold uppercase tracking-wider text-[#594e46] mb-1">
            Jaipur Office Address
          </label>
          <input
            required
            value={form.officeAddress}
            onChange={(e) => setForm({ ...form, officeAddress: e.target.value })}
            className="w-full border border-[#CFC6B4] px-3 py-2 text-sm"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold uppercase tracking-wider text-[#594e46] mb-1">
            Business Hours
          </label>
          <input
            required
            value={form.businessHours}
            onChange={(e) => setForm({ ...form, businessHours: e.target.value })}
            className="w-full border border-[#CFC6B4] px-3 py-2 text-sm"
          />
        </div>

        <div className="flex flex-wrap gap-6 border-t border-[#EFEAE0] pt-4 text-sm">
          <label className="inline-flex items-center gap-2">
            <input
              type="checkbox"
              checked={form.exposeRegistrationPublicly}
              onChange={(e) => setForm({ ...form, exposeRegistrationPublicly: e.target.checked })}
            />
            <span>Expose vehicle registration numbers publicly</span>
          </label>
          <label className="inline-flex items-center gap-2">
            <input
              type="checkbox"
              checked={form.enableEmailNotifications}
              onChange={(e) => setForm({ ...form, enableEmailNotifications: e.target.checked })}
            />
            <span>Enable SMTP email notifications</span>
          </label>
          <label className="inline-flex items-center gap-2">
            <input
              type="checkbox"
              checked={form.isProfileVerified}
              onChange={(e) => setForm({ ...form, isProfileVerified: e.target.checked })}
            />
            <span>Mark operator profile & legal contact details verified</span>
          </label>
        </div>

        <button
          type="submit"
          disabled={saving}
          className="bg-[#34261f] px-6 py-3 text-xs font-semibold uppercase tracking-[0.16em] text-[#FAF8F4]"
        >
          {saving ? "Saving..." : "Save Company Settings"}
        </button>
      </form>
    </div>
  );
}
