"use client";

import { useState } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";

export interface EditableVehicleData {
  id?: string;
  name: string;
  brand: string;
  model: string;
  manufacturingYear: number;
  registrationNumber: string;
  category: "SEDAN" | "EXECUTIVE_SEDAN" | "SUV" | "LUXURY_SUV" | "HATCHBACK";
  seatingCapacity: number;
  luggageCapacity: number;
  luggageNote: string;
  hasAc: boolean;
  transmission: "MANUAL" | "AUTOMATIC";
  fuelType: "PETROL" | "DIESEL" | "HYBRID" | "CNG" | "ELECTRIC";
  description: string;
  perKmRateRupees: number;
  dailyRentalRateRupees: number;
  minRentalDays: number;
  minDailyKm: number;
  extraKmRateRupees: number;
  driverAllowanceRupees: number;
  estimatedTollPerDayRupees: number;
  estimatedParkingPerDayRupees: number;
  securityDepositRupees: number;
  tollPolicy: string;
  parkingPolicy: string;
  isAvailable: boolean;
  isFeatured: boolean;
  isActive: boolean;
  isSampleData: boolean;
  mainImageUrl?: string | null;
  mainImageAlt?: string | null;
  images?: Array<{ id: string; url: string; altText: string }>;
}

export function AdminVehicleForm({
  initial,
  mode,
}: {
  initial?: EditableVehicleData;
  mode: "create" | "edit";
}) {
  const router = useRouter();
  const [form, setForm] = useState<EditableVehicleData>(
    initial ?? {
      name: "",
      brand: "",
      model: "",
      manufacturingYear: 2025,
      registrationNumber: "",
      category: "SEDAN",
      seatingCapacity: 5,
      luggageCapacity: 3,
      luggageNote: "",
      hasAc: true,
      transmission: "MANUAL",
      fuelType: "PETROL",
      description: "",
      perKmRateRupees: 15,
      dailyRentalRateRupees: 3750,
      minRentalDays: 1,
      minDailyKm: 250,
      extraKmRateRupees: 15,
      driverAllowanceRupees: 400,
      estimatedTollPerDayRupees: 0,
      estimatedParkingPerDayRupees: 0,
      securityDepositRupees: 0,
      tollPolicy: "Highway tolls and state taxes payable as per actual FASTag receipts.",
      parkingPolicy: "Airport, monument, and hotel parking payable as per actuals.",
      isAvailable: true,
      isFeatured: false,
      isActive: true,
      isSampleData: false,
    }
  );

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [photoAlt, setPhotoAlt] = useState("");

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setMessage(null);
    setSaving(true);

    try {
      const payload = {
        name: form.name,
        brand: form.brand,
        model: form.model,
        manufacturingYear: form.manufacturingYear,
        registrationNumber: form.registrationNumber,
        category: form.category,
        seatingCapacity: form.seatingCapacity,
        luggageCapacity: form.luggageCapacity,
        luggageNote: form.luggageNote || null,
        hasAc: form.hasAc,
        transmission: form.transmission,
        fuelType: form.fuelType,
        description: form.description,
        perKmRatePaise: Math.round(form.perKmRateRupees * 100),
        dailyRentalRatePaise: Math.round(form.dailyRentalRateRupees * 100),
        minRentalDays: form.minRentalDays,
        minDailyKm: form.minDailyKm,
        extraKmRatePaise: Math.round(form.extraKmRateRupees * 100),
        driverAllowancePaise: Math.round(form.driverAllowanceRupees * 100),
        estimatedTollPerDayPaise: Math.round(form.estimatedTollPerDayRupees * 100),
        estimatedParkingPerDayPaise: Math.round(form.estimatedParkingPerDayRupees * 100),
        securityDepositPaise: Math.round(form.securityDepositRupees * 100),
        tollPolicy: form.tollPolicy,
        parkingPolicy: form.parkingPolicy,
        isAvailable: form.isAvailable,
        isFeatured: form.isFeatured,
        isActive: form.isActive,
        isSampleData: form.isSampleData,
      };

      const url =
        mode === "create" ? "/api/admin/vehicles" : `/api/admin/vehicles/${form.id}`;
      const res = await fetch(url, {
        method: mode === "create" ? "POST" : "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Unable to save vehicle.");
        return;
      }

      if (mode === "create") {
        router.push(`/admin/vehicles/${data.vehicle.id}/edit`);
      } else {
        setMessage("Vehicle details and pricing saved.");
        router.refresh();
      }
    } catch {
      setError("Network error while saving vehicle.");
    } finally {
      setSaving(false);
    }
  }

  async function handlePhotoUpload(
    e: React.ChangeEvent<HTMLInputElement>,
    role: "main" | "gallery"
  ) {
    const file = e.target.files?.[0];
    if (!file || !form.id) return;

    setError(null);
    setMessage(null);
    setUploading(true);
    try {
      const fd = new FormData();
      fd.append("file", file);
      fd.append("role", role);
      if (photoAlt.trim()) fd.append("altText", photoAlt.trim());

      const res = await fetch(`/api/admin/vehicles/${form.id}/images`, {
        method: "POST",
        body: fd,
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Image upload failed.");
        return;
      }

      setPhotoAlt("");
      setMessage(
        role === "main"
          ? "Main vehicle photograph uploaded and sanitized."
          : "Gallery photograph added."
      );
      router.refresh();
    } catch {
      setError("Network error during upload.");
    } finally {
      setUploading(false);
      e.target.value = "";
    }
  }

  async function handleDeleteImage(role: "main" | "gallery", imageId?: string) {
    if (!form.id) return;
    if (!window.confirm("Remove this vehicle photo?")) return;
    const qs =
      role === "main" ? "?role=main" : `?imageId=${encodeURIComponent(imageId || "")}`;
    setError(null);
    setMessage(null);
    try {
      const res = await fetch(`/api/admin/vehicles/${form.id}/images${qs}`, {
        method: "DELETE",
      });
      if (!res.ok) throw new Error();
      setMessage("Image removed.");
      router.refresh();
    } catch { setError("Unable to remove the photo. Please retry."); }
  }

  async function handleArchiveOrDelete() {
    if (!form.id) return;
    if (!window.confirm("Remove this vehicle from the fleet? Cars without bookings may be permanently deleted.")) return;
    setError(null);
    setMessage(null);
    try {
      const res = await fetch(`/api/admin/vehicles/${form.id}`, {
        method: "DELETE",
      });
      if (!res.ok) throw new Error();
      router.push("/admin/vehicles");
      router.refresh();
    } catch { setError("Unable to remove the car. Please retry."); }
  }

  return (
    <div className="space-y-8">
      {error && (
        <p className="border border-[#991B1B] bg-[#FEE2E2]/40 p-3 text-xs text-[#991B1B]">
          {error}
        </p>
      )}
      {message && (
        <p className="border border-[#894625] bg-[#F2EDE3] p-3 text-xs text-[#894625]">
          {message}
        </p>
      )}

      {mode === "edit" && form.id && (
        <section className="border border-[#DFD8C8] bg-parchment p-6 space-y-5">
          <div>
            <h2 className="font-editorial text-2xl font-semibold text-[#34261f]">
              Genuine Vehicle Photographs
            </h2>
            <p className="mt-1 text-xs text-[#594e46]">
              Upload actual photographs of this car (JPEG, PNG, or WebP up to 5 MB). EXIF metadata is
              stripped automatically and images are optimized to WebP.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
            <div className="space-y-3 border border-[#EFEAE0] p-4">
              <p className="text-xs font-semibold uppercase tracking-wider text-[#894625]">
                Main Showcase Photo
              </p>
              {form.mainImageUrl ? (
                <div className="space-y-2">
                  <div className="relative aspect-[16/10] w-full overflow-hidden bg-[#34261f]">
                    <Image
                      src={form.mainImageUrl}
                      alt={form.mainImageAlt || form.name}
                      fill
                      sizes="(max-width: 768px) 100vw, 40vw"
                      className="object-cover"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={() => handleDeleteImage("main")}
                    className="text-xs text-[#991B1B] underline"
                  >
                    Remove Main Photo
                  </button>
                </div>
              ) : (
                <p className="text-xs text-[#594e46]">No main photograph uploaded yet.</p>
              )}

              <input
                type="text"
                placeholder="Optional image alt description"
                value={photoAlt}
                onChange={(e) => setPhotoAlt(e.target.value)}
                className="w-full border border-[#CFC6B4] px-3 py-2 text-xs"
              />
              <label className="inline-block cursor-pointer bg-[#34261f] px-4 py-2 text-xs font-semibold uppercase tracking-wider text-[#FAF8F4]">
                {uploading ? "Uploading..." : "Upload Main Photo"}
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  className="hidden"
                  disabled={uploading}
                  onChange={(e) => handlePhotoUpload(e, "main")}
                />
              </label>
            </div>

            <div className="space-y-3 border border-[#EFEAE0] p-4">
              <p className="text-xs font-semibold uppercase tracking-wider text-[#894625]">
                Interior & Angle Gallery ({form.images?.length || 0})
              </p>
              <div className="grid grid-cols-2 gap-2">
                {form.images?.map((img) => (
                  <div key={img.id} className="space-y-1">
                    <div className="relative aspect-[16/10] w-full overflow-hidden bg-[#34261f]">
                      <Image
                        src={img.url}
                        alt={img.altText}
                        fill
                        sizes="20vw"
                        className="object-cover"
                      />
                    </div>
                    <button
                      type="button"
                      onClick={() => handleDeleteImage("gallery", img.id)}
                      className="text-[11px] text-[#991B1B] underline"
                    >
                      Delete
                    </button>
                  </div>
                ))}
              </div>
              <label className="inline-block cursor-pointer border border-[#34261f] px-4 py-2 text-xs font-semibold uppercase tracking-wider text-[#34261f]">
                {uploading ? "Uploading..." : "Add Gallery Photo"}
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  className="hidden"
                  disabled={uploading}
                  onChange={(e) => handlePhotoUpload(e, "gallery")}
                />
              </label>
            </div>
          </div>
        </section>
      )}

      <form onSubmit={handleSave} className="border border-[#DFD8C8] bg-parchment p-6 sm:p-8 space-y-6">
        <h2 className="font-editorial text-2xl font-semibold text-[#34261f]">
          Specifications & Fleet Pricing (INR)
        </h2>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-[#594e46] mb-1">
              Vehicle Name
            </label>
            <input
              required
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              className="w-full border border-[#CFC6B4] px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-[#594e46] mb-1">
              Company / Brand
            </label>
            <input
              required
              value={form.brand}
              onChange={(e) => setForm({ ...form, brand: e.target.value })}
              className="w-full border border-[#CFC6B4] px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-[#594e46] mb-1">
              Model
            </label>
            <input
              required
              value={form.model}
              onChange={(e) => setForm({ ...form, model: e.target.value })}
              className="w-full border border-[#CFC6B4] px-3 py-2 text-sm"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-4">
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-[#594e46] mb-1">
              Year
            </label>
            <input
              type="number"
              required
              value={form.manufacturingYear}
              onChange={(e) =>
                setForm({ ...form, manufacturingYear: Number(e.target.value) })
              }
              className="w-full border border-[#CFC6B4] px-3 py-2 text-sm tabular-nums"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-[#594e46] mb-1">
              Registration No. (Private)
            </label>
            <input
              required
              value={form.registrationNumber}
              onChange={(e) =>
                setForm({ ...form, registrationNumber: e.target.value.toUpperCase() })
              }
              className="w-full border border-[#CFC6B4] px-3 py-2 text-sm uppercase"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-[#594e46] mb-1">
              Category
            </label>
            <select
              value={form.category}
              onChange={(e) =>
                setForm({
                  ...form,
                  category: e.target.value as EditableVehicleData["category"],
                })
              }
              className="w-full border border-[#CFC6B4] px-3 py-2 text-sm"
            >
              <option value="SEDAN">Sedan</option>
              <option value="EXECUTIVE_SEDAN">Executive Sedan</option>
              <option value="SUV">SUV / MPV</option>
              <option value="LUXURY_SUV">Luxury SUV</option>
              <option value="HATCHBACK">Hatchback</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-[#594e46] mb-1">
              Transmission
            </label>
            <select
              value={form.transmission}
              onChange={(e) =>
                setForm({
                  ...form,
                  transmission: e.target.value as EditableVehicleData["transmission"],
                })
              }
              className="w-full border border-[#CFC6B4] px-3 py-2 text-sm"
            >
              <option value="MANUAL">Manual</option>
              <option value="AUTOMATIC">Automatic</option>
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-4">
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-[#594e46] mb-1">
              Fuel Type
            </label>
            <select
              value={form.fuelType}
              onChange={(e) =>
                setForm({
                  ...form,
                  fuelType: e.target.value as EditableVehicleData["fuelType"],
                })
              }
              className="w-full border border-[#CFC6B4] px-3 py-2 text-sm"
            >
              <option value="PETROL">Petrol</option>
              <option value="DIESEL">Diesel</option>
              <option value="HYBRID">Hybrid</option>
              <option value="CNG">CNG</option>
              <option value="ELECTRIC">Electric</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-[#594e46] mb-1">
              Seating Capacity
            </label>
            <input
              type="number"
              required
              min={2}
              max={9}
              value={form.seatingCapacity}
              onChange={(e) => setForm({ ...form, seatingCapacity: Number(e.target.value) })}
              className="w-full border border-[#CFC6B4] px-3 py-2 text-sm tabular-nums"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-[#594e46] mb-1">
              Luggage (Suitcases)
            </label>
            <input
              type="number"
              required
              min={0}
              max={12}
              value={form.luggageCapacity}
              onChange={(e) => setForm({ ...form, luggageCapacity: Number(e.target.value) })}
              className="w-full border border-[#CFC6B4] px-3 py-2 text-sm tabular-nums"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-[#594e46] mb-1">
              Luggage Note
            </label>
            <input
              value={form.luggageNote}
              onChange={(e) => setForm({ ...form, luggageNote: e.target.value })}
              className="w-full border border-[#CFC6B4] px-3 py-2 text-sm"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold uppercase tracking-wider text-[#594e46] mb-1">
            Vehicle Description
          </label>
          <textarea
            rows={3}
            required
            value={form.description}
            onChange={(e) => setForm({ ...form, description: e.target.value })}
            className="w-full border border-[#CFC6B4] px-3 py-2 text-sm"
          />
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-4 border-t border-[#EFEAE0] pt-5">
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-[#594e46] mb-1">
              Per-km Rate (₹)
            </label>
            <input
              type="number"
              step="0.5"
              required
              value={form.perKmRateRupees}
              onChange={(e) => setForm({ ...form, perKmRateRupees: Number(e.target.value) })}
              className="w-full border border-[#CFC6B4] px-3 py-2 text-sm tabular-nums"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-[#594e46] mb-1">
              Daily Minimum Rate (₹)
            </label>
            <input
              type="number"
              required
              value={form.dailyRentalRateRupees}
              onChange={(e) =>
                setForm({ ...form, dailyRentalRateRupees: Number(e.target.value) })
              }
              className="w-full border border-[#CFC6B4] px-3 py-2 text-sm tabular-nums"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-[#594e46] mb-1">
              Min Rental Days
            </label>
            <input
              type="number"
              required
              min={1}
              value={form.minRentalDays}
              onChange={(e) => setForm({ ...form, minRentalDays: Number(e.target.value) })}
              className="w-full border border-[#CFC6B4] px-3 py-2 text-sm tabular-nums"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-[#594e46] mb-1">
              Min Daily km
            </label>
            <input
              type="number"
              required
              min={50}
              value={form.minDailyKm}
              onChange={(e) => setForm({ ...form, minDailyKm: Number(e.target.value) })}
              className="w-full border border-[#CFC6B4] px-3 py-2 text-sm tabular-nums"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-[#594e46] mb-1">
              Extra km Rate (₹)
            </label>
            <input
              type="number"
              step="0.5"
              required
              value={form.extraKmRateRupees}
              onChange={(e) => setForm({ ...form, extraKmRateRupees: Number(e.target.value) })}
              className="w-full border border-[#CFC6B4] px-3 py-2 text-sm tabular-nums"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-[#594e46] mb-1">
              Driver Allowance / Day (₹)
            </label>
            <input
              type="number"
              required
              value={form.driverAllowanceRupees}
              onChange={(e) =>
                setForm({ ...form, driverAllowanceRupees: Number(e.target.value) })
              }
              className="w-full border border-[#CFC6B4] px-3 py-2 text-sm tabular-nums"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-[#594e46] mb-1">
              Security Deposit (₹)
            </label>
            <input
              type="number"
              required
              value={form.securityDepositRupees}
              onChange={(e) =>
                setForm({ ...form, securityDepositRupees: Number(e.target.value) })
              }
              className="w-full border border-[#CFC6B4] px-3 py-2 text-sm tabular-nums"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-[#594e46] mb-1">
              Toll Policy
            </label>
            <input
              required
              value={form.tollPolicy}
              onChange={(e) => setForm({ ...form, tollPolicy: e.target.value })}
              className="w-full border border-[#CFC6B4] px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-[#594e46] mb-1">
              Parking Policy
            </label>
            <input
              required
              value={form.parkingPolicy}
              onChange={(e) => setForm({ ...form, parkingPolicy: e.target.value })}
              className="w-full border border-[#CFC6B4] px-3 py-2 text-sm"
            />
          </div>
        </div>

        <div className="flex flex-wrap gap-6 border-t border-[#EFEAE0] pt-4 text-sm">
          <label className="inline-flex items-center gap-2">
            <input
              type="checkbox"
              checked={form.hasAc}
              onChange={(e) => setForm({ ...form, hasAc: e.target.checked })}
            />
            <span>Air Conditioning</span>
          </label>
          <label className="inline-flex items-center gap-2">
            <input
              type="checkbox"
              checked={form.isAvailable}
              onChange={(e) => setForm({ ...form, isAvailable: e.target.checked })}
            />
            <span>Available for Booking</span>
          </label>
          <label className="inline-flex items-center gap-2">
            <input
              type="checkbox"
              checked={form.isFeatured}
              onChange={(e) => setForm({ ...form, isFeatured: e.target.checked })}
            />
            <span>Featured on Homepage</span>
          </label>
          <label className="inline-flex items-center gap-2">
            <input
              type="checkbox"
              checked={form.isActive}
              onChange={(e) => setForm({ ...form, isActive: e.target.checked })}
            />
            <span>Active in Fleet</span>
          </label>
          <label className="inline-flex items-center gap-2">
            <input
              type="checkbox"
              checked={form.isSampleData}
              onChange={(e) => setForm({ ...form, isSampleData: e.target.checked })}
            />
            <span>Sample Development Record</span>
          </label>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-4 pt-2">
          <button
            type="submit"
            disabled={saving}
            className="bg-[#34261f] px-6 py-3 text-xs font-semibold uppercase tracking-[0.16em] text-[#FAF8F4] hover:bg-[#261a13]"
          >
            {saving ? "Saving..." : mode === "create" ? "Create Vehicle" : "Save Vehicle Changes"}
          </button>

          {mode === "edit" && form.id && (
            <button
              type="button"
              onClick={handleArchiveOrDelete}
              className="border border-[#991B1B] px-4 py-2.5 text-xs font-semibold uppercase tracking-wider text-[#991B1B]"
            >
              Archive / Remove Vehicle
            </button>
          )}
        </div>
      </form>
    </div>
  );
}
