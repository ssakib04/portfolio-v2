"use client";

import { useSyncExternalStore } from "react";

/**
 * Open state of the "Ask" chat, shared by every entry point (the hero composer
 * and the floating launcher) and the panel the site header renders. Kept tiny
 * so entry points never pull in the lazily loaded panel itself.
 */

/** Example questions: the panel's suggestions and the hero composer's typed placeholder. */
export const SUGGESTIONS = [
  "What has Kaji built with RAG?",
  "Tell me about Sift.",
  "What is his experience so far?",
  "Which projects use Python?",
];

type AskState = {
  open: boolean;
  /** The panel mounts on first open and stays mounted, keeping the conversation. */
  mounted: boolean;
  /** A question typed outside the panel, sent as soon as the panel opens. */
  pending: string | null;
};

let state: AskState = { open: false, mounted: false, pending: null };
let trigger: HTMLElement | null = null;
const listeners = new Set<() => void>();

function set(next: Partial<AskState>) {
  state = { ...state, ...next };
  listeners.forEach((l) => l());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

const SERVER: AskState = { open: false, mounted: false, pending: null };

export function useAsk() {
  return useSyncExternalStore(subscribe, () => state, () => SERVER);
}

export const loadAskPanel = () => import("@/components/ask/ask-panel");

/** Start loading the panel on first intent (hover or focus of an entry point). */
export function preloadAsk() {
  void loadAskPanel();
}

/** Open the panel; focus returns to `from` when it closes. An optional question is sent right away. */
export function openAsk(from: HTMLElement | null, question?: string) {
  trigger = from;
  set({ open: true, mounted: true, pending: question?.trim() || null });
}

export function closeAsk() {
  set({ open: false });
  // Entry points may be inert while the panel is open; focus once that render has committed.
  requestAnimationFrame(() => trigger?.focus());
}

/** The panel calls this once it has sent the pending question. */
export function clearPendingQuestion() {
  if (state.pending !== null) set({ pending: null });
}
