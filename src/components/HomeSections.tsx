"use client";

import { useEffect, useRef } from "react";

export function HomeSections({ children }: { children: React.ReactNode }) {
  const root = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const container = root.current;
    if (!container || !("IntersectionObserver" in window)) return;

    // Leave server-rendered content visible until an element actually enters the viewport.
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          observer.unobserve(entry.target);
          if (window.matchMedia("(prefers-reduced-motion: no-preference)").matches) {
            entry.target.classList.add("on-stage");
          }
        }
      },
      { rootMargin: "0px 0px -6% 0px" },
    );

    const elements = container.querySelectorAll("[data-scene], .fleet-entry");
    elements.forEach((element) => observer.observe(element));
    return () => observer.disconnect();
  }, []);

  return (
    <div ref={root} className="home-scenes">
      {children}
    </div>
  );
}
