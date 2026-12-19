/**
 * Device capability tiers for the 3D stage.
 *
 * - full:   desktop-class devices, full-detail 3D.
 * - lite:   tablets and modest hardware: the same animated sculpture
 *           at a lower segment count.
 * - static: Save-Data, very low-end hardware, or no WebGL2: a designed still.
 * Viewports under 1024px use the still regardless of this tier.
 */
export type StageTier = "full" | "lite" | "static";

type NavigatorWithHints = Navigator & {
  deviceMemory?: number;
  connection?: { saveData?: boolean };
};

function supportsWebGL2(): boolean {
  try {
    const canvas = document.createElement("canvas");
    const gl = canvas.getContext("webgl2");
    if (!gl) return false;
    gl.getExtension("WEBGL_lose_context")?.loseContext();
    return true;
  } catch {
    return false;
  }
}

export function detectStageTier(): StageTier {
  const nav = navigator as NavigatorWithHints;

  if (nav.connection?.saveData) return "static";
  if (!supportsWebGL2()) return "static";

  const coarse = window.matchMedia("(pointer: coarse)").matches;
  const cores = nav.hardwareConcurrency ?? 4;
  const memory = nav.deviceMemory ?? 4;

  if (cores <= 2 || memory <= 2) return "static";
  if (coarse || cores < 6 || memory < 4) return "lite";
  return "full";
}
