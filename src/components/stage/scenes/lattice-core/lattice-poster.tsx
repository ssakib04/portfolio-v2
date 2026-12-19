import { useEffect, useMemo, useRef, type RefObject } from "react";

import { projectLattice, pulseSegment } from "./lattice-projection";

/**
 * On viewports under 1024px, seat the still inside the hero's reserved slot while
 * that slot is on screen, so the lattice sits above the type instead of on it.
 * At 1024px and up, inline styles stay unset and the wide/tall classes apply.
 */
function useHeroSlotPlacement(poster: RefObject<HTMLDivElement | null>) {
  useEffect(() => {
    const el = poster.current;
    if (!el) return;

    let frame = 0;
    const place = () => {
      if (window.innerWidth >= 1024) {
        el.style.removeProperty("visibility");
        el.style.removeProperty("top");
        el.style.removeProperty("left");
        el.style.removeProperty("width");
        return;
      }
      const slots = ["[data-hero-stage-slot]", "[data-contact-stage-slot]"]
        .map((selector) => document.querySelector(selector)?.getBoundingClientRect())
        .filter((rect): rect is DOMRect => !!rect && rect.height > 48 && rect.bottom > 72 && rect.top < window.innerHeight * 0.92);
      const rect = slots[0];
      if (!rect) {
        el.style.visibility = "hidden";
        el.style.removeProperty("top");
        el.style.removeProperty("left");
        el.style.removeProperty("width");
        return;
      }
      el.style.visibility = "visible";
      const size = Math.min(rect.width, rect.height, window.innerWidth - 28) * 0.94;
      el.style.top = `${rect.top + rect.height / 2}px`;
      el.style.left = `${rect.left + rect.width / 2}px`;
      el.style.width = `${size}px`;
    };

    const schedule = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(place);
    };

    schedule();
    const observer = new ResizeObserver(schedule);
    document.querySelectorAll("[data-hero-stage-slot], [data-contact-stage-slot]").forEach((slot) => observer.observe(slot));
    observer.observe(document.documentElement);
    window.addEventListener("resize", schedule);
    window.addEventListener("scroll", schedule, { passive: true });
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      window.removeEventListener("resize", schedule);
      window.removeEventListener("scroll", schedule);
    };
  }, [poster]);
}

export function LatticePoster() {
  const poster = useRef<HTMLDivElement>(null);
  const { back, front, pulses, nodes } = useMemo(() => projectLattice("lite"), []);
  useHeroSlotPlacement(poster);

  return (
    <div
      ref={poster}
      data-lattice-poster
      className="absolute top-[37%] left-1/2 aspect-square w-[min(94vw,60svh)] -translate-1/2 animate-stage-in wide:top-1/2 wide:left-[70%] wide:w-[min(81svh,53vw)]"
    >
      <svg viewBox="-2.5 -2.5 5 5" className="size-full overflow-visible">
        <defs>
          <radialGradient id="lattice-core-fill" cx="0.4" cy="0.36" r="0.75">
            <stop offset="0" stopColor="#2c323d" />
            <stop offset="0.45" stopColor="#151820" />
            <stop offset="1" stopColor="#08090c" />
          </radialGradient>
          <radialGradient id="lattice-core-spec">
            <stop offset="0" stopColor="#f4f6fa" stopOpacity="0.95" />
            <stop offset="0.35" stopColor="#dde1e8" stopOpacity="0.35" />
            <stop offset="1" stopColor="#dde1e8" stopOpacity="0" />
          </radialGradient>
          <linearGradient id="lattice-core-rim" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0.55" stopColor="#829dff" stopOpacity="0" />
            <stop offset="1" stopColor="#829dff" stopOpacity="0.55" />
          </linearGradient>
        </defs>

        <g stroke="#dde1e8" fill="none">
          {back.map((l, i) => (
            <line key={i} x1={l.a.x} y1={l.a.y} x2={l.b.x} y2={l.b.y} strokeOpacity={l.opacity} vectorEffect="non-scaling-stroke" />
          ))}
        </g>

        <circle r="1.12" fill="url(#lattice-core-fill)" />
        <ellipse cx="-0.36" cy="-0.5" rx="0.34" ry="0.15" transform="rotate(-28 -0.36 -0.5)" fill="url(#lattice-core-spec)" />
        <path d="M -0.78 0.62 A 1 1 0 0 0 0.62 0.78" fill="none" stroke="#dde1e8" strokeOpacity="0.14" strokeWidth="0.03" strokeLinecap="round" />
        <circle r="1.12" fill="none" stroke="url(#lattice-core-rim)" strokeWidth="0.012" />

        <g stroke="#dde1e8" fill="none">
          {front.map((l, i) => (
            <line key={i} x1={l.a.x} y1={l.a.y} x2={l.b.x} y2={l.b.y} strokeOpacity={l.opacity} vectorEffect="non-scaling-stroke" />
          ))}
        </g>

        <g stroke="#829dff" fill="none" strokeLinecap="round">
          {pulses.map((l, i) => {
            const { from, to } = pulseSegment(l);
            return <line key={i} x1={from.x} y1={from.y} x2={to.x} y2={to.y} strokeWidth="1.5" vectorEffect="non-scaling-stroke" />;
          })}
        </g>

        <g fill="#dde1e8">
          {nodes.map((n, i) => (
            <circle key={i} cx={n.x} cy={n.y} r="0.012" fillOpacity={n.opacity} />
          ))}
        </g>
      </svg>
    </div>
  );
}
