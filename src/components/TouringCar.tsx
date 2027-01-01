"use client";

import Image from "next/image";
import { useCallback, useEffect, useRef, useState } from "react";
import styles from "./TouringCar.module.css";

const frames = 48;
const wrap = (n: number) => ((Math.round(n) % frames) + frames) % frames;

export function TouringCar() {
  const [frame, setFrame] = useState(43);
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);
  const [playing, setPlaying] = useState(false);
  const stage = useRef<HTMLDivElement>(null);
  const drag = useRef<{ x: number; start: number; id: number } | null>(null);
  const touched = useRef(false);
  const timer = useRef<number | undefined>(undefined);

  const stop = useCallback(() => {
    touched.current = true;
    window.clearInterval(timer.current);
    timer.current = undefined;
    setPlaying(false);
  }, []);

  const play = useCallback(
    (count: number) => {
      stop();
      setPlaying(true);
      timer.current = window.setInterval(() => {
        setFrame((f) => wrap(f + 1));
        if (--count === 0) stop();
      }, 80);
    },
    [stop],
  );

  useEffect(() => {
    const el = stage.current;
    if (!ready || !el) return;
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    if (!("IntersectionObserver" in window)) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (
          entry.intersectionRatio >= 0.5 &&
          !touched.current &&
          !media.matches
        )
          play(5);
        if (!entry.isIntersecting && timer.current !== undefined) stop();
      },
      { threshold: [0, 0.5] },
    );
    observer.observe(el);
    media.addEventListener("change", stop);
    return () => {
      observer.disconnect();
      media.removeEventListener("change", stop);
      window.clearInterval(timer.current);
    };
  }, [ready, play, stop]);

  // Frame 7 faces forward. The sprite contains eight columns and six rows.
  const angle = wrap(frame - 7) * (360 / frames);
  if (failed) return null;
  return (
    <section className={styles.band} aria-labelledby="tour-title">
      <div className={styles.inner}>
        <div>
          <p className="eyebrow">YatraMarg · Motor art</p>
          <h2 id="tour-title">
            A vintage <em>turn.</em>
          </h2>
          <p>Drag the car to see it from every angle, or use the arrow keys.</p>
          <button
            disabled={!ready}
            onClick={() => (playing ? stop() : play(frames))}
          >
            {playing ? "Pause" : "Spin 360°"}
          </button>
        </div>
        <figure>
          <div
            className={styles.stage}
            ref={stage}
            role="slider"
            tabIndex={0}
            aria-label="Vintage touring car angle"
            aria-valuemin={0}
            aria-valuemax={frames - 1}
            aria-valuenow={frame}
            aria-valuetext={angle + " degrees"}
            onKeyDown={(e) => {
              const steps: Record<string, number> = {
                ArrowLeft: -1,
                ArrowRight: 1,
                ArrowUp: 1,
                ArrowDown: -1,
                Home: -frame,
                End: frames - 1 - frame,
              };
              if (!Object.hasOwn(steps, e.key)) return;
              e.preventDefault();
              stop();
              setFrame(wrap(frame + steps[e.key]));
            }}
            onPointerDown={(e) => {
              if (!e.isPrimary || e.button !== 0) return;
              stop();
              e.currentTarget.setPointerCapture(e.pointerId);
              drag.current = { x: e.clientX, start: frame, id: e.pointerId };
            }}
            onPointerMove={(e) => {
              const d = drag.current;
              if (d?.id === e.pointerId)
                setFrame(
                  wrap(
                    d.start +
                      ((e.clientX - d.x) * frames) /
                        e.currentTarget.clientWidth,
                  ),
                );
            }}
            onLostPointerCapture={() => {
              drag.current = null;
            }}
          >
            <Image
              src="/touring.webp"
              alt=""
              unoptimized
              draggable={false}
              width={4480}
              height={1920}
              onLoad={() => setReady(true)}
              onError={() => setFailed(true)}
              style={{
                transform: `translate(${(-(frame % 8) * 100) / 8}%, ${(-Math.floor(frame / 8) * 100) / 6}%)`,
              }}
            />
          </div>
          <figcaption>
            Concept illustration · Outside the rental fleet{" "}
            <span>{angle}°</span>
          </figcaption>
        </figure>
      </div>
    </section>
  );
}
