"use client";

import { useRef, type CSSProperties } from "react";

import { HeroAsk } from "@/components/ask/hero-ask";
import { useChapter } from "@/components/experience/chapter";
import { requestStageRender, setSceneVisible, stageState, whenStageReady } from "@/components/stage/stage-store";
import { chapterNumber, chapterTotal, site } from "@/config/site";
import { role } from "@/content/profile";
import { cn } from "@/lib/cn";
import { gsap, ScrollTrigger, SplitText, useGSAP } from "@/lib/gsap";

/** The entrance plays once per visit; returning to the page shows the settled state. */
let introPlayed = false;

/**
 * 01 — Opening.
 * A tall section whose content stays pinned (CSS sticky) while scroll opens
 * the Lattice Core. The entrance is choreographed against the 3D stage:
 * light → sculpture → camera settles → headline → support → the chat composer.
 */
export function HeroSection() {
  const section = useRef<HTMLElement>(null);
  useChapter(section, "opening");

  useGSAP(
    () => {
      const el = section.current;
      if (!el) return;
      const q = gsap.utils.selector(el);
      const [title] = q("[data-hero-title]") as HTMLElement[];
      const [content] = q("[data-hero-content]") as HTMLElement[];

      ScrollTrigger.create({
        trigger: el,
        start: "top top",
        end: "bottom bottom",
        onUpdate: (self) => {
          stageState.heroProgress = self.progress;
          requestStageRender();
        },
      });
      ScrollTrigger.create({
        trigger: el,
        start: "top bottom",
        end: "bottom top",
        onToggle: (self) => setSceneVisible("hero", self.isActive),
      });

      const mm = gsap.matchMedia();
      let cancelWait = () => {};

      mm.add({ reduce: "(prefers-reduced-motion: reduce)", desktop: "(min-width: 1024px)" }, (context) => {
        const revealed = q("[data-reveal]");
        if (context.conditions?.reduce) {
          gsap.set(revealed, { visibility: "visible" });
          return;
        }

        // Exit: as the core opens, the composition recedes into depth.
        // Phones scroll naturally, so the type stays put.
        if (context.conditions?.desktop) {
          gsap
            .timeline({ scrollTrigger: { trigger: el, start: "top top", end: "bottom bottom", scrub: true } })
            .to(content, { yPercent: -14, autoAlpha: 0.08, ease: "none", duration: 0.55 }, 0.45)
            .to(q("[data-hero-field]"), { autoAlpha: 0, ease: "none", duration: 0.4 }, 0.4);
        }

        const intro = () => {
          gsap.set(revealed, { visibility: "visible" });
          const first = !introPlayed;
          introPlayed = true;
          const at = (seconds: number) => (first ? seconds : 0);

          SplitText.create(title, {
            type: "lines,words,chars",
            mask: "lines",
            linesClass: "hero-line",
            aria: "auto",
            autoSplit: true,
            onSplit(self) {
              // Gradient text must live on the moving characters, not their wrapper.
              const silver = title.querySelector("[data-silver]");
              silver?.classList.remove("text-silver");
              self.chars.forEach((c) => c.closest("[data-silver]") && c.classList.add("text-silver"));
              return gsap.from(self.chars, {
                yPercent: 120,
                rotate: 4,
                duration: first ? 1.8 : 0.9,
                ease: "expo.out",
                stagger: 0.028,
                delay: at(1.35),
              });
            },
            onRevert() {
              title.querySelector("[data-silver]")?.classList.add("text-silver");
            },
          });

          gsap.from(q("[data-hero-role]"), { autoAlpha: 0, y: 10, duration: 1.2, ease: "expo.out", delay: at(1.1) });
          gsap.from(q("[data-hero-line]"), {
            yPercent: 110,
            duration: 1.3,
            ease: "expo.out",
            stagger: 0.1,
            delay: at(2.15),
          });
          gsap.from(q("[data-hero-cta]"), { autoAlpha: 0, y: 16, duration: 1.3, ease: "expo.out", delay: at(2.6) });
          gsap.from(q("[data-hero-meta]"), { autoAlpha: 0, duration: 1.4, ease: "power2.out", stagger: 0.1, delay: at(2.8) });
        };

        cancelWait = introPlayed ? (intro(), () => {}) : whenStageReady(() => context.add(intro), 2000);
      });

      return () => {
        cancelWait();
        mm.revert();
      };
    },
    { scope: section },
  );

  return (
    <section ref={section} id="opening" aria-label="Opening" className="relative h-[230svh] max-lg:h-auto">
      <div className="pin-screen px-gutter sticky top-0 isolate flex h-svh flex-col justify-between pt-[calc(var(--header-height)+0.25rem)] pb-6 max-lg:relative max-lg:h-auto max-lg:min-h-svh max-lg:justify-start max-lg:gap-0 max-lg:pb-10 wide:pb-5">
        <HeroField />
        <div data-reveal data-hero-meta className="flex items-baseline justify-between border-t border-line pt-4">
          <p className="eyebrow">
            <span className="numeric text-accent">{chapterNumber("opening")}</span>
            <span className="mx-2 text-fg-subtle">—</span>Opening
          </p>
          <p className="eyebrow numeric">
            {chapterNumber("opening")} / {chapterTotal}
          </p>
        </div>

        {/* A sized seat for the sculpture on small screens. Display:none from 1024px up, so the desktop flex layout is unchanged. */}
        <div data-hero-stage-slot aria-hidden className="hidden w-full shrink-0 max-lg:mt-3 max-lg:block max-lg:h-[min(22svh,11.5rem)]" />

        <div data-hero-content className="flex flex-col gap-6 max-lg:mt-6 max-lg:gap-5 wide:gap-7">
          <div className="space-y-4">
            <p data-reveal data-hero-role className="eyebrow flex flex-wrap gap-x-3 gap-y-1 text-fg-muted max-sm:flex-col max-sm:items-start max-sm:gap-y-2">
              <span className="text-fg">{role.title}</span>
              {role.focus.map((f) => (
                <span key={f} className="flex items-center gap-3">
                  <span aria-hidden className="size-1 rounded-full bg-accent/70" />
                  {f}
                </span>
              ))}
            </p>
            <h1 data-reveal data-hero-title className="text-display max-w-[13ch] font-medium tracking-tighter">
              <span data-silver className="text-silver">
                {site.hero.headline.lead}{" "}
              </span>
              <span className="font-serif font-normal tracking-tight text-fg italic">{site.hero.headline.accent}</span>
            </h1>
          </div>

          <div className="flex flex-col gap-6 wide:flex-row wide:items-end wide:justify-between">
            <div className="flex flex-col gap-7">
              <div data-reveal className="max-w-[34ch] text-lead leading-snug text-fg-muted">
                {site.hero.supporting.map((line) => (
                  <span key={line} className="block overflow-hidden">
                    <span data-hero-line className="block">
                      {line}
                    </span>
                  </span>
                ))}
              </div>
              {/* Wide: the cue sits under the support, leaving the corner beside the sculpture to the chat. */}
              <ScrollCue className="hidden wide:flex" />
            </div>

            <div className="flex flex-col items-end gap-5 wide:w-[min(36rem,50%)] wide:shrink-0">
              <HeroAsk />
              <ScrollCue className="flex wide:hidden" />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

/** "Scroll" with a travelling line. The caller sets its display (it moves between layouts). */
function ScrollCue({ className }: { className: string }) {
  return (
    <div data-reveal data-hero-meta aria-hidden className={cn("items-center gap-4", className)}>
      <span className="eyebrow">Scroll</span>
      <span className="relative h-px w-14 overflow-hidden bg-line">
        <span className="absolute inset-0 animate-scroll-cue bg-fg-muted" />
      </span>
    </div>
  );
}

/** Grid rows/columns (28px apart, dots at their centres) used by the pulses and nodes. */
const at = (k: number) => `${14 + 28 * k}px`;
const PULSES = [
  { row: 5, dur: 11, delay: 0 },
  { row: 9, dur: 14, delay: 4.5 },
  { row: 14, dur: 10, delay: 2 },
  { row: 19, dur: 13, delay: 7 },
  { row: 24, dur: 12, delay: 9.5 },
];
const COLUMNS = [
  { col: 7, dur: 12, delay: 3 },
  { col: 16, dur: 15, delay: 8 },
];
const NODES = [
  [6, 5, 0],
  [12, 9, 2.4],
  [3, 14, 4.1],
  [17, 19, 1.3],
  [9, 24, 5.6],
] as const;

/**
 * 01 backdrop: a faint dot grid with a slow drift of light and data-like pulses
 * travelling its rows and columns. Pure CSS (see .hero-field in base.css), wide
 * layouts only, behind the type.
 */
function HeroField() {
  return (
    <div aria-hidden data-hero-field className="hero-field -z-10 hidden wide:block max-lg:block">
      <div className="hero-field-dots" />
      <div className="hero-field-glow" />
      {PULSES.map((p) => (
        <span key={p.row} className="hero-field-pulse" style={{ top: at(p.row), "--dur": `${p.dur}s`, "--delay": `${p.delay}s` } as CSSProperties} />
      ))}
      {COLUMNS.map((c) => (
        <span key={c.col} data-axis="y" className="hero-field-pulse" style={{ left: at(c.col), "--dur": `${c.dur}s`, "--delay": `${c.delay}s` } as CSSProperties} />
      ))}
      {NODES.map(([col, row, delay]) => (
        <span key={`${col}-${row}`} className="hero-field-node" style={{ left: at(col), top: at(row), "--delay": `${delay}s` } as CSSProperties} />
      ))}
    </div>
  );
}
