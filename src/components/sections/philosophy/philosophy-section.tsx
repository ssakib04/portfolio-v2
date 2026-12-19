"use client";

import { useRef } from "react";

import { useChapter } from "@/components/experience/chapter";
import { Reveal } from "@/components/motion/reveal";
import { PRINCIPLE_WINDOWS, requestStageRender, setSceneVisible, stageState } from "@/components/stage/stage-store";
import { philosophy } from "@/content/profile";
import { gsap, ScrollTrigger, useGSAP } from "@/lib/gsap";

import { ChapterHeading } from "../chapter-heading";

const WINDOWS = PRINCIPLE_WINDOWS;

/**
 * 02 — Philosophy.
 * Three principles take the stage in turn while the opened sculpture drifts,
 * dimmed, behind them. Each principle's title rises out of a mask; the one
 * before it leaves upward, so the sequence reads as a single sentence.
 */
export function PhilosophySection() {
  const section = useRef<HTMLElement>(null);
  useChapter(section, "philosophy");

  useGSAP(
    () => {
      const el = section.current;
      if (!el) return;
      const q = gsap.utils.selector(el);

      ScrollTrigger.create({
        trigger: el,
        start: "top bottom",
        end: "bottom top",
        onToggle: (self) => setSceneVisible("philosophy", self.isActive),
      });
      ScrollTrigger.create({
        trigger: el,
        start: "top bottom",
        end: "bottom bottom",
        onUpdate: (self) => {
          stageState.philosophyProgress = self.progress;
          requestStageRender();
        },
      });

      // The sculpture acts out each principle over the same range as the text.
      ScrollTrigger.create({
        trigger: el,
        start: "top top",
        end: "bottom bottom",
        onUpdate: (self) => {
          stageState.principleProgress = self.progress;
          requestStageRender();
        },
      });

      const mm = gsap.matchMedia();
      // Phones read the principles as a vertical stack. The pinned scrub stays
      // on desktop, where the titles take the stage in turn.
      mm.add("(prefers-reduced-motion: no-preference) and (min-width: 1024px)", () => {
        const principles = q("[data-principle]");
        const ticks = q("[data-tick]");
        const tl = gsap.timeline({
          defaults: { ease: "none" },
          scrollTrigger: { trigger: el, start: "top top", end: "bottom bottom", scrub: 0.6 },
        });

        principles.forEach((principle, i) => {
          const [from, to] = WINDOWS[i];
          const title = principle.querySelector("[data-principle-title]");
          const body = principle.querySelector("[data-principle-body]");
          const numeral = principle.querySelector("[data-principle-numeral]");
          const index = principle.querySelector("[data-principle-index]");
          const enter = 0.1;

          tl.fromTo(title, { yPercent: 110 }, { yPercent: 0, duration: enter, ease: "power3.out" }, from)
            .fromTo([index, body], { autoAlpha: 0, y: 24 }, { autoAlpha: 1, y: 0, duration: enter }, from + enter * 0.4)
            .fromTo(numeral, { autoAlpha: 0, yPercent: 18 }, { autoAlpha: 1, yPercent: 0, duration: enter * 1.6 }, from)
            .to(ticks[i], { scaleX: 1, duration: to - from }, from);

          if (i < principles.length - 1) {
            const exit = to - 0.04;
            tl.to(title, { yPercent: -110, duration: 0.07, ease: "power3.in" }, exit)
              .to([index, body], { autoAlpha: 0, y: -16, duration: 0.05 }, exit)
              .to(numeral, { autoAlpha: 0, yPercent: -12, duration: 0.07 }, exit);
          }
        });
      });

      return () => mm.revert();
    },
    { scope: section },
  );

  return (
    <section
      ref={section}
      id="philosophy"
      aria-label="Philosophy"
      className="relative motion-safe:h-[380svh] max-lg:h-auto"
    >
      <div className="pin-screen px-gutter flex flex-col pt-[calc(var(--header-height)+0.25rem)] pb-10 motion-safe:sticky motion-safe:top-0 motion-safe:h-svh max-lg:static max-lg:h-auto max-lg:pb-(--section-space)">
        {/* Legibility scrim over the dimmed sculpture */}
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 -z-10 bg-linear-to-r from-bg/80 via-bg/35 to-transparent max-lg:hidden"
        />

        <ChapterHeading id="philosophy" label="Philosophy" note="Principles" />

        <Reveal as="p" className="mt-10 max-w-[30ch] font-serif text-title text-fg-muted italic max-lg:mt-8 wide:mt-14">
          {philosophy.statement}
        </Reveal>

        <div className="relative mt-12 flex-1 motion-reduce:space-y-20 max-lg:mt-10 max-lg:space-y-0 wide:mt-0">
          {philosophy.principles.map((principle) => (
            <article
              key={principle.numeral}
              data-principle
              className="flex flex-col justify-center gap-6 motion-safe:absolute motion-safe:inset-0 max-lg:relative max-lg:inset-auto max-lg:justify-start max-lg:gap-4 max-lg:border-t max-lg:border-line max-lg:py-10 wide:gap-8"
            >
              <span
                data-principle-numeral
                aria-hidden
                className="pointer-events-none absolute -top-4 right-0 font-serif text-[clamp(7rem,22vw,19rem)] leading-none text-fg/[0.045] italic select-none motion-reduce:hidden max-lg:top-6 max-lg:text-[clamp(4.5rem,26vw,7.5rem)] wide:right-[8%]"
              >
                {principle.numeral}
              </span>
              <p data-principle-index className="eyebrow numeric text-accent">
                {principle.numeral}.
              </p>
              <div className="overflow-hidden pb-[0.08em] max-lg:overflow-visible max-lg:pb-0">
                <h3 data-principle-title className="text-display max-w-[14ch] text-fg">
                  {principle.title}
                </h3>
              </div>
              <p data-principle-body className="max-w-[40ch] text-lead text-fg-muted">
                {principle.body}
              </p>
            </article>
          ))}
        </div>

        <ol aria-hidden className="mt-8 grid grid-cols-3 gap-3 motion-reduce:hidden max-lg:hidden">
          {philosophy.principles.map((principle) => (
            <li key={principle.numeral} className="space-y-3">
              <span className="relative block h-px overflow-hidden bg-line">
                <span data-tick className="absolute inset-0 origin-left scale-x-0 bg-fg-muted" />
              </span>
              <span className="eyebrow block">{principle.title}</span>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
