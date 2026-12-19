"use client";

import { useSyncExternalStore } from "react";

import { litBy, namedBy } from "@/content/constellation";

/**
 * Which node is active (hovered or focused), shared by the DOM list and the
 * 3D or SVG constellation. The canvas reads it every frame without
 * re-rendering; DOM consumers subscribe.
 */
let active: string | null = null;
let lit: Set<string> | null = null;
let named: Set<string> | null = null;
const listeners = new Set<() => void>();

export function setActiveNode(id: string | null) {
  if (id === active) return;
  active = id;
  lit = litBy(id);
  named = namedBy(id);
  listeners.forEach((listener) => listener());
}

export function getActiveNode() {
  return active;
}

/** The set of lit node ids, or null when nothing is active. */
export function getLitNodes() {
  return lit;
}

/** The nodes that carry a label while something is active, or null at rest. */
export function getNamedNodes() {
  return named;
}

export function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function useActiveNode() {
  return useSyncExternalStore(subscribe, getActiveNode, () => null);
}

export function useLitNodes() {
  return useSyncExternalStore(subscribe, getLitNodes, () => null);
}

export function useNamedNodes() {
  return useSyncExternalStore(subscribe, getNamedNodes, () => null);
}

/** Props that make an element drive the constellation on hover, focus and tap. */
export function activateProps(id: string) {
  return {
    onPointerEnter: (event: { pointerType: string }) => {
      if (event.pointerType === "mouse") setActiveNode(id);
    },
    onPointerLeave: (event: { pointerType: string }) => {
      if (event.pointerType === "mouse") setActiveNode(null);
    },
    onFocus: () => setActiveNode(id),
    onBlur: () => setActiveNode(null),
    onClick: () => setActiveNode(id),
  };
}
