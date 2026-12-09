"use client";

import { useRef, type ElementType, type ReactNode } from "react";

import { gsap, SplitText, useGSAP } from "@/lib/gsap";

type RevealProps = {
  as?: ElementType;
  children: ReactNode;
  className?: string;
  /** Seconds after entering view. */
  delay?: number;
  /** ScrollTrigger start position. */
  start?: string;
  id?: string;
};

/**
 * Masked line reveal for headings and short editorial text: each line rises
 * out of its own clip as it scrolls into view. Lines re-split on resize.
 * Reduced motion: rendered as-is.
 */
export function Reveal({ as: Tag = "div", children, className, delay = 0, start = "top 85%", id }: RevealProps) {
  const ref = useRef<HTMLElement>(null);

  useGSAP(
    () => {
      const el = ref.current;
      if (!el || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
      SplitText.create(el, {
        type: "lines",
        mask: "lines",
        linesClass: "reveal-line",
        autoSplit: true,
        onSplit(self) {
          return gsap.from(self.lines, {
            yPercent: 115,
            duration: 1.4,
            ease: "expo.out",
            stagger: 0.09,
            delay,
            scrollTrigger: { trigger: el, start, once: true },
          });
        },
      });
    },
    { scope: ref },
  );

  return (
    <Tag ref={ref} className={className} id={id}>
      {children}
    </Tag>
  );
}
