"use client";

import dynamic from "next/dynamic";
import { usePathname } from "next/navigation";
import { useEffect, useState, useSyncExternalStore } from "react";

import { useExperience } from "@/components/experience/experience-provider";
import { cn } from "@/lib/cn";

import { LatticePoster } from "./scenes/lattice-core/lattice-poster";
import { getStageFlags, isSceneVisible, setStageReady, setStageRoute, stageState, subscribeStage } from "./stage-store";

const StageCanvas = dynamic(() => import("./stage-canvas"), { ssr: false });

const readStageVisible = () => isSceneVisible("hero") || isSceneVisible("philosophy") || isSceneVisible("contact");

/**
 * The persistent visual stage behind the homepage journey. Chooses between
 * the live WebGL sculpture and a designed still, based on the device tier.
 * On other routes it rests, hidden, so returning home is instant.
 */
export function Stage() {
  const { tier, reducedMotion } = useExperience();
  const pathname = usePathname();
  const isHome = pathname === "/";
  const [failed, setFailed] = useState(false);
  const [shown, setShown] = useState(false);
  // Mount the canvas the first time the homepage is visited, then keep it.
  const [visitedHome, setVisitedHome] = useState(isHome);
  if (isHome && !visitedHome) setVisitedHome(true);

  const visible = useSyncExternalStore(subscribeStage, readStageVisible, () => true);
  const posterDim = useSyncExternalStore(
    subscribeStage,
    () => (isSceneVisible("philosophy") && !isSceneVisible("hero") && !isSceneVisible("contact") ? 0.35 : 1),
    () => 1,
  );

  // Held behind the prologue so the poster's entrance plays as it lifts.
  const curtain = useSyncExternalStore(subscribeStage, () => getStageFlags().curtain, () => false);

  const showStill = tier === "static" || failed;
  const showCanvas = (tier === "full" || tier === "lite") && !failed && visitedHome;

  useEffect(() => {
    setStageRoute(isHome);
  }, [isHome]);

  useEffect(() => {
    if (showStill) setStageReady();
  }, [showStill]);

  useEffect(() => {
    if (!showCanvas || reducedMotion || !window.matchMedia("(pointer: fine)").matches) return;
    const onMove = (event: PointerEvent) => {
      stageState.pointerX = (event.clientX / window.innerWidth) * 2 - 1;
      stageState.pointerY = -((event.clientY / window.innerHeight) * 2 - 1);
    };
    window.addEventListener("pointermove", onMove, { passive: true });
    return () => window.removeEventListener("pointermove", onMove);
  }, [showCanvas, reducedMotion]);

  return (
    <div
      aria-hidden
      className="pointer-events-none fixed inset-0 z-(--z-stage) overflow-hidden transition-opacity duration-(--duration-slow) ease-out-quart"
      style={{ opacity: isHome && visible ? 1 : 0 }}
    >
      {showStill && (
        <div
          data-curtain={curtain || undefined}
          className="absolute inset-0 transition-opacity duration-(--duration-slow) data-curtain:**:[animation-play-state:paused]"
          style={{ opacity: posterDim }}
        >
          <LatticePoster />
        </div>
      )}
      {showCanvas && (
        <div
          className={cn(
            "absolute inset-0 transition-opacity duration-(--duration-cinematic) ease-out-quart",
            shown ? "opacity-100" : "opacity-0",
          )}
        >
          <StageCanvas
            tier={tier}
            reducedMotion={reducedMotion}
            onReady={() => {
              setShown(true);
              setStageReady();
            }}
            onFail={() => setFailed(true)}
          />
        </div>
      )}
      {/* Lens falloff: settles the edges of the frame into the void. */}
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_45%,rgb(8_9_12/0.8)_100%)]" />
    </div>
  );
}
