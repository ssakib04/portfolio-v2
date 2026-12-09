"use client";

import { useLayoutEffect, useRef, useState, useSyncExternalStore } from "react";

import { getStageFlags, setCurtain } from "@/components/stage/stage-store";
import { site } from "@/config/site";
import { gsap } from "@/lib/gsap";

import { useExperience } from "./experience-provider";

const noop = () => () => {};

/** Whether this render is a client-only render (true) or hydration (false). */
function useIsClientRender() {
  return useSyncExternalStore(
    noop,
    () => true,
    () => false,
  );
}

/**
 * The opening prologue, shown once per page load of the homepage: a counter
 * that follows real progress (typefaces, then the stage's first frame), then a
 * wipe that hands the frame to the sculpture's entrance.
 *
 * It exists only in the server-rendered HTML, so client-side navigations back
 * to the homepage never see it. Without scripting, or with reduced motion, it
 * is never visible (see `.prologue` in base.css).
 */
export function Prologue() {
  const clientRender = useIsClientRender();
  const [show, setShow] = useState(() => !clientRender);
  const root = useRef<HTMLDivElement>(null);
  const counter = useRef<HTMLSpanElement>(null);
  const bar = useRef<HTMLSpanElement>(null);
  const { reducedMotion } = useExperience();
  const visible = show && !reducedMotion;

  useLayoutEffect(() => {
    const el = root.current;
    if (!visible || !el) return;
    setCurtain(true);

    const started = performance.now();
    const minimum = 900;
    const maximum = 2000;
    let fontsReady = false;
    let finished = false;
    let shown = 0;
    void document.fonts?.ready.then(() => (fontsReady = true));

    const render = () => {
      const value = Math.round(shown * 100);
      if (counter.current) counter.current.textContent = String(value).padStart(3, "0");
      if (bar.current) bar.current.style.scale = `${shown} 1`;
    };

    const exit = () => {
      finished = true;
      gsap.ticker.remove(tick);
      shown = 1;
      render();
      gsap
        .timeline({
          onComplete: () => {
            setShow(false);
          },
        })
        .to(el.querySelectorAll("[data-prologue-rise]"), { yPercent: -110, duration: 0.7, ease: "power3.in", stagger: 0.05 }, 0.15)
        .add(() => setCurtain(false), 0.55)
        .fromTo(el, { clipPath: "inset(0% 0% 0% 0%)" }, { clipPath: "inset(0% 0% 100% 0%)", duration: 1.05, ease: "expo.inOut" }, 0.45);
    };

    const tick = () => {
      if (finished) return;
      const elapsed = performance.now() - started;
      const stageReady = getStageFlags().ready;
      // Real milestones set the ceiling; time only creeps toward it.
      const ceiling = stageReady && fontsReady ? 1 : fontsReady ? 0.86 : 0.42;
      const target = Math.min(ceiling, 0.12 + elapsed / maximum);
      shown += (target - shown) * 0.12;
      render();
      const done = (stageReady && fontsReady && elapsed > minimum && shown > 0.985) || elapsed > maximum;
      if (done) exit();
    };

    gsap.ticker.add(tick);
    return () => {
      gsap.ticker.remove(tick);
      if (!finished) setCurtain(false);
    };
  }, [visible]);

  if (!visible) return null;

  return (
    <div ref={root} aria-hidden className="prologue fixed inset-0 z-(--z-overlay) flex-col justify-between bg-bg px-gutter py-6 wide:py-8">
      <div className="flex items-baseline justify-between">
        <span className="block overflow-hidden pb-[0.06em]">
          <span data-prologue-rise className="eyebrow block text-fg">
            Kaji Sadman Sakib
          </span>
        </span>
        <span className="block overflow-hidden pb-[0.06em]">
          <span data-prologue-rise className="eyebrow block">
            Portfolio — {site.year}
          </span>
        </span>
      </div>

      <span className="relative block h-px w-full overflow-hidden bg-line">
        <span ref={bar} className="absolute inset-0 origin-left bg-fg-muted" style={{ scale: "0 1" }} />
      </span>

      <div className="flex items-end justify-between gap-6">
        <span className="block overflow-hidden pb-[0.06em]">
          <span data-prologue-rise className="block font-serif text-title text-fg-muted italic">
            Curiosity into creation.
          </span>
        </span>
        <span className="block overflow-hidden pb-[0.06em]">
          <span
            data-prologue-rise
            ref={counter}
            className="numeric block font-mono text-[clamp(3.5rem,2rem+6vw,8rem)] leading-none font-light tracking-tighter text-fg"
          >
            000
          </span>
        </span>
      </div>
    </div>
  );
}
