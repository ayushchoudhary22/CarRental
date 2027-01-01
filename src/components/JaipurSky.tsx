import type { CSSProperties } from "react";

// Offsets and individual wing periods keep the flock loose as it climbs over the ridge.
const birds = [
  [10, 48, 13, 650],
  [26, 31, 16, 760],
  [31, 62, 10, 580],
  [47, 41, 19, 710],
  [61, 15, 12, 620],
  [70, 27, 14, 680],
  [86, 52, 11, 575],
];

export function JaipurSky() {
  return (
    <div className="jaipur-sky" aria-hidden="true">
      {birds.map(([left, top, size, period]) => (
        <svg
          key={left}
          viewBox="0 0 32 22"
          style={
            {
              left: left + "%",
              top: top + "%",
              width: size + "%",
              "--beat": period + "ms",
              "--phase": -left * 29 + "ms",
            } as CSSProperties
          }
        >
          <path d="M13 12q3-2 5-1l3 1-4 .6-3 .8-3-.5Z" />
          <path className="wing" d="M16 13C12 8 8 7 0 7c6-2 12-2 16 4Z" />
          <path className="wing" d="M15 12C18 5 23 3 32 3c-8 2-12 4-15 10Z" />
        </svg>
      ))}
    </div>
  );
}
