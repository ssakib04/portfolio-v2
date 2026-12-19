"use client";

import { useEffect, useId, useMemo, useState } from "react";

import { dbscan, NOISE, seeded, syntheticBlobs, type Pt } from "@/lib/clustering";

import { PlaygroundButton, PlaygroundFrame } from "./playground-frame";
import { drawGrid, drawHull, INK, useCanvas } from "./plot";

const ACCENT = "#829dff";

/**
 * Density clustering, simplified (DBSCAN): a point with enough neighbours
 * within a radius is a core point; clusters grow through chains of core
 * points, and anything unreachable is noise. Nobody chooses how many clusters
 * there are: the density decides. HDBSCAN builds on this idea across scales.
 */
export default function DensityPlayground() {
  const epsId = useId();
  const minId = useId();
  const [points, setPoints] = useState<Pt[]>(() => syntheticBlobs(240, seeded(10), { blobs: 4, noise: 0.12 }));
  const [eps, setEps] = useState(0.055);
  const [minPoints, setMinPoints] = useState(5);
  const [hover, setHover] = useState<Pt | null>(null);
  const result = useMemo(() => dbscan(points, eps, minPoints), [points, eps, minPoints]);

  const hoverInfo = useMemo(() => {
    if (!hover) return null;
    const within = points.filter((p) => (p.x - hover.x) ** 2 + (p.y - hover.y) ** 2 <= eps * eps).length;
    return { within, dense: within >= minPoints };
  }, [hover, points, eps, minPoints]);

  const { canvas, redraw } = useCanvas((ctx, w, h) => {
    drawGrid(ctx, w, h);
    const s = Math.min(w, h);
    const r = Math.max(3.5, s / 150);
    for (let c = 0; c < result.clusters; c++) {
      const members = points.filter((_, i) => result.labels[i] === c);
      drawHull(ctx, members, w, h, "rgba(221,225,232,0.22)");
    }
    points.forEach((p, i) => {
      const x = p.x * w;
      const y = p.y * h;
      ctx.beginPath();
      if (result.labels[i] === NOISE) {
        ctx.arc(x, y, r * 0.55, 0, Math.PI * 2);
        ctx.fillStyle = "rgba(133,141,156,0.55)";
        ctx.fill();
      } else if (result.core[i]) {
        ctx.arc(x, y, r, 0, Math.PI * 2);
        ctx.fillStyle = INK.silver;
        ctx.fill();
        ctx.lineWidth = 1.5;
        ctx.strokeStyle = INK.surface;
        ctx.stroke();
      } else {
        ctx.arc(x, y, r * 0.85, 0, Math.PI * 2);
        ctx.lineWidth = 1.5;
        ctx.strokeStyle = INK.silver;
        ctx.stroke();
      }
    });
    // Number each cluster at its centre of mass.
    ctx.font = `500 ${Math.round(r * 2.8)}px var(--font-mono), ui-monospace, monospace`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    for (let c = 0; c < result.clusters; c++) {
      const members = points.filter((_, i) => result.labels[i] === c);
      const cx = (members.reduce((sum, p) => sum + p.x, 0) / members.length) * w;
      const cy = (members.reduce((sum, p) => sum + p.y, 0) / members.length) * h;
      ctx.fillStyle = INK.surface;
      ctx.beginPath();
      ctx.arc(cx, cy, r * 2.6, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = INK.silver;
      ctx.lineWidth = 1;
      ctx.stroke();
      ctx.fillStyle = INK.silver;
      ctx.fillText(String(c + 1), cx, cy + 0.5);
    }
    // The neighbourhood being tested, under the pointer.
    if (hover) {
      ctx.beginPath();
      // ε is measured in plane units, so on a wide plane the neighbourhood is an ellipse.
      ctx.ellipse(hover.x * w, hover.y * h, eps * w, eps * h, 0, 0, Math.PI * 2);
      ctx.strokeStyle = ACCENT;
      ctx.globalAlpha = 0.8;
      ctx.lineWidth = 1;
      ctx.stroke();
      ctx.globalAlpha = 1;
    }
  });

  useEffect(() => {
    redraw();
  }, [result, hover, redraw]);

  const counts = useMemo(() => {
    let core = 0;
    let noise = 0;
    result.labels.forEach((label, i) => {
      if (label === NOISE) noise++;
      else if (result.core[i]) core++;
    });
    return { core, border: points.length - core - noise, noise };
  }, [result, points.length]);

  const status = `${result.clusters} cluster${result.clusters === 1 ? "" : "s"} found in ${points.length} points; ${counts.noise} left as noise. Radius ε ${eps.toFixed(3)}, minimum ${minPoints} neighbours.`;

  return (
    <PlaygroundFrame
      title="Density clustering"
      note="DBSCAN, simplified: the idea HDBSCAN builds on. No cluster count is set."
      status={status}
      readout={hoverInfo ? `${hoverInfo.within} neighbours → ${hoverInfo.dense ? "dense" : "sparse"}` : null}
      canvas={
        <canvas
          ref={canvas}
          role="img"
          aria-label={`Scatter plot of synthetic points clustered by density. ${status}`}
          className="size-full cursor-crosshair touch-none"
          onPointerDown={(event) => {
            const box = event.currentTarget.getBoundingClientRect();
            const p = { x: (event.clientX - box.left) / box.width, y: (event.clientY - box.top) / box.height };
            setPoints((current) => [...current, p]);
          }}
          onPointerMove={(event) => {
            const box = event.currentTarget.getBoundingClientRect();
            const p = { x: (event.clientX - box.left) / box.width, y: (event.clientY - box.top) / box.height };
            setHover(p);
          }}
          onPointerLeave={() => setHover(null)}
        />
      }
      controls={
        <>
          <label htmlFor={epsId} className="flex items-center gap-3 text-caption text-fg-muted max-lg:w-full">
            <span className="eyebrow">
              Radius <span className="normal-case">ε</span>
            </span>
            <input
              id={epsId}
              type="range"
              min={0.02}
              max={0.12}
              step={0.005}
              value={eps}
              onChange={(event) => setEps(Number(event.target.value))}
              className="w-28 accent-(--color-accent) max-lg:min-w-0 max-lg:flex-1"
            />
            <span className="numeric w-10 font-mono text-fg">{eps.toFixed(3)}</span>
          </label>
          <label htmlFor={minId} className="flex items-center gap-3 text-caption text-fg-muted max-lg:w-full">
            <span className="eyebrow">Min. neighbours</span>
            <input
              id={minId}
              type="range"
              min={3}
              max={12}
              value={minPoints}
              onChange={(event) => setMinPoints(Number(event.target.value))}
              className="w-24 accent-(--color-accent) max-lg:min-w-0 max-lg:flex-1"
            />
            <span className="numeric w-5 font-mono text-fg">{minPoints}</span>
          </label>
          <PlaygroundButton onClick={() => setPoints(syntheticBlobs(240, seeded(Math.floor(Math.random() * 2 ** 31)), { noise: 0.12 }))}>
            Scatter new set
          </PlaygroundButton>
          <PlaygroundButton onClick={() => setPoints([])}>Clear</PlaygroundButton>
        </>
      }
      legend={
        <>
          <li className="flex items-center gap-2 text-caption text-fg-muted">
            <span aria-hidden className="size-2.5 rounded-full bg-fg" />
            <span className="text-fg">Core</span>
            <span className="numeric font-mono">{counts.core}</span>
          </li>
          <li className="flex items-center gap-2 text-caption text-fg-muted">
            <span aria-hidden className="size-2.5 rounded-full border-[1.5px] border-fg" />
            <span className="text-fg">Border</span>
            <span className="numeric font-mono">{counts.border}</span>
          </li>
          <li className="flex items-center gap-2 text-caption text-fg-muted">
            <span aria-hidden className="size-1.5 rounded-full bg-fg-muted/60" />
            <span className="text-fg">Noise</span>
            <span className="numeric font-mono">{counts.noise}</span>
          </li>
          <li className="eyebrow numeric ml-auto">
            {result.clusters} cluster{result.clusters === 1 ? "" : "s"}
          </li>
        </>
      }
    />
  );
}
