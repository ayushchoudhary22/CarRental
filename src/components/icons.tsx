import React from "react";

interface IconProps {
  className?: string;
}

export function BrandCrest({ className = "w-7 h-7" }: IconProps) {
  return (
    <svg
      viewBox="0 0 36 36"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <rect x="1.5" y="1.5" width="33" height="33" stroke="currentColor" strokeWidth="1.25" />
      <path d="M9 11L18 22L27 11" stroke="#B89352" strokeWidth="1.5" strokeLinecap="square" />
      <path d="M18 22V28" stroke="#B89352" strokeWidth="1.5" strokeLinecap="square" />
      <path d="M12 28H24" stroke="currentColor" strokeWidth="1.2" />
    </svg>
  );
}

export function ArrowRightMark({ className = "w-4 h-4" }: IconProps) {
  return (
    <svg viewBox="0 0 20 20" fill="none" className={className} aria-hidden="true">
      <path d="M3 10H16M16 10L11 5M16 10L11 15" stroke="currentColor" strokeWidth="1.4" />
    </svg>
  );
}

export function SeatMark({ className = "w-4 h-4" }: IconProps) {
  return (
    <svg viewBox="0 0 20 20" fill="none" className={className} aria-hidden="true">
      <path d="M6 4V11H14V16M6 11L4 16M14 11H16" stroke="currentColor" strokeWidth="1.35" />
      <circle cx="8" cy="6.5" r="1.5" stroke="currentColor" strokeWidth="1.2" />
    </svg>
  );
}

export function LuggageMark({ className = "w-4 h-4" }: IconProps) {
  return (
    <svg viewBox="0 0 20 20" fill="none" className={className} aria-hidden="true">
      <rect x="4" y="6.5" width="12" height="10" stroke="currentColor" strokeWidth="1.35" />
      <path d="M7.5 6.5V4.5H12.5V6.5" stroke="currentColor" strokeWidth="1.35" />
      <path d="M8 9.5V13.5M12 9.5V13.5" stroke="currentColor" strokeWidth="1.2" />
    </svg>
  );
}

export function ShieldCheckMark({ className = "w-4 h-4" }: IconProps) {
  return (
    <svg viewBox="0 0 20 20" fill="none" className={className} aria-hidden="true">
      <path
        d="M10 2.5L16 5V10.5C16 14 13.4 16.6 10 17.7C6.6 16.6 4 14 4 10.5V5L10 2.5Z"
        stroke="currentColor"
        strokeWidth="1.35"
      />
      <path d="M7.5 10.2L9.3 12L12.8 8.3" stroke="currentColor" strokeWidth="1.35" />
    </svg>
  );
}

export function StarMark({
  className = "w-4 h-4",
  filled = true,
}: IconProps & { filled?: boolean }) {
  return (
    <svg viewBox="0 0 20 20" fill="none" className={className} aria-hidden="true">
      <path
        d="M10 2.4L12.2 7.1L17.4 7.8L13.6 11.4L14.5 16.6L10 14.1L5.5 16.6L6.4 11.4L2.6 7.8L7.8 7.1L10 2.4Z"
        fill={filled ? "currentColor" : "none"}
        stroke="currentColor"
        strokeWidth="1.25"
      />
    </svg>
  );
}

export function MenuLinesMark({ className = "w-5 h-5" }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <path d="M3 7H21M3 12H21M3 17H21" stroke="currentColor" strokeWidth="1.5" />
    </svg>
  );
}

export function CloseCrossMark({ className = "w-5 h-5" }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <path d="M5 5L19 19M19 5L5 19" stroke="currentColor" strokeWidth="1.5" />
    </svg>
  );
}

export function PhoneMark({ className = "w-4 h-4" }: IconProps) {
  return (
    <svg viewBox="0 0 20 20" fill="none" className={className} aria-hidden="true">
      <path
        d="M4.5 3.5H7.5L9 7L7 8.5C8 10.6 9.4 12 11.5 13L13 11L16.5 12.5V15.5C16.5 16.3 15.8 17 15 17C8.9 16.6 3.4 11.1 3 5C3 4.2 3.7 3.5 4.5 3.5Z"
        stroke="currentColor"
        strokeWidth="1.3"
      />
    </svg>
  );
}
