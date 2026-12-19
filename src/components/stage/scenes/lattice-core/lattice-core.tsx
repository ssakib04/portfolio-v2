"use client";

import { useFrame, useThree } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import { MathUtils, type DirectionalLight, type Group, type Mesh } from "three";

import { HERO_SCULPTURE, isWideLayout, placementForSlot, STAGE_CAMERA } from "../../stage-config";
import { getStageFlags, PRINCIPLE_WINDOWS, stageState } from "../../stage-store";
import { Core, type CoreUniforms } from "./core";
import { buildLattice, LATTICE_POSE, OUTER_RADIUS, type LatticeDetail } from "./lattice-geometry";
import { Backdrop, Frame, Glass, type BackdropUniforms, type FrameHandle, type GlassUniforms } from "./parts";
import { Web, type WebUniforms } from "./web";

const PALETTE = { silver: "#dde1e8", electric: "#829dff" } as const;
const WEB_COLORS = { line: PALETTE.silver, accent: PALETTE.electric };

const { clamp, damp, lerp, smoothstep } = MathUtils;
const easeOutCubic = (t: number) => 1 - Math.pow(1 - t, 3);
const easeOutQuint = (t: number) => 1 - Math.pow(1 - t, 5);
const easeInOutCubic = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
/** 0 → 1 over [start, start + length] seconds, eased. */
const phase = (t: number, start: number, length: number, ease = easeOutCubic) => ease(clamp((t - start) / length, 0, 1));

type Placement = { x: number; y: number; scale: number };
const mix = (a: Placement, b: Placement, t: number): Placement => ({
  x: lerp(a.x, b.x, t),
  y: lerp(a.y, b.y, t),
  scale: lerp(a.scale, b.scale, t),
});

/**
 * Where the sculpture stands in each scene, from the viewport's proportions.
 * Opening: right of centre (wide) or above centre (tall), sharing the frame
 * with type. Philosophy: larger, a backdrop. Contact: beside the invitation.
 */
function usePlacements() {
  const size = useThree((state) => state.size);
  return useMemo(() => {
    const aspect = size.width / size.height;
    const height = 2 * STAGE_CAMERA.z * Math.tan(MathUtils.degToRad(STAGE_CAMERA.fov / 2));
    const width = height * aspect;
    const wide = isWideLayout(size.width, size.height);
    const unit = 2 * OUTER_RADIUS;

    // Kept in step with heroSculptureCircle(), which the hero's chat composer uses to stay clear.
    const hero: Placement = wide
      ? {
          x: width * HERO_SCULPTURE.wideOffsetX,
          y: 0,
          scale: Math.min(height * HERO_SCULPTURE.wideHeight, width * HERO_SCULPTURE.wideWidth) / unit,
        }
      : size.width < 1024
        ? { x: 0, y: height * 0.16, scale: Math.min(width * 0.7, height * 0.4) / unit }
        : { x: 0, y: height * 0.08, scale: Math.min(width * 0.92, height * 0.6) / unit };
    const philosophy: Placement = wide
      ? { x: width * 0.08, y: 0, scale: hero.scale * 1.15 }
      : size.width < 1024
        ? { x: 0, y: height * 0.2, scale: Math.min(width * 0.62, height * 0.32) / unit }
        : { x: 0, y: 0, scale: hero.scale * 1.15 };
    const contact: Placement = wide
      ? { x: width * 0.22, y: height * 0.04, scale: hero.scale * 0.8 }
      : { x: 0, y: height * 0.17, scale: hero.scale * 0.72 };
    return { hero, philosophy, contact };
  }, [size]);
}

/**
 * Lattice Core: a polished core inside a glass shell, held by a machined
 * frame and a web of hairline connections.
 *
 * Choreography —
 *   entrance:   the light pool emerges, the camera settles in from depth, the
 *               web draws itself, frame and glass materialise, the core rises.
 *   opening:    on scroll the web expands and the core opens into it.
 *   philosophy: the open web drifts behind the text, dimmed.
 *   contact:    the sculpture re-forms — the journey closes where it began.
 */
