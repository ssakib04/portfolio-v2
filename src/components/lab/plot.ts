"use client";

import { useCallback, useEffect, useRef, type RefObject } from "react";

import { convexHull, type Pt } from "@/lib/clustering";

/**
 * Cluster identity is carried by marker shape and a numbered label; colour
 * supports it. Slots 1–3 are hues validated together on the dark surface
 * (all-pairs, incl. colour-vision deficiency); further clusters stay neutral
 * rather than adding hues that couldn't be told apart.
 */
export const CLUSTER_COLORS = ["#6f8af0", "#d28e05", "#00a888", "#c3c9d3", "#858d9c"] as const;
export const SHAPES = ["circle", "square", "triangle", "diamond", "cross"] as const;
export type Shape = (typeof SHAPES)[number];

export const INK = { silver: "#dde1e8", mist: "#858d9c", line: "rgba(221,225,232,0.08)", surface: "#0b0d11" };

export function drawMarker(ctx: CanvasRenderingContext2D, shape: Shape, x: number, y: number, r: number) {
  ctx.beginPath();
  switch (shape) {
    case "circle":
      ctx.arc(x, y, r, 0, Math.PI * 2);
      break;
    case "square":
      ctx.rect(x - r * 0.88, y - r * 0.88, r * 1.76, r * 1.76);
      break;
    case "triangle":
      ctx.moveTo(x, y - r * 1.15);
      ctx.lineTo(x + r * 1.05, y + r * 0.75);
      ctx.lineTo(x - r * 1.05, y + r * 0.75);
      ctx.closePath();
      break;
    case "diamond":
      ctx.moveTo(x, y - r * 1.2);
      ctx.lineTo(x + r * 1.2, y);
      ctx.lineTo(x, y + r * 1.2);
      ctx.lineTo(x - r * 1.2, y);
      ctx.closePath();
      break;
    case "cross": {
      const a = r * 1.1;
      const b = r * 0.38;
      ctx.moveTo(x - a, y - b);
      ctx.lineTo(x - b, y - b);
      ctx.lineTo(x - b, y - a);
      ctx.lineTo(x + b, y - a);
      ctx.lineTo(x + b, y - b);
      ctx.lineTo(x + a, y - b);
      ctx.lineTo(x + a, y + b);
      ctx.lineTo(x + b, y + b);
      ctx.lineTo(x + b, y + a);
      ctx.lineTo(x - b, y + a);
      ctx.lineTo(x - b, y + b);
      ctx.lineTo(x - a, y + b);
      ctx.closePath();
      break;
    }
  }
}

/** A faint outline around a cluster's members. */
export function drawHull(ctx: CanvasRenderingContext2D, members: Pt[], w: number, h: number, stroke: string) {
  const hull = convexHull(members);
  if (hull.length < 3) return;
  ctx.beginPath();
  hull.forEach((p, i) => (i ? ctx.lineTo(p.x * w, p.y * h) : ctx.moveTo(p.x * w, p.y * h)));
  ctx.closePath();
  ctx.fillStyle = "rgba(221,225,232,0.025)";
  ctx.fill();
  ctx.setLineDash([3, 5]);
  ctx.strokeStyle = stroke;
  ctx.lineWidth = 1;
  ctx.stroke();
  ctx.setLineDash([]);
}

/** A recessive grid, so the plane reads as a measured space. */
export function drawGrid(ctx: CanvasRenderingContext2D, w: number, h: number) {
  ctx.strokeStyle = INK.line;
  ctx.lineWidth = 1;
  ctx.beginPath();
  for (let i = 1; i < 10; i++) {
    const x = Math.round((w * i) / 10) + 0.5;
    const y = Math.round((h * i) / 10) + 0.5;
    ctx.moveTo(x, 0);
    ctx.lineTo(x, h);
    ctx.moveTo(0, y);
    ctx.lineTo(w, y);
  }
  ctx.stroke();
}

/**
 * Keeps a canvas sized to its box at device resolution, and calls `draw`
 * with CSS-pixel dimensions whenever it resizes or `redraw()` is called.
 */
export function useCanvas(draw: (ctx: CanvasRenderingContext2D, w: number, h: number) => void): {
  canvas: RefObject<HTMLCanvasElement | null>;
  redraw: () => void;
} {
  const canvas = useRef<HTMLCanvasElement>(null);
  const drawRef = useRef(draw);
  const redraw = useRef(() => {});

  useEffect(() => {
    drawRef.current = draw;
  });

  useEffect(() => {
    const el = canvas.current;
    const ctx = el?.getContext("2d");
    if (!el || !ctx) return;
    let w = 0;
    let h = 0;
    let dpr = 1;
    redraw.current = () => {
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);
      drawRef.current(ctx, w, h);
    };
    const observer = new ResizeObserver(([entry]) => {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = entry.contentRect.width;
      h = entry.contentRect.height;
      el.width = Math.round(w * dpr);
      el.height = Math.round(h * dpr);
      redraw.current();
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const stableRedraw = useCallback(() => redraw.current(), []);
  return { canvas, redraw: stableRedraw };
}
