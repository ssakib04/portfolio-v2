"use client";

import { createContext, useContext, useSyncExternalStore } from "react";

import { detectStageTier, type StageTier } from "@/lib/capabilities";

type Experience = {
  /** `pending` until the client has evaluated the device. */
  tier: StageTier | "pending";
  reducedMotion: boolean;
};

const ExperienceContext = createContext<Experience>({ tier: "pending", reducedMotion: false });

const REDUCED_MOTION = "(prefers-reduced-motion: reduce)";

function subscribeReducedMotion(onChange: () => void) {
  const query = window.matchMedia(REDUCED_MOTION);
  query.addEventListener("change", onChange);
  return () => query.removeEventListener("change", onChange);
}

let cachedTier: StageTier | undefined;
const getTier = () => (cachedTier ??= detectStageTier());
const noopSubscribe = () => () => {};

export function ExperienceProvider({ children }: { children: React.ReactNode }) {
  const reducedMotion = useSyncExternalStore(
    subscribeReducedMotion,
    () => window.matchMedia(REDUCED_MOTION).matches,
    () => false,
  );
  const tier = useSyncExternalStore<StageTier | "pending">(noopSubscribe, getTier, () => "pending");

  return <ExperienceContext value={{ tier, reducedMotion }}>{children}</ExperienceContext>;
}

export function useExperience() {
  return useContext(ExperienceContext);
}
