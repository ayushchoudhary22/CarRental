"use client";

import { useEffect, useRef } from "react";
import Link from "next/link";
import Image from "next/image";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { ArrowRightMark } from "@/components/icons";

gsap.registerPlugin(ScrollTrigger);

interface CinematicHeroProps {
  heroImageUrl: string | null;
  heroVehicleName: string | null;
}

export function CinematicHero({ heroImageUrl, heroVehicleName }: CinematicHeroProps) {
  const rootRef = useRef<HTMLElement | null>(null);
  const mediaRef = useRef<HTMLDivElement | null>(null);
  const copyRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;

    const prefersReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const isMobile = window.matchMedia("(max-width: 768px)").matches;
    if (prefersReduced) return;

    const ctx = gsap.context(() => {
      const items = copyRef.current?.querySelectorAll("[data-hero-reveal]");
      if (items && items.length > 0) {
        gsap.fromTo(
          items,
          { y: isMobile ? 12 : 24, opacity: 0 },
          {
            y: 0,
            opacity: 1,
            duration: isMobile ? 0.55 : 0.85,
            stagger: isMobile ? 0.07 : 0.11,
            ease: "power3.out",
            clearProps: "transform",
          }
        );
      }

      if (!isMobile && mediaRef.current) {
        gsap.to(mediaRef.current, {
          scale: 1.07,
          yPercent: 6,
          ease: "none",
          scrollTrigger: {
            trigger: root,
            start: "top top",
            end: "bottom top",
            scrub: true,
          },
        });
      }
    }, rootRef);

    return () => ctx.revert();
  }, []);

  return (
    <section
      ref={rootRef}
      className="relative overflow-hidden bg-[#0A1628] text-[#FAF8F4] min-h-[76vh] sm:min-h-[82vh] lg:min-h-[88vh] flex items-end"
    >
      {/* Full-bleed genuine vehicle / hero image or architectural dark studio canvas */}
      <div ref={mediaRef} className="absolute inset-0 will-change-transform">
        {heroImageUrl ? (
          <Image
            src={heroImageUrl}
            alt={heroVehicleName ? `${heroVehicleName} — YatraMarg Travels Jaipur` : "YatraMarg Travels fleet"}
            fill
            preload
            sizes="100vw"
            className="object-cover object-center"
          />
        ) : (
          <div className="relative h-full w-full bg-[#0A1628]">
            <div
              className="absolute inset-0 opacity-25"
              style={{
                backgroundImage:
                  "linear-gradient(to right, rgba(184,147,82,0.18) 1px, transparent 1px), linear-gradient(to bottom, rgba(184,147,82,0.18) 1px, transparent 1px)",
                backgroundSize: "72px 72px",
              }}
            />
            <div
              className="absolute inset-0"
              style={{
                background:
                  "radial-gradient(circle at 74% 38%, rgba(14,94,111,0.28) 0%, rgba(10,22,40,0.92) 64%)",
              }}
            />
          </div>
        )}
        <div
          className="absolute inset-0"
          style={{
            background:
              "linear-gradient(to top, rgba(10,22,40,0.95) 8%, rgba(10,22,40,0.68) 48%, rgba(10,22,40,0.42) 100%)",
          }}
        />
      </div>

      <div className="relative z-10 mx-auto w-full max-w-7xl px-4 py-12 sm:px-6 sm:py-16 lg:px-8 lg:py-20">
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-end">
          <div ref={copyRef} className="lg:col-span-8 space-y-5">
            <p
              data-hero-reveal
              className="text-[11px] sm:text-xs font-medium uppercase tracking-[0.22em] text-[#D7BE89]"
            >
              JAIPUR · RAJASTHAN · PREMIUM CAR RENTALS
            </p>
            <h1
              data-hero-reveal
              className="font-editorial text-4xl sm:text-6xl lg:text-7xl font-medium tracking-tight leading-[1.03] text-[#FAF8F4]"
            >
              Every Journey Deserves a Better Ride
            </h1>
            <p
              data-hero-reveal
              className="max-w-2xl text-sm sm:text-base lg:text-lg leading-relaxed text-[#D6DEE8]"
            >
              Discover premium car rentals from Jaipur with comfortable journeys, transparent
              per-kilometre pricing, and effortless online booking.
            </p>
            <div data-hero-reveal className="flex flex-col sm:flex-row gap-3 pt-2">
              <Link
                href="/book"
                className="inline-flex items-center justify-center gap-2.5 bg-[#B89352] px-6 py-3.5 text-xs sm:text-sm font-semibold uppercase tracking-[0.14em] text-[#0A1628] hover:bg-[#D7BE89]"
              >
                <span>Book Your Journey</span>
                <ArrowRightMark className="h-4 w-4" />
              </Link>
              <Link
                href="/fleet"
                className="inline-flex items-center justify-center gap-2.5 border border-[#FAF8F4]/50 px-6 py-3.5 text-xs sm:text-sm font-semibold uppercase tracking-[0.14em] text-[#FAF8F4] hover:border-[#D7BE89] hover:text-[#D7BE89]"
              >
                <span>Explore Our Cars</span>
              </Link>
            </div>
          </div>

          <div className="lg:col-span-4 border border-[#243958] bg-[#0A1628]/85 p-5 sm:p-6">
            <p className="text-[10px] uppercase tracking-[0.2em] text-[#D7BE89] mb-2">
              {heroImageUrl ? "Featured Fleet Photograph" : "Genuine Fleet Photography"}
            </p>
            <p className="font-editorial text-xl text-[#FAF8F4]">
              {heroVehicleName || "Direct Jaipur Full-Car Dispatch"}
            </p>
            <p className="mt-2 text-xs leading-relaxed text-[#B6C3D4]">
              {heroImageUrl
                ? "Verified photograph uploaded directly from the YatraMarg Travels operator console."
                : "Actual vehicle photographs are uploaded directly by the Jaipur fleet owner in the Admin Console."}
            </p>
            <div className="mt-4 flex items-center justify-between border-t border-[#1E3352] pt-3 text-[11px] uppercase tracking-[0.14em] text-[#9EB2C9]">
              <span>INR (₹) Billing</span>
              <span>Asia/Kolkata</span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
