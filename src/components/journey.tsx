"use client";

import { useCallback, useEffect, useRef } from "react";
import type { Job } from "@/content";
import { SpaceVoyage, type Voyage } from "./space-voyage";

/* The career journey as a voyage through space. A glowing flight path winds
   down the section; a rocket (3D, see SpaceVoyage) flies it as the visitor
   scrolls, lighting up the part already travelled. Each job is a stop — a
   planet, and a space station for the current role — and its card lights up
   when the rocket arrives. */

const ROW = 360; // px per stop on wide screens

// Flight path x-position (0–100 %) at progress p (0–1) through the stops.
function pathX(p: number, n: number, wide: boolean) {
  return wide ? 50 - 30 * Math.sin(Math.PI * n * p) : 9 + 3 * Math.sin(Math.PI * n * p);
}

function pathD(n: number, wide: boolean) {
  const steps = 160;
  let d = "";
  for (let i = 0; i <= steps; i++) {
    const p = i / steps;
    d += `${i ? "L" : "M"}${pathX(p, n, wide).toFixed(2)} ${(p * 1000).toFixed(1)}`;
  }
  return d;
}

/** Flat fallback rocket (shown until the 3D one is ready, or without WebGL). */
function RocketSvg() {
  return (
    <svg viewBox="0 0 40 80" className="w-full" aria-hidden="true">
      <path d="M20 2c9 9 12 22 11 40H9C8 24 11 11 20 2z" fill="#fdfdfd" stroke="#16120f" strokeWidth="2.5" />
      <path d="M20 2c5 5 8 11 9.5 18h-19C12 13 15 7 20 2z" fill="#d63a2a" stroke="#16120f" strokeWidth="2.5" />
      <circle cx="20" cy="28" r="5.5" fill="#1b2a4a" stroke="#9aa1ab" strokeWidth="2" />
      <path d="M9 34l-7 10 7 1zM31 34l7 10-7 1z" fill="#d63a2a" stroke="#16120f" strokeWidth="2" />
      <path className="rocket-flame-2d" d="M13 44c0 12 7 22 7 22s7-10 7-22z" fill="#ffb020" />
    </svg>
  );
}

