"use client";

import { motion, useMotionValueEvent, useReducedMotion, useScroll, useTransform } from "motion/react";
import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { WordReveal } from "@/components/Reveal";
import { useI18n } from "@/lib/i18n";
import { EASE_BROADCAST } from "@/lib/motion";

interface Size {
  w: number;
  h: number;
}

/** Crisp inline SVG shuttlecock icon (always rendered undistorted in CSS px). */
function ShuttlecockGlyph() {
  return (
    <svg width="34" height="34" viewBox="0 0 36 36" fill="none" aria-hidden="true">
      {/* Feathers pointing backward (-x), cork tip pointing forward (+x) along flight tangent */}
      <g>
        <path
          d="M23 18 L5 10 L7 15 L4 18 L7 21 L5 26 Z"
          fill="var(--color-fg)"
          fillOpacity="0.9"
          stroke="var(--color-bg)"
          strokeWidth="1"
          strokeLinejoin="round"
        />
        <path d="M19 16.5 L7 12.5" stroke="var(--color-bg)" strokeWidth="0.9" strokeOpacity="0.55" />
        <path d="M19 18 L6.5 18" stroke="var(--color-bg)" strokeWidth="0.9" strokeOpacity="0.55" />
        <path d="M19 19.5 L7 23.5" stroke="var(--color-bg)" strokeWidth="0.9" strokeOpacity="0.55" />
        {/* Band */}
        <path d="M21.5 14.5 C23.2 16.2 23.2 19.8 21.5 21.5" stroke="var(--color-volt)" strokeWidth="2.2" strokeLinecap="round" />
        {/* Cork */}
        <circle cx="25.5" cy="18" r="4.2" fill="var(--color-volt)" />
        <circle cx="26.8" cy="16.8" r="1.2" fill="var(--color-fg)" fillOpacity="0.45" />
      </g>
    </svg>
  );
}

/**
 * Hero + next-match wrapper containing the single page scroll sequence:
 * a shuttlecock glides along an SVG arc and lands on the next-match card.
 * Respects prefers-reduced-motion by rendering the static landed frame.
 */
