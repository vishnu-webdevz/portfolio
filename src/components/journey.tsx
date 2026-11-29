"use client";

import { useCallback, useEffect, useRef } from "react";
import { Bike3D, type BikeMotion } from "./bike-3d";
import type { Job } from "@/content";

/* A winding road down the section. The developer rides a motorbike along the
   road as the visitor scrolls, passing one milestone card per job. */

const ROW = 360; // px per milestone on wide screens

// Road x-position (0–100 %) at progress p (0–1) through the rows.
function roadX(p: number, n: number, wide: boolean) {
  return wide ? 50 - 30 * Math.sin(Math.PI * n * p) : 9 + 3 * Math.sin(Math.PI * n * p);
}

function roadPath(n: number, wide: boolean) {
  const steps = 160;
  let d = "";
  for (let i = 0; i <= steps; i++) {
    const p = i / steps;
    d += `${i ? "L" : "M"}${roadX(p, n, wide).toFixed(2)} ${(p * 1000).toFixed(1)}`;
  }
  return d;
}

/** Flat fallback: the developer riding a motorbike (side view, facing right),
    shown until the 3D bike has loaded, or if the device has no WebGL. */
/** The developer riding a motorbike (side view, facing right).
    viewBox 120×90; the wheels touch the ground at y≈86. While the visitor
    scrolls, the wheels spin, the bike shakes and the exhaust puffs smoke. */
function Rider() {
  return (
    <svg viewBox="0 0 120 90" className="w-full overflow-visible" aria-hidden="true">
      <defs>
        <filter id="rider-outline" x="-20%" y="-20%" width="140%" height="140%">
          <feMorphology in="SourceAlpha" operator="dilate" radius="1.3" result="g" />
          <feFlood floodColor="#16120f" />
          <feComposite in2="g" operator="in" result="o" />
          <feMerge>
            <feMergeNode in="o" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
      </defs>
      <ellipse cx="60" cy="87" rx="46" ry="3" fill="#000" opacity="0.22" />

      {/* exhaust smoke (behind the bike) */}
      <g className="smoke" aria-hidden="true">
        {[0, 1, 2, 3, 4].map((i) => (
          <circle key={i} className="puff" cx="5" cy="62" r="6" style={{ animationDelay: `${i * 0.14}s` }} />
        ))}
      </g>

      <g className="bike-body">
        {/* wheels */}
        {[28, 92].map((cx) => (
          <g key={cx} filter="url(#rider-outline)">
            <circle cx={cx} cy="71" r="15" fill="#1e1e22" />
            <circle cx={cx} cy="71" r="9.5" fill="#c9cdd4" />
            <g className="wheel">
              <path d={`M${cx - 9} 71h18M${cx} 62v18M${cx - 6.4} 64.6l12.8 12.8M${cx + 6.4} 64.6l-12.8 12.8`} stroke="#6b717c" strokeWidth="1.6" />
              <circle cx={cx} cy="71" r="3" fill="#f5b800" />
            </g>
          </g>
        ))}

        <g filter="url(#rider-outline)">
          {/* exhaust pipe */}
          <path d="M52 66H18c-4 0-6 -1-7 -3" stroke="#9aa1ab" strokeWidth="5" strokeLinecap="round" fill="none" />
          {/* rear frame + mudguard */}
          <path d="M14 58c4 -8 14 -11 24 -9l10 10H30z" fill="#b3261e" />
          {/* engine */}
          <rect x="44" y="55" width="26" height="14" rx="4" fill="#3a3f4a" />
          <path d="M48 60h18M48 64h18" stroke="#22262d" strokeWidth="1.6" />
          {/* front fork */}
          <path d="M80 38l12 33" stroke="#9aa1ab" strokeWidth="4.5" strokeLinecap="round" />
          {/* body + fuel tank */}
          <path d="M34 50c2 -6 10 -8 22 -8h14c7 0 12 -4 16 -6l4 10c-4 6 -12 10 -22 10H38z" fill="#d63a2a" />
          <path d="M60 42c4 -5 12 -6 20 -4l-2 8H62z" fill="#f5b800" />
          {/* seat */}
          <path d="M34 47c3 -4 10 -5 22 -4l-2 5H35z" fill="#16120f" />
          {/* handlebar + headlight */}
          <path d="M79 37l-5 -7h-4" stroke="#16120f" strokeWidth="3" strokeLinecap="round" fill="none" />
          <path d="M88 38c5 -1 9 2 9 6s-4 6 -8 5z" fill="#ffe27a" />
        </g>
        <path className="headlight-beam" d="M97 42l20 -6v16z" fill="#ffe27a" />

        {/* ---- rider ---- */}
        <g filter="url(#rider-outline)">
          {/* backpack */}
          <rect x="33" y="22" width="11" height="17" rx="4" fill="#c4532d" transform="rotate(-14 38 30)" />
          {/* leg: thigh to knee, shin to foot peg */}
          <path d="M44 44l18 2" stroke="#25324a" strokeWidth="8" strokeLinecap="round" />
          <path d="M62 46l-3 12" stroke="#25324a" strokeWidth="7" strokeLinecap="round" />
          <path d="M55 58h10c3 0 4 2 4 4H55z" fill="#f4f1ea" />
          <rect x="56" y="54" width="6" height="4" fill="#ffc20e" />
          {/* torso, leaning forward */}
          <path d="M40 46l6 -22c1 -4 6 -6 10 -4l5 3 -6 25z" fill="#f4f1ea" />
          {/* arm to the handlebar */}
          <path d="M55 26l12 8 6 -2" stroke="#e0d6c2" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" fill="none" />
          <circle cx="74" cy="31" r="3.2" fill="#f2c9a5" />
          {/* head + helmet */}
          <circle cx="60" cy="13" r="9" fill="#f2c9a5" />
          <path d="M50 13c0 -8 5 -12 11 -12s10 4 10 10c-6 -1 -12 -1 -21 2z" fill="#f5b800" />
          <path d="M52 8c3 -3 8 -4 12 -3" stroke="#fff3c4" strokeWidth="1.6" fill="none" strokeLinecap="round" />
        </g>
        {/* face: glasses + smile */}
        <rect x="61" y="11" width="7" height="5" rx="1.8" fill="#fff" fillOpacity="0.25" stroke="#1a1410" strokeWidth="1.3" />
        <circle cx="65.5" cy="13.5" r="1.1" fill="#1a1410" />
        <path d="M62 18.5q3 2 6 0" stroke="#5a2418" strokeWidth="1.3" fill="none" strokeLinecap="round" />
      </g>
    </svg>
  );
}