export function Journey({ items }: { items: Job[] }) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const shipRef = useRef<HTMLDivElement>(null);
  const flownRefs = useRef<(SVGRectElement | null)[]>([]);
  const voyage = useRef<Voyage>({ x: 0, y: 0, dx: 0, dy: 1, moving: false, active: -1, wide: true });
  const n = items.length;
  const on3DReady = useCallback(() => {
    if (shipRef.current) shipRef.current.dataset.ship3d = "1";
  }, []);

  useEffect(() => {
    const wrap = wrapRef.current;
    const ship = shipRef.current;
    if (!wrap || !ship) return;
    const mq = window.matchMedia("(min-width: 768px)");
    const stops = Array.from(wrap.querySelectorAll<HTMLElement>("[data-stop]"));
    let frame = 0;
    let idle: ReturnType<typeof setTimeout> | undefined;
    let last = -1;

    const place = () => {
      const r = wrap.getBoundingClientRect();
      const p = Math.min(1, Math.max(0, (window.innerHeight * 0.55 - r.top) / r.height));
      const wide = mq.matches;
      const x = (pathX(p, n, wide) / 100) * r.width;
      const y = p * r.height;
      const e = 0.004;
      const p0 = Math.min(p, 1 - e);
      const dx = ((pathX(p0 + e, n, wide) - pathX(p0, n, wide)) / 100) * r.width;
      const dy = e * r.height;

      // flat fallback rocket
      ship.style.transform = `translate(${x}px, ${y}px) rotate(${(Math.atan2(dy, dx) * 180) / Math.PI + 90}deg)`;
      // light up the part of the path already flown (the path only ever goes
      // down, so revealing it from the top down to the rocket is exact)
      flownRefs.current.forEach((el) => el?.setAttribute("height", String(p * 1000)));
      // which stop has the rocket reached? (stops sit at the middle of each row)
      const active = Math.min(n - 1, Math.floor(p * n + 0.5) - 1);
      stops.forEach((s, i) => (s.dataset.active = i === active ? "1" : i < active ? "past" : ""));

      const v = voyage.current;
      Object.assign(v, { x, y, dx, dy, active, wide });
      if (last >= 0 && Math.abs(p - last) > 0.0005) {
        v.moving = true;
        ship.dataset.moving = "1";
        clearTimeout(idle);
        idle = setTimeout(() => {
          v.moving = false;
          ship.dataset.moving = "0";
        }, 180);
      }
      last = p;
    };
    const onScroll = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(place);
    };
    place();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      cancelAnimationFrame(frame);
      clearTimeout(idle);
    };
  }, [n]);

  return (
    <div ref={wrapRef} className="relative" style={{ "--row": `${ROW}px` } as React.CSSProperties}>
      {/* the flight path: a soft glow, a dotted route, and the gold part already flown */}
      <svg className="absolute inset-0 h-full w-full overflow-visible" viewBox="0 0 100 1000" preserveAspectRatio="none" aria-hidden="true">
        {[true, false].map((wide, wi) => (
          <g key={String(wide)} className={wide ? "hidden md:inline" : "md:hidden"}>
            <path d={pathD(n, wide)} fill="none" strokeWidth="22" strokeLinecap="round" vectorEffect="non-scaling-stroke" stroke="#f5b800" opacity="0.07" />
            <path d={pathD(n, wide)} fill="none" strokeWidth="2.5" strokeLinecap="round" strokeDasharray="1 11" vectorEffect="non-scaling-stroke" stroke="#dfe6ff" opacity="0.45" />
            <clipPath id={`flown-${wi}`}>
              <rect
                ref={(el) => {
                  flownRefs.current[wi] = el;
                }}
                x="-20"
                y="-20"
                width="140"
                height="0"
              />
            </clipPath>
            <path
              d={pathD(n, wide)}
              clipPath={`url(#flown-${wi})`}
              fill="none"
              strokeWidth="3"
              strokeLinecap="round"
              vectorEffect="non-scaling-stroke"
              stroke="#f5b800"
              className="flown-path"
            />
          </g>
        ))}
      </svg>

      {/* stops */}
      <ol className="relative">
        {items.map((job, i) => {
          const cardRight = i % 2 === 0; // the path bulges left on even rows
          return (
            <li key={job.role + job.period} data-stop className="journey-stop relative flex min-h-[260px] items-center py-8 pl-[20%] md:min-h-[var(--row)] md:pl-0">
              {/* where the 3D planet sits, plus its label */}
              <span data-pin className="absolute top-1/2 hidden size-0 md:block" style={{ left: cardRight ? "20%" : "80%" }} />
              <span
                className="stop-label absolute top-1/2 z-10 mt-12 hidden -translate-x-1/2 rounded-full border border-white/10 bg-[#0c0d10]/80 px-2.5 py-1 font-mono text-[0.7rem] text-accent-text backdrop-blur md:block"
                style={{ left: cardRight ? "20%" : "80%" }}
              >
                Stop {String(i + 1).padStart(2, "0")}
              </span>
              <article className={`journey-card card w-full p-6 transition-[transform,box-shadow,border-color] duration-500 hover:-translate-y-0.5 md:w-[44%] ${cardRight ? "md:ml-auto" : ""}`}>
                <p className="flex flex-wrap items-center gap-x-2 font-mono text-xs uppercase tracking-[0.06em] text-accent-text">
                  <span>{job.period}</span>
                  {i === items.length - 1 && (
                    <span className="rounded-full bg-accent px-2 py-0.5 text-[0.65rem] font-semibold normal-case tracking-normal text-accent-ink">Current</span>
                  )}
                </p>
                <h3 className="mt-3 text-xl font-semibold tracking-[-0.02em] sm:text-2xl">{job.role}</h3>
                <p className="mt-0.5 text-[0.95rem] font-medium">
                  {job.company}
                  {job.location && <span className="font-normal text-muted"> · {job.location}</span>}
                </p>
                <p className="mt-3 leading-relaxed text-muted">{job.summary}</p>
                {job.highlights && job.highlights.length > 0 && (
                  <ul className="mt-5 flex flex-wrap gap-1.5 border-t border-line pt-4" aria-label="Skills used">
                    {job.highlights.map((h) => (
                      <li key={h} className="chip">
                        {h}
                      </li>
                    ))}
                  </ul>
                )}
              </article>
            </li>
          );
        })}
      </ol>

      {/* flat fallback rocket (hidden once the 3D voyage is on screen) */}
      <div ref={shipRef} data-moving="0" className="ship-2d pointer-events-none absolute left-0 top-0 z-20 will-change-transform" aria-hidden="true">
        <div className="-ml-[16px] -mt-[32px] w-[32px] md:-ml-[20px] md:-mt-[40px] md:w-[40px]">
          <RocketSvg />
        </div>
      </div>
      <SpaceVoyage wrap={wrapRef} voyage={voyage} onReady={on3DReady} />
    </div>
  );
}
