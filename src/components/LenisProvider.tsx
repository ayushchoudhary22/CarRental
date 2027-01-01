"use client";

import { useEffect } from "react";
import Lenis from "lenis";

export function LenisProvider({ children }: { children: React.ReactNode }) {
  useEffect(() => {
    const media = window.matchMedia("(min-width: 769px) and (prefers-reduced-motion: no-preference)");
    let lenis: Lenis | undefined;

    function syncScrolling() {
      lenis?.destroy();
      lenis = undefined;
      if (media.matches) {
        lenis = new Lenis({
          autoRaf: true,
          duration: 1.05,
          easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
          smoothWheel: true,
        });
      }
    }

    syncScrolling();
    media.addEventListener("change", syncScrolling);
    return () => {
      media.removeEventListener("change", syncScrolling);
      lenis?.destroy();
    };
  }, []);

  return <>{children}</>;
}
