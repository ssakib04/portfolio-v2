"use client";

import { useEffect, useRef } from "react";

import { scrollToTarget, setScrollLocked } from "@/components/experience/smooth-scroll";
import { Arrow } from "@/components/ui/roll-text";
import { chapterNumber, navChapters, site } from "@/config/site";
import { gsap, useGSAP } from "@/lib/gsap";

/**
 * Small-screen navigation: a full-height panel that wipes down from the top,
 * with large chapter links. Focus is held inside while open; Escape closes.
 */
export function MenuOverlay({ open, isHome, onClose }: { open: boolean; isHome: boolean; onClose: () => void }) {
  const panel = useRef<HTMLDivElement>(null);

  useGSAP(
    () => {
      const el = panel.current;
      if (!el) return;
      const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      const links = el.querySelectorAll("[data-menu-item]");
      if (open) {
        gsap.set(el, { visibility: "visible" });
        if (reduce) return;
        gsap
          .timeline()
          .fromTo(el, { clipPath: "inset(0 0 100% 0)" }, { clipPath: "inset(0 0 0% 0)", duration: 0.9, ease: "expo.inOut" })
          .from(links, { yPercent: 110, duration: 1, ease: "expo.out", stagger: 0.06 }, 0.35);
      } else if (reduce) {
        gsap.set(el, { visibility: "hidden" });
      } else {
        gsap.to(el, {
          clipPath: "inset(0 0 100% 0)",
          duration: 0.7,
          ease: "expo.inOut",
          onComplete: () => void gsap.set(el, { visibility: "hidden" }),
        });
      }
    },
    { dependencies: [open], scope: panel },
  );

  useEffect(() => {
    if (!open) return;
    setScrollLocked(true);
    const el = panel.current;
    el?.querySelector<HTMLElement>("[data-menu-focus]")?.focus();

    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
      if (event.key !== "Tab" || !el) return;
      const focusable = el.querySelectorAll<HTMLElement>("a, button");
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
      setScrollLocked(false);
    };
  }, [open, onClose]);

  const go = (id: string) => (event: React.MouseEvent) => {
    onClose();
    if (!isHome) return;
    event.preventDefault();
    const target = document.getElementById(id);
    if (target) requestAnimationFrame(() => scrollToTarget(target));
  };

  return (
    <div
      ref={panel}
      id="site-menu"
      role="dialog"
      aria-modal="true"
      aria-label="Menu"
      aria-hidden={!open}
      className="px-gutter invisible fixed inset-0 z-(--z-overlay) flex flex-col bg-surface pt-(--header-height) pb-10 lg:hidden"
    >
      <div className="flex items-center justify-between border-b border-line py-5">
        <span className="eyebrow">Index</span>
        <button data-menu-focus type="button" onClick={onClose} className="eyebrow -mr-2 min-h-11 px-2 text-fg">
          Close
        </button>
      </div>
      <nav aria-label="Menu" className="flex flex-1 flex-col justify-center">
        <ul className="space-y-2">
          {navChapters.map((item) => (
            <li key={item.id} className="overflow-hidden">
              <a
                data-menu-item
                href={isHome ? `#${item.id}` : `/#${item.id}`}
                onClick={go(item.id)}
                className="flex min-h-11 items-center gap-4 py-2 text-headline font-medium text-fg"
              >
                <span className="eyebrow numeric text-accent">{chapterNumber(item.id)}</span>
                {item.label}
              </a>
            </li>
          ))}
        </ul>
      </nav>
      <a href={`mailto:${site.contact.email}`} className="eyebrow flex min-h-11 items-center gap-2 text-fg-muted">
        {site.contact.email} <Arrow direction="up-right" />
      </a>
    </div>
  );
}
