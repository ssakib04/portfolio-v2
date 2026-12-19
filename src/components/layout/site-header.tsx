"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useCallback, useRef, useState } from "react";

import { useCurrentChapter } from "@/components/experience/chapter";
import { scrollToTarget } from "@/components/experience/smooth-scroll";
import { getStageFlags, whenStageReady } from "@/components/stage/stage-store";
import { RollText } from "@/components/ui/roll-text";
import { chapterNumber, chapters, navChapters, site } from "@/config/site";
import { cn } from "@/lib/cn";
import { gsap, useGSAP } from "@/lib/gsap";

import { AskLauncher } from "@/components/ask/ask-launcher";
import { clearPendingQuestion, closeAsk, loadAskPanel, openAsk, preloadAsk, useAsk } from "@/components/ask/ask-store";

import { MenuOverlay } from "./menu-overlay";

const AskPanel = dynamic(() => loadAskPanel().then((m) => m.AskPanel), {
  ssr: false,
});

/**
 * Persistent chrome: identity, a live chapter marker, discreet navigation.
 * A soft scrim keeps it legible over the 3D scene. On the homepage it joins
 * the entrance once the stage is ready.
 */
export function SiteHeader() {
  const pathname = usePathname();
  const isHome = pathname === "/";
  const chapter = useCurrentChapter();
  const [menuOpen, setMenuOpen] = useState(false);
  const header = useRef<HTMLElement>(null);
  const menuButton = useRef<HTMLButtonElement>(null);
  const closeMenu = useCallback(() => {
    setMenuOpen(false);
    menuButton.current?.focus();
  }, []);
  // The chat is opened from the hero composer or the floating launcher (see ask-store); the panel lives here.
  const ask = useAsk();

  const chapterLabel = isHome
    ? chapter && chapters.find((c) => c.id === chapter)
    : pathname.startsWith("/work/")
      ? { id: null, label: "Case study" }
      : null;

  useGSAP(
    () => {
      const items = header.current?.querySelectorAll("[data-header-item]");
      if (!items?.length) return;
      const reduce = window.matchMedia(
        "(prefers-reduced-motion: reduce)",
      ).matches;
      // Only the first arrival on the homepage waits for the stage.
      if (!isHome || reduce || getStageFlags().ready) {
        gsap.set(items, { autoAlpha: 1 });
        return;
      }
      gsap.set(items, { autoAlpha: 0, y: -8 });
      return whenStageReady(() => {
        gsap.to(items, {
          autoAlpha: 1,
          y: 0,
          duration: 1.2,
          ease: "expo.out",
          stagger: 0.07,
          delay: 2.1,
        });
      }, 2200);
    },
    { scope: header, dependencies: [] },
  );

  const hrefFor = (id: string) => (isHome ? `#${id}` : `/#${id}`);

  return (
    <>
      <header
        ref={header}
        className="px-gutter pointer-events-none fixed inset-x-0 top-0 z-(--z-chrome) flex h-(--header-height) items-center justify-between"
      >
        {/* Legibility scrim over the scene. On phones the fade is not enough: scrolling
            text shows through the name, so the bar itself is opaque below 1024px. */}
        <div
          aria-hidden
          className="absolute inset-x-0 top-0 -z-10 h-[165%] bg-linear-to-b from-bg via-bg/75 to-transparent max-lg:hidden"
        />
        <div
          aria-hidden
          className="absolute inset-x-0 top-0 -z-10 hidden h-full border-b border-line bg-bg/95 backdrop-blur-md max-lg:block"
        />

        <Link
          href="/"
          data-header-item
          data-reveal
          onClick={(event) => {
            if (!isHome) return;
            event.preventDefault();
            scrollToTarget(0);
          }}
          className="group pointer-events-auto font-display text-[0.9375rem] leading-snug font-semibold tracking-[-0.01em] text-fg max-lg:-my-3 max-lg:-ml-2 max-lg:py-3 max-lg:pl-2"
        >
          <RollText>{site.name}</RollText>
        </Link>

        <p
          data-header-item
          data-reveal
          aria-live="polite"
          className="eyebrow absolute left-[38%] hidden items-center gap-3 xl:flex"
        >
          {chapterLabel && (
            <>
              {chapterLabel.id && (
                <span className="numeric text-accent">
                  {chapterNumber(chapterLabel.id)}
                </span>
              )}
              <span
                key={chapterLabel.label}
                className="animate-chapter-in text-fg-muted"
              >
                {chapterLabel.label}
              </span>
            </>
          )}
        </p>

        <div className="pointer-events-auto flex items-center gap-6 max-lg:gap-4 md:gap-9">
          <nav aria-label="Primary" className="hidden lg:block">
            <ul className="flex items-center gap-7">
              {navChapters.map((item) => (
                <li key={item.id} data-header-item data-reveal>
                  <a
                    href={hrefFor(item.id)}
                    aria-current={
                      chapter === item.id && isHome ? "location" : undefined
                    }
                    className="group eyebrow relative flex items-center gap-2 text-fg-muted transition-colors duration-300 hover:text-fg aria-[current=location]:text-fg max-lg:-my-3 max-lg:py-3"
                  >
                    <span
                      aria-hidden
                      className="size-1 rounded-full bg-accent opacity-0 transition-opacity duration-300 group-aria-[current=location]:opacity-100"
                    />
                    <RollText>{item.label}</RollText>
                  </a>
                </li>
              ))}
            </ul>
          </nav>

          <button
            type="button"
            data-header-item
            data-reveal
            aria-expanded={ask.open}
            aria-controls="ask-panel"
            aria-label="Ask about my work"
            onPointerEnter={preloadAsk}
            onFocus={preloadAsk}
            onClick={(event) => openAsk(event.currentTarget)}
            className={cn(
              "eyebrow hidden min-h-11 items-center gap-2 text-fg max-lg:inline-flex",
              (ask.open || menuOpen) && "pointer-events-none opacity-0",
            )}
          >
            <span aria-hidden className="relative flex size-1.5">
              <span className="ask-ping absolute inset-0 rounded-full bg-accent" />
              <span className="relative size-1.5 rounded-full bg-accent" />
            </span>
            Ask
          </button>

          <button
            ref={menuButton}
            type="button"
            data-header-item
            data-reveal
            aria-expanded={menuOpen}
            aria-controls="site-menu"
            onClick={() => setMenuOpen(true)}
            className="group eyebrow flex min-h-11 items-center gap-3 text-fg max-lg:-my-2 max-lg:-mr-2 max-lg:py-3 max-lg:pr-2 lg:hidden"
          >
            <RollText>Menu</RollText>
            <span aria-hidden className="flex flex-col gap-[3px]">
              <span className="block h-px w-4 bg-current" />
              <span className="block h-px w-4 bg-current transition-[width] duration-300 group-hover:w-2.5" />
            </span>
          </button>
        </div>
      </header>

      <MenuOverlay open={menuOpen} isHome={isHome} onClose={closeMenu} />
      <AskLauncher
        visible={(!isHome || (!!chapter && chapter !== "opening")) && !ask.open && !menuOpen}
        expanded={ask.open}
        onIntent={preloadAsk}
        onOpen={(el) => openAsk(el)}
      />
      {ask.mounted && <AskPanel open={ask.open} onClose={closeAsk} pending={ask.pending} onPendingSent={clearPendingQuestion} />}
    </>
  );
}
