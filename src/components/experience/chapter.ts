"use client";

import { useSyncExternalStore, type RefObject } from "react";

import type { ChapterId } from "@/config/site";
import { ScrollTrigger, useGSAP } from "@/lib/gsap";

/** Which homepage chapter currently fills the viewport centre. */
let current: ChapterId | null = null;
const listeners = new Set<() => void>();

function setChapter(id: ChapterId | null) {
  if (current === id) return;
  current = id;
  listeners.forEach((l) => l());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function useCurrentChapter() {
  return useSyncExternalStore(subscribe, () => current, () => null);
}

/** Registers a section as a chapter: it becomes current while it spans the viewport centre. */
export function useChapter(ref: RefObject<HTMLElement | null>, id: ChapterId) {
  useGSAP(() => {
    if (!ref.current) return;
    const trigger = ScrollTrigger.create({
      trigger: ref.current,
      start: "top 50%",
      end: "bottom 50%",
      onToggle: (self) => {
        if (self.isActive) setChapter(id);
      },
    });
    return () => {
      trigger.kill();
      if (current === id) setChapter(null);
    };
  });
}
