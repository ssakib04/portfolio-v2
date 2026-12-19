"use client";

import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";

import { RollText } from "@/components/ui/roll-text";
import { cn } from "@/lib/cn";

type Props = {
  visible: boolean;
  expanded: boolean;
  onIntent: () => void;
  onOpen: (trigger: HTMLElement) => void;
};

/** Elements the launcher must never cover (page footers with "Back to top"). */
export const LAUNCHER_CLEAR = "data-launcher-clear";

/** True while any element marked with LAUNCHER_CLEAR is on screen. */
function useClearZoneInView() {
  const pathname = usePathname();
  const [inView, setInView] = useState(false);
  useEffect(() => {
    const targets = document.querySelectorAll(`[${LAUNCHER_CLEAR}]`);
    if (!targets.length) return;
    const showing = new Set<Element>();
    const observer = new IntersectionObserver((entries) => {
      entries.forEach((e) => (e.isIntersecting ? showing.add(e.target) : showing.delete(e.target)));
      setInView(showing.size > 0);
    });
    targets.forEach((t) => observer.observe(t));
    return () => {
      observer.disconnect();
      setInView(false);
    };
  }, [pathname]);
  return inView;
}

/**
 * The floating entry to the "Ask" chat: bottom-right, shown once the hero has
 * scrolled away (and on every other page), hidden while the panel or menu is
 * open or a footer is on screen. When hidden it is inert, so it never takes focus.
 */
export function AskLauncher({ visible, expanded, onIntent, onOpen }: Props) {
  const footerInView = useClearZoneInView();
  const shown = visible && !footerInView;
  return (
    <button
      type="button"
      inert={!shown}
      aria-expanded={expanded}
      aria-controls="ask-panel"
      aria-label="Ask about my work"
      onPointerEnter={onIntent}
      onFocus={onIntent}
      onClick={(event) => onOpen(event.currentTarget)}
      className={cn(
        "group fixed right-(--gutter) bottom-[clamp(1rem,3vh,2rem)] z-(--z-chrome) flex items-center gap-3 rounded-full border border-line-strong bg-surface/85 py-3 pr-5 pl-4 text-caption font-medium text-fg shadow-[0_10px_40px_-12px_rgb(0_0_0/0.8)] backdrop-blur-md max-lg:bottom-[max(1rem,env(safe-area-inset-bottom))] max-lg:min-h-11 max-lg:gap-2 max-lg:py-2.5 max-lg:pr-3.5 max-lg:pl-3",
        "transition-[opacity,translate,border-color] duration-500 ease-out-expo hover:border-fg-muted focus-visible:border-fg-muted",
        shown ? "translate-y-0 opacity-100" : "pointer-events-none translate-y-3 opacity-0",
      )}
    >
      <span aria-hidden className="relative flex size-2">
        <span className="ask-ping absolute inset-0 rounded-full bg-accent" />
        <span className="relative size-2 rounded-full bg-accent" />
      </span>
      <span className="max-lg:hidden">
        <RollText>Ask about my work</RollText>
      </span>
      <span aria-hidden className="hidden max-lg:inline">
        Ask
      </span>
    </button>
  );
}
