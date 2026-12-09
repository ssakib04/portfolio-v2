"use client";

import Lenis from "lenis";
import "lenis/dist/lenis.css";
import { usePathname } from "next/navigation";
import { useEffect } from "react";

import { gsap, ScrollTrigger } from "@/lib/gsap";

import { useExperience } from "./experience-provider";

let lenis: Lenis | null = null;

/** Scroll to an element or offset, smoothly when smoothing is active. */
export function scrollToTarget(target: HTMLElement | number, immediate = false) {
  if (lenis) {
    lenis.scrollTo(target, { immediate, duration: 1.6, easing: (t) => 1 - Math.pow(1 - t, 4) });
    return;
  }
  const top = typeof target === "number" ? target : target.getBoundingClientRect().top + window.scrollY;
  window.scrollTo({ top, behavior: immediate ? "instant" : "smooth" });
}

/** Freeze page scrolling (e.g. while the menu is open). */
export function setScrollLocked(locked: boolean) {
  if (lenis) {
    if (locked) lenis.stop();
    else lenis.start();
  }
  document.documentElement.style.overflow = locked ? "hidden" : "";
}

/**
 * Smooths wheel scrolling and drives it from GSAP's ticker so ScrollTrigger,
 * DOM choreography and the 3D stage all advance on the same frame.
 * Touch devices keep native scrolling; reduced motion disables smoothing.
 */
export function SmoothScroll() {
  const { reducedMotion } = useExperience();
  const pathname = usePathname();

  useEffect(() => {
    if (reducedMotion) return;

    const instance = new Lenis({ autoRaf: false, lerp: 0.1, anchors: true, syncTouch: false });
    instance.on("scroll", ScrollTrigger.update);
    lenis = instance;

    const tick = (time: number) => instance.raf(time * 1000);
    gsap.ticker.add(tick);
    gsap.ticker.lagSmoothing(0);

    // Before the router scrolls the page on navigation, stop any glide still
    // in flight so Lenis doesn't carry the new page toward the old target.
    const onClick = (event: MouseEvent) => {
      const link = (event.target as Element | null)?.closest?.("a[href]");
      if (!(link instanceof HTMLAnchorElement) || link.target === "_blank" || link.origin !== location.origin) return;
      if (link.pathname !== location.pathname) instance.reset();
    };
    const onPopState = () => instance.reset();
    document.addEventListener("click", onClick, true);
    window.addEventListener("popstate", onPopState);

    return () => {
      document.removeEventListener("click", onClick, true);
      window.removeEventListener("popstate", onPopState);
      gsap.ticker.remove(tick);
      instance.destroy();
      lenis = null;
    };
  }, [reducedMotion]);

  // After a route change, sync to wherever the router left the page.
  useEffect(() => {
    lenis?.reset();
    lenis?.resize();
  }, [pathname]);

  return null;
}