export function LatticeCore({ detail, reducedMotion }: { detail: LatticeDetail; reducedMotion: boolean }) {
  const lattice = useMemo(() => buildLattice(detail), [detail]);
  const placements = usePlacements();
  const withGlass = detail === "full";

  const root = useRef<Group>(null);
  const tilt = useRef<Group>(null);
  const web = useRef<Group>(null);
  const core = useRef<Group>(null);
  const coreMesh = useRef<Mesh>(null);
  const webGroup = useRef<Group>(null);
  const frame = useRef<Group>(null);
  const glass = useRef<Mesh>(null);
  const backdrop = useRef<Mesh>(null);
  const keyLight = useRef<DirectionalLight>(null);
  const motion = useRef({ start: -1, pointerX: 0, pointerY: 0, hero: 0, philosophy: 0, principle: 0, contact: 0 });

  useFrame((state, delta) => {
    if (!root.current || !tilt.current || !web.current || !core.current || !keyLight.current) return;
    if (!coreMesh.current || !webGroup.current || !frame.current || !backdrop.current) return;
    const coreUniforms = coreMesh.current.userData.uniforms as CoreUniforms;
    const webUniforms = webGroup.current.userData.uniforms as WebUniforms;
    const frameHandle = frame.current.userData.handle as FrameHandle;
    const backdropUniforms = backdrop.current.userData.uniforms as BackdropUniforms;

    const m = motion.current;
    const time = state.clock.elapsedTime;
    // The entrance clock starts once the prologue has lifted.
    if (m.start < 0 && !getStageFlags().curtain) m.start = time;
    const t = reducedMotion ? 100 : m.start < 0 ? 0 : time - m.start;
    const dt = Math.min(delta, 1 / 20);

    // ── Inputs, damped for weight ───────────────────────────────────────
    const pointerGain = reducedMotion ? 0 : smoothstep(t, 2.4, 3.8);
    if (reducedMotion) {
      m.hero = stageState.heroProgress;
      m.philosophy = stageState.philosophyProgress;
      m.principle = stageState.principleProgress;
      m.contact = stageState.contactProgress;
    } else {
      m.pointerX = damp(m.pointerX, stageState.pointerX * pointerGain, 2.4, dt);
      m.pointerY = damp(m.pointerY, stageState.pointerY * pointerGain, 2.4, dt);
      m.hero = damp(m.hero, stageState.heroProgress, 5, dt);
      m.philosophy = damp(m.philosophy, stageState.philosophyProgress, 4, dt);
      m.principle = damp(m.principle, stageState.principleProgress, 3.2, dt);
      m.contact = damp(m.contact, stageState.contactProgress, 4, dt);
    }

    // ── Entrance ────────────────────────────────────────────────────────
    const environment = phase(t, 0, 1.8);
    const settle = phase(t, 0, 3.6, easeOutQuint);
    const webReveal = phase(t, 0.35, 2.6);
    const frameReveal = phase(t, 1.0, 1.6);
    const glassReveal = phase(t, 1.4, 1.8);
    const coreReveal = phase(t, 0.7, 2.4);

    // ── Scroll scenes ───────────────────────────────────────────────────
    const toPhilosophy = smoothstep(m.philosophy, 0, 0.35);
    const toContact = smoothstep(m.contact, 0, 0.55);
    const reform = smoothstep(m.contact, 0.1, 0.7);
    const open = smoothstep(m.hero, 0.18, 0.92) * (1 - reform);
    const dim = 1 - 0.62 * toPhilosophy * (1 - toContact);

    // Philosophy: the sculpture acts out each principle in turn.
    //   i   exploring  — a band of light sweeps through the open web
    //   ii  engineering — the web draws in and the metal frame takes the light
    //   iii building   — pulses multiply and quicken; the nodes swell
    const presence = toPhilosophy * (1 - toContact);
    const [exploring, engineering, building] = PRINCIPLE_WINDOWS.map(([from, to], i) => {
      const enter = smoothstep(m.principle, from - 0.02, from + 0.1);
      const leave = i < PRINCIPLE_WINDOWS.length - 1 ? 1 - smoothstep(m.principle, to - 0.06, to + 0.03) : 1;
      return enter * leave * presence;
    });
    const expand = easeInOutCubic(m.hero) * (1 - easeInOutCubic(reform)) * (1 - 0.55 * engineering);

    const view = state.size;
    let heroPlace = placements.hero;
    let contactPlace = placements.contact;
    // Below 1024px the sculpture sits in the DOM slot so it stays clear of the type.
    // Desktop keeps the placements above, untouched.
    if (view.width < 1024) {
      const cam = state.camera.position;
      if (stageState.heroSlot) {
        heroPlace = placementForSlot(stageState.heroSlot, view.width, view.height, cam.x, cam.y, cam.z);
      }
      if (stageState.contactSlot) {
        contactPlace = placementForSlot(stageState.contactSlot, view.width, view.height, cam.x, cam.y, cam.z);
      }
    }
    const place = mix(mix(heroPlace, placements.philosophy, toPhilosophy), contactPlace, toContact);
    root.current.position.set(place.x, place.y, 0);
    root.current.scale.setScalar(place.scale);

    // Camera: settles in from depth, eases back as the core opens.
    const camera = state.camera;
    camera.position.z = STAGE_CAMERA.z + (1 - settle) * 2.8 + (reducedMotion ? 0 : m.hero * 0.9 * (1 - toContact));
    camera.position.x = (1 - settle) * -0.9;
    camera.position.y = (1 - settle) * 0.35;

    // ── Orientation ─────────────────────────────────────────────────────
    const drift = reducedMotion ? 0 : t;
    tilt.current.rotation.x = LATTICE_POSE.x + m.pointerY * 0.14 + (1 - settle) * 0.25;
    tilt.current.rotation.y = m.pointerX * 0.22 - (1 - settle) * 0.5;
    const turn = m.hero * 0.7 + m.philosophy * 0.9 + m.contact * 0.6;
    web.current.rotation.y = LATTICE_POSE.y + drift * 0.045 + turn;
    core.current.rotation.y = LATTICE_POSE.y - drift * 0.03 + turn * 0.5;
    core.current.scale.setScalar(1.12 * (1 - 0.12 * open) * lerp(0.92, 1, coreReveal));

    // The key light follows the pointer, so highlights glide across the metal.
    keyLight.current.position.set(2.5 + m.pointerX * 3, 2.2 + m.pointerY * 2, 4);
    keyLight.current.intensity = 2.4 * coreReveal * (1 + 0.35 * engineering);

    // ── Materials ───────────────────────────────────────────────────────
    backdropUniforms.uStrength.value = environment * (0.55 + 0.45 * dim);

    coreUniforms.uTime.value = reducedMotion ? 2 : time;
    coreUniforms.uReveal.value = coreReveal * lerp(0.55, 1, dim);
    coreUniforms.uOpen.value = open;

    frame.current.scale.setScalar((1 + expand * 0.22) * lerp(0.6, 1, frameReveal));
    frameHandle.material.opacity = frameReveal * lerp(dim, 1, engineering) * (1 - 0.85 * open * (1 - engineering));
    frameHandle.material.envMapIntensity = 1.2 + 1.6 * engineering;
    frame.current.visible = frameHandle.material.opacity > 0.01;

    if (glass.current) {
      const glassUniforms = glass.current.userData.uniforms as GlassUniforms;
      // Materialises by un-dissolving; opens ahead of the core.
      const appear = 1.08 - glassReveal * 1.16;
      const leave = smoothstep(m.hero, 0.08, 0.6) * (1 - reform) * 1.2 - 0.08;
      glassUniforms.uCut.value = Math.max(appear, leave);
      glass.current.scale.setScalar(1 + expand * 0.35);
      glass.current.visible = glassUniforms.uCut.value < 1;
    }

    const reach = OUTER_RADIUS * place.scale * (1 + expand * 0.72);
    webUniforms.uTime.value = time;
    webUniforms.uReveal.value = webReveal;
    webUniforms.uExpand.value = expand;
    webUniforms.uDim.value = dim;
    webUniforms.uPulse.value = reducedMotion ? 0 : Math.max(smoothstep(webReveal, 0.85, 1), building);
    webUniforms.uFlow.value = reducedMotion ? 0 : building;
    webUniforms.uScan.value = exploring;
    // Sweeps top to bottom, then rests out of view before the next pass.
    webUniforms.uScanY.value = reducedMotion ? 0.4 : lerp(3.2, -3.2, (time * 0.16) % 1.35);
    webUniforms.uDepthRange.value.set(camera.position.z - reach, camera.position.z + reach);
    webUniforms.uPixelRatio.value = state.viewport.dpr;
  });

  return (
    <>
      <directionalLight ref={keyLight} color={PALETTE.silver} intensity={0} />
      <directionalLight position={[-3, 1.2, -4]} color={PALETTE.electric} intensity={0.7} />
      <directionalLight position={[0, -3, 2]} color={PALETTE.silver} intensity={0.25} />
      <group ref={root}>
        <Backdrop ref={backdrop} />
        <group ref={tilt}>
          <group ref={core}>
            <Core ref={coreMesh} accent={PALETTE.electric} detail={detail === "full" ? 64 : 32} />
          </group>
          {withGlass && <Glass ref={glass} accent={PALETTE.electric} />}
          <group ref={web}>
            <Frame ref={frame} lattice={lattice} />
            <Web ref={webGroup} lattice={lattice} colors={WEB_COLORS} />
          </group>
        </group>
      </group>
    </>
  );
}