export function Journey({ items }: { items: Job[] }) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const walkerRef = useRef<HTMLDivElement>(null);
  const motion = useRef<BikeMotion>({ dx: 1, dy: 0, dist: 0, moving: false, wide: true });
  const n = items.length;
  // Hide the flat fallback bike once the 3D one is on screen.
  const on3DReady = useCallback(() => {
    if (walkerRef.current) walkerRef.current.dataset.bike3d = "1";
  }, []);

  useEffect(() => {
    const wrap = wrapRef.current;
    const walker = walkerRef.current;
    if (!wrap || !walker) return;
    const mq = window.matchMedia("(min-width: 768px)");
    let frame = 0;
    let idle: ReturnType<typeof setTimeout> | undefined;
    let last = -1;

    const place = () => {
      const r = wrap.getBoundingClientRect();
      const p = Math.min(1, Math.max(0, (window.innerHeight * 0.55 - r.top) / r.height));
      const wide = mq.matches;
      const x = (roadX(p, n, wide) / 100) * r.width;
      const y = p * r.height;
      const ahead = roadX(Math.min(1, p + 0.002), n, wide) - roadX(p, n, wide);
      walker.style.transform = `translate(${x}px, ${y}px)`;
      // On mobile the road only wiggles, so keep facing the cards (right).
      walker.dataset.facing = wide && ahead < -0.001 ? "left" : "right";
      // Hand the road's heading (in screen pixels) and the distance ridden to
      // the 3D bike, which turns and spins its wheels to match.
      {
        const e = 0.004;
        const p0 = Math.min(p, 1 - e);
        const m = motion.current;
        m.dx = ((roadX(p0 + e, n, wide) - roadX(p0, n, wide)) / 100) * r.width;
        m.dy = e * r.height;
        m.wide = wide;
        if (last >= 0) m.dist += Math.abs(p - last) * r.height;
      }
      if (last >= 0 && Math.abs(p - last) > 0.0005) {
        walker.dataset.walking = "1";
        motion.current.moving = true;
        clearTimeout(idle);
        idle = setTimeout(() => {
          walker.dataset.walking = "0";
          motion.current.moving = false;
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
      {/* the road */}
      <svg className="absolute inset-0 h-full w-full overflow-visible" viewBox="0 0 100 1000" preserveAspectRatio="none" aria-hidden="true">
        {[true, false].map((wide) => (
          <g key={String(wide)} className={wide ? "hidden md:inline" : "md:hidden"}>
            <path d={roadPath(n, wide)} fill="none" strokeWidth="66" strokeLinecap="round" vectorEffect="non-scaling-stroke" style={{ stroke: "var(--fg)" }} opacity="0.06" transform="translate(0 8)" />
            <path d={roadPath(n, wide)} fill="none" strokeWidth="58" strokeLinecap="round" vectorEffect="non-scaling-stroke" style={{ stroke: "var(--road-edge)" }} />
            <path d={roadPath(n, wide)} fill="none" strokeWidth="54" strokeLinecap="round" vectorEffect="non-scaling-stroke" style={{ stroke: "var(--road)" }} />
            <path d={roadPath(n, wide)} fill="none" strokeWidth="2.5" strokeDasharray="16 14" vectorEffect="non-scaling-stroke" style={{ stroke: "var(--accent)" }} />
          </g>
        ))}
      </svg>

      {/* milestones */}
      <ol className="relative">
        {items.map((job, i) => {
          const cardRight = i % 2 === 0; // road bulges left on even rows
          return (
            <li key={job.role + job.period} className="relative flex min-h-[260px] items-center py-8 pl-[20%] md:min-h-[var(--row)] md:pl-0">
              {/* pin on the road at the bend */}
              <span
                className="absolute top-1/2 z-10 hidden -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full bg-accent font-mono text-sm font-semibold text-accent-ink shadow-[0_0_0_4px_var(--bg-alt),0_0_0_5px_var(--line-strong)] md:grid md:size-10"
                style={{ left: cardRight ? "20%" : "80%" }}
              >
                {String(i + 1).padStart(2, "0")}
              </span>
              <article className={`journey-card card w-full p-6 transition-transform duration-300 hover:-translate-y-0.5 md:w-[44%] ${cardRight ? "md:ml-auto" : ""}`}>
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

      {/* the rider on his motorbike */}
      <div
        ref={walkerRef}
        data-walking="0"
        data-facing="right"
        className="walker pointer-events-none absolute left-0 top-0 z-20 will-change-transform"
        aria-hidden="true"
      >
        <div className="walker-inner -ml-[36px] -mt-[52px] w-[72px] md:-ml-[56px] md:-mt-[80px] md:w-[112px]">
          <Rider />
        </div>
        <Bike3D motion={motion} onReady={on3DReady} />
      </div>
    </div>
  );
}
