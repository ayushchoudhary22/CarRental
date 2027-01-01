import Image from "next/image";

interface VehicleVisualProps {
  src: string | null | undefined;
  alt: string;
  vehicleName: string;
  brand: string;
  categoryLabel: string;
  isSampleData?: boolean;
  priority?: boolean;
  sizes?: string;
  className?: string;
}

export function VehicleVisual({
  src,
  alt,
  vehicleName,
  brand,
  categoryLabel,
  isSampleData,
  priority = false,
  sizes = "(max-width: 768px) 100vw, 50vw",
  className = "aspect-[16/10]",
}: VehicleVisualProps) {
  if (src) {
    return (
      <div className={`relative w-full overflow-hidden bg-[#0A1628] ${className}`}>
        <Image
          src={src}
          alt={alt}
          fill
          sizes={sizes}
          preload={priority}
          className="object-cover object-center transition-transform duration-700 ease-out"
        />
      </div>
    );
  }

  return (
    <div
      className={`relative w-full overflow-hidden bg-[#0A1628] text-[#FAF8F4] flex flex-col justify-between p-5 sm:p-6 border border-[#1E314E] ${className}`}
      role="img"
      aria-label={alt}
    >
      <div
        className="pointer-events-none absolute inset-0 opacity-20"
        style={{
          backgroundImage:
            "linear-gradient(to right, rgba(184,147,82,0.22) 1px, transparent 1px), linear-gradient(to bottom, rgba(184,147,82,0.22) 1px, transparent 1px)",
          backgroundSize: "48px 48px",
        }}
      />
      <div className="relative z-10 flex items-center justify-between gap-2 text-[11px] uppercase tracking-[0.18em] text-[#D7BE89]">
        <span>{categoryLabel}</span>
        <span>{isSampleData ? "Sample Record" : "Photo Pending"}</span>
      </div>

      <div className="relative z-10 my-auto py-3">
        <p className="text-[11px] uppercase tracking-[0.22em] text-[#9FB1C8] mb-1">{brand}</p>
        <p className="font-editorial text-2xl sm:text-3xl tracking-tight text-[#FAF8F4]">
          {vehicleName}
        </p>
      </div>

      <div className="relative z-10 flex items-center justify-between gap-3 border-t border-[#203452] pt-3 text-xs text-[#B8C4D4]">
        <span>Genuine photograph uploaded via Admin</span>
        <span className="text-[#D7BE89] tracking-wider uppercase text-[10px]">Jaipur Fleet</span>
      </div>
    </div>
  );
}
