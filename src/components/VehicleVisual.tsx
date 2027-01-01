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
  categoryLabel,
  isSampleData,
  priority = false,
  sizes = "(max-width: 768px) 100vw, 50vw",
  className = "aspect-[16/10]",
}: VehicleVisualProps) {
  if (src) {
    return (
      <div className={`relative w-full overflow-hidden bg-pine ${className}`}>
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

  const model = isSampleData && ["dzire", "city", "ertiga", "innova", "fortuner"]
    .find(name => vehicleName.toLowerCase().includes(name));
  return (
    <div className={`relative w-full overflow-hidden bg-[#fefbf0] ${className}`}>
      <Image src={`/${model || "covered"}.webp`} fill sizes={sizes} preload={priority}
        alt={model ? `Illustration of ${vehicleName}` : "Vehicle photo unavailable"}
        className="object-contain p-6" />
      <span className="absolute top-4 left-5 text-xs font-medium">{categoryLabel}</span>
      <span className="absolute bottom-2 right-4 text-[11px] text-[#736958]">
        {model ? "Illustration" : "Photo coming soon"}
      </span>
    </div>
  );
}
