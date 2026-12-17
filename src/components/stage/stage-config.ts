import { OUTER_RADIUS } from "./scenes/lattice-core/lattice-geometry";

/** Shared camera framing for the 3D stage. */
export const STAGE_CAMERA = { fov: 35, z: 6.2 } as const;

export const STAGE_CLEAR_COLOR = "#08090c";

/** Wide (landscape) viewports put the sculpture beside the type; tall ones above it. */
export const WIDE_ASPECT = 1.1;

/**
 * The sculpture's resting place in the Opening, as fractions of the visible
 * frame: horizontal offset from centre (wide only), and its diameter as the
 * smaller of a share of the frame's height and of its width.
 */
export const HERO_SCULPTURE = { wideOffsetX: 0.2, wideHeight: 0.76, wideWidth: 0.5 } as const;

/**
 * Where the Opening's sculpture appears on screen, in CSS pixels, for a wide
 * viewport: centre and radius, including perspective (a sphere seen from the
 * camera's distance looks slightly larger than its flat projection). Returns
 * null for tall viewports, where the sculpture sits above the type.
 */
/** Side-by-side sculpture layout. Matches the CSS `wide` variant (aspect and desktop width). */
export function isWideLayout(width: number, height: number) {
  return width >= 1024 && width / height >= WIDE_ASPECT;
}

/**
 * World placement that puts the sculpture's centre and diameter on a CSS-pixel
 * slot, compensating for the camera's current position. Used below 1024px only.
 */
export function placementForSlot(
  slot: { cx: number; cy: number; size: number },
  viewWidth: number,
  viewHeight: number,
  cameraX: number,
  cameraY: number,
  cameraZ: number,
) {
  const halfFov = (STAGE_CAMERA.fov / 2) * (Math.PI / 180);
  const frameHeight = 2 * cameraZ * Math.tan(halfFov);
  const pxPerUnit = viewHeight / frameHeight;
  const unit = 2 * OUTER_RADIUS;
  return {
    x: cameraX + (slot.cx - viewWidth / 2) / pxPerUnit,
    y: cameraY + (viewHeight / 2 - slot.cy) / pxPerUnit,
    scale: slot.size / pxPerUnit / unit,
  };
}

export function heroSculptureCircle(width: number, height: number) {
  if (!isWideLayout(width, height)) return null;
  const halfFov = (STAGE_CAMERA.fov / 2) * (Math.PI / 180);
  const frameHeight = 2 * STAGE_CAMERA.z * Math.tan(halfFov);
  const frameWidth = frameHeight * (width / height);
  const radius = Math.min(frameHeight * HERO_SCULPTURE.wideHeight, frameWidth * HERO_SCULPTURE.wideWidth) / 2;
  const pxPerUnit = height / frameHeight;
  // Silhouette of a sphere of `radius` at the camera distance, in world units on the focal plane.
  const silhouette = (radius * STAGE_CAMERA.z) / Math.sqrt(STAGE_CAMERA.z ** 2 - radius ** 2);
  return {
    cx: width / 2 + HERO_SCULPTURE.wideOffsetX * frameWidth * pxPerUnit,
    cy: height / 2,
    r: silhouette * pxPerUnit,
  };
}
