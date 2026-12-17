"use client";

import dynamic from "next/dynamic";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";

import { useExperience } from "@/components/experience/experience-provider";
import { constellation } from "@/content/constellation";
import { cn } from "@/lib/cn";

import { ConstellationSvg } from "./constellation-svg";

const ConstellationCanvas = dynamic(() => import("./constellation-canvas"), { ssr: false });

/**
 * The skill constellation, in 3D where the device can afford it (loaded only
 * as the section approaches) and as an SVG drawing otherwise.
 */
export function Constellation({ className }: { className?: string }) {
  const { tier, reducedMotion } = useExperience();
  const box = useRef<HTMLDivElement>(null);
  const labels = useRef<HTMLDivElement>(null);
  const [near, setNear] = useState(false);
  const [visible, setVisible] = useState(false);
  const [failed, setFailed] = useState(false);
  // One WebGL context on a phone: the Lattice Core. The constellation stays the
  // SVG drawing below the `md` breakpoint. Desktop (and the tablet layout) is unchanged.
  const narrow = useSyncExternalStore(
    (onChange) => {
      const query = window.matchMedia("(max-width: 767px)");
      query.addEventListener("change", onChange);
      return () => query.removeEventListener("change", onChange);
    },
    () => window.matchMedia("(max-width: 767px)").matches,
    () => false,
  );
  const use3D = tier !== "static" && !failed && !narrow;

  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const approach = new IntersectionObserver(([entry]) => entry.isIntersecting && setNear(true), { rootMargin: "60% 0px" });
    const onScreen = new IntersectionObserver(([entry]) => setVisible(entry.isIntersecting));
    approach.observe(el);
    onScreen.observe(el);
    return () => {
      approach.disconnect();
      onScreen.disconnect();
    };
  }, []);

  return (
    <div ref={box} className={cn("relative", className)}>
      {use3D ? (
        <>
          {near && (
            <div className="absolute inset-0 motion-safe:animate-stage-in">
              <ConstellationCanvas visible={visible} reducedMotion={reducedMotion} labels={labels} onFail={() => setFailed(true)} />
            </div>
          )}
          <div ref={labels} aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden">
            {constellation.nodes.map((n) => (
              <span
                key={n.id}
                data-node-label={n.id}
                className="absolute top-0 left-0 opacity-0 transition-opacity duration-300 will-change-transform"
              >
                <span
                  className={cn(
                    "block -translate-x-1/2 translate-y-3 whitespace-nowrap",
                    n.kind === "group" && "eyebrow text-fg",
                    n.kind === "project" && "text-caption text-fg",
                    n.kind === "skill" && "font-mono text-micro text-fg-muted",
                  )}
                >
                  {n.label}
                </span>
              </span>
            ))}
          </div>
        </>
      ) : (
        <ConstellationSvg />
      )}
    </div>
  );
}