export function ShuttleHero({ children }: { children: ReactNode }) {
  const containerRef = useRef<HTMLDivElement>(null);
  const pathRef = useRef<SVGPathElement>(null);
  const shuttleRef = useRef<HTMLDivElement>(null);
  const cardAnchorRef = useRef<HTMLDivElement>(null);

  const reduced = useReducedMotion();
  const { tr } = useI18n();
  const [box, setBox] = useState<Size>({ w: 0, h: 0 });
  const [anchorY, setAnchorY] = useState<number>(0);

  // Scroll progress across the hero + card block (roughly 1 to 1.5 viewports of scroll).
  const { scrollYProgress } = useScroll({
    target: containerRef,
    offset: ["start start", "end center"],
  });

  const yearY = useTransform(scrollYProgress, [0, 1], [0, -72]);
  const headlineY = useTransform(scrollYProgress, [0, 1], [0, -16]);
  const trailLength = useTransform(scrollYProgress, [0, 1], [0.18, 1]);
  const wakeRef0 = useRef<SVGCircleElement>(null);
  const wakeRef1 = useRef<SVGCircleElement>(null);
  const wakeRef2 = useRef<SVGCircleElement>(null);

  const measure = useCallback(() => {
    const el = containerRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const anchor = cardAnchorRef.current;
    const nextAnchorY = anchor ? anchor.getBoundingClientRect().top - rect.top : rect.height * 0.56;
    setBox({ w: Math.round(rect.width), h: Math.round(rect.height) });
    setAnchorY(Math.round(nextAnchorY));
  }, []);

  useEffect(() => {
    measure();
    const el = containerRef.current;
    if (!el || typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    window.addEventListener("resize", measure, { passive: true });
    return () => {
      ro.disconnect();
      window.removeEventListener("resize", measure);
    };
  }, [measure]);

  const placeShuttle = useCallback((progress: number) => {
    const path = pathRef.current;
    const shuttle = shuttleRef.current;
    if (!path || !shuttle) return;
    const len = path.getTotalLength();
    if (len <= 0) return;

    const p = Math.max(0, Math.min(1, progress));
    const at = p * len;
    const pt = path.getPointAtLength(at);
    const prev = path.getPointAtLength(Math.max(0, at - 2));
    const next = path.getPointAtLength(Math.min(len, at + 2));
    const deg = Math.atan2(next.y - prev.y, next.x - prev.x) * (180 / Math.PI);

    shuttle.style.transform = `translate3d(${pt.x - 17}px, ${pt.y - 17}px, 0) rotate(${deg}deg)`;

    const wakeRefs = [wakeRef0.current, wakeRef1.current, wakeRef2.current];
    const offsets = [0.055, 0.11, 0.165];
    const opacities = [0.55, 0.34, 0.18];
    wakeRefs.forEach((dot, i) => {
      if (!dot) return;
      const wp = p - offsets[i];
      if (wp <= 0 || reduced) {
        dot.style.opacity = "0";
        return;
      }
      const wpt = path.getPointAtLength(wp * len);
      dot.style.transform = `translate3d(${wpt.x}px, ${wpt.y}px, 0)`;
      dot.style.opacity = String(opacities[i]);
    });
  }, [reduced]);

  // Re-position whenever path geometry or reduced-motion state updates.
  useEffect(() => {
    if (box.w === 0) return;
    placeShuttle(reduced ? 1 : scrollYProgress.get());
  }, [box.w, box.h, anchorY, reduced, placeShuttle, scrollYProgress]);

  useMotionValueEvent(scrollYProgress, "change", (latest) => {
    if (!reduced) placeShuttle(latest);
  });

  // Compute an undistorted pixel-space arc from upper-left/mid-right hero to card top-right landing spot.
  const isCompact = box.w < 640;
  const startX = isCompact ? Math.round(box.w * 0.62) : Math.round(box.w * 0.42);
  const startY = isCompact ? 18 : 30;
  const endX = isCompact ? Math.round(box.w - 38) : Math.round(box.w - 58);
  const endY = Math.max(startY + 80, anchorY + 2);
  const ctrlX = isCompact ? Math.round(box.w * 1.04) : Math.round(box.w * 0.86);
  const ctrlY = Math.max(12, Math.round(startY + (endY - startY) * 0.06));
  const arcD = `M ${startX} ${startY} Q ${ctrlX} ${ctrlY} ${endX} ${endY}`;

  return (
    <div ref={containerRef} className="relative space-y-10 overflow-x-clip pb-2 sm:space-y-16">
      {/* Decorative SVG flight arc & shuttlecock (zero layout flow impact) */}
      {box.w > 0 && box.h > 0 && (
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 z-10 overflow-x-clip">
          <svg
            width={box.w}
            height={box.h}
            viewBox={`0 0 ${box.w} ${box.h}`}
            fill="none"
            className="absolute inset-0"
          >
            {/* Subtle guide track */}
            <path
              d={arcD}
              stroke="var(--color-fg)"
              strokeOpacity="0.1"
              strokeWidth="1.5"
              strokeDasharray="4 6"
            />
            {/* One-time subtle mount stroke-draw sheen */}
            <motion.path
              d={arcD}
              stroke="var(--color-volt)"
              strokeOpacity="0.24"
              strokeWidth="1.5"
              strokeLinecap="round"
              initial={{ pathLength: reduced ? 1 : 0 }}
              animate={{ pathLength: 1 }}
              transition={{ duration: reduced ? 0 : 0.9, ease: EASE_BROADCAST }}
            />
            {/* Subtle scroll-linked wake dots trailing the shuttlecock */}
            <circle ref={wakeRef0} cx="0" cy="0" r="2.6" fill="var(--color-volt)" style={{ opacity: 0 }} />
            <circle ref={wakeRef1} cx="0" cy="0" r="2.1" fill="var(--color-volt)" style={{ opacity: 0 }} />
            <circle ref={wakeRef2} cx="0" cy="0" r="1.6" fill="var(--color-volt)" style={{ opacity: 0 }} />
            {/* Scroll-linked flight trail */}
            <motion.path
              ref={pathRef}
              d={arcD}
              stroke="var(--color-volt)"
              strokeOpacity="0.65"
              strokeWidth="2"
              strokeLinecap="round"
              style={{ pathLength: reduced ? 1 : trailLength }}
            />
            {/* One-time soft landing pulse ring on mount */}
            <circle
              cx={endX}
              cy={endY}
              r="7"
              fill="none"
              stroke="var(--color-volt)"
              strokeWidth="1.5"
              className={reduced ? "opacity-0" : "landing-pulse"}
            />
            {/* Landing target ring on the next-match card */}
            <circle cx={endX} cy={endY} r="7" fill="var(--color-bg)" stroke="var(--color-volt)" strokeOpacity="0.55" strokeWidth="1.5" />
            <circle cx={endX} cy={endY} r="2.5" fill="var(--color-volt)" />
          </svg>

          {/* Undistorted shuttlecock positioned along path tangent via transform only */}
          <div
            ref={shuttleRef}
            data-shuttle-state={reduced ? "landed" : "flight"}
            className="absolute left-0 top-0 will-change-transform"
            style={{ width: 34, height: 34 }}
          >
            <ShuttlecockGlyph />
          </div>
        </div>
      )}

      {/* Hero headline */}
      <section className="relative pt-4 sm:pt-10">
        <motion.div
          aria-hidden
          style={{ y: reduced ? 0 : yearY }}
          className="num pointer-events-none absolute right-0 -top-4 select-none text-[8.5rem] text-white/[0.04] sm:-top-6 sm:text-[18rem]"
        >
          2026
        </motion.div>
        <motion.div style={{ y: reduced ? 0 : headlineY }} className="relative">
          <p className="eyebrow mb-2.5 text-volt sm:mb-3">{tr.hero.eyebrow}</p>
          <h1 className="relative text-4xl font-extrabold leading-[1.22] sm:text-6xl">
            <WordReveal key={`l1-${tr.hero.titleLine1}`} text={tr.hero.titleLine1} />
            <br />
            <WordReveal key={`l2-${tr.hero.titleLine2}`} text={tr.hero.titleLine2} className="text-volt" />
          </h1>
          <p className="relative mt-3.5 max-w-xl leading-[1.6] text-muted sm:mt-4">
            {tr.hero.subtitle}
          </p>
        </motion.div>
      </section>

      {/* Landing anchor directly at the top edge of the live/next-match card */}
      <div ref={cardAnchorRef} className="relative">
        {children}
      </div>
    </div>
  );
}
