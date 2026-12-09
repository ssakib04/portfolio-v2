"use client";

import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { useEffect, useRef } from "react";

import type { LatticeDetail } from "./scenes/lattice-core/lattice-geometry";
import { LatticeCore } from "./scenes/lattice-core/lattice-core";
import { STAGE_CAMERA, STAGE_CLEAR_COLOR } from "./stage-config";
import { getStageFlags, setRenderRequest, subscribeStage } from "./stage-store";
import { StudioEnvironment } from "./studio-environment";

type StageCanvasProps = {
  tier: LatticeDetail;
  reducedMotion: boolean;
  onReady: () => void;
  onFail: () => void;
};

/**
 * The persistent WebGL canvas. Loaded lazily (client only) so three.js never
 * weighs on the initial page load.
 */
export default function StageCanvas({ tier, reducedMotion, onReady, onFail }: StageCanvasProps) {
  return (
    <Canvas
      dpr={[1, tier === "full" ? 1.75 : 1.25]}
      gl={{ antialias: true, alpha: false, stencil: false, powerPreference: "high-performance" }}
      camera={{ fov: STAGE_CAMERA.fov, near: 0.1, far: 40, position: [0, 0, STAGE_CAMERA.z] }}
      scene={{ environmentIntensity: 0.45 }}
      onCreated={({ gl }) => {
        gl.setClearColor(STAGE_CLEAR_COLOR);
        gl.domElement.addEventListener("webglcontextlost", onFail, { once: true });
      }}
    >
      <StudioEnvironment />
      <LatticeCore detail={tier} reducedMotion={reducedMotion} />
      <StageDriver reducedMotion={reducedMotion} onReady={onReady} />
    </Canvas>
  );
}

/**
 * Controls the render loop: continuous while the stage is on screen, paused
 * when it is covered, and on-demand only under reduced motion.
 */
function StageDriver({ reducedMotion, onReady }: { reducedMotion: boolean; onReady: () => void }) {
  const setFrameloop = useThree((state) => state.setFrameloop);
  const invalidate = useThree((state) => state.invalidate);
  const rendered = useRef(false);

  useFrame(() => {
    if (rendered.current) return;
    rendered.current = true;
    requestAnimationFrame(onReady);
  });

  useEffect(() => {
    const apply = () => {
      const { active } = getStageFlags();
      setFrameloop(!active ? "never" : reducedMotion ? "demand" : "always");
      if (active) invalidate();
    };
    apply();
    setRenderRequest(reducedMotion ? () => invalidate() : null);
    const unsubscribe = subscribeStage(apply);
    return () => {
      unsubscribe();
      setRenderRequest(null);
    };
  }, [reducedMotion, setFrameloop, invalidate]);

  return null;
}
