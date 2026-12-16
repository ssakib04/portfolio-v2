"use client";

import { useEffect, useRef, useState, type RefObject } from "react";

import { openAsk, preloadAsk, SUGGESTIONS } from "@/components/ask/ask-store";
import { useExperience } from "@/components/experience/experience-provider";
import { heroSculptureCircle } from "@/components/stage/stage-config";
import { Arrow } from "@/components/ui/roll-text";
import { cn } from "@/lib/cn";

const TYPE_MS = 46;
const DELETE_MS = 20;
const HOLD_MS = 1900;
const GAP_MS = 380;

/**
 * Types and erases the example questions, one after another, while `running`.
 * Returns the text currently "typed".
 */
function useTypedExamples(running: boolean) {
  const [text, setText] = useState("");
  useEffect(() => {
    if (!running) return;
    let item = 0;
    let length = 0;
    let deleting = false;
    let timer: ReturnType<typeof setTimeout>;
    const step = () => {
      const full = SUGGESTIONS[item];
      if (!deleting) {
        length++;
        setText(full.slice(0, length));
        if (length === full.length) {
          deleting = true;
          timer = setTimeout(step, HOLD_MS);
          return;
        }
        timer = setTimeout(step, TYPE_MS);
      } else {
        length--;
        setText(full.slice(0, length));
        if (length === 0) {
          deleting = false;
          item = (item + 1) % SUGGESTIONS.length;
          timer = setTimeout(step, GAP_MS);
          return;
        }
        timer = setTimeout(step, DELETE_MS);
      }
    };
    timer = setTimeout(step, 900);
    return () => clearTimeout(timer);
  }, [running]);
  return text;
}

/**
 * Space kept between the composer and the sculpture's silhouette (the silhouette is an outer
 * bound: the lattice's edges are chords inside it), and the narrowest the composer may get.
 * Near the bottom of the circle a little height buys a lot of width, so the gaps differ.
 */
const GAP_Y = 6;
const GAP_X = 12;
const MIN_WIDTH = 288;

/**
 * On wide viewports the sculpture stands to the right of centre and its lower
 * edge reaches down beside the composer. Returns the widest the composer can be
 * while its top-left corner stays clear of that circle (null: no limit).
 * Measured from the composer's column, which the intro animation never moves.
 */
function useSculptureClearWidth(root: RefObject<HTMLElement | null>, form: RefObject<HTMLElement | null>) {
  const [maxWidth, setMaxWidth] = useState<number | null>(null);
  useEffect(() => {
    const measure = () => {
      const col = root.current?.parentElement;
      const box = form.current;
      const circle = heroSculptureCircle(window.innerWidth, window.innerHeight);
      if (!col || !box || !circle) return setMaxWidth(null);
      const rect = col.getBoundingClientRect();
      const top = rect.bottom - box.offsetHeight - GAP_Y;
      const dy = top - circle.cy;
      if (dy >= circle.r) return setMaxWidth(null);
      // The circle's right-hand edge at the composer's top.
      const edge = circle.cx + Math.sqrt(circle.r ** 2 - Math.max(dy, 0) ** 2);
      setMaxWidth(Math.max(MIN_WIDTH, Math.floor(rect.right - edge - GAP_X)));
    };
    const frame = requestAnimationFrame(measure);
    window.addEventListener("resize", measure);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("resize", measure);
    };
  }, [root, form]);
  return maxWidth;
}

/**
 * The hero's chat composer: a real input that opens the "Ask" panel and sends
 * what was typed. While empty and idle it types example questions, so it reads
 * as a chat at a glance. One row, sized to sit beside the sculpture, never on it.
 */
export function HeroAsk({ className }: { className?: string }) {
  const { reducedMotion } = useExperience();
  const root = useRef<HTMLDivElement>(null);
  const form = useRef<HTMLFormElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const [value, setValue] = useState("");
  const [focused, setFocused] = useState(false);
  const [onScreen, setOnScreen] = useState(false);

  // Only animate while the composer is actually visible.
  useEffect(() => {
    const el = form.current;
    if (!el) return;
    const observer = new IntersectionObserver(([entry]) => setOnScreen(entry.isIntersecting));
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const maxWidth = useSculptureClearWidth(root, form);
  const showExamples = !reducedMotion && !focused && !value;
  const typed = useTypedExamples(showExamples && onScreen);

  return (
    <div ref={root} data-reveal data-hero-cta className={cn("w-full", className)} style={maxWidth ? { maxWidth } : undefined}>
      <form
        ref={form}
        role="search"
        aria-label="Ask about Kaji's work"
        aria-describedby="hero-ask-note"
        onSubmit={(event) => {
          event.preventDefault();
          openAsk(input.current, value);
          setValue("");
        }}
        className="group/ask relative flex h-14 items-center gap-3 rounded-[18px] border border-line-strong bg-surface/70 pr-2 pl-4 shadow-[0_24px_70px_-28px_rgb(0_0_0/0.9)] backdrop-blur-xl transition-[border-color,box-shadow] duration-500 ease-out-expo hover:border-fg/25 focus-within:border-fg/35 focus-within:shadow-[0_24px_70px_-28px_rgb(0_0_0/0.9),0_0_0_4px_rgb(130_157_255/0.08)] max-lg:gap-2 max-lg:pl-3"
      >
        {/* A hairline of light along the top edge. */}
        <span aria-hidden className="pointer-events-none absolute inset-x-8 -top-px h-px bg-linear-to-r from-transparent via-accent/70 to-transparent" />
        <span id="hero-ask-note" className="sr-only">
          An AI chat that answers questions about Kaji from this site only.
        </span>

        {/* The tag that says what this is. It is also the input's visible label. */}
        <label
          htmlFor="hero-ask"
          className="eyebrow flex shrink-0 cursor-text items-center gap-2 rounded-full border border-line bg-fg/[0.04] px-2.5 py-1 text-fg max-lg:gap-1.5 max-lg:px-2"
        >
          <span aria-hidden className="relative flex size-1.5">
            <span className="ask-ping absolute inset-0 rounded-full bg-accent" />
            <span className="relative size-1.5 rounded-full bg-accent" />
          </span>
          AI chat
        </label>

        <span className="relative flex h-full min-w-0 flex-1 items-center">
          <input
            ref={input}
            id="hero-ask"
            type="text"
            name="question"
            autoComplete="off"
            enterKeyHint="send"
            maxLength={500}
            value={value}
            onChange={(event) => setValue(event.target.value)}
            onFocus={() => {
              setFocused(true);
              preloadAsk();
            }}
            onBlur={() => setFocused(false)}
            onPointerEnter={preloadAsk}
            placeholder="Ask about my work…"
            className={cn(
              "h-full w-full min-w-0 bg-transparent text-body text-fg outline-none placeholder:text-fg-subtle",
              showExamples && "placeholder:text-transparent",
            )}
          />
          {showExamples && (
            <span aria-hidden className="pointer-events-none absolute inset-0 flex items-center text-body text-fg-muted">
              <span className="truncate">{typed}</span>
              <span className="ml-px h-[1.15em] w-px shrink-0 animate-caret bg-accent" />
            </span>
          )}
        </span>

        <button
          type="submit"
          aria-label="Send question"
          onPointerEnter={preloadAsk}
          className="flex size-10 shrink-0 items-center justify-center rounded-full bg-fg text-bg transition-transform duration-500 ease-out-expo hover:scale-105 focus-visible:scale-105 max-lg:size-11"
        >
          <Arrow direction="up" className="size-4" />
        </button>
      </form>
    </div>
  );
}
