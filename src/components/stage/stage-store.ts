/**
 * A tiny mutable store bridging DOM scroll/pointer state into the 3D stage.
 *
 * Continuous values (progress, pointer) are written and read every frame
 * without React re-renders. Discrete flags notify subscribers.
 */

/** Homepage scenes the stage performs in. Opaque scenes simply cover it. */
export type StageScene = "hero" | "philosophy" | "contact";

/** Where a phone slot wants the sculpture, in CSS pixels. Null on desktop. */
export type StageSlot = { cx: number; cy: number; size: number };

export const stageState = {
  /** 0 → 1 across the opening scene's pinned range: the sculpture opens. */
  heroProgress: 0,
  /** 0 → 1 through the philosophy scene: the open web drifts behind the text. */
  philosophyProgress: 0,
  /** 0 → 1 across the philosophy scene's pinned range (same range as its text). */
  principleProgress: 0,
  /** 0 → 1 through the closing scene: the sculpture re-forms. */
  contactProgress: 0,
  /** Normalised pointer, -1 → 1 on both axes (y up). */
  pointerX: 0,
  pointerY: 0,
  /** Phone hero / contact slots. Desktop leaves these null so placement is unchanged. */
  heroSlot: null as StageSlot | null,
  contactSlot: null as StageSlot | null,
};

/** Scroll windows (0–1 of the pinned philosophy range) in which each principle holds the stage. */
export const PRINCIPLE_WINDOWS = [
  [0.04, 0.34],
  [0.37, 0.67],
  [0.7, 1.01],
] as const;

type Flags = {
  /** The stage has rendered its first frame (or its still fallback is shown). */
  ready: boolean;
  /** The stage is on screen and should keep rendering. */
  active: boolean;
  /** The opening prologue still covers the page; entrances wait for it. */
  curtain: boolean;
};

const flags: Flags = { ready: false, active: true, curtain: false };
let curtainFailsafe: ReturnType<typeof setTimeout> | null = null;
const visibleScenes = new Set<StageScene>(["hero"]);
let onHomeRoute = true;
const listeners = new Set<() => void>();
let renderRequest: (() => void) | null = null;

function notify() {
  listeners.forEach((listener) => listener());
}

function recomputeActive() {
  const active = onHomeRoute && visibleScenes.size > 0;
  if (flags.active !== active) {
    flags.active = active;
    notify();
  }
}

export function getStageFlags(): Readonly<Flags> {
  return flags;
}

export function isSceneVisible(scene: StageScene) {
  return onHomeRoute && visibleScenes.has(scene);
}

export function setStageReady() {
  if (flags.ready) return;
  flags.ready = true;
  notify();
}

/** Raised by the prologue while it covers the page; always lifts within 5 s. */
export function setCurtain(down: boolean) {
  if (curtainFailsafe) clearTimeout(curtainFailsafe);
  curtainFailsafe = down ? setTimeout(() => setCurtain(false), 5000) : null;
  if (flags.curtain === down) return;
  flags.curtain = down;
  notify();
}

export function setSceneVisible(scene: StageScene, visible: boolean) {
  const had = visibleScenes.has(scene);
  if (visible === had) return;
  if (visible) visibleScenes.add(scene);
  else visibleScenes.delete(scene);
  recomputeActive();
  notify();
}

export function setStageRoute(isHome: boolean) {
  if (onHomeRoute === isHome) return;
  onHomeRoute = isHome;
  recomputeActive();
  notify();
}

export function subscribeStage(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

/** Registered by the canvas when it renders on demand (reduced motion). */
export function setRenderRequest(fn: (() => void) | null) {
  renderRequest = fn;
}

export function requestStageRender() {
  renderRequest?.();
}

/**
 * Run `callback` once the stage is ready and uncovered, or `timeoutMs` after
 * the curtain lifts regardless. Returns a cancel function.
 */
export function whenStageReady(callback: () => void, timeoutMs = 1800) {
  let done = false;
  let timer: ReturnType<typeof setTimeout> | null = null;
  const run = () => {
    if (done) return;
    done = true;
    cleanup();
    callback();
  };
  const check = () => {
    if (flags.curtain) return;
    if (flags.ready) return run();
    timer ??= setTimeout(run, timeoutMs);
  };
  const unsubscribe = subscribeStage(check);
  const cleanup = () => {
    unsubscribe();
    if (timer) clearTimeout(timer);
  };
  check();
  return () => {
    done = true;
    cleanup();
  };
}
